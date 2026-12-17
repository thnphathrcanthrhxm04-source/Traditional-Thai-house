import React, { useEffect, useRef, useCallback } from 'react';
import { MiniGameProps } from './CorkGunGame';
import { soundEngine } from '../audio/soundEngine';

type Direction = 'left' | 'center' | 'right';

interface GhostEncounter {
  id: number;
  dir: Direction;
  name: string;
  kind: 'nangram' | 'krasue' | 'pret' | 'maenak';
  timer: number;
  maxTime: number;
  resolved: boolean;
}

const GHOST_TYPES: { kind: GhostEncounter['kind']; name: string }[] = [
  { kind: 'nangram', name: 'ผีนางรำ' },
  { kind: 'krasue', name: 'กระสือลอยไฟ' },
  { kind: 'maenak', name: 'เงาแม่นาค' },
  { kind: 'pret', name: 'เงาเปรตเรือนเก่า' },
];

export const HauntedHouseGame: React.FC<MiniGameProps> = ({ active, onHudUpdate, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    calmness: 4, // 4 hearts
    timeLeft: 38,
    finished: false,
    activeGhost: null as GhostEncounter | null,
    spawnCooldown: 1.0,
    lanternBeamDir: null as Direction | null,
    beamTimer: 0,
    scareFlash: 0,
    walkPhase: 0,
    floats: [] as { x: number; y: number; text: string; color: string; alpha: number }[],
    lastTick: 0,
    nextId: 1,
  });

  const dirToX = (dir: Direction) => (dir === 'left' ? 210 : dir === 'center' ? 450 : 690);

  const wardDirection = useCallback(
    (dir: Direction) => {
      const s = stateRef.current;
      if (!active || s.finished) return;

      s.lanternBeamDir = dir;
      s.beamTimer = 0.28;

      const ghost = s.activeGhost;
      if (!ghost || ghost.resolved) {
        return;
      }

      if (ghost.dir === dir) {
        ghost.resolved = true;
        s.activeGhost = null;
        s.spawnCooldown = 0.75 + Math.random() * 0.65;
        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        s.hits += 1;

        const fastBonus = ghost.timer > ghost.maxTime * 0.55 ? 45 : 0;
        const gained = 100 + fastBonus + Math.min(s.combo - 1, 5) * 20;
        s.score += gained;
        soundEngine.playCharmWard();

        s.floats.push({
          x: dirToX(dir),
          y: 175,
          text: `สติมั่นคง! +${gained}`,
          color: '#FDE68A',
          alpha: 1,
        });

        if (s.combo > 0 && s.combo % 3 === 0) {
          soundEngine.speak('ตั้งสติได้ดีมากพี่น้อง! ผีเรือนไทยยังต้องถอย!');
        }
      } else {
        // Wrong direction
        ghost.resolved = true;
        s.activeGhost = null;
        s.spawnCooldown = 0.9;
        s.combo = 0;
        s.misses += 1;
        s.calmness = Math.max(0, s.calmness - 1);
        s.scareFlash = 1;
        soundEngine.playGhostSpook();

        s.floats.push({
          x: dirToX(dir),
          y: 195,
          text: 'ว้าย! ส่องผิดทาง!',
          color: '#FB7185',
          alpha: 1,
        });

        if (s.calmness <= 0 && !s.finished) {
          s.finished = true;
          soundEngine.speak('โอ๊ย ตกใจวิ่งออกจากเรือนไทยแล้วจ้า!');
          window.setTimeout(() => {
            onFinish({
              score: s.score,
              maxCombo: s.maxCombo,
              hits: s.hits,
              misses: s.misses,
            });
          }, 500);
        }
      }

      onHudUpdate({
        score: s.score,
        combo: s.combo,
        timeLeft: Math.ceil(s.timeLeft),
        extraLabel: `ความกล้า: ${'♥'.repeat(s.calmness)}${'♡'.repeat(Math.max(0, 4 - s.calmness))}`,
      });
    },
    [active, onFinish, onHudUpdate]
  );

  useEffect(() => {
    onHudUpdate({
      score: 0,
      combo: 0,
      timeLeft: 38,
      extraLabel: 'ความกล้า: ♥♥♥♥',
    });
  }, [onHudUpdate]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        wardDirection('left');
      } else if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') {
        e.preventDefault();
        wardDirection('center');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        wardDirection('right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, wardDirection]);

  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = (ts: number) => {
      const s = stateRef.current;
      if (!s.lastTick) s.lastTick = ts;
      const dt = Math.min(0.05, (ts - s.lastTick) / 1000);
      s.lastTick = ts;

      if (active && !s.finished) {
        s.timeLeft = Math.max(0, s.timeLeft - dt);
        s.walkPhase += dt * 3.5;
        s.beamTimer = Math.max(0, s.beamTimer - dt);
        s.scareFlash = Math.max(0, s.scareFlash - dt * 2.5);

        if (!s.activeGhost) {
          s.spawnCooldown -= dt;
          if (s.spawnCooldown <= 0) {
            const dirs: Direction[] = ['left', 'center', 'right'];
            const dir = dirs[Math.floor(Math.random() * dirs.length)];
            const chosen = GHOST_TYPES[Math.floor(Math.random() * GHOST_TYPES.length)];
            const maxTime = Math.max(1.15, 1.85 - (38 - s.timeLeft) * 0.015);
            s.activeGhost = {
              id: s.nextId++,
              dir,
              name: chosen.name,
              kind: chosen.kind,
              timer: maxTime,
              maxTime,
              resolved: false,
            };
            soundEngine.playWoodCreak();
          }
        } else {
          s.activeGhost.timer -= dt;
          if (s.activeGhost.timer <= 0) {
            // Ghost startled player!
            const missedDir = s.activeGhost.dir;
            s.activeGhost = null;
            s.spawnCooldown = 0.9;
            s.combo = 0;
            s.misses += 1;
            s.calmness = Math.max(0, s.calmness - 1);
            s.scareFlash = 1;
            soundEngine.playGhostSpook();

            s.floats.push({
              x: dirToX(missedDir),
              y: 195,
              text: 'แฮ่!! ส่องไม่ทัน!',
              color: '#FB7185',
              alpha: 1,
            });

            if (s.calmness <= 0 && !s.finished) {
              s.finished = true;
              soundEngine.speak('ตกใจกลัวซะแล้ว ลองตั้งสติใหม่รอบหน้านะจ๊ะ!');
              window.setTimeout(() => {
                onFinish({
                  score: s.score,
                  maxCombo: s.maxCombo,
                  hits: s.hits,
                  misses: s.misses,
                });
              }, 500);
            }
          }
        }

        for (const f of s.floats) {
          f.y -= 28 * dt;
          f.alpha -= 1.2 * dt;
        }
        s.floats = s.floats.filter((f) => f.alpha > 0);

        onHudUpdate({
          score: s.score,
          combo: s.combo,
          timeLeft: Math.ceil(s.timeLeft),
          extraLabel: `ความกล้า: ${'♥'.repeat(s.calmness)}${'♡'.repeat(Math.max(0, 4 - s.calmness))}`,
        });

        if (s.timeLeft <= 0 && !s.finished) {
          s.finished = true;
          onFinish({
            score: s.score,
            maxCombo: s.maxCombo,
            hits: s.hits,
            misses: s.misses,
          });
        }
      }

      // Draw Dark Teak House Corridor (เรือนไทยเก่า)
      ctx.clearRect(0, 0, 900, 480);
      ctx.fillStyle = '#07080D';
      ctx.fillRect(0, 0, 900, 480);

      // Perspective wooden walls & floor
      ctx.fillStyle = '#19110D';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(270, 110);
      ctx.lineTo(270, 350);
      ctx.lineTo(0, 480);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(900, 0);
      ctx.lineTo(630, 110);
      ctx.lineTo(630, 350);
      ctx.lineTo(900, 480);
      ctx.closePath();
      ctx.fill();

      // Teak plank floor
      ctx.fillStyle = '#231610';
      ctx.beginPath();
      ctx.moveTo(0, 480);
      ctx.lineTo(270, 350);
      ctx.lineTo(630, 350);
      ctx.lineTo(900, 480);
      ctx.closePath();
      ctx.fill();

      // Back doorway & Thai wooden pillars
      ctx.fillStyle = '#110B09';
      ctx.fillRect(270, 110, 360, 240);
      ctx.fillStyle = '#3B2216';
      ctx.fillRect(262, 95, 22, 260);
      ctx.fillRect(616, 95, 22, 260);

      // Subtle sway of oil lantern
      const lanternX = 450 + Math.sin(s.walkPhase) * 10;
      const lanternY = 435 + Math.cos(s.walkPhase * 2) * 4;
      const ambientGlow = ctx.createRadialGradient(lanternX, lanternY - 25, 10, lanternX, lanternY - 25, 210);
      ambientGlow.addColorStop(0, 'rgba(245, 158, 11, 0.25)');
      ambientGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = ambientGlow;
      ctx.fillRect(0, 0, 900, 480);

      // Lantern ward beam when triggered
      if (s.beamTimer > 0 && s.lanternBeamDir) {
        const bx = dirToX(s.lanternBeamDir);
        ctx.save();
        ctx.fillStyle = `rgba(253, 224, 71, ${s.beamTimer * 1.1})`;
        ctx.beginPath();
        ctx.moveTo(lanternX, lanternY - 25);
        ctx.lineTo(bx - 85, 120);
        ctx.lineTo(bx + 85, 120);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Draw Active Thai Ghost Silhouette
      if (s.activeGhost) {
        const g = s.activeGhost;
        const gx = dirToX(g.dir);
        const gy = 235;
        const ratio = Math.max(0, g.timer / g.maxTime);

        ctx.save();
        ctx.translate(gx, gy);

        // Eerie aura
        const aura = ctx.createRadialGradient(0, -15, 8, 0, -15, 78);
        aura.addColorStop(0, g.kind === 'krasue' ? 'rgba(52, 211, 153, 0.45)' : 'rgba(225, 29, 72, 0.35)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -15, 78, 0, Math.PI * 2);
        ctx.fill();

        if (g.kind === 'krasue') {
          // Floating head + glowing tail
          ctx.fillStyle = '#34D399';
          ctx.beginPath();
          ctx.arc(0, -24, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#6EE7B7';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-14, 30, 8, 56);
          ctx.stroke();
        } else {
          // Draped Thai ghost silhouette (นางรำ / แม่นาค / เปรต)
          const hScale = g.kind === 'pret' ? 1.35 : 1;
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath();
          ctx.moveTo(-26, 65);
          ctx.quadraticCurveTo(-18, -32 * hScale, 0, -48 * hScale);
          ctx.quadraticCurveTo(18, -32 * hScale, 26, 65);
          ctx.closePath();
          ctx.fill();

          if (g.kind === 'nangram') {
            // Thai Chada crown silhouette
            ctx.fillStyle = '#FBBF24';
            ctx.beginPath();
            ctx.moveTo(-10, -44);
            ctx.lineTo(0, -76);
            ctx.lineTo(10, -44);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Glowing eyes
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(-8, -24, 3.2, 0, Math.PI * 2);
        ctx.arc(8, -24, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Reaction countdown ring + directional prompt
        ctx.strokeStyle = ratio > 0.35 ? '#FBBF24' : '#EF4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -15, 58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();

        ctx.fillStyle = '#FEF3C7';
        ctx.font = 'bold 16px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        const keyHint = g.dir === 'left' ? '← ซ้าย' : g.dir === 'center' ? '↑ กลาง / Space' : 'ขวา →';
        ctx.fillText(`${g.name} · กด ${keyHint}`, 0, 92);
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(245, 239, 230, 0.45)';
        ctx.font = '15px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ค่อยๆ เดินถือตะเกียงผ่านโถงเรือนไทย... ระวังเงาโผล่!', 450, 240);
      }

      // Held Oil Lantern Foreground
      ctx.save();
      ctx.translate(lanternX, lanternY);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-14, -8, 28, 12);
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.roundRect(-10, -34, 20, 26, 4);
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -34, 12, Math.PI, 0);
      ctx.stroke();
      ctx.restore();

      if (s.scareFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${s.scareFlash * 0.32})`;
        ctx.fillRect(0, 0, 900, 480);
      }

      for (const f of s.floats) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.alpha);
        ctx.font = 'bold 20px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [active, onFinish, onHudUpdate]);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-xl border border-amber-500/25 bg-[#07080D]">
        <canvas ref={canvasRef} width={900} height={480} className="block w-full h-auto select-none" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => wardDirection('left')}
          className="rounded-xl border border-amber-500/35 bg-[#1B1512] py-3 text-sm sm:text-base font-bold text-amber-100 hover:bg-amber-500/20 active:scale-[0.98] transition-all cursor-pointer"
        >
          ← ส่องซ้าย
        </button>
        <button
          type="button"
          onClick={() => wardDirection('center')}
          className="rounded-xl border border-amber-500/50 bg-amber-500/20 py-3 text-sm sm:text-base font-bold text-amber-100 hover:bg-amber-500/30 active:scale-[0.98] transition-all cursor-pointer"
        >
          ↑ ส่องกลาง (Space)
        </button>
        <button
          type="button"
          onClick={() => wardDirection('right')}
          className="rounded-xl border border-amber-500/35 bg-[#1B1512] py-3 text-sm sm:text-base font-bold text-amber-100 hover:bg-amber-500/20 active:scale-[0.98] transition-all cursor-pointer"
        >
          ส่องขวา →
        </button>
      </div>
    </div>
  );
};
