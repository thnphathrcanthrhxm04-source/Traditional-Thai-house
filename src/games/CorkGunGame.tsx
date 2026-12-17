import React, { useEffect, useRef, useCallback } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { MC_HIT_QUOTES, MC_MISS_QUOTES } from '../data/fairData';

export interface MiniGameProps {
  active: boolean;
  onHudUpdate: (hud: { score: number; combo: number; timeLeft: number; extraLabel?: string }) => void;
  onFinish: (result: { score: number; maxCombo: number; hits: number; misses: number; snapshots?: string[] }) => void;
}

interface TargetItem {
  id: number;
  lane: 0 | 1;
  x: number;
  y: number;
  vx: number;
  kind: 'bottle' | 'doll' | 'goldenDoll';
  width: number;
  height: number;
  hit: boolean;
  fallVy: number;
  fallRot: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
}

export const CorkGunGame: React.FC<MiniGameProps> = ({ active, onHudUpdate, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    ammo: 14,
    timeLeft: 35,
    finished: false,
    targets: [] as TargetItem[],
    nextId: 1,
    recoil: 0,
    muzzleFlash: 0,
    floats: [] as FloatingText[],
    lastTick: 0,
    spawnTimer: 0,
  });

  const fireShot = useCallback(() => {
    const s = stateRef.current;
    if (!active || s.finished || s.ammo <= 0) return;

    s.ammo -= 1;
    s.recoil = 1;
    s.muzzleFlash = 1;
    soundEngine.playCorkPop();

    const sightX = 450;
    const sightYTop = 165;
    const sightYBot = 305;

    // Find closest unhit target near center sightline (either top or bottom shelf)
    let bestTarget: TargetItem | null = null;
    let bestDist = Infinity;

    for (const t of s.targets) {
      if (t.hit) continue;
      const dx = Math.abs(t.x - sightX);
      const hitRadius = t.width * 0.65 + 16;
      if (dx <= hitRadius && dx < bestDist) {
        bestDist = dx;
        bestTarget = t;
      }
    }

    if (bestTarget) {
      bestTarget.hit = true;
      bestTarget.fallVy = -220;
      const isBullseye = bestDist <= 16;
      const basePoints = bestTarget.kind === 'goldenDoll' ? 160 : bestTarget.kind === 'doll' ? 110 : 80;
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      s.hits += 1;

      const gained = basePoints + (isBullseye ? 40 : 0) + Math.min(s.combo - 1, 5) * 20;
      s.score += gained;
      soundEngine.playBottleClink();

      s.floats.push({
        x: bestTarget.x,
        y: bestTarget.y - 30,
        text: isBullseye ? `เป๊ะกลางเป้า +${gained}` : `โดน! +${gained}`,
        color: bestTarget.kind === 'goldenDoll' ? '#FDE68A' : '#34D399',
        alpha: 1,
      });

      if (s.combo > 0 && s.combo % 3 === 0) {
        const quote = MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)];
        soundEngine.speak(`${quote} คอมโบ ${s.combo} แล้วจ้า!`);
      }
    } else {
      s.combo = 0;
      s.misses += 1;
      s.floats.push({
        x: sightX,
        y: (sightYTop + sightYBot) / 2,
        text: 'วืด! รอจังหวะตรงกลาง',
        color: '#FB7185',
        alpha: 1,
      });
      if (s.misses % 3 === 0) {
        soundEngine.speak(MC_MISS_QUOTES[Math.floor(Math.random() * MC_MISS_QUOTES.length)]);
      }
    }

    onHudUpdate({
      score: s.score,
      combo: s.combo,
      timeLeft: Math.ceil(s.timeLeft),
      extraLabel: `กระสุนจุกไม้ก๊อก: ${s.ammo} นัด`,
    });

    if (s.ammo <= 0) {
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
  }, [active, onFinish, onHudUpdate]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') {
        e.preventDefault();
        fireShot();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, fireShot]);

  useEffect(() => {
    const s = stateRef.current;
    // Initial targets
    s.targets = [
      { id: 1, lane: 0, x: 180, y: 175, vx: 155, kind: 'bottle', width: 34, height: 64, hit: false, fallVy: 0, fallRot: 0 },
      { id: 2, lane: 0, x: 640, y: 175, vx: 155, kind: 'doll', width: 40, height: 58, hit: false, fallVy: 0, fallRot: 0 },
      { id: 3, lane: 1, x: 320, y: 310, vx: -185, kind: 'goldenDoll', width: 42, height: 62, hit: false, fallVy: 0, fallRot: 0 },
      { id: 4, lane: 1, x: 760, y: 310, vx: -185, kind: 'bottle', width: 34, height: 64, hit: false, fallVy: 0, fallRot: 0 },
    ];
    s.nextId = 5;

    onHudUpdate({
      score: 0,
      combo: 0,
      timeLeft: 35,
      extraLabel: `กระสุนจุกไม้ก๊อก: ${s.ammo} นัด`,
    });
  }, [onHudUpdate]);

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
        s.recoil = Math.max(0, s.recoil - dt * 5);
        s.muzzleFlash = Math.max(0, s.muzzleFlash - dt * 7);
        s.spawnTimer += dt;

        if (s.spawnTimer >= 1.25) {
          s.spawnTimer = 0;
          const lane: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
          const r = Math.random();
          const kind: TargetItem['kind'] = r > 0.8 ? 'goldenDoll' : r > 0.4 ? 'doll' : 'bottle';
          const speed = (lane === 0 ? 1 : -1) * (150 + Math.random() * 95);
          s.targets.push({
            id: s.nextId++,
            lane,
            x: lane === 0 ? -40 : 940,
            y: lane === 0 ? 175 : 310,
            vx: speed,
            kind,
            width: kind === 'bottle' ? 34 : 42,
            height: 62,
            hit: false,
            fallVy: 0,
            fallRot: 0,
          });
        }

        // Update targets
        for (const t of s.targets) {
          if (!t.hit) {
            t.x += t.vx * dt;
          } else {
            t.fallVy += 880 * dt;
            t.y += t.fallVy * dt;
            t.fallRot += (t.vx >= 0 ? 4 : -4) * dt;
          }
        }
        s.targets = s.targets.filter((t) => t.x > -100 && t.x < 1000 && t.y < 520);

        // Floats
        for (const f of s.floats) {
          f.y -= 35 * dt;
          f.alpha -= 1.15 * dt;
        }
        s.floats = s.floats.filter((f) => f.alpha > 0);

        onHudUpdate({
          score: s.score,
          combo: s.combo,
          timeLeft: Math.ceil(s.timeLeft),
          extraLabel: `กระสุนจุกไม้ก๊อก: ${s.ammo} นัด`,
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

      // Draw Wooden Booth Backdrop
      ctx.clearRect(0, 0, 900, 480);
      const bgGrad = ctx.createLinearGradient(0, 0, 0, 480);
      bgGrad.addColorStop(0, '#2B1A12');
      bgGrad.addColorStop(1, '#140B08');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 900, 480);

      // Warm fairy lights along top booth beam
      ctx.fillStyle = '#3F2316';
      ctx.fillRect(0, 0, 900, 52);
      for (let i = 0; i < 15; i++) {
        const bx = 35 + i * 59;
        const glow = ctx.createRadialGradient(bx, 48, 2, bx, 48, 26);
        glow.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
        glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, 48, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(bx, 48, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Two wooden shelves
      [208, 343].forEach((sy) => {
        ctx.fillStyle = '#5C3422';
        ctx.fillRect(20, sy, 860, 14);
        ctx.fillStyle = '#3D2014';
        ctx.fillRect(20, sy + 14, 860, 8);
      });

      // Center vertical alignment guide strip
      ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
      ctx.fillRect(422, 65, 56, 320);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(450, 70);
      ctx.lineTo(450, 385);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw targets
      for (const t of s.targets) {
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.fallRot);

        if (t.kind === 'bottle') {
          // Thai glass bottle
          ctx.fillStyle = '#059669';
          ctx.beginPath();
          ctx.roundRect(-14, -14, 28, 46, 5);
          ctx.fill();
          ctx.fillStyle = '#10B981';
          ctx.fillRect(-6, -32, 12, 20);
          ctx.fillStyle = '#FDE68A';
          ctx.fillRect(-10, 0, 20, 16);
          ctx.fillStyle = '#DC2626';
          ctx.fillRect(-7, -34, 14, 5);
        } else {
          // Painted plaster doll / golden doll
          const isGold = t.kind === 'goldenDoll';
          ctx.fillStyle = isGold ? '#FBBF24' : '#F472B6';
          ctx.beginPath();
          ctx.roundRect(-15, -6, 30, 38, 10);
          ctx.fill();
          ctx.fillStyle = isGold ? '#FEF08A' : '#FDE68A';
          ctx.beginPath();
          ctx.arc(0, -18, 14, 0, Math.PI * 2);
          ctx.fill();
          // Crown / hair bun
          ctx.fillStyle = isGold ? '#D97706' : '#1E1B18';
          ctx.beginPath();
          ctx.arc(0, -31, 6, 0, Math.PI * 2);
          ctx.fill();
          // Eyes
          ctx.fillStyle = '#1C1917';
          ctx.beginPath();
          ctx.arc(-5, -18, 2, 0, Math.PI * 2);
          ctx.arc(5, -18, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Center Bullseye Crosshair
      [175, 310].forEach((cy) => {
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(450, cy, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath();
        ctx.arc(450, cy, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Cork Gun Foreground
      ctx.save();
      const recoilY = s.recoil * 18;
      ctx.translate(450, 465 + recoilY);
      if (s.muzzleFlash > 0) {
        ctx.fillStyle = `rgba(253, 224, 71, ${s.muzzleFlash * 0.7})`;
        ctx.beginPath();
        ctx.arc(0, -68, 22 * s.muzzleFlash, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.roundRect(-14, -55, 28, 75, 6);
      ctx.fill();
      ctx.fillStyle = '#451A03';
      ctx.fillRect(-7, -70, 14, 32);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-4, -72, 8, 6);
      ctx.restore();

      // Floating texts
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
          onClick={fireShot}
          className="block w-full h-auto cursor-crosshair select-none touch-manipulation"
        />
      </div>
      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={fireShot}
          className="w-full sm:w-auto rounded-xl bg-amber-500 px-8 py-3 text-base font-bold text-stone-950 hover:bg-amber-400 active:scale-[0.98] transition-all cursor-pointer"
        >
          ลั่นไกปืนจุกน้ำปลา (Spacebar / คลิก)
        </button>
      </div>
    </div>
  );
};
