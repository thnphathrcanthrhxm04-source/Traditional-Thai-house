import React, { useEffect, useRef, useCallback } from 'react';
import { MiniGameProps } from './CorkGunGame';
import { soundEngine } from '../audio/soundEngine';
import { MC_HIT_QUOTES, MC_MISS_QUOTES } from '../data/fairData';

interface Balloon {
  id: number;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  radius: number;
  color: string;
  isGolden: boolean;
  popped: boolean;
  phase: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
}

const BALLOON_COLORS = ['#EF4444', '#EC4899', '#10B981', '#3B82F6', '#F97316'];

export const BalloonDartGame: React.FC<MiniGameProps> = ({ active, onHudUpdate, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    darts: 15,
    timeLeft: 35,
    finished: false,
    balloons: [] as Balloon[],
    particles: [] as BurstParticle[],
    floats: [] as { x: number; y: number; text: string; color: string; alpha: number }[],
    meterPos: 0.5, // 0..1 oscillating gauge
    meterDir: 1,
    aimX: 450,
    aimDir: 1,
    dartAnim: null as { x: number; y: number; progress: number } | null,
    lastTick: 0,
    nextId: 1,
  });

  const spawnBalloonRow = useCallback(() => {
    const s = stateRef.current;
    const rows = [115, 195, 275];
    s.balloons = [];
    rows.forEach((ry, rowIdx) => {
      for (let i = 0; i < 5; i++) {
        const isGolden = rowIdx === 1 && i === 2;
        s.balloons.push({
          id: s.nextId++,
          x: 130 + i * 160,
          y: ry,
          baseY: ry,
          vx: (rowIdx % 2 === 0 ? 1 : -1) * (55 + rowIdx * 22),
          radius: isGolden ? 27 : 31,
          color: isGolden ? '#FBBF24' : BALLOON_COLORS[(i + rowIdx) % BALLOON_COLORS.length],
          isGolden,
          popped: false,
          phase: i * 0.9,
        });
      }
    });
  }, []);

  const throwDart = useCallback(() => {
    const s = stateRef.current;
    if (!active || s.finished || s.darts <= 0) return;

    s.darts -= 1;
    soundEngine.playDartThrow();

    // Accuracy of vertical throw depends on timing meter near center (0.5)
    const meterOffset = (s.meterPos - 0.5) * 2; // -1 .. 1
    const targetY = 195 + meterOffset * 135;
    const targetX = s.aimX;
    s.dartAnim = { x: targetX, y: targetY, progress: 1 };

    let poppedBalloon: Balloon | null = null;
    for (const b of s.balloons) {
      if (b.popped) continue;
      const dist = Math.hypot(b.x - targetX, b.y - targetY);
      if (dist <= b.radius + 20) {
        poppedBalloon = b;
        break;
      }
    }

    if (poppedBalloon) {
      poppedBalloon.popped = true;
      soundEngine.playBalloonPop();
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      s.hits += 1;

      const inSweetSpot = Math.abs(s.meterPos - 0.5) <= 0.16;
      const base = poppedBalloon.isGolden ? 180 : 95;
      const gained = base + (inSweetSpot ? 35 : 0) + Math.min(s.combo - 1, 5) * 20;
      s.score += gained;

      for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14;
        s.particles.push({
          x: poppedBalloon.x,
          y: poppedBalloon.y,
          vx: Math.cos(angle) * (90 + Math.random() * 140),
          vy: Math.sin(angle) * (90 + Math.random() * 140),
          color: poppedBalloon.color,
          alpha: 1,
        });
      }

      s.floats.push({
        x: poppedBalloon.x,
        y: poppedBalloon.y - 20,
        text: poppedBalloon.isGolden ? `โป่งทอง! +${gained}` : `ปัง! +${gained}`,
        color: poppedBalloon.isGolden ? '#FDE68A' : '#34D399',
        alpha: 1,
      });

      if (s.combo % 3 === 0) {
        soundEngine.speak(`${MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)]}`);
      }

      // Respawn if almost all popped
      if (s.balloons.filter((b) => !b.popped).length <= 3) {
        spawnBalloonRow();
      }
    } else {
      s.combo = 0;
      s.misses += 1;
      s.floats.push({
        x: targetX,
        y: targetY,
        text: 'เฉียดไปนิด!',
        color: '#FB7185',
        alpha: 1,
      });
      if (s.misses % 4 === 0) {
        soundEngine.speak(MC_MISS_QUOTES[Math.floor(Math.random() * MC_MISS_QUOTES.length)]);
      }
    }

    onHudUpdate({
      score: s.score,
      combo: s.combo,
      timeLeft: Math.ceil(s.timeLeft),
      extraLabel: `ลูกดอกคงเหลือ: ${s.darts} ดอก`,
    });

    if (s.darts <= 0) {
      s.finished = true;
      window.setTimeout(() => {
        onFinish({
          score: s.score,
          maxCombo: s.maxCombo,
          hits: s.hits,
          misses: s.misses,
        });
      }, 450);
    }
  }, [active, onFinish, onHudUpdate, spawnBalloonRow]);

  useEffect(() => {
    spawnBalloonRow();
    onHudUpdate({
      score: 0,
      combo: 0,
      timeLeft: 35,
      extraLabel: `ลูกดอกคงเหลือ: ${stateRef.current.darts} ดอก`,
    });
  }, [onHudUpdate, spawnBalloonRow]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        throwDart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, throwDart]);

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

        // Oscillate timing gauge and horizontal aim
        s.meterPos += s.meterDir * dt * 1.15;
        if (s.meterPos >= 1) {
          s.meterPos = 1;
          s.meterDir = -1;
        } else if (s.meterPos <= 0) {
          s.meterPos = 0;
          s.meterDir = 1;
        }

        s.aimX += s.aimDir * dt * 235;
        if (s.aimX >= 770) {
          s.aimX = 770;
          s.aimDir = -1;
        } else if (s.aimX <= 130) {
          s.aimX = 130;
          s.aimDir = 1;
        }

        for (const b of s.balloons) {
          if (b.popped) continue;
          b.x += b.vx * dt;
          if (b.x > 820) b.x = 80;
          if (b.x < 80) b.x = 820;
          b.y = b.baseY + Math.sin(ts * 0.004 + b.phase) * 9;
        }

        for (const p of s.particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 320 * dt;
          p.alpha -= 2.2 * dt;
        }
        s.particles = s.particles.filter((p) => p.alpha > 0);

        for (const f of s.floats) {
          f.y -= 32 * dt;
          f.alpha -= 1.2 * dt;
        }
        s.floats = s.floats.filter((f) => f.alpha > 0);

        if (s.dartAnim) {
          s.dartAnim.progress -= dt * 3.5;
          if (s.dartAnim.progress <= 0) s.dartAnim = null;
        }

        onHudUpdate({
          score: s.score,
          combo: s.combo,
          timeLeft: Math.ceil(s.timeLeft),
          extraLabel: `ลูกดอกคงเหลือ: ${s.darts} ดอก`,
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

      // Draw Corkboard & Booth
      ctx.clearRect(0, 0, 900, 480);
      ctx.fillStyle = '#1B1410';
      ctx.fillRect(0, 0, 900, 480);

      // Pegboard backing
      ctx.fillStyle = '#2B1F17';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(45, 45, 810, 310, 12);
      ctx.fill();
      ctx.stroke();

      // Balloons
      for (const b of s.balloons) {
        if (b.popped) continue;
        ctx.save();
        ctx.translate(b.x, b.y);
        // String
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, b.radius);
        ctx.lineTo(0, b.radius + 22);
        ctx.stroke();

        // Balloon body
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.radius * 0.88, b.radius, 0, 0, Math.PI * 2);
        ctx.fill();

        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.beginPath();
        ctx.ellipse(-b.radius * 0.28, -b.radius * 0.3, b.radius * 0.2, b.radius * 0.32, -0.35, 0, Math.PI * 2);
        ctx.fill();

        if (b.isGolden) {
          ctx.fillStyle = '#78350F';
          ctx.font = 'bold 14px "IBM Plex Sans Thai", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('2x', 0, 5);
        }
        ctx.restore();
      }

      // Live Aim Reticle
      const reticleY = 195 + (s.meterPos - 0.5) * 2 * 135;
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(s.aimX, reticleY, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s.aimX - 30, reticleY);
      ctx.lineTo(s.aimX + 30, reticleY);
      ctx.moveTo(s.aimX, reticleY - 30);
      ctx.lineTo(s.aimX, reticleY + 30);
      ctx.stroke();

      // Dart flash
      if (s.dartAnim) {
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(s.dartAnim.x, s.dartAnim.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles
      for (const p of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Bottom Timing Bar Gauge
      const barX = 180;
      const barY = 400;
      const barW = 540;
      const barH = 26;
      ctx.fillStyle = '#0F0D0C';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 13);
      ctx.fill();

      // Golden sweet zone in center
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.fillRect(barX + barW * 0.36, barY + 2, barW * 0.28, barH - 4);

      // Moving indicator needle
      const needleX = barX + s.meterPos * barW;
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.roundRect(needleX - 6, barY - 4, 12, barH + 8, 5);
      ctx.fill();

      ctx.fillStyle = '#D6D3D1';
      ctx.font = '13px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('แถบจับจังหวะปาลูกดอก — กดเมื่อเป้าตรงลูกโป่ง!', 450, 452);

      // Floating text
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
      <div className="relative overflow-hidden rounded-xl border border-amber-500/25 bg-[#120A07]">
        <canvas
          ref={canvasRef}
          width={900}
          height={480}
          onClick={throwDart}
          className="block w-full h-auto cursor-crosshair select-none touch-manipulation"
        />
      </div>
      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={throwDart}
          className="w-full sm:w-auto rounded-xl bg-amber-500 px-8 py-3 text-base font-bold text-stone-950 hover:bg-amber-400 active:scale-[0.98] transition-all cursor-pointer"
        >
          ปาลูกดอก (Spacebar / คลิก)
        </button>
      </div>
    </div>
  );
};
