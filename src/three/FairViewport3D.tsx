import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GameScreen, LiveEventId, StageId, VendorGreetingInfo } from '../types/game';
import { createFairTextures, detectSoftwareWebGL } from './proceduralTextures';
import { buildFairWorld, FairWorld } from './fairWorld';
import { soundEngine } from '../audio/soundEngine';
import { MC_HIT_QUOTES, MC_MISS_QUOTES } from '../data/fairData';

export interface LiveGameHUD {
  score: number;
  combo: number;
  timeLeft: number;
  extraLabel: string;
  promptText: string;
  feedbackText?: { text: string; tone: 'good' | 'bad' | 'gold'; seq: number };
  meterValue?: number;
  meterLabel?: string;
  sackNotes?: { id: number; side: 'left' | 'right'; offset: number }[];
  ferrisLandmarkReady?: string | null;
}

export interface StageFinishPayload {
  score: number;
  maxCombo: number;
  hits: number;
  misses: number;
  snapshots?: string[];
  ferrisLandmarksCaptured?: number;
}

export interface Viewport3DControls {
  triggerPrimary: () => void;
  triggerSecondaryLeft: () => void;
  triggerSecondaryRight: () => void;
  holdStart: () => void;
  holdEnd: () => void;
  resetCamera: () => void;
  walkToBooth: (stageId: StageId) => void;
  walkToVendor: (vendorId: string) => void;
  interactNearbyVendor: () => void;
  walkToNextLantern: () => void;
  walkToChediShrine: () => void;
  cancelAutoWalk: () => void;
  setVirtualMove: (dx: number, dz: number) => void;
  enterNearbyBooth: () => void;
}

interface FairViewport3DProps {
  screen: GameScreen;
  activeStageId: StageId;
  stageActive: boolean;
  runSeq: number;
  quality4K: boolean;
  exploreViewMode: 'walk' | 'overview';
  collectedLanternIds: string[];
  visitedChediShrine: boolean;
  activeEventId: LiveEventId | null;
  onSelectBoothFrom3D: (stageId: StageId) => void;
  onNearbyBoothChange: (stageId: StageId | null) => void;
  onNearbyVendorChange: (vendor: VendorGreetingInfo | null) => void;
  onInteractVendor: (vendor: VendorGreetingInfo) => void;
  onAutoWalkChange: (stageId: StageId | null) => void;
  onCollectLantern: (lanternId: string, label: string) => void;
  onVisitChediShrine: () => void;
  onHudUpdate: (hud: LiveGameHUD) => void;
  onStageFinish: (payload: StageFinishPayload) => void;
  controlsRef: React.MutableRefObject<Viewport3DControls | null>;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _forwardXZ = new THREE.Vector3();
const _rightXZ = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _toLm = new THREE.Vector3();
const _ndc = new THREE.Vector2();

export const FairViewport3D: React.FC<FairViewport3DProps> = ({
  screen,
  activeStageId,
  stageActive,
  runSeq,
  quality4K,
  exploreViewMode,
  collectedLanternIds,
  visitedChediShrine,
  activeEventId,
  onSelectBoothFrom3D,
  onNearbyBoothChange,
  onNearbyVendorChange,
  onInteractVendor,
  onAutoWalkChange,
  onCollectLantern,
  onVisitChediShrine,
  onHudUpdate,
  onStageFinish,
  controlsRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    screen,
    activeStageId,
    stageActive,
    runSeq,
    quality4K,
    exploreViewMode,
    collectedLanternIds,
    visitedChediShrine,
    activeEventId,
    onSelectBoothFrom3D,
    onNearbyBoothChange,
    onNearbyVendorChange,
    onInteractVendor,
    onAutoWalkChange,
    onCollectLantern,
    onVisitChediShrine,
    onHudUpdate,
    onStageFinish,
  });
  propsRef.current = {
    screen,
    activeStageId,
    stageActive,
    runSeq,
    quality4K,
    exploreViewMode,
    collectedLanternIds,
    visitedChediShrine,
    activeEventId,
    onSelectBoothFrom3D,
    onNearbyBoothChange,
    onNearbyVendorChange,
    onInteractVendor,
    onAutoWalkChange,
    onCollectLantern,
    onVisitChediShrine,
    onHudUpdate,
    onStageFinish,
  };

  // Player free-roam explorer state
  const playerStateRef = useRef({
    x: 0,
    z: 22,
    yaw: Math.PI,
    walkPhase: 0,
    walkTarget: null as { x: number; z: number; stageId?: StageId } | null,
    nearbyBoothId: null as StageId | null,
    nearbyVendorId: null as string | null,
    vendorCooldowns: {} as Record<string, number>,
    autoWalkStageId: null as StageId | null,
    virtualDx: 0,
    virtualDz: 0,
    keys: {} as Record<string, boolean>,
    prevScreen: 'TITLE' as GameScreen,
    prevViewMode: 'walk' as 'walk' | 'overview',
    cameraSnappedToPlayer: false,
  });

  // Mutable gameplay state inside WebGL loop
  const gameRef = useRef({
    initializedRunSeq: -1,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    timeLeft: 35,
    finished: false,
    feedbackSeq: 1,
    lastFeedback: undefined as LiveGameHUD['feedbackText'],

    // Stage 1: Cork gun (free manual aim)
    ammo: 14,
    corkAimX: 0,
    corkAimY: 1.85,
    aimInputX: 0,
    aimInputY: 0,
    corkRecoil: 0,
    corkSpawnTimer: 0,

    // Stage 2: Balloon dart (free manual aim + timing power bonus)
    darts: 15,
    reticleX: 0,
    reticleY: 1.9,
    meterPos: 0.5,
    meterDir: 1,
    dartFlight: 0,

    // Stage 3: Egg scoop
    scoopsLeft: 6,
    isHoldingScoop: false,
    paperIntegrity: 100,
    scoopX: 0,
    scoopZ: 0.1,

    // Stage 4: Sack race
    sackElapsed: 0,
    playerProgress: 0,
    rival1Progress: 0,
    rival2Progress: 0,
    playerHop: 0,
    stumbleTimer: 0,
    nextBeatTime: 0.9,
    nextBeatSide: 'left' as 'left' | 'right',
    nextNoteId: 1,
    sackNotes: [] as { id: number; side: 'left' | 'right'; targetTime: number; hit: boolean; missed: boolean }[],

    // Stage 5: Haunted house
    calmness: 4,
    ghostActive: false,
    ghostDir: 'center' as 'left' | 'center' | 'right',
    ghostVariant: 'dancer' as 'dancer' | 'krasue' | 'tall',
    ghostName: 'ผีนางรำ',
    ghostTimer: 0,
    ghostMaxTime: 1.75,
    ghostCooldown: 0.9,
    wardBeamTimer: 0,
    wardDir: 'center' as 'left' | 'center' | 'right',

    // Stage 6: Ferris wheel (360-degree free-look & shoot anywhere)
    sway: 0,
    ferrisYaw: -2.2,
    ferrisPitch: -0.15,
    ferrisLookX: 0,
    ferrisLookY: 0,
    ferrisDragging: false,
    snapshots: [] as string[],
    ferrisCapturedIds: new Set<string>(),
    shutterFlash: 0,
  });

  const worldRef = useRef<FairWorld | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const cameraTargetRef = useRef({
    userOrbiting: false,
  });

  const populateCorkTargets = (world: FairWorld) => {
    while (world.corkTargetContainer.children.length > 0) {
      world.corkTargetContainer.remove(world.corkTargetContainer.children[0]);
    }
    world.corkTargets = [];

    const spawnOne = (lane: 0 | 1, localX: number, kind: 'bottle' | 'doll' | 'goldenDoll') => {
      const g = new THREE.Group();
      const y = lane === 0 ? 2.22 : 1.52;
      g.position.set(localX, y, -1.05);

      if (kind === 'bottle') {
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.13, 0.42, 12),
          new THREE.MeshPhysicalMaterial({ color: 0x10b981, roughness: 0.18, clearcoat: 0.7 })
        );
        body.position.y = 0.21;
        const neck = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.07, 0.16, 10),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
        );
        neck.position.y = 0.48;
        g.add(body, neck);
      } else {
        const isGold = kind === 'goldenDoll';
        const body = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 0.36, 12),
          new THREE.MeshStandardMaterial({
            color: isGold ? 0xfbbf24 : 0xf472b6,
            metalness: isGold ? 0.85 : 0.1,
            roughness: isGold ? 0.2 : 0.5,
          })
        );
        body.position.y = 0.18;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 12, 12),
          new THREE.MeshStandardMaterial({ color: isGold ? 0xfef08a : 0xfde68a, roughness: 0.45 })
        );
        head.position.y = 0.42;
        g.add(body, head);
      }

      world.corkTargetContainer.add(g);
      world.corkTargets.push({
        mesh: g,
        lane,
        localX,
        vx: (lane === 0 ? 1 : -1) * (1.45 + Math.random() * 0.55),
        kind,
        hit: false,
        fallVel: 0,
        fallRot: 0,
      });
    };

    spawnOne(0, -1.5, 'bottle');
    spawnOne(0, 0.8, 'doll');
    spawnOne(1, -0.8, 'goldenDoll');
    spawnOne(1, 1.6, 'bottle');
  };

  const populateBalloons = (world: FairWorld) => {
    while (world.balloonContainer.children.length > 0) {
      world.balloonContainer.remove(world.balloonContainer.children[0]);
    }
    world.balloons = [];
    const palette = ['#ef4444', '#ec4899', '#10b981', '#3b82f6', '#f97316'];
    const rowYs = [2.42, 1.92, 1.42];
    rowYs.forEach((by, rIdx) => {
      for (let c = 0; c < 5; c++) {
        const bx = -1.7 + c * 0.85;
        const isGolden = rIdx === 1 && c === 2;
        const colorHex = isGolden ? '#fbbf24' : palette[(c + rIdx) % palette.length];
        const g = new THREE.Group();
        g.position.set(bx, by, -1.16);

        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(isGolden ? 0.19 : 0.21, 16, 16),
          new THREE.MeshPhysicalMaterial({
            color: colorHex,
            roughness: 0.16,
            clearcoat: 0.75,
            clearcoatRoughness: 0.12,
            metalness: isGolden ? 0.65 : 0.05,
          })
        );
        sphere.scale.y = 1.18;
        g.add(sphere);

        world.balloonContainer.add(g);
        world.balloons.push({
          mesh: g,
          baseX: bx,
          baseY: by,
          vx: (rIdx % 2 === 0 ? 1 : -1) * (0.42 + rIdx * 0.15),
          phase: c * 0.85,
          isGolden,
          popped: false,
          color: colorHex,
        });
      }
    });
  };

  // Soft satin eggs (no harsh mirror glare in Egg Scoop stage)
  const populateEggs = (world: FairWorld) => {
    while (world.eggContainer.children.length > 0) {
      world.eggContainer.remove(world.eggContainer.children[0]);
    }
    world.eggs = [];
    const colors = [0xe879a9, 0x38bdf8, 0x34d399, 0xa78bfa, 0xfb7185];
    for (let i = 0; i < 9; i++) {
      const r = Math.random();
      const kind: 'normal' | 'thai' | 'golden' = r > 0.78 ? 'golden' : r > 0.45 ? 'thai' : 'normal';
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 14),
        new THREE.MeshStandardMaterial({
          color: kind === 'golden' ? 0xd97706 : colors[i % colors.length],
          roughness: 0.45,
          metalness: kind === 'golden' ? 0.42 : 0.04,
        })
      );
      mesh.scale.set(0.85, 1.15, 0.85);
      world.eggContainer.add(mesh);
      world.eggs.push({
        mesh,
        angle: (Math.PI * 2 * i) / 9,
        radius: 0.42 + (i % 3) * 0.34,
        speed: 0.72 + (i % 3) * 0.2,
        kind,
      });
    }
  };

  // Reset stage state when entering PLAYING or replaying
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const world = worldRef.current;
    const g = gameRef.current;

    if (g.initializedRunSeq === runSeq) return;
    g.initializedRunSeq = runSeq;

    g.score = 0;
    g.combo = 0;
    g.maxCombo = 0;
    g.hits = 0;
    g.misses = 0;
    g.finished = false;
    g.lastFeedback = undefined;

    g.ammo = 14;
    g.corkAimX = 0;
    g.corkAimY = 1.85;
    g.aimInputX = 0;
    g.aimInputY = 0;
    g.corkRecoil = 0;
    g.darts = 15;
    g.reticleX = 0;
    g.reticleY = 1.9;
    g.meterPos = 0.5;
    g.scoopsLeft = 6;
    g.isHoldingScoop = false;
    g.paperIntegrity = 100;
    g.scoopX = 0;
    g.scoopZ = 0.1;

    g.sackElapsed = 0;
    g.playerProgress = 0;
    g.rival1Progress = 0;
    g.rival2Progress = 0;
    g.playerHop = 0;
    g.stumbleTimer = 0;
    g.nextBeatTime = 0.9;
    g.nextBeatSide = 'left';
    g.sackNotes = [];

    g.calmness = 4;
    g.ghostActive = false;
    g.ghostCooldown = 0.9;
    g.wardBeamTimer = 0;

    g.sway = 0;
    g.ferrisYaw = -2.2;
    g.ferrisPitch = -0.15;
    g.ferrisLookX = 0;
    g.ferrisLookY = 0;
    g.ferrisDragging = false;
    g.snapshots = [];
    g.ferrisCapturedIds = new Set();
    g.shutterFlash = 0;

    g.timeLeft =
      activeStageId === 'egg-scoop' ? 40 : activeStageId === 'haunted-house' ? 38 : 35;

    if (world) {
      if (activeStageId === 'cork-gun') populateCorkTargets(world);
      if (activeStageId === 'balloon-dart') populateBalloons(world);
      if (activeStageId === 'egg-scoop') populateEggs(world);
      world.ghostGroup.visible = false;
      world.ghostLight.intensity = 0;
    }
  }, [activeStageId, runSeq, screen]);

  // Action handlers shared by keyboard, buttons, and canvas click
  useEffect(() => {
    const pushFeedback = (text: string, tone: 'good' | 'bad' | 'gold') => {
      const g = gameRef.current;
      g.feedbackSeq += 1;
      g.lastFeedback = { text, tone, seq: g.feedbackSeq };
    };

    const finishNow = () => {
      const g = gameRef.current;
      if (g.finished) return;
      g.finished = true;
      window.setTimeout(() => {
        propsRef.current.onStageFinish({
          score: Math.floor(g.score),
          maxCombo: g.maxCombo,
          hits: g.hits,
          misses: g.misses,
          snapshots: propsRef.current.activeStageId === 'ferris-wheel' ? g.snapshots : undefined,
          ferrisLandmarksCaptured:
            propsRef.current.activeStageId === 'ferris-wheel' ? g.ferrisCapturedIds.size : undefined,
        });
      }, 420);
    };

    const triggerCrowdReaction = () => {
      const world = worldRef.current;
      soundEngine.playCrowdCheer();
      if (world) {
        for (const v of world.villagers) {
          if (v.mode === 'cheer') v.cheerTimer = 1.6;
        }
      }
    };

    const fireCorkGun = () => {
      const g = gameRef.current;
      const world = worldRef.current;
      if (!propsRef.current.stageActive || g.finished || !world || g.ammo <= 0) return;
      g.ammo -= 1;
      g.corkRecoil = 1;
      world.corkMuzzleFlash.intensity = 14;
      soundEngine.playCorkPop();

      let hitTarget = null;
      let bestDist = Infinity;
      for (const t of world.corkTargets) {
        if (t.hit) continue;
        const targetCenterY = t.lane === 0 ? 2.42 : 1.72;
        const d = Math.hypot(t.localX - g.corkAimX, targetCenterY - g.corkAimY);
        if (d <= 0.45 && d < bestDist) {
          bestDist = d;
          hitTarget = t;
        }
      }

      if (hitTarget) {
        hitTarget.hit = true;
        hitTarget.fallVel = 2.6;
        g.combo += 1;
        g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.hits += 1;
        const bullseye = bestDist <= 0.18;
        const base = hitTarget.kind === 'goldenDoll' ? 160 : hitTarget.kind === 'doll' ? 110 : 85;
        const gained = base + (bullseye ? 40 : 0) + Math.min(g.combo - 1, 5) * 20;
        g.score += gained;
        soundEngine.playBottleClink();
        triggerCrowdReaction();
        pushFeedback(bullseye ? `เป๊ะกลางเป้า +${gained}` : `โดน! +${gained}`, bullseye ? 'gold' : 'good');
        if (g.combo % 3 === 0) {
          soundEngine.speak(MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)]);
        }
      } else {
        g.combo = 0;
        g.misses += 1;
        pushFeedback('วืด! เล็งให้ตรงเป้าอีกนิด', 'bad');
        if (g.misses % 3 === 0) {
          soundEngine.speak(MC_MISS_QUOTES[Math.floor(Math.random() * MC_MISS_QUOTES.length)]);
        }
      }

      if (g.ammo <= 0) finishNow();
    };

    const throwDart = () => {
      const g = gameRef.current;
      const world = worldRef.current;
      if (!propsRef.current.stageActive || g.finished || !world || g.darts <= 0) return;
      g.darts -= 1;
      g.dartFlight = 1;
      world.flyingDart.visible = true;
      world.flyingDart.position.set(g.reticleX, g.reticleY, 0.8);
      soundEngine.playDartThrow();

      let popped = null;
      let bestDist = Infinity;
      for (const b of world.balloons) {
        if (b.popped) continue;
        const dist = Math.hypot(b.mesh.position.x - g.reticleX, b.mesh.position.y - g.reticleY);
        if (dist <= 0.42 && dist < bestDist) {
          bestDist = dist;
          popped = b;
        }
      }

      if (popped) {
        popped.popped = true;
        popped.mesh.visible = false;
        soundEngine.playBalloonPop();
        triggerCrowdReaction();
        g.combo += 1;
        g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.hits += 1;
        const sweet = Math.abs(g.meterPos - 0.5) <= 0.16;
        const gained = (popped.isGolden ? 180 : 95) + (sweet ? 45 : 0) + Math.min(g.combo - 1, 5) * 20;
        g.score += gained;
        pushFeedback(
          popped.isGolden ? `โป่งทองคำ! +${gained}` : sweet ? `ปังเต็มแรง! +${gained}` : `ปัง! +${gained}`,
          popped.isGolden || sweet ? 'gold' : 'good'
        );
        if (g.combo % 3 === 0) {
          soundEngine.speak(MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)]);
        }
        if (world.balloons.filter((b) => !b.popped).length <= 3) {
          populateBalloons(world);
        }
      } else {
        g.combo = 0;
        g.misses += 1;
        pushFeedback('ลูกดอกเฉียดโป่งไปนิด!', 'bad');
      }

      if (g.darts <= 0) finishNow();
    };

    const startEggDip = () => {
      const g = gameRef.current;
      if (!propsRef.current.stageActive || g.finished || g.isHoldingScoop || g.scoopsLeft <= 0) return;
      g.isHoldingScoop = true;
      soundEngine.playWaterDip();
    };

    const liftEggScoop = () => {
      const g = gameRef.current;
      const world = worldRef.current;
      if (!propsRef.current.stageActive || g.finished || !g.isHoldingScoop || !world) return;
      g.isHoldingScoop = false;
      if (g.paperIntegrity <= 0) return;

      let caught = null;
      let bestDist = Infinity;
      for (const egg of world.eggs) {
        const d = Math.hypot(egg.mesh.position.x - g.scoopX, egg.mesh.position.z - (g.scoopZ - 0.1));
        if (d <= 0.38 && d < bestDist) {
          bestDist = d;
          caught = egg;
        }
      }

      if (caught) {
        g.combo += 1;
        g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.hits += 1;
        const gained = (caught.kind === 'golden' ? 170 : caught.kind === 'thai' ? 120 : 85) + Math.min(g.combo - 1, 5) * 20;
        g.score += gained;
        soundEngine.playEggCatch();
        pushFeedback(caught.kind === 'golden' ? `ไข่ทองคำ! +${gained}` : `ช้อนได้! +${gained}`, 'good');
        caught.angle = Math.random() * Math.PI * 2;
        g.paperIntegrity = Math.min(100, g.paperIntegrity + 12);
        if (g.combo % 3 === 0) soundEngine.speak(MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)]);
      } else {
        g.combo = 0;
        g.misses += 1;
        pushFeedback('ยกว่างเปล่า เล็งให้ตรงไข่!', 'bad');
      }
    };

    const stepSack = (side: 'left' | 'right') => {
      const g = gameRef.current;
      if (!propsRef.current.stageActive || g.finished) return;

      const candidate = g.sackNotes.find(
        (n) => !n.hit && !n.missed && Math.abs(n.targetTime - g.sackElapsed) <= 0.3
      );

      if (candidate && candidate.side === side) {
        candidate.hit = true;
        const perfect = Math.abs(candidate.targetTime - g.sackElapsed) <= 0.12;
        g.combo += 1;
        g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.hits += 1;
        g.playerHop = 1;
        g.playerProgress = Math.min(100, g.playerProgress + (perfect ? 4.8 : 3.4));
        const gained = (perfect ? 110 : 75) + Math.min(g.combo - 1, 6) * 15;
        g.score += gained;
        soundEngine.playSackHop(true);
        pushFeedback(perfect ? `จังหวะเป๊ะ! +${gained}` : `กระโดด! +${gained}`, perfect ? 'gold' : 'good');
        if (g.combo % 5 === 0) soundEngine.speak(MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)]);
        if (g.playerProgress >= 100) {
          g.score += Math.ceil(g.timeLeft) * 15;
          soundEngine.speak('เข้าเส้นชัยแล้วจ้า! เสียงปรบมือให้ผู้ชนะหน่อยพี่น้อง!');
          finishNow();
        }
      } else {
        if (candidate && candidate.side !== side) candidate.missed = true;
        g.combo = 0;
        g.misses += 1;
        g.stumbleTimer = 0.35;
        soundEngine.playSackHop(false);
        pushFeedback('สะดุดขอบกระสอบ!', 'bad');
      }
    };

    const wardGhost = (dir: 'left' | 'center' | 'right') => {
      const g = gameRef.current;
      if (!propsRef.current.stageActive || g.finished) return;
      g.wardDir = dir;
      g.wardBeamTimer = 0.35;

      if (!g.ghostActive) return;
      if (g.ghostDir === dir) {
        g.ghostActive = false;
        g.ghostCooldown = 0.72 + Math.random() * 0.65;
        g.combo += 1;
        g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.hits += 1;
        const fast = g.ghostTimer > g.ghostMaxTime * 0.55;
        const gained = 105 + (fast ? 45 : 0) + Math.min(g.combo - 1, 5) * 20;
        g.score += gained;
        soundEngine.playCharmWard();
        pushFeedback(`ส่องตะเกียงทัน! +${gained}`, 'gold');
        if (g.combo % 3 === 0) soundEngine.speak('ตั้งสติได้ดีมากพี่น้อง! ผีเรือนไทยยังต้องถอย!');
      } else {
        g.ghostActive = false;
        g.ghostCooldown = 0.9;
        g.combo = 0;
        g.misses += 1;
        g.calmness = Math.max(0, g.calmness - 1);
        soundEngine.playGhostSpook();
        pushFeedback('ว้าย! ส่องผิดทาง!', 'bad');
        if (g.calmness <= 0) {
          soundEngine.speak('โอ๊ย ตกใจวิ่งออกจากเรือนไทยแล้วจ้า!');
          finishNow();
        }
      }
    };

    const snapFerrisPhoto = () => {
      const g = gameRef.current;
      const world = worldRef.current;
      const cam = cameraRef.current;
      if (!propsRef.current.stageActive || g.finished || !world || !cam) return;
      g.shutterFlash = 1;
      soundEngine.playCameraClick();

      cam.getWorldDirection(_camDir);
      let bestUncaptured: { id: string; name: string; dot: number } | null = null;
      let bestAny: { id: string; name: string; dot: number } | null = null;

      for (const lm of world.ferrisLandmarks) {
        _toLm.subVectors(lm.pos, cam.position).normalize();
        const dot = _camDir.dot(_toLm);
        if (dot >= 0.86) {
          if (!bestAny || dot > bestAny.dot) {
            bestAny = { id: lm.id, name: lm.name, dot };
          }
          if (!g.ferrisCapturedIds.has(lm.id) && (!bestUncaptured || dot > bestUncaptured.dot)) {
            bestUncaptured = { id: lm.id, name: lm.name, dot };
          }
        }
      }

      if (bestUncaptured) {
        g.ferrisCapturedIds.add(bestUncaptured.id);
        g.snapshots.push(bestUncaptured.name);
        g.combo += 1;
        g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.hits += 1;
        const gained = 220 + Math.min(g.combo - 1, 5) * 25;
        g.score += gained;
        pushFeedback(`เก็บภาพ "${bestUncaptured.name}" +${gained}`, 'gold');
        soundEngine.speak(`สวยมากจ้า! เก็บภาพ${bestUncaptured.name}ได้แล้ว!`);
      } else {
        const scenicLabel = bestAny
          ? `${bestAny.name} (มุมใหม่)`
          : _camDir.y > 0.18
          ? 'ภาพพลุและท้องฟ้ายามค่ำ'
          : 'ภาพมุมสูงบรรยากาศงานวัด';
        if (!g.snapshots.includes(scenicLabel) || g.snapshots.length < 8) {
          g.snapshots.push(scenicLabel);
        }
        g.combo += 1;
        g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.hits += 1;
        const gained = (_camDir.y > 0.18 ? 115 : 95) + Math.min(g.combo - 1, 4) * 15;
        g.score += gained;
        pushFeedback(`บันทึกภาพ "${scenicLabel}" +${gained}`, 'good');
        if (g.hits % 3 === 0) {
          soundEngine.speak(MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)]);
        }
      }
    };

    const setWalkToBooth = (stageId: StageId) => {
      const world = worldRef.current;
      const p = playerStateRef.current;
      if (!world) return;
      const booth = world.booths.find((b) => b.stageId === stageId);
      if (!booth) return;

      const dist = Math.hypot(booth.entranceWorldPos.x - p.x, booth.entranceWorldPos.z - p.z);
      if (dist <= booth.playRadius) {
        p.walkTarget = null;
        p.autoWalkStageId = null;
        propsRef.current.onAutoWalkChange(null);
        propsRef.current.onSelectBoothFrom3D(stageId);
        return;
      }

      p.walkTarget = {
        x: booth.entranceWorldPos.x,
        z: booth.entranceWorldPos.z,
        stageId,
      };
      p.autoWalkStageId = stageId;
      propsRef.current.onAutoWalkChange(stageId);
      world.walkTargetRing.position.set(booth.entranceWorldPos.x, 0.06, booth.entranceWorldPos.z);
      world.walkTargetRing.visible = true;
    };

    controlsRef.current = {
      triggerPrimary: () => {
        const st = propsRef.current.activeStageId;
        if (st === 'cork-gun') fireCorkGun();
        else if (st === 'balloon-dart') throwDart();
        else if (st === 'egg-scoop') {
          startEggDip();
          window.setTimeout(liftEggScoop, 360);
        } else if (st === 'sack-race') {
          const next = gameRef.current.sackNotes.find((n) => !n.hit && !n.missed);
          stepSack(next ? next.side : 'left');
        } else if (st === 'haunted-house') wardGhost('center');
        else if (st === 'ferris-wheel') snapFerrisPhoto();
      },
      triggerSecondaryLeft: () => {
        const st = propsRef.current.activeStageId;
        if (st === 'sack-race') stepSack('left');
        else if (st === 'haunted-house') wardGhost('left');
        else if (st === 'ferris-wheel') gameRef.current.ferrisYaw += 0.42;
        else if (st === 'egg-scoop') gameRef.current.scoopX = Math.max(-1.0, gameRef.current.scoopX - 0.25);
      },
      triggerSecondaryRight: () => {
        const st = propsRef.current.activeStageId;
        if (st === 'sack-race') stepSack('right');
        else if (st === 'haunted-house') wardGhost('right');
        else if (st === 'ferris-wheel') gameRef.current.ferrisYaw -= 0.42;
        else if (st === 'egg-scoop') gameRef.current.scoopX = Math.min(1.0, gameRef.current.scoopX + 0.25);
      },
      holdStart: () => {
        if (propsRef.current.activeStageId === 'egg-scoop') startEggDip();
      },
      holdEnd: () => {
        if (propsRef.current.activeStageId === 'egg-scoop') liftEggScoop();
      },
      resetCamera: () => {
        cameraTargetRef.current.userOrbiting = false;
        playerStateRef.current.cameraSnappedToPlayer = false;
      },
      walkToBooth: setWalkToBooth,
      walkToVendor: (vendorId: string) => {
        const world = worldRef.current;
        const p = playerStateRef.current;
        if (!world) return;
        const vendor = world.vendors.find((v) => v.id === vendorId);
        if (!vendor) return;
        p.walkTarget = { x: vendor.frontPos.x, z: vendor.frontPos.z };
        if (p.autoWalkStageId !== null) {
          p.autoWalkStageId = null;
          propsRef.current.onAutoWalkChange(null);
        }
        world.walkTargetRing.position.set(vendor.frontPos.x, 0.06, vendor.frontPos.z);
        world.walkTargetRing.visible = true;
      },
      interactNearbyVendor: () => {
        const world = worldRef.current;
        const nvId = playerStateRef.current.nearbyVendorId;
        if (!world || !nvId) return;
        const v = world.vendors.find((item) => item.id === nvId);
        if (!v) return;
        propsRef.current.onInteractVendor({
          id: v.id,
          stallName: v.stallName,
          vendorName: v.vendorName,
          greetingLine: v.greetingLine,
          talkLine: v.talkLine,
          pitch: v.pitch,
          rate: v.rate,
        });
      },
      walkToNextLantern: () => {
        const world = worldRef.current;
        const p = playerStateRef.current;
        if (!world) return;
        const collected = propsRef.current.collectedLanternIds;
        let nearest = world.questLanterns.find((l) => !collected.includes(l.id));
        let bestDist = Infinity;
        for (const l of world.questLanterns) {
          if (collected.includes(l.id)) continue;
          const d = Math.hypot(l.pos.x - p.x, l.pos.z - p.z);
          if (d < bestDist) {
            bestDist = d;
            nearest = l;
          }
        }
        if (!nearest) return;
        p.walkTarget = { x: nearest.pos.x, z: nearest.pos.z };
        if (p.autoWalkStageId !== null) {
          p.autoWalkStageId = null;
          propsRef.current.onAutoWalkChange(null);
        }
        world.walkTargetRing.position.set(nearest.pos.x, 0.06, nearest.pos.z);
        world.walkTargetRing.visible = true;
      },
      walkToChediShrine: () => {
        const world = worldRef.current;
        const p = playerStateRef.current;
        if (!world) return;
        p.walkTarget = { x: world.chediShrinePos.x, z: world.chediShrinePos.z };
        if (p.autoWalkStageId !== null) {
          p.autoWalkStageId = null;
          propsRef.current.onAutoWalkChange(null);
        }
        world.walkTargetRing.position.set(world.chediShrinePos.x, 0.06, world.chediShrinePos.z);
        world.walkTargetRing.visible = true;
      },
      cancelAutoWalk: () => {
        playerStateRef.current.walkTarget = null;
        if (playerStateRef.current.autoWalkStageId !== null) {
          playerStateRef.current.autoWalkStageId = null;
          propsRef.current.onAutoWalkChange(null);
        }
        if (worldRef.current) worldRef.current.walkTargetRing.visible = false;
      },
      setVirtualMove: (dx: number, dz: number) => {
        playerStateRef.current.virtualDx = dx;
        playerStateRef.current.virtualDz = dz;
        if (dx !== 0 || dz !== 0) {
          playerStateRef.current.walkTarget = null;
          if (playerStateRef.current.autoWalkStageId !== null) {
            playerStateRef.current.autoWalkStageId = null;
            propsRef.current.onAutoWalkChange(null);
          }
        }
      },
      enterNearbyBooth: () => {
        const nb = playerStateRef.current.nearbyBoothId;
        if (nb) {
          propsRef.current.onSelectBoothFrom3D(nb);
        }
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Exploration Walking Keys in MAP screen
      if (propsRef.current.screen === 'MAP') {
        const p = playerStateRef.current;
        p.keys[e.code] = true;
        if (
          e.code === 'KeyW' ||
          e.code === 'KeyA' ||
          e.code === 'KeyS' ||
          e.code === 'KeyD' ||
          e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight'
        ) {
          p.walkTarget = null;
          if (p.autoWalkStageId !== null) {
            p.autoWalkStageId = null;
            propsRef.current.onAutoWalkChange(null);
          }
          if (worldRef.current) worldRef.current.walkTargetRing.visible = false;
        }
        if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
          if (p.nearbyBoothId) {
            e.preventDefault();
            propsRef.current.onSelectBoothFrom3D(p.nearbyBoothId);
          } else if (p.nearbyVendorId) {
            e.preventDefault();
            controlsRef.current?.interactNearbyVendor();
          }
        }
        return;
      }

      if (propsRef.current.screen !== 'PLAYING' || !propsRef.current.stageActive) return;
      const st = propsRef.current.activeStageId;

      if (st === 'cork-gun' || st === 'balloon-dart') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          if (st === 'cork-gun') fireCorkGun();
          else throwDart();
        }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') gameRef.current.aimInputX = -1;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') gameRef.current.aimInputX = 1;
        if (e.code === 'ArrowUp' || e.code === 'KeyW') gameRef.current.aimInputY = 1;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') gameRef.current.aimInputY = -1;
      } else if (st === 'egg-scoop') {
        if (e.code === 'Space' && !e.repeat) {
          e.preventDefault();
          startEggDip();
        }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') gameRef.current.scoopX = Math.max(-1.0, gameRef.current.scoopX - 0.16);
        if (e.code === 'ArrowRight' || e.code === 'KeyD') gameRef.current.scoopX = Math.min(1.0, gameRef.current.scoopX + 0.16);
        if (e.code === 'ArrowUp' || e.code === 'KeyW') gameRef.current.scoopZ = Math.max(-0.9, gameRef.current.scoopZ - 0.16);
        if (e.code === 'ArrowDown' || e.code === 'KeyS') gameRef.current.scoopZ = Math.min(1.1, gameRef.current.scoopZ + 0.16);
      } else if (st === 'sack-race') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          stepSack('left');
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          stepSack('right');
        } else if (e.code === 'Space') {
          e.preventDefault();
          const next = gameRef.current.sackNotes.find((n) => !n.hit && !n.missed);
          stepSack(next ? next.side : 'left');
        }
      } else if (st === 'haunted-house') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          wardGhost('left');
        } else if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') {
          e.preventDefault();
          wardGhost('center');
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          wardGhost('right');
        }
      } else if (st === 'ferris-wheel') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          gameRef.current.ferrisLookX = -1;
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          gameRef.current.ferrisLookX = 1;
        } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          gameRef.current.ferrisLookY = 1;
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          gameRef.current.ferrisLookY = -1;
        } else if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          snapFerrisPhoto();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      playerStateRef.current.keys[e.code] = false;
      if (propsRef.current.activeStageId === 'cork-gun' || propsRef.current.activeStageId === 'balloon-dart') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
          gameRef.current.aimInputX = 0;
        }
        if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowDown' || e.code === 'KeyS') {
          gameRef.current.aimInputY = 0;
        }
      }
      if (propsRef.current.activeStageId === 'egg-scoop' && e.code === 'Space') {
        liftEggScoop();
      }
      if (propsRef.current.activeStageId === 'ferris-wheel') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
          gameRef.current.ferrisLookX = 0;
        }
        if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowDown' || e.code === 'KeyS') {
          gameRef.current.ferrisLookY = 0;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [controlsRef]);

  // Mount Three.js WebGL Engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, propsRef.current.quality4K ? 2.5 : 1.5)
    );
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a14);
    scene.fog = new THREE.FogExp2(0x070a14, 0.0105);

    const camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 240);
    camera.position.set(0, 15.5, 34);
    cameraRef.current = camera;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x3b4d82, 0x261a12, 0.88);
    scene.add(hemiLight);

    const moonKey = new THREE.DirectionalLight(0xc7d2fe, 1.25);
    moonKey.position.set(-22, 34, 18);
    if (!isSoftwareGl) {
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.width = 2048;
      moonKey.shadow.mapSize.height = 2048;
      moonKey.shadow.camera.near = 2;
      moonKey.shadow.camera.far = 96;
      moonKey.shadow.camera.left = -38;
      moonKey.shadow.camera.right = 38;
      moonKey.shadow.camera.top = 38;
      moonKey.shadow.camera.bottom = -38;
      moonKey.shadow.bias = -0.0005;
      moonKey.shadow.normalBias = 0.02;
    }
    scene.add(moonKey);

    const plazaWarmFill = new THREE.PointLight(0xffb74d, 18, 44, 1.45);
    plazaWarmFill.position.set(0, 7.0, 2);
    scene.add(plazaWarmFill);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createFairTextures(maxAniso, !isSoftwareGl);
    const world = buildFairWorld(textures, isSoftwareGl);
    worldRef.current = world;
    scene.add(world.root);

    populateCorkTargets(world);
    populateBalloons(world);
    populateEggs(world);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minDistance = 4.5;
    controls.maxDistance = 60;
    controls.target.set(0, 2.5, -2);
    controls.addEventListener('start', () => {
      cameraTargetRef.current.userOrbiting = true;
    });

    // Post-processing Composer with tuned soft bloom (never glaring)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.3, 0.48, 0.86);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      renderer.compile(scene, camera);
    }

    const updateAimFromPointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      const st = propsRef.current.activeStageId;

      if (st === 'cork-gun') {
        raycaster.setFromCamera(_ndc, camera);
        const hits = raycaster.intersectObject(world.corkAimPlane, false);
        if (hits.length > 0) {
          const localPt = world.corkGroup.worldToLocal(hits[0].point.clone());
          gameRef.current.corkAimX = THREE.MathUtils.clamp(localPt.x, -2.35, 2.35);
          gameRef.current.corkAimY = THREE.MathUtils.clamp(localPt.y, 1.35, 2.75);
        }
      } else if (st === 'balloon-dart') {
        raycaster.setFromCamera(_ndc, camera);
        const hits = raycaster.intersectObject(world.balloonAimPlane, false);
        if (hits.length > 0) {
          const localPt = world.balloonGroup.worldToLocal(hits[0].point.clone());
          gameRef.current.reticleX = THREE.MathUtils.clamp(localPt.x, -2.2, 2.2);
          gameRef.current.reticleY = THREE.MathUtils.clamp(localPt.y, 1.2, 2.75);
        }
      } else if (st === 'egg-scoop') {
        gameRef.current.scoopX = THREE.MathUtils.clamp(_ndc.x * 1.15, -1.05, 1.05);
        gameRef.current.scoopZ = THREE.MathUtils.clamp(0.1 - _ndc.y * 1.05, -0.95, 1.15);
      }
    };

    const raycaster = new THREE.Raycaster();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let ferrisLastX = 0;
    let ferrisLastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (propsRef.current.screen === 'PLAYING' && propsRef.current.stageActive) {
        const st = propsRef.current.activeStageId;
        if (st === 'ferris-wheel') {
          gameRef.current.ferrisDragging = true;
          ferrisLastX = e.clientX;
          ferrisLastY = e.clientY;
          return;
        }
        updateAimFromPointer(e.clientX, e.clientY);
        if (st === 'cork-gun' || st === 'balloon-dart') {
          controlsRef.current?.triggerPrimary();
        } else if (st === 'egg-scoop') {
          controlsRef.current?.holdStart();
        }
        return;
      }

      if (propsRef.current.screen === 'TITLE') {
        raycaster.setFromCamera(_ndc, camera);
        const hits = raycaster.intersectObjects(world.clickableBooths, false);
        if (hits.length > 0) {
          const st = hits[0].object.userData.stageId as StageId | undefined;
          if (st) propsRef.current.onSelectBoothFrom3D(st);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.screen === 'PLAYING') {
        if (propsRef.current.activeStageId === 'ferris-wheel') {
          if (gameRef.current.ferrisDragging) {
            const dx = e.clientX - ferrisLastX;
            const dy = e.clientY - ferrisLastY;
            ferrisLastX = e.clientX;
            ferrisLastY = e.clientY;
            gameRef.current.ferrisYaw -= dx * 0.0065;
            gameRef.current.ferrisPitch = THREE.MathUtils.clamp(
              gameRef.current.ferrisPitch - dy * 0.0055,
              -1.15,
              0.85
            );
          }
          return;
        }
        updateAimFromPointer(e.clientX, e.clientY);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (propsRef.current.screen === 'PLAYING' && propsRef.current.activeStageId === 'ferris-wheel') {
        const wasDragging = gameRef.current.ferrisDragging;
        gameRef.current.ferrisDragging = false;
        const moveDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        if (wasDragging && moveDist <= 6 && propsRef.current.stageActive) {
          controlsRef.current?.triggerPrimary();
        }
        return;
      }

      if (propsRef.current.screen === 'PLAYING' && propsRef.current.activeStageId === 'egg-scoop') {
        controlsRef.current?.holdEnd();
        return;
      }

      // Click-to-Walk or Click-Booth in MAP exploration mode (ignore drags > 8px)
      if (propsRef.current.screen === 'MAP') {
        const moveDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        if (moveDist > 8) return;

        const rect = renderer.domElement.getBoundingClientRect();
        _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_ndc, camera);

        const boothHits = raycaster.intersectObjects(world.clickableBooths, false);
        if (boothHits.length > 0) {
          const st = boothHits[0].object.userData.stageId as StageId | undefined;
          if (st) {
            controlsRef.current?.walkToBooth(st);
            return;
          }
        }

        const vendorHits = raycaster.intersectObjects(world.clickableVendors, false);
        if (vendorHits.length > 0) {
          const vid = vendorHits[0].object.userData.vendorId as string | undefined;
          if (vid) {
            controlsRef.current?.walkToVendor(vid);
            return;
          }
        }

        const groundHits = raycaster.intersectObject(world.groundWalkTarget, false);
        if (groundHits.length > 0) {
          const pt = groundHits[0].point;
          const distFromCenter = Math.hypot(pt.x, pt.z);
          const clampRatio = distFromCenter > 35 ? 35 / distFromCenter : 1;
          const tx = pt.x * clampRatio;
          const tz = pt.z * clampRatio;
          playerStateRef.current.walkTarget = { x: tx, z: tz };
          if (playerStateRef.current.autoWalkStageId !== null) {
            playerStateRef.current.autoWalkStageId = null;
            propsRef.current.onAutoWalkChange(null);
          }
          world.walkTargetRing.position.set(tx, 0.06, tz);
          world.walkTargetRing.visible = true;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, propsRef.current.quality4K ? 2.5 : 1.5)
      );
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const clock = new THREE.Clock();
    let hudBroadcastTimer = 0;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const {
        screen: curScreen,
        activeStageId: stId,
        stageActive: active,
        exploreViewMode: viewMode,
      } = propsRef.current;
      const g = gameRef.current;
      const p = playerStateRef.current;

      // Dynamic comfort exposure & soft bloom for Egg Scoop stage
      const isEggStage = curScreen === 'PLAYING' && stId === 'egg-scoop';
      renderer.toneMappingExposure = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        isEggStage ? 0.94 : 1.1,
        8,
        dt
      );
      if (bloomPass) {
        bloomPass.strength = THREE.MathUtils.damp(bloomPass.strength, isEggStage ? 0.1 : 0.3, 8, dt);
      }

      // 1. Always animate ambient fairground life & active event atmosphere
      const activeEvent = propsRef.current.activeEventId;
      const lanternSpeedMul = activeEvent === 'fireworks-gala' ? 1.45 : 1;
      for (const l of world.skyLanterns) {
        l.mesh.position.y = l.basePos.y + ((elapsed * l.speed * lanternSpeedMul) % 16);
        l.mesh.position.x = l.basePos.x + Math.sin(elapsed * 0.5 + l.phase) * 1.4;
      }

      // Animate collectible Golden Sacred Lanterns & Chedi Shrine beacon
      const collectedIds = propsRef.current.collectedLanternIds;
      world.questLanterns.forEach((ql, qIdx) => {
        const visible = !collectedIds.includes(ql.id);
        ql.group.visible = visible;
        if (visible) {
          ql.group.rotation.y = elapsed * 1.4 + qIdx;
          ql.group.position.y = Math.sin(elapsed * 2.8 + qIdx) * 0.14;
        }
      });
      const shrineMat = world.chediShrineRing.material as THREE.MeshBasicMaterial;
      if (propsRef.current.visitedChediShrine) {
        shrineMat.color.setHex(0x34d399);
        shrineMat.opacity = 0.45;
        world.chediShrineRing.scale.set(1, 1, 1);
      } else {
        shrineMat.color.setHex(0xfbbf24);
        shrineMat.opacity = 0.85;
        const ss = 1.05 + Math.sin(elapsed * 4) * 0.1;
        world.chediShrineRing.scale.set(ss, ss, 1);
      }

      plazaWarmFill.intensity =
        activeEvent === 'ramwong-fever'
          ? 24 + Math.sin(elapsed * 4) * 3
          : activeEvent === 'golden-rush'
          ? 22 + Math.sin(elapsed * 6) * 2
          : 18;

      for (const k of world.krathongs) {
        k.mesh.position.y = k.basePos.y + Math.sin(elapsed * 2.2 + k.phase) * 0.02;
        k.mesh.rotation.y = elapsed * 0.25 + k.phase;
      }

      // Creeping haunted mist & flickering spirit torches
      world.hauntedMists.forEach((m, mi) => {
        m.rotation.z = elapsed * (mi % 2 === 0 ? 0.12 : -0.1);
      });
      world.hauntedTorches.forEach((tl, ti) => {
        tl.intensity = 5.5 + Math.sin(elapsed * 14 + ti * 2.1) * 1.8;
      });

      // Animate 3D festival sky fireworks (accelerated during Fireworks Gala event)
      const fwRate = activeEvent === 'fireworks-gala' ? 1.55 : 1;
      for (const fw of world.fireworks) {
        fw.cycle = (fw.cycle + dt * fwRate) % fw.period;
        const t = fw.cycle;
        const posAttr = fw.points.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const mat = fw.points.material as THREE.PointsMaterial;
        if (t < 2.8) {
          const count = arr.length / 3;
          for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            arr[i3] = fw.velocities[i3] * t;
            arr[i3 + 1] = fw.velocities[i3 + 1] * t - 1.65 * t * t;
            arr[i3 + 2] = fw.velocities[i3 + 2] * t;
          }
          posAttr.needsUpdate = true;
          mat.opacity = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 2.55);
        } else {
          mat.opacity = 0;
        }
      }

      const wheelSpeed = curScreen === 'PLAYING' && stId === 'ferris-wheel' ? 0.14 : 0.095;
      world.ferrisWheelRotor.rotation.z += dt * wheelSpeed;
      for (const gon of world.ferrisGondolas) {
        gon.rotation.z = -world.ferrisWheelRotor.rotation.z;
      }

      textures.waterNormal.offset.x = (elapsed * 0.05) % 1;
      textures.waterNormal.offset.y = (elapsed * 0.03) % 1;

      // Animate 3D Villagers & Ramwong Dancers
      world.ramwongDancers.rotation.y += dt * (activeEvent === 'ramwong-fever' ? 0.72 : 0.42);
      for (const v of world.villagers) {
        if (v.mode === 'dance') {
          const sway = Math.sin(elapsed * 3.5 + v.phase);
          v.leftArm.rotation.x = -0.8 + sway * 0.4;
          v.rightArm.rotation.x = -0.8 - sway * 0.4;
          v.leftArm.rotation.z = -0.35;
          v.rightArm.rotation.z = 0.35;
          v.group.position.y = Math.abs(Math.sin(elapsed * 3.5 + v.phase)) * 0.06;
        } else if (v.mode === 'walk') {
          const ang = elapsed * v.speed + v.phase;
          const nx = v.centerX + Math.cos(ang) * v.radius;
          const nz = v.centerZ + Math.sin(ang) * v.radius;
          const dx = -Math.sin(ang);
          const dz = Math.cos(ang);
          v.group.position.set(nx, Math.abs(Math.sin(elapsed * 6 + v.phase)) * 0.04, nz);
          v.group.rotation.y = Math.atan2(dx, dz);
          const swing = Math.sin(elapsed * 6 + v.phase) * 0.45;
          v.leftLeg.rotation.x = swing;
          v.rightLeg.rotation.x = -swing;
          v.leftArm.rotation.x = -swing * 0.6;
          v.rightArm.rotation.x = swing * 0.6;
        } else if (v.mode === 'cheer') {
          v.cheerTimer = Math.max(0, v.cheerTimer - dt);
          const excited = v.cheerTimer > 0;
          const rate = excited ? 11 : 2.8;
          const amp = excited ? 0.95 : 0.22;
          v.leftArm.rotation.x = -0.5 - Math.abs(Math.sin(elapsed * rate + v.phase)) * amp;
          v.rightArm.rotation.x = -0.5 - Math.abs(Math.cos(elapsed * rate + v.phase)) * amp;
          v.group.position.y = excited ? Math.abs(Math.sin(elapsed * 9 + v.phase)) * 0.14 : 0;
        }
      }

      // Animate 3D Thai Vendors waving and inviting fairgoers
      for (const vs of world.vendors) {
        vs.merchantRightArm.rotation.x = -0.85 + Math.sin(elapsed * 3.4 + vs.phase) * 0.35;
        vs.merchantLeftArm.rotation.x = -0.35 + Math.cos(elapsed * 2.2 + vs.phase) * 0.18;
        vs.merchantHead.rotation.y = Math.sin(elapsed * 1.4 + vs.phase) * 0.22;
      }

      // 2. Player Avatar Free-Roam Movement & Camera Follow in MAP Mode
      world.playerRig.group.visible = curScreen === 'MAP' || curScreen === 'TITLE';
      if (curScreen !== 'MAP') {
        world.walkTargetRing.visible = false;
        if (p.nearbyBoothId !== null) {
          p.nearbyBoothId = null;
          propsRef.current.onNearbyBoothChange(null);
        }
        if (p.nearbyVendorId !== null) {
          p.nearbyVendorId = null;
          propsRef.current.onNearbyVendorChange(null);
        }
      }

      if (curScreen === 'MAP') {
        // Compute camera-relative horizontal basis for WASD / Arrows / Virtual D-Pad
        camera.getWorldDirection(_forwardXZ);
        _forwardXZ.y = 0;
        if (_forwardXZ.lengthSq() < 0.001) _forwardXZ.set(0, 0, -1);
        _forwardXZ.normalize();
        _rightXZ.set(-_forwardXZ.z, 0, _forwardXZ.x);

        let inputF =
          (p.keys['KeyW'] || p.keys['ArrowUp'] ? 1 : 0) -
          (p.keys['KeyS'] || p.keys['ArrowDown'] ? 1 : 0);
        let inputR =
          (p.keys['KeyD'] || p.keys['ArrowRight'] ? 1 : 0) -
          (p.keys['KeyA'] || p.keys['ArrowLeft'] ? 1 : 0);

        if (p.virtualDx !== 0 || p.virtualDz !== 0) {
          inputR = p.virtualDx;
          inputF = p.virtualDz;
        }

        let moveX = 0;
        let moveZ = 0;
        const speed = p.keys['ShiftLeft'] || p.keys['ShiftRight'] ? 8.8 : 6.0;

        if (inputF !== 0 || inputR !== 0) {
          moveX = _forwardXZ.x * inputF + _rightXZ.x * inputR;
          moveZ = _forwardXZ.z * inputF + _rightXZ.z * inputR;
          const len = Math.hypot(moveX, moveZ);
          if (len > 0.001) {
            moveX /= len;
            moveZ /= len;
          }
        } else if (p.walkTarget) {
          const dx = p.walkTarget.x - p.x;
          const dz = p.walkTarget.z - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.45) {
            const arrivedStage = p.walkTarget.stageId;
            p.walkTarget = null;
            world.walkTargetRing.visible = false;
            if (p.autoWalkStageId !== null) {
              p.autoWalkStageId = null;
              propsRef.current.onAutoWalkChange(null);
            }
            if (arrivedStage) {
              propsRef.current.onSelectBoothFrom3D(arrivedStage);
            }
          } else {
            moveX = dx / dist;
            moveZ = dz / dist;
          }
        }

        const isMoving = moveX !== 0 || moveZ !== 0;
        const oldX = p.x;
        const oldZ = p.z;

        if (isMoving) {
          let nx = p.x + moveX * speed * dt;
          let nz = p.z + moveZ * speed * dt;

          // Circular obstacle push-out + fairground boundary clamp
          for (const obs of world.obstacles) {
            const ox = nx - obs.x;
            const oz = nz - obs.z;
            const d = Math.hypot(ox, oz);
            if (d < obs.radius && d > 0.0001) {
              nx = obs.x + (ox / d) * obs.radius;
              nz = obs.z + (oz / d) * obs.radius;
            }
          }
          const rCenter = Math.hypot(nx, nz);
          if (rCenter > 36) {
            nx = (nx / rCenter) * 36;
            nz = (nz / rCenter) * 36;
          }

          p.x = nx;
          p.z = nz;
          const targetYaw = Math.atan2(moveX, moveZ);
          let diff = targetYaw - p.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          p.yaw += diff * Math.min(1, dt * 12);

          p.walkPhase += dt * (speed * 1.85);
          const swing = Math.sin(p.walkPhase) * 0.55;
          world.playerRig.leftLeg.rotation.x = swing;
          world.playerRig.rightLeg.rotation.x = -swing;
          world.playerRig.leftArm.rotation.x = -swing * 0.7;
          world.playerRig.rightArm.rotation.x = swing * 0.7;
          world.playerRig.headGroup.rotation.y = Math.sin(p.walkPhase * 0.5) * 0.06;
          world.playerRig.group.position.set(p.x, Math.abs(Math.sin(p.walkPhase)) * 0.06, p.z);
        } else {
          world.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(world.playerRig.leftLeg.rotation.x, 0, 12, dt);
          world.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(world.playerRig.rightLeg.rotation.x, 0, 12, dt);
          world.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(world.playerRig.leftArm.rotation.x, 0, 12, dt);
          world.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(world.playerRig.rightArm.rotation.x, 0, 12, dt);
          world.playerRig.headGroup.rotation.y = THREE.MathUtils.damp(
            world.playerRig.headGroup.rotation.y,
            Math.sin(elapsed * 1.4) * 0.06,
            6,
            dt
          );
          world.playerRig.group.position.set(p.x, 0, p.z);
        }
        world.playerRig.group.rotation.y = p.yaw;

        // WalkTarget ring subtle pulse & Booth Proximity Check
        if (world.walkTargetRing.visible) {
          const s = 1 + Math.sin(elapsed * 6) * 0.12;
          world.walkTargetRing.scale.set(s, s, 1);
        }

        let closestStage: StageId | null = null;
        let closestDist = Infinity;
        for (const b of world.booths) {
          const bd = Math.hypot(b.entranceWorldPos.x - p.x, b.entranceWorldPos.z - p.z);
          const bMat = b.beaconRing.material as THREE.MeshBasicMaterial;
          if (bd <= b.playRadius) {
            bMat.color.setHex(0x34d399);
            bMat.opacity = 0.92;
            const bs = 1.12 + Math.sin(elapsed * 5) * 0.06;
            b.beaconRing.scale.set(bs, bs, 1);
            if (bd < closestDist) {
              closestDist = bd;
              closestStage = b.stageId;
            }
          } else {
            bMat.color.setHex(0xf59e0b);
            bMat.opacity = 0.45;
            b.beaconRing.scale.set(1, 1, 1);
          }
        }
        if (closestStage !== p.nearbyBoothId) {
          p.nearbyBoothId = closestStage;
          propsRef.current.onNearbyBoothChange(closestStage);
        }

        // Vendor Stall Proximity Check & Auto Thai Greeting
        let closestVendor: (typeof world.vendors)[number] | null = null;
        let closestVendorDist = Infinity;
        for (const vs of world.vendors) {
          const vd = Math.hypot(vs.frontPos.x - p.x, vs.frontPos.z - p.z);
          const vMat = vs.beaconRing.material as THREE.MeshBasicMaterial;
          if (vd <= 2.65) {
            vMat.color.setHex(0x22d3ee);
            vMat.opacity = 0.92;
            const vsScale = 1.12 + Math.sin(elapsed * 5 + vs.phase) * 0.06;
            vs.beaconRing.scale.set(vsScale, vsScale, 1);
            if (vd < closestVendorDist) {
              closestVendorDist = vd;
              closestVendor = vs;
            }
          } else {
            vMat.color.setHex(0x38bdf8);
            vMat.opacity = 0.45;
            vs.beaconRing.scale.set(1, 1, 1);
          }
        }
        const nextVendorId = closestVendor ? closestVendor.id : null;
        if (nextVendorId !== p.nearbyVendorId) {
          p.nearbyVendorId = nextVendorId;
          if (closestVendor) {
            const nowMs = Date.now();
            const lastMs = p.vendorCooldowns[closestVendor.id] ?? 0;
            if (nowMs - lastMs >= 18000) {
              p.vendorCooldowns[closestVendor.id] = nowMs;
              soundEngine.speak(closestVendor.greetingLine, {
                speaker: `${closestVendor.vendorName} (${closestVendor.stallName})`,
                role: 'vendor',
                pitch: closestVendor.pitch,
                rate: closestVendor.rate,
              });
            }
            propsRef.current.onNearbyVendorChange({
              id: closestVendor.id,
              stallName: closestVendor.stallName,
              vendorName: closestVendor.vendorName,
              greetingLine: closestVendor.greetingLine,
              talkLine: closestVendor.talkLine,
              pitch: closestVendor.pitch,
              rate: closestVendor.rate,
            });
          } else {
            propsRef.current.onNearbyVendorChange(null);
          }
        }

        // Check Collectible Golden Lanterns & Chedi Shrine Proximity
        for (const ql of world.questLanterns) {
          if (!collectedIds.includes(ql.id)) {
            const ld = Math.hypot(ql.pos.x - p.x, ql.pos.z - p.z);
            if (ld <= 2.15) {
              soundEngine.playCharmWard();
              propsRef.current.onCollectLantern(ql.id, ql.label);
              break;
            }
          }
        }
        if (!propsRef.current.visitedChediShrine) {
          const sd = Math.hypot(world.chediShrinePos.x - p.x, world.chediShrinePos.z - p.z);
          if (sd <= 2.65) {
            soundEngine.playFanfare();
            propsRef.current.onVisitChediShrine();
          }
        }

        // Camera Follow vs Overview in MAP mode
        controls.enabled = true;
        if (viewMode === 'walk') {
          controls.minDistance = 4.5;
          controls.maxDistance = 16;
          if (p.prevScreen !== 'MAP' || p.prevViewMode !== 'walk' || !p.cameraSnappedToPlayer) {
            p.cameraSnappedToPlayer = true;
            controls.target.set(p.x, 1.55, p.z);
            camera.position.set(p.x - Math.sin(p.yaw) * 7.5, 4.4, p.z - Math.cos(p.yaw) * 7.5);
          } else {
            const deltaX = p.x - oldX;
            const deltaZ = p.z - oldZ;
            camera.position.x += deltaX;
            camera.position.z += deltaZ;
            controls.target.set(p.x, 1.55, p.z);
          }
        } else {
          controls.minDistance = 10;
          controls.maxDistance = 62;
          if (p.prevViewMode !== 'overview' || !cameraTargetRef.current.userOrbiting) {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 4, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, 19, 4, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, 36, 4, dt);
            controls.target.lerp(_vec3B.set(0, 2.5, -4), 1 - Math.exp(-4 * dt));
          }
        }
        controls.update();
      } else if (curScreen === 'PLAYING') {
        p.cameraSnappedToPlayer = false;
        controls.enabled = false;
        if (stId === 'ferris-wheel') {
          if (active && (g.ferrisLookX !== 0 || g.ferrisLookY !== 0)) {
            g.ferrisYaw -= g.ferrisLookX * dt * 1.85;
            g.ferrisPitch = THREE.MathUtils.clamp(g.ferrisPitch + g.ferrisLookY * dt * 1.35, -1.15, 0.85);
          }
          world.heroGondolaSeat.getWorldPosition(_vec3A);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _vec3A.x, 8, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _vec3A.y, 8, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _vec3A.z, 8, dt);
          const cosP = Math.cos(g.ferrisPitch);
          _vec3B.set(
            camera.position.x + cosP * Math.sin(g.ferrisYaw) * 14,
            camera.position.y + Math.sin(g.ferrisPitch) * 14,
            camera.position.z + cosP * Math.cos(g.ferrisYaw) * 14
          );
          camera.lookAt(_vec3B);
        } else if (stId === 'sack-race') {
          const playerWorldPos = _vec3A
            .set(0, 2.8, 4.8 - (g.playerProgress / 100) * 11.5)
            .applyMatrix4(world.sackGroup.matrixWorld);
          const lookWorldPos = _vec3B
            .set(0, 1.1, -1.5 - (g.playerProgress / 100) * 9)
            .applyMatrix4(world.sackGroup.matrixWorld);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, playerWorldPos.x + 2.5, 5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, playerWorldPos.y, 5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, playerWorldPos.z + 4.2, 5, dt);
          controls.target.lerp(lookWorldPos, 1 - Math.exp(-6 * dt));
          camera.lookAt(controls.target);
        } else {
          const preset = world.cameraPresets[stId];
          camera.position.x = THREE.MathUtils.damp(camera.position.x, preset.position.x, 5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, preset.position.y, 5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, preset.position.z, 5, dt);
          controls.target.lerp(preset.lookAt, 1 - Math.exp(-5 * dt));
          camera.lookAt(controls.target);
        }
      } else {
        // TITLE / RESULT / FINALE cinematic sweep
        p.cameraSnappedToPlayer = false;
        controls.enabled = false;
        const orbitAngle = elapsed * 0.12;
        const targetCamX = Math.sin(orbitAngle) * 34;
        const targetCamZ = Math.cos(orbitAngle) * 34;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 2.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 15.5, 2.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 2.5, dt);
        controls.target.lerp(_vec3B.set(0, 3.0, -3), 1 - Math.exp(-3 * dt));
        camera.lookAt(controls.target);
      }

      p.prevScreen = curScreen;
      p.prevViewMode = viewMode;

      // 3. Stage-specific 3D Animations & Gameplay Simulation
      if (curScreen === 'PLAYING' && active && !g.finished) {
        g.timeLeft = Math.max(0, g.timeLeft - dt);

        if (stId === 'cork-gun') {
          if (g.aimInputX !== 0 || g.aimInputY !== 0) {
            g.corkAimX = THREE.MathUtils.clamp(g.corkAimX + g.aimInputX * dt * 2.8, -2.35, 2.35);
            g.corkAimY = THREE.MathUtils.clamp(g.corkAimY + g.aimInputY * dt * 2.0, 1.35, 2.75);
          }
          world.corkSightRing.position.x = THREE.MathUtils.damp(world.corkSightRing.position.x, g.corkAimX, 16, dt);
          world.corkSightRing.position.y = THREE.MathUtils.damp(world.corkSightRing.position.y, g.corkAimY, 16, dt);

          const gunTargetYaw = -Math.atan2(g.corkAimX, 2.2);
          const gunTargetPitch = Math.atan2(g.corkAimY - 1.25, 2.2);
          world.corkGunMesh.rotation.y = THREE.MathUtils.damp(world.corkGunMesh.rotation.y, gunTargetYaw, 14, dt);
          world.corkGunMesh.rotation.x = THREE.MathUtils.damp(world.corkGunMesh.rotation.x, gunTargetPitch, 14, dt);
          world.corkGunMesh.position.x = THREE.MathUtils.damp(world.corkGunMesh.position.x, g.corkAimX * 0.28, 12, dt);

          g.corkRecoil = Math.max(0, g.corkRecoil - dt * 5);
          world.corkGunMesh.position.z = 1.15 + g.corkRecoil * 0.18;
          world.corkMuzzleFlash.intensity = Math.max(0, world.corkMuzzleFlash.intensity - dt * 65);
          g.corkSpawnTimer += dt;
          if (g.corkSpawnTimer >= 1.25) {
            g.corkSpawnTimer = 0;
            const lane: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
            const r = Math.random();
            const kind = r > 0.8 ? 'goldenDoll' : r > 0.4 ? 'doll' : 'bottle';
            const lx = lane === 0 ? -2.4 : 2.4;
            const mesh = new THREE.Group();
            mesh.position.set(lx, lane === 0 ? 2.22 : 1.52, -1.05);
            const body = new THREE.Mesh(
              new THREE.CylinderGeometry(0.11, 0.13, 0.42, 12),
              new THREE.MeshStandardMaterial({
                color: kind === 'goldenDoll' ? 0xfbbf24 : kind === 'doll' ? 0xf472b6 : 0x10b981,
                roughness: 0.25,
                metalness: kind === 'goldenDoll' ? 0.8 : 0.1,
              })
            );
            body.position.y = 0.21;
            mesh.add(body);
            world.corkTargetContainer.add(mesh);
            world.corkTargets.push({
              mesh,
              lane,
              localX: lx,
              vx: (lane === 0 ? 1 : -1) * (1.45 + Math.random() * 0.65),
              kind,
              hit: false,
              fallVel: 0,
              fallRot: 0,
            });
          }
          for (const t of world.corkTargets) {
            if (!t.hit) {
              t.localX += t.vx * dt;
              t.mesh.position.x = t.localX;
            } else {
              t.fallVel -= 8.5 * dt;
              t.mesh.position.y += t.fallVel * dt;
              t.mesh.rotation.x += 5 * dt;
            }
          }
          world.corkTargets = world.corkTargets.filter((t) => {
            const keep = Math.abs(t.localX) < 2.8 && t.mesh.position.y > 0.3;
            if (!keep) world.corkTargetContainer.remove(t.mesh);
            return keep;
          });
        } else if (stId === 'balloon-dart') {
          if (g.aimInputX !== 0 || g.aimInputY !== 0) {
            g.reticleX = THREE.MathUtils.clamp(g.reticleX + g.aimInputX * dt * 2.8, -2.2, 2.2);
            g.reticleY = THREE.MathUtils.clamp(g.reticleY + g.aimInputY * dt * 2.1, 1.2, 2.75);
          }
          g.meterPos += g.meterDir * dt * 1.15;
          if (g.meterPos >= 1) {
            g.meterPos = 1;
            g.meterDir = -1;
          } else if (g.meterPos <= 0) {
            g.meterPos = 0;
            g.meterDir = 1;
          }
          world.dartReticle.position.x = THREE.MathUtils.damp(world.dartReticle.position.x, g.reticleX, 18, dt);
          world.dartReticle.position.y = THREE.MathUtils.damp(world.dartReticle.position.y, g.reticleY, 18, dt);

          if (g.dartFlight > 0) {
            g.dartFlight = Math.max(0, g.dartFlight - dt * 5);
            world.flyingDart.position.z = THREE.MathUtils.lerp(-1.15, 0.8, g.dartFlight);
            if (g.dartFlight === 0) world.flyingDart.visible = false;
          }

          for (const b of world.balloons) {
            if (b.popped) continue;
            b.baseX += b.vx * dt;
            if (b.baseX > 2.2) b.baseX = -2.2;
            if (b.baseX < -2.2) b.baseX = 2.2;
            b.mesh.position.x = b.baseX;
            b.mesh.position.y = b.baseY + Math.sin(elapsed * 3.5 + b.phase) * 0.08;
          }
        } else if (stId === 'egg-scoop') {
          for (const egg of world.eggs) {
            egg.angle += egg.speed * dt;
            egg.mesh.position.set(Math.cos(egg.angle) * egg.radius, 0, Math.sin(egg.angle) * egg.radius);
          }
          world.paperScoop.position.set(g.scoopX, g.isHoldingScoop ? 0.92 : 1.18, g.scoopZ);
          const filmMat = world.paperScoopFilm.material as THREE.MeshStandardMaterial;
          filmMat.opacity = Math.max(0.15, (g.paperIntegrity / 100) * 0.7);

          if (g.isHoldingScoop) {
            g.paperIntegrity -= 38 * dt;
            if (g.paperIntegrity <= 0) {
              g.paperIntegrity = 0;
              g.isHoldingScoop = false;
              g.scoopsLeft -= 1;
              g.combo = 0;
              g.misses += 1;
              soundEngine.playPaperTear();
              g.feedbackSeq += 1;
              g.lastFeedback = { text: 'แคว่ก! ช้อนกระดาษขาด!', tone: 'bad', seq: g.feedbackSeq };
              if (g.scoopsLeft > 0) {
                g.paperIntegrity = 100;
              } else {
                g.finished = true;
                window.setTimeout(() => {
                  propsRef.current.onStageFinish({
                    score: Math.floor(g.score),
                    maxCombo: g.maxCombo,
                    hits: g.hits,
                    misses: g.misses,
                  });
                }, 420);
              }
            }
          }
        } else if (stId === 'sack-race') {
          g.sackElapsed += dt;
          g.playerHop = Math.max(0, g.playerHop - dt * 4.2);
          g.stumbleTimer = Math.max(0, g.stumbleTimer - dt);
          while (g.nextBeatTime < g.sackElapsed + 2.4) {
            g.sackNotes.push({
              id: g.nextNoteId++,
              side: g.nextBeatSide,
              targetTime: g.nextBeatTime,
              hit: false,
              missed: false,
            });
            g.nextBeatSide = g.nextBeatSide === 'left' ? 'right' : 'left';
            g.nextBeatTime += 0.64;
          }
          for (const n of g.sackNotes) {
            if (!n.hit && !n.missed && g.sackElapsed - n.targetTime > 0.3) {
              n.missed = true;
              g.combo = 0;
              g.misses += 1;
            }
          }
          g.sackNotes = g.sackNotes.filter((n) => g.sackElapsed - n.targetTime < 0.8);
          g.rival1Progress = Math.min(98, g.rival1Progress + dt * 2.55);
          g.rival2Progress = Math.min(96, g.rival2Progress + dt * 2.25);

          const progList = [g.rival1Progress, g.playerProgress, g.rival2Progress];
          world.sackRacers.forEach((r, idx) => {
            const prog = progList[idx];
            const hop =
              idx === 1 ? Math.sin(g.playerHop * Math.PI) * 0.55 : Math.abs(Math.sin(elapsed * 5 + idx)) * 0.32;
            r.group.position.z = r.baseZ - (prog / 100) * 12.5;
            r.group.position.y = hop;
          });
        } else if (stId === 'haunted-house') {
          g.wardBeamTimer = Math.max(0, g.wardBeamTimer - dt);
          const beamTargetX = g.wardDir === 'left' ? -2.65 : g.wardDir === 'right' ? 2.65 : 0;
          world.wardSpotLight.target.position.x = THREE.MathUtils.damp(
            world.wardSpotLight.target.position.x,
            beamTargetX,
            14,
            dt
          );
          world.wardSpotLight.intensity = g.wardBeamTimer > 0 ? 52 : 16;

          if (!g.ghostActive) {
            world.ghostGroup.visible = false;
            world.ghostLight.intensity = 0;
            g.ghostCooldown -= dt;
            if (g.ghostCooldown <= 0) {
              const dirs: ('left' | 'center' | 'right')[] = ['left', 'center', 'right'];
              const variants: ('dancer' | 'krasue' | 'tall')[] = ['dancer', 'krasue', 'tall'];
              const variantNames: Record<'dancer' | 'krasue' | 'tall', string> = {
                dancer: 'ผีนางรำโบราณ',
                krasue: 'กระสือเรืองแสง',
                tall: 'ผีเปรตเรือนเก่า',
              };
              g.ghostDir = dirs[Math.floor(Math.random() * 3)];
              g.ghostVariant = variants[Math.floor(Math.random() * 3)];
              g.ghostName = variantNames[g.ghostVariant];
              world.ghostVariants.dancer.visible = g.ghostVariant === 'dancer';
              world.ghostVariants.krasue.visible = g.ghostVariant === 'krasue';
              world.ghostVariants.tall.visible = g.ghostVariant === 'tall';
              g.ghostMaxTime = Math.max(1.15, 1.85 - (38 - g.timeLeft) * 0.015);
              g.ghostTimer = g.ghostMaxTime;
              g.ghostActive = true;
              soundEngine.playWoodCreak();
            }
          } else {
            world.ghostGroup.visible = true;
            const gx = g.ghostDir === 'left' ? -2.65 : g.ghostDir === 'right' ? 2.65 : 0;
            const lungeZ = 1.65 - (g.ghostTimer / g.ghostMaxTime) * 1.15;
            world.ghostGroup.position.set(gx, 4.15 + Math.sin(elapsed * 6.5) * 0.16, lungeZ);
            world.ghostGroup.rotation.z = Math.sin(elapsed * 4.5) * 0.08;
            world.ghostLight.position.set(gx, 4.6, lungeZ + 0.5);
            world.ghostLight.color.setHex(g.ghostVariant === 'krasue' ? 0xf43f5e : 0x10b981);
            world.ghostLight.intensity = 12 + Math.sin(elapsed * 18) * 3.5;
            g.ghostTimer -= dt;
            if (g.ghostTimer <= 0) {
              g.ghostActive = false;
              g.ghostCooldown = 0.9;
              g.combo = 0;
              g.misses += 1;
              g.calmness = Math.max(0, g.calmness - 1);
              soundEngine.playGhostSpook();
              g.feedbackSeq += 1;
              g.lastFeedback = { text: 'แฮ่!! ส่องตะเกียงไม่ทัน!', tone: 'bad', seq: g.feedbackSeq };
              if (g.calmness <= 0) {
                g.finished = true;
                soundEngine.speak('ตกใจกลัวซะแล้ว ลองตั้งสติใหม่รอบหน้านะจ๊ะ!');
                window.setTimeout(() => {
                  propsRef.current.onStageFinish({
                    score: Math.floor(g.score),
                    maxCombo: g.maxCombo,
                    hits: g.hits,
                    misses: g.misses,
                  });
                }, 420);
              }
            }
          }
        } else if (stId === 'ferris-wheel') {
          g.shutterFlash = Math.max(0, g.shutterFlash - dt * 4);
          g.score += dt * 8;
        }

        if (g.timeLeft <= 0 && !g.finished) {
          g.finished = true;
          propsRef.current.onStageFinish({
            score: Math.floor(g.score),
            maxCombo: g.maxCombo,
            hits: g.hits,
            misses: g.misses,
            snapshots: stId === 'ferris-wheel' ? g.snapshots : undefined,
            ferrisLandmarksCaptured: stId === 'ferris-wheel' ? g.ferrisCapturedIds.size : undefined,
          });
        }
      }

      // 4. Throttle React HUD updates (~15Hz)
      hudBroadcastTimer += dt;
      if (curScreen === 'PLAYING' && hudBroadcastTimer >= 0.065) {
        hudBroadcastTimer = 0;
        let extraLabel = '';
        let promptText = '';
        let meterValue: number | undefined;
        let meterLabel: string | undefined;
        let ferrisLandmarkReady: string | null = null;

        if (stId === 'cork-gun') {
          extraLabel = `กระสุนจุกไม้ก๊อก: ${g.ammo} นัด`;
          promptText = 'ขยับเมาส์ / ลูกศรเล็งปืนเอง แล้วคลิกหรือกด Spacebar เพื่อยิง';
        } else if (stId === 'balloon-dart') {
          extraLabel = `ลูกดอกคงเหลือ: ${g.darts} ดอก`;
          promptText = 'ขยับเมาส์ / ลูกศรเล็งลูกโป่งเอง แล้วปาตรงโซนสีทองเพื่อรับโบนัส';
          meterValue = g.meterPos;
          meterLabel = 'เข็มพลังโบนัสปาลูกดอก';
        } else if (stId === 'egg-scoop') {
          extraLabel = `ช้อนกระดาษ: ${g.scoopsLeft} อัน`;
          promptText = 'เลื่อนเมาส์วางช้อนใต้ไข่ กดค้างเพื่อตัก แล้วปล่อยก่อนกระดาษขาด';
          meterValue = g.paperIntegrity / 100;
          meterLabel = `ความทนทานช้อนกระดาษ ${Math.ceil(g.paperIntegrity)}%`;
        } else if (stId === 'sack-race') {
          extraLabel = `ระยะทาง: ${Math.floor(g.playerProgress)}%`;
          promptText = 'กด ← ซ้าย / ขวา → สลับกันเมื่อลูกแก้วบีทเข้ากลางวง';
        } else if (stId === 'haunted-house') {
          extraLabel = `ความกล้า: ${'♥'.repeat(g.calmness)}${'♡'.repeat(Math.max(0, 4 - g.calmness))}`;
          promptText = g.ghostActive
            ? `พบ ${g.ghostName} ที่${g.ghostDir === 'left' ? 'หน้าต่างซ้าย ←' : g.ghostDir === 'right' ? 'หน้าต่างขวา →' : 'ประตูเรือนไทย ↑'}! รีบส่องตะเกียง!`
            : 'เฝ้าระวังระเบียงเรือนไทย... จับตาดูหน้าต่างซ้าย-ขวา และบานประตูกลาง';
        } else if (stId === 'ferris-wheel') {
          extraLabel = `ถ่ายแล้ว ${g.snapshots.length} ภาพ · มุมเด่น ${g.ferrisCapturedIds.size}/7`;
          camera.getWorldDirection(_camDir);
          let detectedName: string | null = null;
          let bestDot = 0.86;
          for (const lm of world.ferrisLandmarks) {
            _toLm.subVectors(lm.pos, camera.position).normalize();
            const dot = _camDir.dot(_toLm);
            if (dot >= bestDot) {
              bestDot = dot;
              detectedName = g.ferrisCapturedIds.has(lm.id) ? `${lm.name} (เก็บแล้ว)` : lm.name;
            }
          }
          ferrisLandmarkReady = detectedName;
          promptText = ferrisLandmarkReady
            ? `เล็งตรง: ${ferrisLandmarkReady} — คลิกหรือกด Spacebar ถ่ายภาพได้เลย!`
            : 'ลากเมาส์หรือกดลูกศร/WASD หมุนมุมกล้องอิสระ 360° แล้วคลิกหรือกด Spacebar ถ่ายตรงไหนก็ได้!';
        }

        propsRef.current.onHudUpdate({
          score: Math.floor(g.score),
          combo: g.combo,
          timeLeft: Math.ceil(g.timeLeft),
          extraLabel,
          promptText,
          feedbackText: g.lastFeedback,
          meterValue,
          meterLabel,
          sackNotes:
            stId === 'sack-race'
              ? g.sackNotes
                  .filter((n) => !n.hit && !n.missed)
                  .map((n) => ({ id: n.id, side: n.side, offset: n.targetTime - g.sackElapsed }))
              : undefined,
          ferrisLandmarkReady,
        });
      }

      if (composer) composer.render();
      else renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      composer?.dispose();
      world.dispose();
      textures.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [controlsRef]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 h-screen w-screen overflow-hidden bg-[#070A14] select-none"
      aria-label="ฉากงานวัดและเรือนไทย 3 มิติ"
    />
  );
};
