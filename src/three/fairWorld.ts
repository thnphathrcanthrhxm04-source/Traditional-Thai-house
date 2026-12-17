import * as THREE from 'three';
import { StageId } from '../types/game';
import { FairTextureSet } from './proceduralTextures';

export interface CameraPreset {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

export interface CorkTarget3D {
  mesh: THREE.Group;
  lane: 0 | 1;
  localX: number;
  vx: number;
  kind: 'bottle' | 'doll' | 'goldenDoll';
  hit: boolean;
  fallVel: number;
  fallRot: number;
}

export interface Balloon3D {
  mesh: THREE.Group;
  baseX: number;
  baseY: number;
  vx: number;
  phase: number;
  isGolden: boolean;
  popped: boolean;
  color: string;
}

export interface Egg3D {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  speed: number;
  kind: 'normal' | 'thai' | 'golden';
}

export interface BoothEntrance {
  stageId: StageId;
  entranceWorldPos: THREE.Vector3;
  playRadius: number;
  beaconRing: THREE.Mesh;
}

export interface ObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

export interface FerrisLandmark3D {
  id: string;
  name: string;
  pos: THREE.Vector3;
}

export interface QuestLantern3D {
  id: string;
  label: string;
  group: THREE.Group;
  pos: THREE.Vector3;
}

export interface VendorStall3D {
  id: string;
  stallName: string;
  vendorName: string;
  greetingLine: string;
  talkLine: string;
  pitch: number;
  rate: number;
  frontPos: THREE.Vector3;
  beaconRing: THREE.Mesh;
  merchantLeftArm: THREE.Group;
  merchantRightArm: THREE.Group;
  merchantHead: THREE.Group;
  phase: number;
}

export interface FireworkBurst3D {
  points: THREE.Points;
  velocities: Float32Array;
  origin: THREE.Vector3;
  cycle: number;
  period: number;
}

export interface FairWorld {
  root: THREE.Group;
  groundWalkTarget: THREE.Mesh;
  clickableBooths: THREE.Object3D[];
  clickableVendors: THREE.Object3D[];
  booths: BoothEntrance[];
  vendors: VendorStall3D[];
  obstacles: ObstacleCircle[];
  cameraPresets: Record<'OVERVIEW' | StageId, CameraPreset>;
  // Player 3D Explorer Avatar
  playerRig: {
    group: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    headGroup: THREE.Group;
    haloRing: THREE.Mesh;
  };
  walkTargetRing: THREE.Mesh;
  questLanterns: QuestLantern3D[];
  chediShrinePos: THREE.Vector3;
  chediShrineRing: THREE.Mesh;
  // Dynamic animated props
  skyLanterns: { mesh: THREE.Group; basePos: THREE.Vector3; speed: number; phase: number }[];
  krathongs: { mesh: THREE.Group; basePos: THREE.Vector3; phase: number }[];
  fireworks: FireworkBurst3D[];
  ferrisWheelRotor: THREE.Group;
  ferrisGondolas: THREE.Group[];
  heroGondolaSeat: THREE.Object3D;
  ferrisLandmarks: FerrisLandmark3D[];
  // Stage 1: Cork gun
  corkGroup: THREE.Group;
  corkGunMesh: THREE.Group;
  corkSightRing: THREE.Mesh;
  corkAimPlane: THREE.Mesh;
  corkMuzzleFlash: THREE.PointLight;
  corkTargets: CorkTarget3D[];
  corkTargetContainer: THREE.Group;
  // Stage 2: Balloon dart
  balloonGroup: THREE.Group;
  balloons: Balloon3D[];
  balloonContainer: THREE.Group;
  dartReticle: THREE.Mesh;
  balloonAimPlane: THREE.Mesh;
  flyingDart: THREE.Group;
  // Stage 3: Egg scoop
  eggGroup: THREE.Group;
  eggContainer: THREE.Group;
  eggs: Egg3D[];
  waterMesh: THREE.Mesh;
  paperScoop: THREE.Group;
  paperScoopFilm: THREE.Mesh;
  // Stage 4: Sack race
  sackGroup: THREE.Group;
  sackRacers: { group: THREE.Group; baseZ: number }[];
  // Stage 5: Spooky Haunted Thai House
  hauntedGroup: THREE.Group;
  ghostGroup: THREE.Group;
  ghostVariants: {
    dancer: THREE.Group;
    krasue: THREE.Group;
    tall: THREE.Group;
  };
  ghostLight: THREE.PointLight;
  hauntedMists: THREE.Mesh[];
  hauntedTorches: THREE.PointLight[];
  wardLantern: THREE.Group;
  wardSpotLight: THREE.SpotLight;
  // Lively Crowd & Ramwong
  villagers: {
    group: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    mode: 'walk' | 'cheer' | 'dance';
    centerX: number;
    centerZ: number;
    radius: number;
    speed: number;
    phase: number;
    cheerTimer: number;
  }[];
  ramwongDancers: THREE.Group;
  // Helpers
  dispose: () => void;
}

export function buildFairWorld(
  textures: FairTextureSet,
  isSoftwareGl: boolean
): FairWorld {
  const root = new THREE.Group();
  const clickableBooths: THREE.Object3D[] = [];
  const clickableVendors: THREE.Object3D[] = [];
  const booths: BoothEntrance[] = [];
  const vendors: VendorStall3D[] = [];
  const obstacles: ObstacleCircle[] = [];
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared PBR Materials
  const teakMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.teakAlbedo,
      bumpMap: textures.teakBump,
      bumpScale: 0.04,
      roughness: 0.68,
      metalness: 0.05,
    })
  );
  const darkTeakMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      map: textures.teakAlbedo,
      bumpMap: textures.teakBump,
      bumpScale: 0.05,
      roughness: 0.8,
      metalness: 0.04,
    })
  );
  const charredTeakMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e1410,
      map: textures.teakAlbedo,
      bumpMap: textures.teakBump,
      bumpScale: 0.06,
      roughness: 0.9,
      metalness: 0.03,
    })
  );
  const roofTileMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.roofTileAlbedo,
      roughness: 0.72,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })
  );
  const emeraldRoofMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x065f46,
      map: textures.roofTileAlbedo,
      roughness: 0.45,
      metalness: 0.14,
      side: THREE.DoubleSide,
    })
  );
  const darkMossRoofMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1b241d,
      map: textures.roofTileAlbedo,
      roughness: 0.88,
      metalness: 0.03,
      side: THREE.DoubleSide,
    })
  );
  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf5c451,
      map: textures.goldPattern,
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
    })
  );
  const tarnishedGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8a6d3b,
      metalness: 0.65,
      roughness: 0.52,
    })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd99b26,
      metalness: 0.85,
      roughness: 0.26,
    })
  );
  const crimsonClothMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.82,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const creamClothMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xede0c8,
      roughness: 0.84,
      side: THREE.DoubleSide,
    })
  );
  const warmBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe8a3,
      emissive: 0xffb703,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    })
  );
  const softPaperLampMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d6,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.7,
    })
  );
  const emeraldScaleMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f766e,
      roughness: 0.3,
      metalness: 0.35,
      clearcoat: 0.5,
    })
  );
  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x78716c,
      roughness: 0.88,
      metalness: 0.08,
    })
  );

  // =========================================================
  // 0. NIGHT SKY STARFIELD, LUMINOUS MOON & FESTIVAL FIREWORKS
  // =========================================================
  const starCount = 560;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.16 + Math.random() * 0.82);
    const r = 98 + Math.random() * 28;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.55,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true,
    })
  );
  root.add(new THREE.Points(starGeo, starMat));

  const moonDisc = new THREE.Mesh(
    track(new THREE.SphereGeometry(4.8, 24, 24)),
    track(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }))
  );
  moonDisc.position.set(-32, 46, -80);
  root.add(moonDisc);

  // Animated 3D Festival Fireworks in Northern Sky
  const fireworks: FireworkBurst3D[] = [];
  const fwOrigins = [
    new THREE.Vector3(-18, 34, -48),
    new THREE.Vector3(14, 38, -52),
    new THREE.Vector3(0, 42, -58),
  ];
  const fwColors = [0xfbbf24, 0xf472b6, 0x34d399];
  fwOrigins.forEach((origin, fi) => {
    const count = 84;
    const posArr = new Float32Array(count * 3);
    const velArr = new Float32Array(count * 3);
    for (let p = 0; p < count; p++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const spd = 4.2 + Math.random() * 4.5;
      velArr[p * 3] = spd * Math.sin(phi) * Math.cos(theta);
      velArr[p * 3 + 1] = spd * Math.cos(phi);
      velArr[p * 3 + 2] = spd * Math.sin(phi) * Math.sin(theta);
    }
    const fwGeo = track(new THREE.BufferGeometry());
    fwGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const fwMat = track(
      new THREE.PointsMaterial({
        color: fwColors[fi],
        size: 0.65,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    const pts = new THREE.Points(fwGeo, fwMat);
    pts.position.copy(origin);
    root.add(pts);
    fireworks.push({
      points: pts,
      velocities: velArr,
      origin,
      cycle: fi * 1.4,
      period: 4.4,
    });
  });

  // =========================================================
  // 1. EXPANSIVE GROUND PLAIN, STONE WALKWAYS & TEMPLE PERIMETER
  // =========================================================
  const groundGeo = track(new THREE.CircleGeometry(155, 64));
  const groundMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.groundAlbedo,
      bumpMap: textures.groundBump,
      bumpScale: 0.06,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  const groundWalkTarget = ground;

  // Grand Stone Central Plaza & Thai Compass Lotus Inlay
  const plazaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b312a,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const plazaDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(9.6, 10.0, 0.08, 40)), plazaMat);
  plazaDisc.position.set(0, 0.02, 2);
  plazaDisc.receiveShadow = true;
  root.add(plazaDisc);

  const lotusRing = new THREE.Mesh(track(new THREE.RingGeometry(2.8, 3.4, 32)), tarnishedGoldMat);
  lotusRing.rotation.x = -Math.PI / 2;
  lotusRing.position.set(0, 0.065, 2);
  const lotusInner = new THREE.Mesh(track(new THREE.CircleGeometry(1.4, 16)), crimsonClothMat);
  lotusInner.rotation.x = -Math.PI / 2;
  lotusInner.position.set(0, 0.068, 2);
  root.add(lotusRing, lotusInner);

  const pathMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x463a31,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const addWalkPath = (x1: number, z1: number, x2: number, z2: number, width = 2.6) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const strip = new THREE.Mesh(track(new THREE.PlaneGeometry(width, len)), pathMat);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = -Math.atan2(dx, dz);
    strip.position.set((x1 + x2) / 2, 0.032, (z1 + z2) / 2);
    strip.receiveShadow = true;
    root.add(strip);
  };
  addWalkPath(0, 2, 0, 31, 3.8); // Grand South Avenue
  addWalkPath(0, 2, 0, -24, 3.6); // Grand North Temple Avenue
  addWalkPath(0, 2, -13, 10, 2.4); // Cork Gun
  addWalkPath(0, 2, -4.5, 14, 2.4); // Balloon Dart
  addWalkPath(0, 2, 7.5, 13.5, 2.4); // Egg Scoop
  addWalkPath(0, 2, 16, 8, 2.4); // Sack Race
  addWalkPath(0, 2, -18, -8, 2.6); // Haunted Mansion
  addWalkPath(0, 2, 19, -13, 2.8); // Giant Ferris Wheel

  // Ornate Temple Perimeter Balustrades (กำแพงแก้ววัด)
  const wallMat = track(new THREE.MeshStandardMaterial({ color: 0xded4c3, roughness: 0.86 }));
  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(96, 2.8, 1.0)), wallMat);
  backWall.position.set(0, 1.4, -46);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Avenue of 6 Golden Swan Lantern Pillars (เสาหงส์ทองคำริมทางเดินวัด)
  [-3.2, 3.2].forEach((ax) => {
    [-8, -14, -20].forEach((az) => {
      const pBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.34, 0.8, 8)), wallMat);
      pBase.position.set(ax, 0.4, az);
      const pShaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.14, 4.4, 10)), goldMat);
      pShaft.position.set(ax, 2.9, az);
      const swan = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.55, 8)), goldMat);
      swan.position.set(ax, 5.2, az);
      const hangingLamp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.08, 0.28, 8)), softPaperLampMat);
      hangingLamp.position.set(ax > 0 ? ax - 0.32 : ax + 0.32, 4.75, az);
      root.add(pBase, pShaft, swan, hangingLamp);
    });
  });

  // =========================================================
  // 1B. GRAND 3-ARCH TEMPLE ENTRANCE GATE & GUARDIAN STATUES (ซุ้มประตูโขง 3 ยอด)
  // =========================================================
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, 29.5);

  // 4 Grand Pillars forming 3 Archways
  [-6.2, -2.5, 2.5, 6.2].forEach((px, idx) => {
    const h = idx === 1 || idx === 2 ? 6.4 : 4.8;
    const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, h, 1.15)), wallMat);
    pillar.position.set(px, h / 2, 0);
    const pGoldCap = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 0.4, 1.32)), goldMat);
    pGoldCap.position.set(px, h + 0.1, 0);
    archGroup.add(pillar, pGoldCap);
    obstacles.push({ x: px, z: 29.5, radius: 1.0 });
  });

  // Central Towering Arch & 2 Side Arches
  const cBeam = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.95, 1.3)), crimsonClothMat);
  cBeam.position.set(0, 6.4, 0);
  const cRoofL = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.22, 2.4)), roofTileMat);
  cRoofL.position.set(-1.7, 7.8, 0);
  cRoofL.rotation.z = 0.54;
  const cRoofR = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.22, 2.4)), roofTileMat);
  cRoofR.position.set(1.7, 7.8, 0);
  cRoofR.rotation.z = -0.54;
  const cSpire = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 2.6, 8)), goldMat);
  cSpire.position.set(0, 9.7, 0);
  archGroup.add(cBeam, cRoofL, cRoofR, cSpire);

  [-4.35, 4.35].forEach((sx) => {
    const sBeam = new THREE.Mesh(track(new THREE.BoxGeometry(3.5, 0.65, 1.0)), emeraldRoofMat);
    sBeam.position.set(sx, 4.8, 0);
    const sRoof = new THREE.Mesh(track(new THREE.ConeGeometry(1.6, 1.8, 4)), goldMat);
    sRoof.rotation.y = Math.PI / 4;
    sRoof.position.set(sx, 6.0, 0);
    archGroup.add(sBeam, sRoof);
  });

  for (let b = 0; b < 13; b++) {
    const bx = -5.8 + (b / 12) * 11.6;
    const ab = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 8, 8)), warmBulbMat);
    ab.position.set(bx, b >= 3 && b <= 9 ? 5.95 : 4.45, 0.72);
    archGroup.add(ab);
  }

  // Twin Ceremonial Yaksha Guardian Statues (ทวารบาลเฝ้าประตู)
  [-3.5, 3.5].forEach((gx, gi) => {
    const gBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.8, 1.2)), wallMat);
    gBase.position.set(gx, 0.4, 1.2);
    const gBody = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.32, 0.42, 1.7, 10)),
      gi === 0 ? emeraldScaleMat : crimsonClothMat
    );
    gBody.position.set(gx, 1.65, 1.2);
    const gHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 12, 12)), goldMat);
    gHead.position.set(gx, 2.7, 1.2);
    const gCrown = new THREE.Mesh(track(new THREE.ConeGeometry(0.22, 0.75, 8)), goldMat);
    gCrown.position.set(gx, 3.25, 1.2);
    archGroup.add(gBase, gBody, gHead, gCrown);
  });

  const archLight = new THREE.PointLight(0xffb74d, 13, 18, 1.5);
  archLight.position.set(0, 5.5, 1.0);
  archGroup.add(archLight);
  root.add(archGroup);

  // Instanced Tropical Trees + Tall Sugar Palms around Outer Fairground Perimeter
  const trunkGeo = track(new THREE.CylinderGeometry(0.28, 0.45, 5.2, 8));
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.92 }));
  const foliageGeo = track(new THREE.DodecahedronGeometry(2.6, 1));
  const foliageMat = track(new THREE.MeshStandardMaterial({ color: 0x163824, roughness: 0.88 }));
  const treeCount = 56;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const dist = 45 + (i % 4) * 6.5;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    const s = 0.9 + (i % 5) * 0.16;

    dummy.position.set(tx, 2.6 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 5.6 * s, tz);
    dummy.scale.set(s * 1.3, s * 0.95, s * 1.3);
    dummy.updateMatrix();
    foliageInst.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.36 + (i % 3) * 0.02, 0.42, 0.14 + (i % 4) * 0.02);
    foliageInst.setColorAt(i, tint);
  }
  trunkInst.computeBoundingSphere();
  foliageInst.computeBoundingSphere();
  root.add(trunkInst, foliageInst);

  // =========================================================
  // 2. MONUMENTAL GOLDEN CHEDI, NAGA STAIRS, GRAND UBOSOT & BELL TOWER
  // =========================================================
  const chediGroup = new THREE.Group();
  chediGroup.position.set(0, 0, -30);

  // 3-Tiered White & Gold Octagonal Terrace (ฐานทักษิณ 3 ชั้น)
  const tier1 = new THREE.Mesh(track(new THREE.CylinderGeometry(8.5, 9.2, 1.5, 8)), wallMat);
  tier1.position.y = 0.75;
  const tier1Trim = new THREE.Mesh(track(new THREE.TorusGeometry(8.55, 0.12, 8, 8)), goldMat);
  tier1Trim.rotation.x = Math.PI / 2;
  tier1Trim.position.y = 1.5;

  const tier2 = new THREE.Mesh(track(new THREE.CylinderGeometry(6.6, 7.2, 1.5, 8)), wallMat);
  tier2.position.y = 2.25;
  const tier2Trim = new THREE.Mesh(track(new THREE.TorusGeometry(6.65, 0.1, 8, 8)), goldMat);
  tier2Trim.rotation.x = Math.PI / 2;
  tier2Trim.position.y = 3.0;

  const tier3 = new THREE.Mesh(track(new THREE.CylinderGeometry(5.0, 5.5, 1.5, 8)), wallMat);
  tier3.position.y = 3.75;

  // Towering Golden Chedi Bell & Multi-Ring Spire (~23m total height)
  const bellPts = [
    new THREE.Vector2(4.2, 0),
    new THREE.Vector2(3.9, 1.6),
    new THREE.Vector2(3.2, 3.8),
    new THREE.Vector2(1.85, 5.8),
    new THREE.Vector2(1.15, 7.2),
    new THREE.Vector2(0.75, 10.2),
    new THREE.Vector2(0.28, 13.8),
    new THREE.Vector2(0.04, 17.5),
  ];
  const chediBell = new THREE.Mesh(track(new THREE.LatheGeometry(bellPts, 32)), goldMat);
  chediBell.position.y = 4.5;
  chediBell.castShadow = !isSoftwareGl;

  // 8 Golden Satellite Stupas + 4 Ceremonial 5-Tiered Gold Umbrellas (ฉัตรทอง)
  const satGeo = track(new THREE.ConeGeometry(0.75, 2.8, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = Math.cos(a) * 7.2;
    const sz = Math.sin(a) * 7.2;
    const sBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 1.1, 1.3)), wallMat);
    sBase.position.set(sx, 2.0, sz);
    const sSpire = new THREE.Mesh(satGeo, goldMat);
    sSpire.position.set(sx, 3.95, sz);
    chediGroup.add(sBase, sSpire);
  }
  [
    [-6.0, -6.0],
    [6.0, -6.0],
    [-6.0, 6.0],
    [6.0, 6.0],
  ].forEach(([ux, uz]) => {
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8)), goldMat);
    pole.position.set(ux, 3.6, uz);
    chediGroup.add(pole);
    for (let uTier = 0; uTier < 5; uTier++) {
      const tierDisc = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.65 - uTier * 0.1, 0.25, 10)),
        goldMat
      );
      tierDisc.position.set(ux, 4.1 + uTier * 0.36, uz);
      chediGroup.add(tierDisc);
    }
  });

  // Twin Sculpted Naga Staircase (บันไดพญานาคคู่หน้าเจดีย์)
  [-1.6, 1.6].forEach((nx) => {
    const nagaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(nx, 0.4, 10.6),
      new THREE.Vector3(nx, 1.6, 8.8),
      new THREE.Vector3(nx, 3.2, 6.8),
      new THREE.Vector3(nx, 4.5, 5.2),
    ]);
    const nagaBody = new THREE.Mesh(track(new THREE.TubeGeometry(nagaCurve, 20, 0.28, 10, false)), emeraldScaleMat);
    const nagaHead = new THREE.Mesh(track(new THREE.ConeGeometry(0.55, 1.25, 7)), goldMat);
    nagaHead.position.set(nx, 1.15, 10.8);
    nagaHead.rotation.x = 0.25;
    chediGroup.add(nagaBody, nagaHead);
  });

  const chediLight = new THREE.PointLight(0xffbe3d, 28, 34, 1.5);
  chediLight.position.set(0, 12.5, 7.5);
  chediGroup.add(tier1, tier1Trim, tier2, tier2Trim, tier3, chediBell, chediLight);
  root.add(chediGroup);
  obstacles.push({ x: 0, z: -30, radius: 9.8 });

  // Grand Royal Thai Ubosot (พระอุโบสถใหญ่ 3 ชั้นซ้อน)
  const ubosot = new THREE.Group();
  ubosot.position.set(-16.5, 0, -35);
  ubosot.rotation.y = 0.32;
  const uBase = new THREE.Mesh(track(new THREE.BoxGeometry(12.2, 1.4, 16.5)), wallMat);
  uBase.position.y = 0.7;
  const uWalls = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 4.2, 13.6)), wallMat);
  uWalls.position.y = 3.5;
  const uDoor = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 3.3, 0.3)), goldMat);
  uDoor.position.set(0, 3.1, 6.82);

  // Colonnade of 8 Tall Temple Pillars
  const uColGeo = track(new THREE.CylinderGeometry(0.24, 0.28, 4.8, 10));
  [-5.2, 5.2].forEach((cx) => {
    [-5.8, -2.0, 2.0, 5.8].forEach((cz) => {
      const col = new THREE.Mesh(uColGeo, wallMat);
      col.position.set(cx, 3.8, cz);
      const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.4, 0.65, 8)), goldMat);
      cap.position.set(cx, 6.35, cz);
      ubosot.add(col, cap);
    });
  });

  // 3-Tiered Overlapping Royal Thai Roof + Chofa
  [
    { y: 6.8, w: 7.4, len: 16.0, mat: emeraldRoofMat },
    { y: 8.1, w: 5.8, len: 13.8, mat: roofTileMat },
    { y: 9.2, w: 4.2, len: 11.4, mat: emeraldRoofMat },
  ].forEach((tier) => {
    const rL = new THREE.Mesh(track(new THREE.BoxGeometry(tier.w, 0.22, tier.len)), tier.mat);
    rL.position.set(-tier.w * 0.38, tier.y, 0);
    rL.rotation.z = 0.62;
    const rR = new THREE.Mesh(track(new THREE.BoxGeometry(tier.w, 0.22, tier.len)), tier.mat);
    rR.position.set(tier.w * 0.38, tier.y, 0);
    rR.rotation.z = -0.62;
    ubosot.add(rL, rR);
  });
  const uChofaF = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 1.9, 8)), goldMat);
  uChofaF.position.set(0, 11.2, 5.7);
  uChofaF.rotation.x = 0.22;
  const uChofaB = uChofaF.clone();
  uChofaB.position.set(0, 11.2, -5.7);
  uChofaB.rotation.x = -0.22;
  const uLight = new THREE.PointLight(0xffb74d, 15, 20, 1.5);
  uLight.position.set(0, 4.5, 8.2);
  ubosot.add(uBase, uWalls, uDoor, uChofaF, uChofaB, uLight);
  root.add(ubosot);
  obstacles.push({ x: -16.5, z: -35, radius: 9.0 });

  // Monumental Temple Bell Tower (หอระฆังทอง)
  const bellTower = new THREE.Group();
  bellTower.position.set(13.5, 0, -33);
  const btBase = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 4.2, 4.0)), wallMat);
  btBase.position.y = 2.1;
  [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ].forEach(([bx, bz]) => {
    const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.18, 4.4, 8)), wallMat);
    col.position.set(bx, 6.4, bz);
    bellTower.add(col);
  });
  const bellMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.35, 0.65, 1.2, 16)), goldMat);
  bellMesh.position.y = 6.3;
  const btRoof = new THREE.Mesh(track(new THREE.ConeGeometry(3.1, 3.6, 4)), emeraldRoofMat);
  btRoof.rotation.y = Math.PI / 4;
  btRoof.position.y = 10.2;
  const btSpire = new THREE.Mesh(track(new THREE.ConeGeometry(0.28, 2.2, 8)), goldMat);
  btSpire.position.y = 12.8;
  const btLight = new THREE.PointLight(0xffb74d, 10, 14, 1.6);
  btLight.position.set(0, 6.8, 0);
  bellTower.add(btBase, bellMesh, btRoof, btSpire, btLight);
  root.add(bellTower);
  obstacles.push({ x: 13.5, z: -33, radius: 3.4 });

  // =========================================================
  // 2B. GRAND LOTUS POND, THAI WATERFRONT SALA & KRATHONGS
  // =========================================================
  const pondGroup = new THREE.Group();
  pondGroup.position.set(9.5, 0, -14.5);

  const pondStoneRim = new THREE.Mesh(track(new THREE.TorusGeometry(6.0, 0.38, 10, 40)), plazaMat);
  pondStoneRim.rotation.x = Math.PI / 2;
  pondStoneRim.position.y = 0.08;

  const pondWater = new THREE.Mesh(
    track(new THREE.CircleGeometry(5.85, 40)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b3948,
        roughness: 0.22,
        metalness: 0.1,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
        normalMap: textures.waterNormal,
        normalScale: new THREE.Vector2(0.25, 0.25),
      })
    )
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.y = 0.04;
  pondGroup.add(pondStoneRim, pondWater);

  // Traditional Waterfront Thai Pavilion (ศาลาท่าน้ำทรงไทยริมสระบัว)
  const sala = new THREE.Group();
  sala.position.set(-4.2, 0, -2.5);
  sala.rotation.y = 0.72;
  const salaDeck = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.22, 3.4)), teakMat);
  salaDeck.position.y = 1.2;
  [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ].forEach(([sx, sz]) => {
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 8)), darkTeakMat);
    post.position.set(sx, 1.9, sz);
    sala.add(post);
  });
  const salaRoof = new THREE.Mesh(track(new THREE.ConeGeometry(2.8, 1.9, 4)), roofTileMat);
  salaRoof.rotation.y = Math.PI / 4;
  salaRoof.position.y = 4.6;
  const salaChofa = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.85, 8)), goldMat);
  salaChofa.position.y = 5.85;
  const salaLantern = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 10, 10)), softPaperLampMat);
  salaLantern.position.y = 3.25;
  sala.add(salaDeck, salaRoof, salaChofa, salaLantern);
  pondGroup.add(sala);

  const krathongs: FairWorld['krathongs'] = [];
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 }));
  const pinkLotusMat = track(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 }));
  for (let i = 0; i < 18; i++) {
    const kGroup = new THREE.Group();
    const ang = (i / 18) * Math.PI * 2 + 0.3;
    const rad = 1.6 + (i % 4) * 1.05;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;
    const leaf = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 12)), leafMat);
    const flower = new THREE.Mesh(track(new THREE.ConeGeometry(0.11, 0.16, 7)), pinkLotusMat);
    flower.rotation.x = Math.PI;
    flower.position.y = 0.08;
    const candle = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 8, 8)), warmBulbMat);
    candle.position.y = 0.15;
    kGroup.add(leaf, flower, candle);
    const basePos = new THREE.Vector3(bx, 0.06, bz);
    kGroup.position.copy(basePos);
    pondGroup.add(kGroup);
    krathongs.push({ mesh: kGroup, basePos, phase: i * 0.8 });
  }

  for (let b = -5; b <= 5; b++) {
    const plank = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.1, 0.6)), teakMat);
    const yArch = 0.22 + (1 - (b * b) / 30) * 0.65;
    plank.position.set(0, yArch, b * 0.66);
    plank.rotation.x = -b * 0.055;
    pondGroup.add(plank);
  }
  [
    [-0.86, -3.1],
    [0.86, -3.1],
    [-0.86, 3.1],
    [0.86, 3.1],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.07, 1.45, 8)), darkTeakMat);
    post.position.set(px, 0.9, pz);
    const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 8, 8)), softPaperLampMat);
    cap.position.set(px, 1.66, pz);
    pondGroup.add(post, cap);
  });
  const pondLight = new THREE.PointLight(0xffcb6b, 10, 15, 1.6);
  pondLight.position.set(0, 2.8, 0);
  pondGroup.add(pondLight);
  root.add(pondGroup);
  obstacles.push({ x: 9.5, z: -14.5, radius: 6.1 });

  // =========================================================
  // 3. SPOOKY FULL-HOUSE 3D HAUNTED THAI MANSION
  // =========================================================
  const hauntedGroup = new THREE.Group();
  hauntedGroup.position.set(-21, 0, -11);
  hauntedGroup.rotation.y = 0.62;
  hauntedGroup.userData.stageId = 'haunted-house';

  const stiltGeo = track(new THREE.CylinderGeometry(0.22, 0.26, 2.6, 12));
  const plinthGeo = track(new THREE.BoxGeometry(0.65, 0.22, 0.65));
  for (let ix = -1.5; ix <= 1.5; ix += 1) {
    for (let iz = -1; iz <= 1; iz += 1) {
      const sx = ix * 2.8;
      const sz = iz * 2.9;
      const plinth = new THREE.Mesh(plinthGeo, plazaMat);
      plinth.position.set(sx, 0.11, sz);
      const stilt = new THREE.Mesh(stiltGeo, charredTeakMat);
      stilt.position.set(sx, 1.35, sz);
      stilt.castShadow = !isSoftwareGl;
      hauntedGroup.add(plinth, stilt);
    }
  }

  const houseDeck = new THREE.Mesh(track(new THREE.BoxGeometry(10.4, 0.35, 8.2)), charredTeakMat);
  houseDeck.position.set(0, 2.62, 0.4);
  houseDeck.receiveShadow = true;
  hauntedGroup.add(houseDeck);

  const railBarGeo = track(new THREE.BoxGeometry(0.08, 0.82, 0.08));
  [-4.9, 4.9].forEach((rx) => {
    const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.1, 7.6)), charredTeakMat);
    topRail.position.set(rx, 3.6, 0.4);
    hauntedGroup.add(topRail);
    for (let p = -3.2; p <= 3.6; p += 0.68) {
      if (Math.abs(p - 0.8) < 0.35) continue;
      const picket = new THREE.Mesh(railBarGeo, darkTeakMat);
      picket.position.set(rx, 3.18, p);
      picket.rotation.z = (p % 1.2) * 0.04;
      hauntedGroup.add(picket);
    }
  });
  [-3.2, 3.2].forEach((fx) => {
    const topF = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.1, 0.14)), charredTeakMat);
    topF.position.set(fx, 3.6, 4.35);
    hauntedGroup.add(topF);
    for (let offset = -1.4; offset <= 1.4; offset += 0.56) {
      const p = new THREE.Mesh(railBarGeo, darkTeakMat);
      p.position.set(fx + offset, 3.18, 4.35);
      hauntedGroup.add(p);
    }
  });

  for (let s = 0; s < 6; s++) {
    const step = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.16, 0.48)), charredTeakMat);
    step.position.set(0, 0.32 + s * 0.46, 6.6 - s * 0.42);
    hauntedGroup.add(step);
  }
  const hauntedTorches: THREE.PointLight[] = [];
  const eerieGreenFlameMat = track(new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  [-1.7, 1.7].forEach((tx) => {
    const tPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8)), charredTeakMat);
    tPost.position.set(tx, 1.1, 6.2);
    const tBowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.1, 0.2, 8)), tarnishedGoldMat);
    tBowl.position.set(tx, 2.22, 6.2);
    const tFlame = new THREE.Mesh(track(new THREE.ConeGeometry(0.12, 0.32, 7)), eerieGreenFlameMat);
    tFlame.position.set(tx, 2.45, 6.2);
    const tLight = new THREE.PointLight(0x10b981, 6.5, 9, 1.8);
    tLight.position.set(tx, 2.65, 6.2);
    hauntedTorches.push(tLight);
    hauntedGroup.add(tPost, tBowl, tFlame, tLight);
  });

  const backHouseWall = new THREE.Mesh(track(new THREE.BoxGeometry(9.2, 4.0, 0.28)), charredTeakMat);
  backHouseWall.position.set(0, 4.75, -3.2);
  const leftHouseWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 4.0, 5.2)), charredTeakMat);
  leftHouseWall.position.set(-4.5, 4.75, -0.6);
  const rightHouseWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 4.0, 5.2)), charredTeakMat);
  rightHouseWall.position.set(4.5, 4.75, -0.6);
  const interiorCeiling = new THREE.Mesh(track(new THREE.BoxGeometry(9.0, 0.22, 5.1)), charredTeakMat);
  interiorCeiling.position.set(0, 6.65, -0.6);

  const innerAltarGlow = new THREE.PointLight(0xdc2626, 5.5, 8, 1.8);
  innerAltarGlow.position.set(0, 4.2, -2.2);

  const frontPier1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 4.0, 0.26)), darkTeakMat);
  frontPier1.position.set(-4.05, 4.75, 1.9);
  const frontPier2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 4.0, 0.26)), darkTeakMat);
  frontPier2.position.set(-1.35, 4.75, 1.9);
  const frontPier3 = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 4.0, 0.26)), darkTeakMat);
  frontPier3.position.set(1.35, 4.75, 1.9);
  const frontPier4 = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 4.0, 0.26)), darkTeakMat);
  frontPier4.position.set(4.05, 4.75, 1.9);
  const frontHeader = new THREE.Mesh(track(new THREE.BoxGeometry(9.2, 0.95, 0.28)), darkTeakMat);
  frontHeader.position.set(0, 6.28, 1.9);

  [-2.7, 2.7].forEach((wx) => {
    const sill = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 1.15, 0.26)), darkTeakMat);
    sill.position.set(wx, 3.35, 1.9);
    const shutterL = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 1.85, 0.08)), charredTeakMat);
    shutterL.position.set(wx - 0.85, 4.85, 2.18);
    shutterL.rotation.y = 0.58;
    const shutterR = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 1.85, 0.08)), charredTeakMat);
    shutterR.position.set(wx + 0.85, 4.85, 2.18);
    shutterR.rotation.y = -0.72;
    hauntedGroup.add(sill, shutterL, shutterR);
  });

  const ajarDoorL = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 3.0, 0.1)), charredTeakMat);
  ajarDoorL.position.set(-0.85, 4.3, 2.25);
  ajarDoorL.rotation.y = -0.65;
  const ajarDoorR = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 3.0, 0.1)), charredTeakMat);
  ajarDoorR.position.set(0.85, 4.3, 2.25);
  ajarDoorR.rotation.y = 0.48;
  const talismanClothMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.9, side: THREE.DoubleSide })
  );
  [-0.55, 0, 0.55].forEach((tx, ti) => {
    const strip = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.18, 0.55)),
      ti === 1 ? crimsonClothMat : talismanClothMat
    );
    strip.position.set(tx, 5.65, 2.08);
    strip.rotation.z = (ti - 1) * 0.08;
    hauntedGroup.add(strip);
  });
  hauntedGroup.add(ajarDoorL, ajarDoorR);

  const roofLowerL = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.2, 6.8)), darkMossRoofMat);
  roofLowerL.position.set(-2.5, 8.2, -0.5);
  roofLowerL.rotation.z = 0.72;
  const roofLowerR = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.2, 6.8)), darkMossRoofMat);
  roofLowerR.position.set(2.5, 8.2, -0.5);
  roofLowerR.rotation.z = -0.72;
  const porchRoofL = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.16, 4.0)), darkMossRoofMat);
  porchRoofL.position.set(-1.5, 7.6, 2.7);
  porchRoofL.rotation.z = 0.68;
  const porchRoofR = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.16, 4.0)), darkMossRoofMat);
  porchRoofR.position.set(1.5, 7.6, 2.7);
  porchRoofR.rotation.z = -0.68;

  const chofaFront = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 1.35, 8)), tarnishedGoldMat);
  chofaFront.position.set(0, 10.65, 2.8);
  chofaFront.rotation.x = 0.22;
  const chofaBack = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 1.35, 8)), tarnishedGoldMat);
  chofaBack.position.set(0, 10.65, -3.7);
  chofaBack.rotation.x = -0.22;

  const deadTreeTrunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.58, 6.8, 9)), charredTeakMat);
  deadTreeTrunk.position.set(-6.0, 3.4, 2.6);
  deadTreeTrunk.rotation.z = -0.14;
  const deadBranch = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.22, 4.2, 7)), charredTeakMat);
  deadBranch.position.set(-4.3, 6.2, 2.8);
  deadBranch.rotation.z = -1.05;
  hauntedGroup.add(deadTreeTrunk, deadBranch);
  [-5.2, -4.4, -3.6, -2.9].forEach((vx, vi) => {
    const vine = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.015, 2.6 + (vi % 2) * 0.9, 5)), charredTeakMat);
    vine.position.set(vx, 4.7, 2.8);
    hauntedGroup.add(vine);
  });

  const shrinePost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 1.7, 8)), plazaMat);
  shrinePost.position.set(4.1, 0.85, 5.4);
  const shrineHouse = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.7, 0.75)), tarnishedGoldMat);
  shrineHouse.position.set(4.1, 1.95, 5.4);
  shrineHouse.rotation.z = 0.08;
  const shrineRoof = new THREE.Mesh(track(new THREE.ConeGeometry(0.68, 0.65, 4)), crimsonClothMat);
  shrineRoof.position.set(4.1, 2.6, 5.4);
  shrineRoof.rotation.y = Math.PI / 4;
  hauntedGroup.add(shrinePost, shrineHouse, shrineRoof);

  const hauntedMists: THREE.Mesh[] = [];
  const mistMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  [
    [0, 0.18, 6.2, 4.8],
    [-3.2, 0.16, 4.5, 3.8],
    [3.2, 0.16, 4.5, 3.8],
  ].forEach(([mx, my, mz, mr]) => {
    const mist = new THREE.Mesh(track(new THREE.CircleGeometry(mr, 20)), mistMat);
    mist.rotation.x = -Math.PI / 2;
    mist.position.set(mx, my, mz);
    hauntedGroup.add(mist);
    hauntedMists.push(mist);
  });

  const ghostGroup = new THREE.Group();
  ghostGroup.position.set(0, 4.1, 0.8);
  ghostGroup.visible = false;

  const paleSkinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      emissive: 0x10b981,
      emissiveIntensity: 0.25,
      roughness: 0.5,
    })
  );
  const shroudMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x064e3b,
      emissiveIntensity: 0.3,
      roughness: 0.8,
      side: THREE.DoubleSide,
    })
  );
  const darkHairMat = track(new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.95 }));
  const redEyeMat = track(new THREE.MeshBasicMaterial({ color: 0xff1e1e }));

  const ghostDancer = new THREE.Group();
  const dSkirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.55, 1.45, 14)), shroudMat);
  dSkirt.position.y = -0.35;
  const dTorso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.24, 0.6, 12)), shroudMat);
  dTorso.position.y = 0.62;
  const dSabai = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.72, 0.3)), crimsonClothMat);
  dSabai.position.set(0.06, 0.62, 0.04);
  dSabai.rotation.z = 0.45;
  const dHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 14, 14)), paleSkinMat);
  dHead.position.y = 1.12;
  const dChada = new THREE.Mesh(track(new THREE.ConeGeometry(0.16, 0.75, 8)), tarnishedGoldMat);
  dChada.position.y = 1.62;
  const dArmL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.035, 0.85, 8)), paleSkinMat);
  dArmL.position.set(-0.42, 0.85, 0.28);
  dArmL.rotation.set(-0.9, 0, -0.5);
  const dArmR = dArmL.clone();
  dArmR.position.set(0.42, 0.85, 0.28);
  dArmR.rotation.set(-0.9, 0, 0.5);
  const dEyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.04, 8, 8)), redEyeMat);
  dEyeL.position.set(-0.08, 1.15, 0.2);
  const dEyeR = dEyeL.clone();
  dEyeR.position.set(0.08, 1.15, 0.2);
  ghostDancer.add(dSkirt, dTorso, dSabai, dHead, dChada, dArmL, dArmR, dEyeL, dEyeR);

  const ghostKrasue = new THREE.Group();
  const kHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 16, 16)), paleSkinMat);
  kHead.position.y = 0.75;
  const kHair = new THREE.Mesh(track(new THREE.ConeGeometry(0.35, 0.9, 12)), darkHairMat);
  kHair.position.set(0, 0.55, -0.08);
  const kEyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 8, 8)), redEyeMat);
  kEyeL.position.set(-0.1, 0.78, 0.25);
  const kEyeR = kEyeL.clone();
  kEyeR.position.set(0.1, 0.78, 0.25);
  const kHeartMat = track(new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  const kViscera1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 10, 10)), kHeartMat);
  kViscera1.position.y = 0.25;
  const kTrailMat = track(new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  for (let kt = -1; kt <= 1; kt++) {
    const strand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.012, 0.95, 6)), kTrailMat);
    strand.position.set(kt * 0.12, -0.25, 0);
    strand.rotation.z = kt * 0.18;
    ghostKrasue.add(strand);
  }
  ghostKrasue.add(kHead, kHair, kEyeL, kEyeR, kViscera1);

  const ghostTall = new THREE.Group();
  const tBody = new THREE.Mesh(track(new THREE.ConeGeometry(0.55, 2.75, 14)), shroudMat);
  tBody.position.y = 0.15;
  const tHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 14, 14)), paleSkinMat);
  tHead.position.y = 1.65;
  const tHair = new THREE.Mesh(track(new THREE.CylinderGeometry(0.27, 0.34, 0.85, 12)), darkHairMat);
  tHair.position.set(0, 1.38, -0.04);
  const tArmL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.03, 1.3, 8)), paleSkinMat);
  tArmL.position.set(-0.38, 1.15, 0.52);
  tArmL.rotation.x = 1.1;
  const tArmR = tArmL.clone();
  tArmR.position.set(0.38, 1.15, 0.52);
  const tEyeL = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 8, 8)), redEyeMat);
  tEyeL.position.set(-0.09, 1.68, 0.24);
  const tEyeR = tEyeL.clone();
  tEyeR.position.set(0.09, 1.68, 0.24);
  ghostTall.add(tBody, tHead, tHair, tArmL, tArmR, tEyeL, tEyeR);

  ghostGroup.add(ghostDancer, ghostKrasue, ghostTall);

  const ghostLight = new THREE.PointLight(0x10b981, 0, 12, 1.7);
  ghostLight.position.set(0, 4.5, 1.5);

  const wardLantern = new THREE.Group();
  wardLantern.position.set(0, 3.7, 4.0);
  const lanternBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.14, 0.28, 8)), warmBulbMat);
  const lanternCap = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 0.12, 8)), brassMat);
  lanternCap.position.y = 0.2;
  wardLantern.add(lanternBody, lanternCap);

  const wardSpotLight = new THREE.SpotLight(0xffe082, 22, 18, Math.PI / 5.5, 0.55, 1.4);
  wardSpotLight.position.set(0, 3.85, 3.9);
  wardSpotLight.target.position.set(0, 4.3, 0.5);

  const hauntedHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(11, 9, 9)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  hauntedHitbox.position.set(0, 4.5, 0.5);
  hauntedHitbox.userData.stageId = 'haunted-house';
  clickableBooths.push(hauntedHitbox);

  hauntedGroup.add(
    backHouseWall,
    leftHouseWall,
    rightHouseWall,
    interiorCeiling,
    innerAltarGlow,
    frontPier1,
    frontPier2,
    frontPier3,
    frontPier4,
    frontHeader,
    roofLowerL,
    roofLowerR,
    porchRoofL,
    porchRoofR,
    chofaFront,
    chofaBack,
    ghostGroup,
    ghostLight,
    wardLantern,
    wardSpotLight,
    wardSpotLight.target,
    hauntedHitbox
  );
  root.add(hauntedGroup);
  obstacles.push({ x: -21, z: -11, radius: 6.2 });

  const createBoothShell = (
    width: number,
    depth: number,
    height: number,
    stageId: StageId,
    awningColor: number,
    softLampMode = false
  ) => {
    const g = new THREE.Group();
    const postGeo = track(new THREE.CylinderGeometry(0.08, 0.09, height, 8));
    [
      [-width / 2, -depth / 2],
      [width / 2, -depth / 2],
      [-width / 2, depth / 2],
      [width / 2, depth / 2],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, darkTeakMat);
      post.position.set(px, height / 2, pz);
      post.castShadow = !isSoftwareGl;
      g.add(post);
    });

    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.14, 0.9)), teakMat);
    counter.position.set(0, 1.05, depth / 2 - 0.35);
    const counterSkirt = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.1, 1.0, 0.1)), crimsonClothMat);
    counterSkirt.position.set(0, 0.5, depth / 2);
    g.add(counter, counterSkirt);

    const awningMat = track(
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.78, side: THREE.DoubleSide })
    );
    const awning = new THREE.Mesh(track(new THREE.BoxGeometry(width + 0.5, 0.1, depth + 0.8)), awningMat);
    awning.position.set(0, height + 0.1, 0);
    awning.rotation.x = 0.18;
    g.add(awning);

    for (let i = 0; i < 7; i++) {
      const bx = -width / 2 + 0.35 + (i / 6) * (width - 0.7);
      if (softLampMode) {
        const lantern = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.08, 0.18, 10)), softPaperLampMat);
        lantern.position.set(bx, height - 0.16, depth / 2 + 0.15);
        g.add(lantern);
      } else {
        const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 10, 10)), warmBulbMat);
        bulb.position.set(bx, height - 0.12, depth / 2 + 0.15);
        g.add(bulb);
      }
    }

    const boothLight = new THREE.PointLight(
      softLampMode ? 0xffd29d : 0xffbe55,
      softLampMode ? 4.8 : 9.5,
      12,
      1.8
    );
    boothLight.position.set(softLampMode ? -1.7 : 0, height - 0.4, softLampMode ? 1.4 : 0.3);
    g.add(boothLight);

    const hitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(width + 0.6, height + 0.6, depth + 0.6)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitbox.position.set(0, height / 2, 0);
    hitbox.userData.stageId = stageId;
    clickableBooths.push(hitbox);
    g.add(hitbox);

    return g;
  };

  // =========================================================
  // 4. STAGE 1: ซุ้มยิงปืนจุกน้ำปลา
  // =========================================================
  const corkGroup = createBoothShell(5.6, 3.0, 3.2, 'cork-gun', 0xb91c1c);
  corkGroup.position.set(-14, 0, 11);
  corkGroup.rotation.y = 0.45;

  const corkBackboard = new THREE.Mesh(track(new THREE.BoxGeometry(5.3, 2.2, 0.14)), darkTeakMat);
  corkBackboard.position.set(0, 1.9, -1.35);
  const shelf1 = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 0.1, 0.45)), teakMat);
  shelf1.position.set(0, 2.15, -1.05);
  const shelf2 = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 0.1, 0.45)), teakMat);
  shelf2.position.set(0, 1.45, -1.05);
  corkGroup.add(corkBackboard, shelf1, shelf2);

  const sightRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.28, 0.024, 10, 24)),
    track(new THREE.MeshBasicMaterial({ color: 0xfde047 }))
  );
  sightRing.position.set(0, 1.85, -0.82);
  corkGroup.add(sightRing);

  const corkAimPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.2, 2.2)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  corkAimPlane.position.set(0, 1.85, -1.05);
  corkGroup.add(corkAimPlane);

  const corkTargetContainer = new THREE.Group();
  corkGroup.add(corkTargetContainer);

  const corkGunMesh = new THREE.Group();
  corkGunMesh.position.set(0, 1.25, 1.15);
  const gunStock = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.16, 0.65)), teakMat);
  const gunBarrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.038, 0.85, 12)), brassMat);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.06, -0.35);
  const corkPlug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.03, 0.09, 10)), creamClothMat);
  corkPlug.rotation.x = Math.PI / 2;
  corkPlug.position.set(0, 0.06, -0.8);
  corkGunMesh.add(gunStock, gunBarrel, corkPlug);

  const corkMuzzleFlash = new THREE.PointLight(0xfde047, 0, 5, 2);
  corkMuzzleFlash.position.set(0, 1.35, 0.3);
  corkGroup.add(corkGunMesh, corkMuzzleFlash);
  root.add(corkGroup);
  obstacles.push({ x: -14, z: 11, radius: 3.1 });

  // =========================================================
  // 5. STAGE 2: ซุ้มปาโป่ง
  // =========================================================
  const balloonGroup = createBoothShell(5.6, 3.0, 3.2, 'balloon-dart', 0x0f766e);
  balloonGroup.position.set(-4.5, 0, 16);
  balloonGroup.rotation.y = 0.08;

  const balloonBoard = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 2.3, 0.16)), darkTeakMat);
  balloonBoard.position.set(0, 1.9, -1.32);
  balloonGroup.add(balloonBoard);

  const balloonContainer = new THREE.Group();
  balloonGroup.add(balloonContainer);

  const dartReticle = new THREE.Mesh(
    track(new THREE.RingGeometry(0.18, 0.23, 24)),
    track(new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide }))
  );
  dartReticle.position.set(0, 1.9, -1.14);
  balloonGroup.add(dartReticle);

  const balloonAimPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.0, 2.2)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  balloonAimPlane.position.set(0, 1.9, -1.16);
  balloonGroup.add(balloonAimPlane);

  const flyingDart = new THREE.Group();
  flyingDart.visible = false;
  const dartBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.025, 0.35, 8)), brassMat);
  dartBody.rotation.x = Math.PI / 2;
  const dartFletch = new THREE.Mesh(track(new THREE.ConeGeometry(0.06, 0.14, 4)), crimsonClothMat);
  dartFletch.rotation.x = -Math.PI / 2;
  dartFletch.position.z = 0.16;
  flyingDart.add(dartBody, dartFletch);
  balloonGroup.add(flyingDart);
  root.add(balloonGroup);
  obstacles.push({ x: -4.5, z: 16, radius: 3.1 });

  // =========================================================
  // 6. STAGE 3: ซุ้มตักไข่ปลา (SOFT ANTI-GLARE)
  // =========================================================
  const eggGroup = createBoothShell(5.2, 3.2, 3.1, 'egg-scoop', 0x1e40af, true);
  eggGroup.position.set(7.5, 0, 15.5);
  eggGroup.rotation.y = -0.15;

  const tubRim = new THREE.Mesh(track(new THREE.CylinderGeometry(1.55, 1.45, 0.72, 32)), darkTeakMat);
  tubRim.position.set(0, 0.52, 0.1);
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x114b5f,
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.15,
      clearcoatRoughness: 0.45,
      envMapIntensity: 0.35,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      transparent: true,
      opacity: 0.92,
    })
  );
  const waterMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 32)), waterMat);
  waterMesh.position.set(0, 0.86, 0.1);
  eggGroup.add(tubRim, waterMesh);

  const eggContainer = new THREE.Group();
  eggContainer.position.set(0, 0.9, 0.1);
  eggGroup.add(eggContainer);

  const paperScoop = new THREE.Group();
  paperScoop.position.set(0, 1.18, 0.1);
  const scoopRingMat = track(new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.92 }));
  const scoopRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.02, 10, 24)), scoopRingMat);
  scoopRing.rotation.x = Math.PI / 2;
  const scoopHandle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.02, 0.65, 8)), teakMat);
  scoopHandle.rotation.x = Math.PI / 2.6;
  scoopHandle.position.set(0, 0.15, 0.5);
  const paperScoopFilm = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.23, 24)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xeadbc2,
        transparent: true,
        opacity: 0.68,
        roughness: 0.95,
        side: THREE.DoubleSide,
      })
    )
  );
  paperScoopFilm.rotation.x = -Math.PI / 2;
  paperScoop.add(scoopRing, scoopHandle, paperScoopFilm);
  eggGroup.add(paperScoop);
  root.add(eggGroup);
  obstacles.push({ x: 7.5, z: 15.5, radius: 3.1 });

  // =========================================================
  // 7. STAGE 4: ลานแข่งวิ่งกระสอบ
  // =========================================================
  const sackGroup = new THREE.Group();
  sackGroup.position.set(17.5, 0, 7);
  sackGroup.rotation.y = -0.35;

  const trackPlane = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.8, 0.06, 15.5)),
    track(new THREE.MeshStandardMaterial({ color: 0x452d1d, roughness: 0.95 }))
  );
  trackPlane.position.set(0, 0.03, 0);
  trackPlane.receiveShadow = true;
  sackGroup.add(trackPlane);

  const finishPostL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 10)), darkTeakMat);
  finishPostL.position.set(-2.7, 1.6, -6.5);
  const finishPostR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 10)), darkTeakMat);
  finishPostR.position.set(2.7, 1.6, -6.5);
  const finishBanner = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.5, 0.15)), crimsonClothMat);
  finishBanner.position.set(0, 3.0, -6.5);
  const finishRibbon = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.1, 0.06)), crimsonClothMat);
  finishRibbon.position.set(0, 1.0, -6.5);
  sackGroup.add(finishPostL, finishPostR, finishBanner, finishRibbon);

  const sackRacers: { group: THREE.Group; baseZ: number }[] = [];
  const sackMat = track(new THREE.MeshStandardMaterial({ color: 0xb6844b, roughness: 0.94 }));
  const shirtColors = [0x38bdf8, 0xf59e0b, 0xf472b6];
  [-1.6, 0, 1.6].forEach((rx, idx) => {
    const racer = new THREE.Group();
    racer.position.set(rx, 0, 6.2);
    const sack = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.38, 0.95, 14)), sackMat);
    sack.position.y = 0.48;
    const shirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.27, 0.58, 12)),
      track(new THREE.MeshStandardMaterial({ color: shirtColors[idx], roughness: 0.8 }))
    );
    shirt.position.y = 1.18;
    const head = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.2, 14, 14)),
      track(new THREE.MeshStandardMaterial({ color: 0xe6b88a, roughness: 0.7 }))
    );
    head.position.y = 1.62;
    racer.add(sack, shirt, head);
    if (idx === 1) {
      const band = new THREE.Mesh(track(new THREE.TorusGeometry(0.2, 0.03, 8, 20)), crimsonClothMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 1.7;
      racer.add(band);
    }
    sackGroup.add(racer);
    sackRacers.push({ group: racer, baseZ: 6.2 });
  });

  const sackHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.2, 3.5, 15.8)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  sackHitbox.position.set(0, 1.75, 0);
  sackHitbox.userData.stageId = 'sack-race';
  clickableBooths.push(sackHitbox);
  sackGroup.add(sackHitbox);
  root.add(sackGroup);
  obstacles.push({ x: 17.5, z: 7, radius: 3.2 });

  // =========================================================
  // 8. STAGE 6: GRAND ORNATE GIANT FERRIS WHEEL
  // =========================================================
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(22, 0, -16);
  ferrisGroup.rotation.y = -0.52;

  const deckBase = new THREE.Mesh(track(new THREE.CylinderGeometry(6.2, 6.8, 0.9, 8)), darkTeakMat);
  deckBase.position.y = 0.45;
  deckBase.receiveShadow = true;
  const deckTrim = new THREE.Mesh(track(new THREE.TorusGeometry(6.25, 0.08, 8, 8)), goldMat);
  deckTrim.rotation.x = Math.PI / 2;
  deckTrim.position.y = 0.9;
  const deckCarpet = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.08, 4.4)), crimsonClothMat);
  deckCarpet.position.set(0, 0.92, 4.8);
  ferrisGroup.add(deckBase, deckTrim, deckCarpet);

  const legGeo = track(new THREE.CylinderGeometry(0.22, 0.34, 17.0, 12));
  [
    [-3.9, -2.0, 0.24],
    [3.9, -2.0, -0.24],
    [-3.9, 2.0, 0.24],
    [3.9, 2.0, -0.24],
  ].forEach(([lx, lz, rz]) => {
    const leg = new THREE.Mesh(legGeo, goldMat);
    leg.position.set(lx, 8.2, lz);
    leg.rotation.z = rz;
    leg.castShadow = !isSoftwareGl;
    ferrisGroup.add(leg);
  });
  [5.2, 10.5].forEach((cy, idx) => {
    const span = idx === 0 ? 9.2 : 5.4;
    const beamF = new THREE.Mesh(track(new THREE.BoxGeometry(span, 0.24, 0.24)), brassMat);
    beamF.position.set(0, cy, 2.0);
    const beamB = beamF.clone();
    beamB.position.set(0, cy, -2.0);
    ferrisGroup.add(beamF, beamB);
  });

  const ferrisWheelRotor = new THREE.Group();
  ferrisWheelRotor.position.set(0, 16.0, 0);

  const wheelRadius = 13.4;
  const innerWheelRadius = 11.2;
  const rimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.42,
      metalness: 0.84,
      roughness: 0.22,
    })
  );
  const innerRimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.3,
      metalness: 0.6,
      roughness: 0.32,
    })
  );

  [-1.25, 1.25].forEach((rz) => {
    const outerRim = new THREE.Mesh(track(new THREE.TorusGeometry(wheelRadius, 0.22, 14, 64)), rimMat);
    outerRim.position.z = rz;
    const midRim = new THREE.Mesh(track(new THREE.TorusGeometry(innerWheelRadius, 0.14, 10, 64)), innerRimMat);
    midRim.position.z = rz;
    const hubRing = new THREE.Mesh(track(new THREE.TorusGeometry(3.6, 0.16, 10, 32)), goldMat);
    hubRing.position.z = rz;
    ferrisWheelRotor.add(outerRim, midRim, hubRing);
  });

  const hubCore = new THREE.Mesh(track(new THREE.CylinderGeometry(1.4, 1.4, 3.4, 16)), goldMat);
  hubCore.rotation.x = Math.PI / 2;
  const hubJewelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  const hubJewelF = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.95, 0)), hubJewelMat);
  hubJewelF.position.z = 1.85;
  const hubJewelB = hubJewelF.clone();
  hubJewelB.position.z = -1.85;
  ferrisWheelRotor.add(hubCore, hubJewelF, hubJewelB);

  const rimBulbCount = 48;
  const rimBulbGeo = track(new THREE.SphereGeometry(0.16, 8, 8));
  const rimBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    })
  );
  const rimBulbInst = new THREE.InstancedMesh(rimBulbGeo, rimBulbMat, rimBulbCount);
  const rimPalette = [0xfef08a, 0xfb7185, 0x34d399, 0x38bdf8];
  for (let i = 0; i < rimBulbCount; i++) {
    const ang = (i / rimBulbCount) * Math.PI * 2;
    dummy.position.set(Math.cos(ang) * wheelRadius, Math.sin(ang) * wheelRadius, i % 2 === 0 ? 1.42 : -1.42);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rimBulbInst.setMatrixAt(i, dummy.matrix);
    tint.setHex(rimPalette[i % rimPalette.length]);
    rimBulbInst.setColorAt(i, tint);
  }
  rimBulbInst.computeBoundingSphere();
  ferrisWheelRotor.add(rimBulbInst);

  const ferrisGondolas: THREE.Group[] = [];
  let heroGondolaSeat = new THREE.Object3D();
  const spokeGeo = track(new THREE.CylinderGeometry(0.065, 0.065, wheelRadius * 2, 8));
  const gondolaCabColors = [0xf59e0b, 0x0ea5e9, 0xe11d48, 0x10b981];

  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    if (i < 8) {
      [-1.25, 1.25].forEach((sz) => {
        const spoke = new THREE.Mesh(spokeGeo, brassMat);
        spoke.rotation.z = ang;
        spoke.position.z = sz;
        ferrisWheelRotor.add(spoke);
      });
    }
    const crossbar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 8)), brassMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(Math.cos(ang) * wheelRadius, Math.sin(ang) * wheelRadius, 0);
    ferrisWheelRotor.add(crossbar);

    const gondola = new THREE.Group();
    gondola.position.set(Math.cos(ang) * wheelRadius, Math.sin(ang) * wheelRadius, 0);

    const gCanopy = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.1, 0.65, 6)),
      i === 0 ? goldMat : crimsonClothMat
    );
    gCanopy.position.y = 0.2;
    const gFinial = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.45, 6)), goldMat);
    gFinial.position.y = 0.68;
    const gCab = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.84, 0.66, 0.96, 6)),
      track(
        new THREE.MeshStandardMaterial({
          color: gondolaCabColors[i % gondolaCabColors.length],
          roughness: 0.35,
          metalness: 0.18,
        })
      )
    );
    gCab.position.y = -1.1;
    const gTrim = new THREE.Mesh(track(new THREE.TorusGeometry(0.85, 0.045, 6, 6)), goldMat);
    gTrim.rotation.x = Math.PI / 2;
    gTrim.position.y = -0.64;
    const gRodL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 6)), brassMat);
    gRodL.position.set(-0.68, -0.45, 0);
    const gRodR = gRodL.clone();
    gRodR.position.set(0.68, -0.45, 0);
    const gBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 8, 8)), softPaperLampMat);
    gBulb.position.y = -0.1;

    gondola.add(gCanopy, gFinial, gCab, gTrim, gRodL, gRodR, gBulb);

    if (i === 0) {
      heroGondolaSeat = new THREE.Object3D();
      heroGondolaSeat.position.set(0, -0.45, 0);
      gondola.add(heroGondolaSeat);
    }

    ferrisWheelRotor.add(gondola);
    ferrisGondolas.push(gondola);
  }

  const ferrisHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(24, 30, 8)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  ferrisHitbox.position.set(0, 15, 0);
  ferrisHitbox.userData.stageId = 'ferris-wheel';
  clickableBooths.push(ferrisHitbox);
  const ferrisBaseLight = new THREE.PointLight(0xffbe55, 16, 22, 1.5);
  ferrisBaseLight.position.set(0, 4.5, 4.5);
  ferrisGroup.add(ferrisWheelRotor, ferrisHitbox, ferrisBaseLight);
  root.add(ferrisGroup);
  obstacles.push({ x: 22, z: -16, radius: 7.2 });

  // =========================================================
  // 9. OVERHEAD STRING BULBS, TEMPLE FLAGS & SKY LANTERNS
  // =========================================================
  const flagCount = 128;
  const flagGeo = track(new THREE.ConeGeometry(0.24, 0.45, 3));
  const flagMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
  const flagInst = new THREE.InstancedMesh(flagGeo, flagMat, flagCount);
  const bulbInstGeo = track(new THREE.SphereGeometry(0.08, 8, 8));
  const bulbInst = new THREE.InstancedMesh(bulbInstGeo, warmBulbMat, flagCount);
  const flagPalette = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xec4899, 0xfde047];

  for (let i = 0; i < flagCount; i++) {
    const t = i / flagCount;
    const ang = t * Math.PI * 2;
    const rad = 13 + Math.sin(t * Math.PI * 8) * 5.6;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad;
    const fy = 5.1 + Math.sin(t * Math.PI * 16) * 0.5;

    dummy.position.set(fx, fy - 0.2, fz);
    dummy.rotation.set(Math.PI, ang, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    flagInst.setMatrixAt(i, dummy.matrix);
    tint.setHex(flagPalette[i % flagPalette.length]);
    flagInst.setColorAt(i, tint);

    dummy.position.set(fx, fy + 0.08, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  }
  flagInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  root.add(flagInst, bulbInst);

  const skyLanterns: { mesh: THREE.Group; basePos: THREE.Vector3; speed: number; phase: number }[] = [];
  const lanternPaperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.5,
      side: THREE.DoubleSide,
    })
  );
  const lanternGeo = track(new THREE.CylinderGeometry(0.45, 0.3, 0.85, 8, 1, true));
  for (let i = 0; i < 28; i++) {
    const lGroup = new THREE.Group();
    const lBody = new THREE.Mesh(lanternGeo, lanternPaperMat);
    const lFlame = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 8, 8)), warmBulbMat);
    lFlame.position.y = -0.32;
    lGroup.add(lBody, lFlame);

    const basePos = new THREE.Vector3(
      (Math.random() - 0.5) * 76,
      11 + Math.random() * 28,
      (Math.random() - 0.5) * 76
    );
    lGroup.position.copy(basePos);
    root.add(lGroup);
    skyLanterns.push({
      mesh: lGroup,
      basePos,
      speed: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // =========================================================
  // 9B. RAMWONG CROWN STAGE, SCULPTED CHARACTERS & 4 VENDOR STALLS
  // =========================================================

  // Illuminated Crown-Arch Ramwong Stage (เวทีรำวงมงกุฎไฟงานวัด)
  const ramwongStage = new THREE.Group();
  ramwongStage.position.set(-7.5, 0, -4.5);
  const stageDeck = new THREE.Mesh(track(new THREE.CylinderGeometry(4.0, 4.3, 0.48, 24)), teakMat);
  stageDeck.position.y = 0.24;
  stageDeck.receiveShadow = true;
  const stageTrim = new THREE.Mesh(track(new THREE.TorusGeometry(4.02, 0.08, 8, 36)), goldMat);
  stageTrim.rotation.x = Math.PI / 2;
  stageTrim.position.y = 0.47;
  // Festive Archway crowning the stage
  const stageArch = new THREE.Mesh(
    track(new THREE.TorusGeometry(3.8, 0.16, 10, 28, Math.PI)),
    goldMat
  );
  stageArch.position.set(0, 0.5, -1.2);
  stageArch.rotation.y = 0.45;
  for (let b = 0; b <= 10; b++) {
    const a = (b / 10) * Math.PI;
    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 8, 8)), warmBulbMat);
    bulb.position.set(Math.cos(a) * 3.8, 0.5 + Math.sin(a) * 3.8, 0);
    stageArch.add(bulb);
  }
  const ramwongLight = new THREE.PointLight(0xffb74d, 14, 16, 1.5);
  ramwongLight.position.set(0, 4.2, 0);
  ramwongStage.add(stageDeck, stageTrim, stageArch, ramwongLight);
  const ramwongDancers = new THREE.Group();
  ramwongDancers.position.y = 0.48;
  ramwongStage.add(ramwongDancers);
  root.add(ramwongStage);
  obstacles.push({ x: -7.5, z: -4.5, radius: 4.5 });

  // Sculpted Expressive 3D Thai Character Builder
  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xe2af83, roughness: 0.65 }));
  const darkEyeMat = track(new THREE.MeshBasicMaterial({ color: 0x18181b }));
  const eyeWhiteMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const cheekMat = track(new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.45 }));
  const sandalMat = track(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 }));
  const sarongPalette = [0x7c2d12, 0x1e3a8a, 0x831843, 0x14532d, 0x581c87, 0x9a3412];
  const topPalette = [0xfef3c7, 0xfbbf24, 0xfb7185, 0x38bdf8, 0x34d399, 0xf97316];

  const createSculptedCharacter = (index: number, isHero = false) => {
    const g = new THREE.Group();
    const isFemale = !isHero && index % 2 === 1;
    const sarongMat = track(
      new THREE.MeshStandardMaterial({
        color: isHero ? 0x1e293b : sarongPalette[index % sarongPalette.length],
        roughness: 0.82,
      })
    );
    const shirtMat = track(
      new THREE.MeshStandardMaterial({
        color: isHero ? 0xf8fafc : topPalette[index % topPalette.length],
        roughness: 0.62,
      })
    );
    const sashMat = track(
      new THREE.MeshStandardMaterial({
        color: isHero ? 0xb91c1c : topPalette[(index + 2) % topPalette.length],
        roughness: 0.72,
      })
    );
    const hairMat = track(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 }));

    // Articulated Legs with Shoes (pivoted at hip y = 0.66)
    const buildLeg = (sideX: number) => {
      const legGrp = new THREE.Group();
      legGrp.position.set(sideX, 0.66, 0);
      const thigh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.068, 0.36, 10)), sarongMat);
      thigh.position.y = -0.18;
      const shin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.062, 0.048, 0.28, 10)), skinMat);
      shin.position.y = -0.48;
      const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.07, 0.19)), sandalMat);
      foot.position.set(0, -0.62, 0.04);
      legGrp.add(thigh, shin, foot);
      return legGrp;
    };
    const leftLeg = buildLeg(-0.11);
    const rightLeg = buildLeg(0.11);

    // Waist, Belt & Pleated Chong Kraben / Pha Sin
    const waistWrap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.21, isFemale ? 0.27 : 0.25, 0.44, 14)),
      sarongMat
    );
    waistWrap.position.y = 0.76;
    const goldBelt = new THREE.Mesh(track(new THREE.TorusGeometry(0.215, 0.025, 8, 18)), goldMat);
    goldBelt.rotation.x = Math.PI / 2;
    goldBelt.position.y = 0.94;

    // Contoured Torso, Collar & Traditional Thai Sash (ผ้าขาวม้า / สไบ)
    const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.23, 0.2, 0.52, 14)), shirtMat);
    torso.position.y = 1.2;
    const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.12, 0.032, 8, 16)), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.46;
    const chestSash = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.56, 0.34)), sashMat);
    chestSash.position.set(0.03, 1.2, 0.02);
    chestSash.rotation.z = 0.48;

    // Articulated Arms with Rounded Shoulders & Hands (pivoted at shoulder y = 1.42)
    const buildArm = (sideX: number) => {
      const armGrp = new THREE.Group();
      armGrp.position.set(sideX, 1.42, 0);
      const shoulder = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 10, 10)), shirtMat);
      const sleeve = new THREE.Mesh(track(new THREE.CylinderGeometry(0.072, 0.065, 0.2, 10)), shirtMat);
      sleeve.position.y = -0.1;
      const forearm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.044, 0.34, 10)), skinMat);
      forearm.position.y = -0.34;
      const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.052, 10, 10)), skinMat);
      hand.position.y = -0.52;
      armGrp.add(shoulder, sleeve, forearm, hand);
      return armGrp;
    };
    const leftArm = buildArm(-0.27);
    const rightArm = buildArm(0.27);

    // Sculpted Expressive Head & Styled Hair
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.66;
    const headSphere = new THREE.Mesh(track(new THREE.SphereGeometry(0.185, 16, 16)), skinMat);
    headGroup.add(headSphere);

    // Eyes + highlights + subtle cheeks
    [-0.062, 0.062].forEach((ex) => {
      const eyeW = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 8, 8)), eyeWhiteMat);
      eyeW.position.set(ex, 0.02, 0.16);
      const pupil = new THREE.Mesh(track(new THREE.SphereGeometry(0.018, 8, 8)), darkEyeMat);
      pupil.position.set(ex, 0.02, 0.178);
      const brow = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.014, 0.015)), hairMat);
      brow.position.set(ex, 0.062, 0.168);
      const cheek = new THREE.Mesh(track(new THREE.CircleGeometry(0.026, 10)), cheekMat);
      cheek.position.set(ex * 1.45, -0.025, 0.165);
      headGroup.add(eyeW, pupil, brow, cheek);
    });

    const hairCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.194, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      hairMat
    );
    hairCap.position.y = 0.015;
    hairCap.rotation.x = -0.18;
    headGroup.add(hairCap);

    if (isFemale) {
      const bun = new THREE.Mesh(track(new THREE.SphereGeometry(0.095, 10, 10)), hairMat);
      bun.position.set(0, 0.14, -0.14);
      const flowerPin = new THREE.Mesh(track(new THREE.SphereGeometry(0.04, 8, 8)), goldMat);
      flowerPin.position.set(0.07, 0.15, -0.12);
      headGroup.add(bun, flowerPin);
    }

    g.add(leftLeg, rightLeg, waistWrap, goldBelt, torso, collar, chestSash, leftArm, rightArm, headGroup);

    if (isHero) {
      // Hero Festival Hat with Gold Ribbon & Handheld Glowing Paper Lantern!
      const hatBrim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.36, 0.035, 20)), creamClothMat);
      hatBrim.position.y = 0.11;
      const hatCrown = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.19, 0.13, 16)), creamClothMat);
      hatCrown.position.y = 0.19;
      const hatBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.182, 0.022, 8, 18)), goldMat);
      hatBand.rotation.x = Math.PI / 2;
      hatBand.position.y = 0.14;
      headGroup.add(hatBrim, hatCrown, hatBand);

      // Handheld warm temple lantern in right hand
      const stick = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6)), darkTeakMat);
      stick.rotation.x = Math.PI / 2.2;
      stick.position.set(0, -0.52, 0.18);
      const handLantern = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 10)), softPaperLampMat);
      handLantern.position.set(0, -0.6, 0.36);
      const handLampLight = new THREE.PointLight(0xffcb6b, 4.5, 6.5, 1.8);
      handLampLight.position.set(0, -0.6, 0.36);
      rightArm.add(stick, handLantern, handLampLight);
    }

    return { group: g, leftArm, rightArm, leftLeg, rightLeg, headGroup };
  };

  // =========================================================
  // 9B-2. 4 INTERACTIVE THAI VENDOR STALLS & MERCHANTS (พ่อค้าแม่ค้า)
  // =========================================================
  const vendorDefs = [
    {
      id: 'vendor_kanom',
      stallName: 'ร้านขนมครก & ขนมไทยโบราณ',
      vendorName: 'ป้าน้อย',
      greetingLine: 'เร่เข้ามาจ้า ขนมครกใบเตยร้อนๆ กะทิสดหอมมัน แคะใหม่จากเตาเลยจ้า!',
      talkLine: 'รับขนมครกใบเตยร้อนๆ ไปทานให้ชื่นใจนะหลาน! แถวสระบัวกับอุโบสถมีโคมประทีปทองตกอยู่ด้วยนะจ๊ะ!',
      pitch: 1.16,
      rate: 1.05,
      x: -2.5,
      z: -13.0,
      rotY: 0.2,
      canopyColor: 0x0d9488,
      apronColor: 0xf472b6,
      charIdx: 3,
      kind: 'kanom' as const,
    },
    {
      id: 'vendor_cotton',
      stallName: 'รถเข็นสายไหม & น้ำอัดลมโบราณ',
      vendorName: 'พี่บอย',
      greetingLine: 'สายไหมสีสวยๆ กับน้ำอัดลมโบราณใส่น้ำแข็งเย็นชื่นใจ ไม้ละยี่สิบบาทจ้า!',
      talkLine: 'จัดสายไหมนุ่มๆ ให้เลยครับ! อย่าลืมแวะซุ้มปาโป่งหรือขึ้นชิงช้าสวรรค์ชมพลุสวยๆ นะครับ!',
      pitch: 1.04,
      rate: 1.08,
      x: 5.8,
      z: 2.2,
      rotY: -0.45,
      canopyColor: 0xdb2777,
      apronColor: 0x38bdf8,
      charIdx: 6,
      kind: 'cotton' as const,
    },
    {
      id: 'vendor_grill',
      stallName: 'ซุ้มไก่ย่าง ส้มตำ & ลูกชิ้นปิ้ง',
      vendorName: 'เจ๊แดง',
      greetingLine: 'ไก่ย่างวิเชียรบุรี ส้มตำปลาร้านัวๆ ลูกชิ้นปิ้งน้ำจิ้มมะขามร้อนๆ ทางนี้เลยจ้า!',
      talkLine: 'เอาลูกชิ้นปิ้งไม้ร้อนๆ ไปลองชิมเลยจ้า! คอยดูช่วงอีเว้นพิเศษด้วยนะ มีซุ้มได้แต้มคูณเพิ่มด้วย!',
      pitch: 1.12,
      rate: 1.07,
      x: -12.2,
      z: 4.2,
      rotY: 0.65,
      canopyColor: 0xb91c1c,
      apronColor: 0xfbbf24,
      charIdx: 5,
      kind: 'grill' as const,
    },
    {
      id: 'vendor_ice',
      stallName: 'ร้านน้ำแข็งไส & โคมลอยมงคล',
      vendorName: 'ลุงมิ่ง',
      greetingLine: 'น้ำแข็งไสน้ำแดงราดนมข้นหวานเย็นชื่นใจ โคมลอยมงคลก็มีนะหลานเอ๊ย แวะทักทายได้!',
      talkLine: 'รับน้ำแข็งไสหวานเย็นสักถ้วยนะหลาน! ถ้าใจถึงลองเข้าบ้านผีสิง แล้วเดินขึ้นบันไดพญานาคไปไหว้เจดีย์ทองนะ!',
      pitch: 0.94,
      rate: 1.0,
      x: 12.2,
      z: -3.2,
      rotY: -0.75,
      canopyColor: 0xd97706,
      apronColor: 0x34d399,
      charIdx: 8,
      kind: 'ice' as const,
    },
  ];

  vendorDefs.forEach((vdef, vIdx) => {
    const stall = new THREE.Group();
    stall.position.set(vdef.x, 0, vdef.z);
    stall.rotation.y = vdef.rotY;

    const table = new THREE.Mesh(track(new THREE.BoxGeometry(3.1, 0.92, 1.25)), teakMat);
    table.position.y = 0.46;
    table.castShadow = !isSoftwareGl;
    table.receiveShadow = true;

    const clothSkirt = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.14, 0.56, 1.28)),
      track(new THREE.MeshStandardMaterial({ color: vdef.canopyColor, roughness: 0.82 }))
    );
    clothSkirt.position.y = 0.3;

    const canopy = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.6, 0.1, 2.0)),
      track(new THREE.MeshStandardMaterial({ color: vdef.canopyColor, roughness: 0.75 }))
    );
    canopy.position.set(0, 2.72, 0);
    canopy.rotation.x = 0.15;

    const postL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.07, 2.75, 8)), darkTeakMat);
    postL.position.set(-1.45, 1.38, 0.55);
    const postR = postL.clone();
    postR.position.set(1.45, 1.38, 0.55);
    const postBL = postL.clone();
    postBL.position.set(-1.45, 1.38, -0.55);
    const postBR = postL.clone();
    postBR.position.set(1.45, 1.38, -0.55);

    const lamp = new THREE.PointLight(0xffcb6b, 9.0, 10.5, 1.8);
    lamp.position.set(0, 2.38, 0.35);
    const lampShade = new THREE.Mesh(track(new THREE.ConeGeometry(0.22, 0.18, 12)), goldMat);
    lampShade.position.set(0, 2.46, 0.35);
    const lampBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 8, 8)), softPaperLampMat);
    lampBulb.position.set(0, 2.34, 0.35);

    stall.add(table, clothSkirt, canopy, postL, postR, postBL, postBR, lamp, lampShade, lampBulb);

    // Distinct stall props & goods
    if (vdef.kind === 'kanom') {
      const stove = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.32, 0.24, 14)), stoneMat);
      stove.position.set(-0.65, 1.04, 0.1);
      const pan = new THREE.Mesh(track(new THREE.CylinderGeometry(0.38, 0.34, 0.06, 14)), darkTeakMat);
      pan.position.set(-0.65, 1.18, 0.1);
      stall.add(stove, pan);
      [0xf472b6, 0x38bdf8, 0xfacc15, 0x34d399].forEach((jarColor, idx) => {
        const jar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.13, 0.13, 0.32, 12)),
          track(new THREE.MeshPhysicalMaterial({ color: jarColor, roughness: 0.2, clearcoat: 0.6 }))
        );
        jar.position.set(0.1 + idx * 0.36, 1.08, 0.2);
        stall.add(jar);
      });
    } else if (vdef.kind === 'cotton') {
      [-1.6, 1.6].forEach((wx) => {
        const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.38, 0.05, 8, 16)), darkTeakMat);
        wheel.rotation.y = Math.PI / 2;
        wheel.position.set(wx, 0.38, 0);
        stall.add(wheel);
      });
      const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.38, 0.28, 0.26, 16)), brassMat);
      bowl.position.set(-0.75, 1.05, 0.1);
      stall.add(bowl);
      [0xf9a8d4, 0x7dd3fc, 0xfde047, 0xc4b5fd].forEach((puffCol, idx) => {
        const puff = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.18, 12, 12)),
          track(new THREE.MeshStandardMaterial({ color: puffCol, roughness: 0.85 }))
        );
        puff.position.set(-0.1 + idx * 0.36, 1.48, 0.25);
        const stick = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 6)), creamClothMat);
        stick.position.set(-0.1 + idx * 0.36, 1.18, 0.25);
        stall.add(puff, stick);
      });
    } else if (vdef.kind === 'grill') {
      const grillBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.22, 0.55)), darkTeakMat);
      grillBox.position.set(-0.55, 1.03, 0.1);
      const embers = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.95, 0.06, 0.38)),
        track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.4 }))
      );
      embers.position.set(-0.55, 1.14, 0.1);
      const mortar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.16, 0.36, 12)), stoneMat);
      mortar.position.set(0.65, 1.1, 0.15);
      const pestle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 8)), teakMat);
      pestle.position.set(0.7, 1.3, 0.15);
      pestle.rotation.z = -0.35;
      stall.add(grillBox, embers, mortar, pestle);
    } else {
      const iceMachine = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.24, 0.48, 12)), brassMat);
      iceMachine.position.set(-0.85, 1.16, 0.15);
      stall.add(iceMachine);
      [0xef4444, 0x22c55e, 0x3b82f6].forEach((syrupCol, idx) => {
        const bottle = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.07, 0.08, 0.34, 10)),
          track(new THREE.MeshPhysicalMaterial({ color: syrupCol, roughness: 0.18, clearcoat: 0.7 }))
        );
        bottle.position.set(-0.2 + idx * 0.26, 1.09, 0.22);
        stall.add(bottle);
      });
      [-0.8, 0.8].forEach((lx) => {
        const hangLantern = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 10, 10)), softPaperLampMat);
        hangLantern.position.set(lx, 2.15, 0.85);
        stall.add(hangLantern);
      });
    }

    // Sculpted Merchant standing behind counter wearing apron!
    const merchant = createSculptedCharacter(vdef.charIdx);
    merchant.group.position.set(0, 0, -1.0);
    const apron = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.65, 0.08)),
      track(new THREE.MeshStandardMaterial({ color: vdef.apronColor, roughness: 0.78 }))
    );
    apron.position.set(0, 0.96, 0.24);
    merchant.group.add(apron);
    stall.add(merchant.group);

    // Click hitbox for walking right up to the vendor
    const vendorHitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.6, 3.0, 2.4)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    vendorHitbox.position.set(0, 1.5, 0);
    vendorHitbox.userData.vendorId = vdef.id;
    clickableVendors.push(vendorHitbox);
    stall.add(vendorHitbox);

    // Proximity Beacon Ring in front of vendor stall
    stall.updateMatrixWorld(true);
    const frontWorld = new THREE.Vector3(0, 0.06, 2.15).applyMatrix4(stall.matrixWorld);
    const beaconRing = new THREE.Mesh(
      track(new THREE.RingGeometry(0.75, 0.98, 28)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      )
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.copy(frontWorld);
    root.add(stall, beaconRing);

    obstacles.push({ x: vdef.x, z: vdef.z, radius: 2.15 });
    vendors.push({
      id: vdef.id,
      stallName: vdef.stallName,
      vendorName: vdef.vendorName,
      greetingLine: vdef.greetingLine,
      talkLine: vdef.talkLine,
      pitch: vdef.pitch,
      rate: vdef.rate,
      frontPos: new THREE.Vector3(frontWorld.x, 0, frontWorld.z),
      beaconRing,
      merchantLeftArm: merchant.leftArm,
      merchantRightArm: merchant.rightArm,
      merchantHead: merchant.headGroup,
      phase: vIdx * 1.3,
    });
  });

  const villagers: FairWorld['villagers'] = [];

  for (let i = 0; i < 6; i++) {
    const v = createSculptedCharacter(i);
    const ang = (i / 6) * Math.PI * 2;
    v.group.position.set(Math.cos(ang) * 2.35, 0, Math.sin(ang) * 2.35);
    v.group.rotation.y = -ang;
    ramwongDancers.add(v.group);
    villagers.push({
      ...v,
      mode: 'dance',
      centerX: 0,
      centerZ: 0,
      radius: 2.35,
      speed: 0.7,
      phase: i * 1.1,
      cheerTimer: 0,
    });
  }

  for (let i = 0; i < 12; i++) {
    const v = createSculptedCharacter(i + 6);
    const cx = (i % 2 === 0 ? -1 : 1) * (2.5 + (i % 3) * 2.5);
    const cz = 2 + ((i * 3) % 8);
    root.add(v.group);
    villagers.push({
      ...v,
      mode: 'walk',
      centerX: cx,
      centerZ: cz,
      radius: 3.5 + (i % 4) * 1.5,
      speed: 0.32 + (i % 3) * 0.1,
      phase: i * 0.9,
      cheerTimer: 0,
    });
  }

  const spectatorSpots: [number, number, number][] = [
    [-11.2, 13.0, 2.3],
    [-17.0, 12.6, -1.8],
    [-7.3, 17.5, 2.6],
    [-1.4, 17.6, -2.5],
    [4.4, 16.5, 2.2],
    [10.8, 16.2, -2.2],
    [14.2, 8.5, 1.4],
    [-2.0, -10.8, 0.2],
  ];
  spectatorSpots.forEach(([sx, sz, rotY], idx) => {
    const v = createSculptedCharacter(idx + 18);
    v.group.position.set(sx, 0, sz);
    v.group.rotation.y = rotY;
    root.add(v.group);
    villagers.push({
      ...v,
      mode: 'cheer',
      centerX: sx,
      centerZ: sz,
      radius: 0,
      speed: 1,
      phase: idx * 1.1,
      cheerTimer: 0,
    });
  });

  // =========================================================
  // 9C. HERO PLAYER AVATAR & BOOTH ENTRANCES
  // =========================================================
  const heroBuilt = createSculptedCharacter(0, true);
  heroBuilt.group.position.set(0, 0, 22);
  heroBuilt.group.rotation.y = Math.PI;
  const heroHalo = new THREE.Mesh(
    track(new THREE.RingGeometry(0.45, 0.56, 24)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    )
  );
  heroHalo.rotation.x = -Math.PI / 2;
  heroHalo.position.y = 0.05;
  heroBuilt.group.add(heroHalo);
  root.add(heroBuilt.group);

  const playerRig = {
    ...heroBuilt,
    haloRing: heroHalo,
  };

  const walkTargetRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.32, 0.48, 24)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    )
  );
  walkTargetRing.rotation.x = -Math.PI / 2;
  walkTargetRing.position.set(0, 0.06, 22);
  walkTargetRing.visible = false;
  root.add(walkTargetRing);

  const worldPos = (parent: THREE.Object3D, lx: number, ly: number, lz: number) => {
    parent.updateMatrixWorld(true);
    return new THREE.Vector3(lx, ly, lz).applyMatrix4(parent.matrixWorld);
  };

  const boothEntranceDefs: { stageId: StageId; parent: THREE.Object3D; lx: number; lz: number; radius: number }[] = [
    { stageId: 'cork-gun', parent: corkGroup, lx: 0, lz: 2.9, radius: 3.4 },
    { stageId: 'balloon-dart', parent: balloonGroup, lx: 0, lz: 2.9, radius: 3.4 },
    { stageId: 'egg-scoop', parent: eggGroup, lx: 0, lz: 2.9, radius: 3.4 },
    { stageId: 'sack-race', parent: sackGroup, lx: 0, lz: 9.2, radius: 4.0 },
    { stageId: 'haunted-house', parent: hauntedGroup, lx: 0, lz: 8.2, radius: 4.2 },
    { stageId: 'ferris-wheel', parent: ferrisGroup, lx: 0, lz: 7.4, radius: 4.6 },
  ];

  boothEntranceDefs.forEach((def) => {
    const pos = worldPos(def.parent, def.lx, 0.06, def.lz);
    const beaconRing = new THREE.Mesh(
      track(new THREE.RingGeometry(0.95, 1.22, 32)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        })
      )
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.copy(pos);
    root.add(beaconRing);
    booths.push({
      stageId: def.stageId,
      entranceWorldPos: new THREE.Vector3(pos.x, 0, pos.z),
      playRadius: def.radius,
      beaconRing,
    });
  });

  // 5 Collectible Sacred Golden Lanterns & Chedi Shrine Pilgrimage Zone
  const questLanternDefs = [
    { id: 'lantern_arch', label: 'โคมประทีปหน้าซุ้มประตูโขง', x: 3.8, z: 24.5 },
    { id: 'lantern_ramwong', label: 'โคมประทีปข้างเวทีรำวง', x: -2.5, z: -1.5 },
    { id: 'lantern_pond', label: 'โคมประทีปริมสระบัวศาลาท่าน้ำ', x: 3.8, z: -10.5 },
    { id: 'lantern_ubosot', label: 'โคมประทีปหน้าพระอุโบสถ', x: -11.0, z: -22.5 },
    { id: 'lantern_haunted', label: 'โคมประทีปทางเข้าดงไทร', x: -13.8, z: -2.5 },
  ];
  const questLanterns: QuestLantern3D[] = [];
  const lanternBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.35,
    })
  );
  const lanternRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  questLanternDefs.forEach((def) => {
    const g = new THREE.Group();
    g.position.set(def.x, 0, def.z);
    const core = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.32, 0)), lanternBodyMat);
    core.position.y = 1.15;
    const crown = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.26, 6)), goldMat);
    crown.position.y = 1.54;
    const baseCap = new THREE.Mesh(track(new THREE.ConeGeometry(0.2, 0.22, 6)), goldMat);
    baseCap.rotation.x = Math.PI;
    baseCap.position.y = 0.78;
    const orbit = new THREE.Mesh(track(new THREE.TorusGeometry(0.45, 0.025, 6, 24)), goldMat);
    orbit.position.y = 1.15;
    orbit.rotation.x = Math.PI * 0.35;
    const groundRing = new THREE.Mesh(track(new THREE.RingGeometry(0.55, 0.76, 24)), lanternRingMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.05;
    g.add(core, crown, baseCap, orbit, groundRing);
    root.add(g);
    questLanterns.push({
      id: def.id,
      label: def.label,
      group: g,
      pos: new THREE.Vector3(def.x, 0, def.z),
    });
  });

  const chediShrinePos = new THREE.Vector3(0, 0, -20.5);
  const chediShrineRing = new THREE.Mesh(
    track(new THREE.RingGeometry(1.15, 1.48, 32)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    )
  );
  chediShrineRing.rotation.x = -Math.PI / 2;
  chediShrineRing.position.set(chediShrinePos.x, 0.07, chediShrinePos.z);
  root.add(chediShrineRing);

  // 7 Famous 3D Landmarks visible from the Ferris Wheel for free-aim photography
  const ferrisLandmarks: FerrisLandmark3D[] = [
    { id: 'chedi', name: 'พระมหาธาตุเจดีย์ทองคำ', pos: new THREE.Vector3(0, 12, -30) },
    { id: 'ubosot', name: 'พระอุโบสถใหญ่ 3 ชั้นซ้อน', pos: new THREE.Vector3(-16.5, 7, -35) },
    { id: 'haunted', name: 'บ้านผีสิงเรือนไทยกลางดงไทร', pos: new THREE.Vector3(-21, 6, -11) },
    { id: 'pond', name: 'สระบัว ศาลาท่าน้ำ และกระทงสาย', pos: new THREE.Vector3(9.5, 2, -14.5) },
    { id: 'ramwong', name: 'เวทีรำวงมงกุฎไฟงานวัด', pos: new THREE.Vector3(-7.5, 3, -4.5) },
    { id: 'arch', name: 'ซุ้มประตูโขง 3 ยอดงานวัด', pos: new THREE.Vector3(0, 5, 29.5) },
    { id: 'moon', name: 'พระจันทร์เต็มดวงและหมู่โคมลอย', pos: new THREE.Vector3(-24, 34, -60) },
  ];

  const cameraPresets: Record<'OVERVIEW' | StageId, CameraPreset> = {
    OVERVIEW: {
      position: new THREE.Vector3(0, 16.5, 35),
      lookAt: new THREE.Vector3(0, 3.0, -4),
    },
    'cork-gun': {
      position: worldPos(corkGroup, 0, 1.75, 2.45),
      lookAt: worldPos(corkGroup, 0, 1.78, -1.1),
    },
    'balloon-dart': {
      position: worldPos(balloonGroup, 0, 1.9, 2.75),
      lookAt: worldPos(balloonGroup, 0, 1.9, -1.2),
    },
    'egg-scoop': {
      position: worldPos(eggGroup, 0, 2.55, 2.45),
      lookAt: worldPos(eggGroup, 0, 0.9, 0.1),
    },
    'sack-race': {
      position: worldPos(sackGroup, 0, 3.6, 10.8),
      lookAt: worldPos(sackGroup, 0, 1.1, 1.5),
    },
    'haunted-house': {
      position: worldPos(hauntedGroup, 0, 4.4, 5.7),
      lookAt: worldPos(hauntedGroup, 0, 4.5, -0.4),
    },
    'ferris-wheel': {
      position: new THREE.Vector3(18, 16, -6),
      lookAt: new THREE.Vector3(-4, 4, -8),
    },
  };

  return {
    root,
    groundWalkTarget,
    clickableBooths,
    clickableVendors,
    booths,
    vendors,
    obstacles,
    cameraPresets,
    playerRig,
    walkTargetRing,
    questLanterns,
    chediShrinePos,
    chediShrineRing,
    skyLanterns,
    krathongs,
    fireworks,
    ferrisWheelRotor,
    ferrisGondolas,
    heroGondolaSeat,
    ferrisLandmarks,
    corkGroup,
    corkGunMesh,
    corkSightRing: sightRing,
    corkAimPlane,
    corkMuzzleFlash,
    corkTargets: [],
    corkTargetContainer,
    balloonGroup,
    balloons: [],
    balloonContainer,
    dartReticle,
    balloonAimPlane,
    flyingDart,
    eggGroup,
    eggContainer,
    eggs: [],
    waterMesh,
    paperScoop,
    paperScoopFilm,
    sackGroup,
    sackRacers,
    hauntedGroup,
    ghostGroup,
    ghostVariants: {
      dancer: ghostDancer,
      krasue: ghostKrasue,
      tall: ghostTall,
    },
    ghostLight,
    hauntedMists,
    hauntedTorches,
    wardLantern,
    wardSpotLight,
    villagers,
    ramwongDancers,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
