import React, { useEffect, useRef, useCallback } from 'react';
import { MiniGameProps } from './CorkGunGame';
import { soundEngine } from '../audio/soundEngine';
import { MC_HIT_QUOTES, MC_MISS_QUOTES } from '../data/fairData';

interface FloatingEgg {
  id: number;
  angle: number;
  radius: number;
  speed: number;
  kind: 'normal' | 'thai' | 'golden';
  color: string;
}

export const EggScoopGame: React.FC<MiniGameProps> = ({ active, onHudUpdate, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    scoopsLeft: 6,
    timeLeft: 40,
    finished: false,
    isHolding: false,
    paperIntegrity: 100, // 0..100
    scoopX: 450,
    scoopY: 250,
    eggs: [] as FloatingEgg[],
    floats: [] as { x: number; y: number; text: string; color: string; alpha: number }[],
    lastTick: 0,
    nextId: 1,
    ripplePhase: 0,
  });

  const populateEggs = useCallback(() => {
    const s = stateRef.current;
    const colors = ['#F472B6', '#38BDF8', '#34D399', '#A78BFA', '#FB7185'];
    s.eggs = [];
    for (let i = 0; i < 9; i++) {
      const r = Math.random();
      const kind: FloatingEgg['kind'] = r > 0.8 ? 'golden' : r > 0.5 ? 'thai' : 'normal';
      s.eggs.push({
        id: s.nextId++,
        angle: (Math.PI * 2 * i) / 9,
        radius: 65 + (i % 3) * 52,
        speed: 0.72 + (i % 3) * 0.2,
        kind,
        color: kind === 'golden' ? '#FBBF24' : colors[i % colors.length],
      });
    }
  }, []);

  const beginDip = useCallback(() => {
    const s = stateRef.current;
    if (!active || s.finished || s.isHolding || s.scoopsLeft <= 0) return;
    s.isHolding = true;
    soundEngine.playWaterDip();
  }, [active]);

  const releaseLift = useCallback(() => {
    const s = stateRef.current;
    if (!active || s.finished || !s.isHolding) return;
    s.isHolding = false;

    if (s.paperIntegrity <= 0) {
      return;
    }

    const centerX = 450;
    const centerY = 235;
    let caught: FloatingEgg | null = null;
    let bestDist = Infinity;

    for (const egg of s.eggs) {
      const ex = centerX + Math.cos(egg.angle) * egg.radius;
      const ey = centerY + Math.sin(egg.angle) * (egg.radius * 0.65);
      const dist = Math.hypot(ex - s.scoopX, ey - s.scoopY);
      if (dist <= 38 && dist < bestDist) {
        bestDist = dist;
        caught = egg;
      }
    }

    if (caught) {
      s.eggs = s.eggs.filter((e) => e.id !== caught!.id);
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      s.hits += 1;

      const base = caught.kind === 'golden' ? 170 : caught.kind === 'thai' ? 120 : 85;
      const gained = base + Math.min(s.combo - 1, 5) * 20;
      s.score += gained;
      soundEngine.playEggCatch();

      const ex = centerX + Math.cos(caught.angle) * caught.radius;
      const ey = centerY + Math.sin(caught.angle) * (caught.radius * 0.65);
      s.floats.push({
        x: ex,
        y: ey - 20,
        text: caught.kind === 'golden' ? `ไข่ทองคำ! +${gained}` : `ช้อนได้! +${gained}`,
        color: '#34D399',
        alpha: 1,
      });

      // Spawn replacement egg
      const r = Math.random();
      const kind: FloatingEgg['kind'] = r > 0.78 ? 'golden' : r > 0.45 ? 'thai' : 'normal';
      s.eggs.push({
        id: s.nextId++,
        angle: Math.random() * Math.PI * 2,
        radius: 65 + Math.floor(Math.random() * 3) * 52,
        speed: 0.75 + Math.random() * 0.45,
        kind,
        color: kind === 'golden' ? '#FBBF24' : '#38BDF8',
      });

      if (s.combo % 3 === 0) {
        soundEngine.speak(MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)]);
      }
      // Recover slight integrity for dry lift
      s.paperIntegrity = Math.min(100, s.paperIntegrity + 12);
    } else {
      s.combo = 0;
      s.misses += 1;
      s.floats.push({
        x: s.scoopX,
        y: s.scoopY - 24,
        text: 'ยกว่างเปล่า! เล็งตรงไข่ก่อนปล่อย',
        color: '#FBBF24',
        alpha: 1,
      });
    }

    onHudUpdate({
      score: s.score,
      combo: s.combo,
      timeLeft: Math.ceil(s.timeLeft),
      extraLabel: `ช้อนกระดาษ: ${s.scoopsLeft} อัน`,
    });
  }, [active, onHudUpdate]);

  useEffect(() => {
    populateEggs();
    onHudUpdate({
      score: 0,
      combo: 0,
      timeLeft: 40,
      extraLabel: `ช้อนกระดาษ: ${stateRef.current.scoopsLeft} อัน`,
    });
  }, [onHudUpdate, populateEggs]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        beginDip();
      }
      const s = stateRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') s.scoopX = Math.max(250, s.scoopX - 24);
      if (e.code === 'ArrowRight' || e.code === 'KeyD') s.scoopX = Math.min(650, s.scoopX + 24);
      if (e.code === 'ArrowUp' || e.code === 'KeyW') s.scoopY = Math.max(120, s.scoopY - 24);
      if (e.code === 'ArrowDown' || e.code === 'KeyS') s.scoopY = Math.min(350, s.scoopY + 24);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        releaseLift();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [active, beginDip, releaseLift]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    stateRef.current.scoopX = Math.max(240, Math.min(660, (e.clientX - rect.left) * scaleX));
    stateRef.current.scoopY = Math.max(115, Math.min(355, (e.clientY - rect.top) * scaleY));
  };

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
        s.ripplePhase += dt * 2.5;

        for (const egg of s.eggs) {
          egg.angle += egg.speed * dt;
        }

        if (s.isHolding) {
          s.paperIntegrity -= 38 * dt;
          if (s.paperIntegrity <= 0) {
            s.paperIntegrity = 0;
            s.isHolding = false;
            s.scoopsLeft -= 1;
            s.combo = 0;
            s.misses += 1;
            soundEngine.playPaperTear();
            s.floats.push({
              x: s.scoopX,
              y: s.scoopY - 25,
              text: 'แคว่ก! ช้อนกระดาษขาด!',
              color: '#FB7185',
              alpha: 1,
            });
            soundEngine.speak(MC_MISS_QUOTES[Math.floor(Math.random() * MC_MISS_QUOTES.length)]);

            if (s.scoopsLeft > 0) {
              s.paperIntegrity = 100;
            } else {
              s.finished = true;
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
          f.y -= 30 * dt;
          f.alpha -= 1.15 * dt;
        }
        s.floats = s.floats.filter((f) => f.alpha > 0);

        onHudUpdate({
          score: s.score,
          combo: s.combo,
          timeLeft: Math.ceil(s.timeLeft),
          extraLabel: `ช้อนกระดาษ: ${s.scoopsLeft} อัน`,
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

      // Draw Water Tub
      ctx.clearRect(0, 0, 900, 480);
      ctx.fillStyle = '#13100E';
      ctx.fillRect(0, 0, 900, 480);

      const cx = 450;
      const cy = 235;

      // Wooden/metal tub rim
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 265, 175, 0, 0, Math.PI * 2);
      ctx.fill();

      const waterGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
      waterGrad.addColorStop(0, '#0EA5E9');
      waterGrad.addColorStop(0.65, '#0369A1');
      waterGrad.addColorStop(1, '#0C4A6E');
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 245, 158, 0, 0, Math.PI * 2);
      ctx.fill();

      // Swirling ripples
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.16)';
      ctx.lineWidth = 2;
      [75, 130, 185].forEach((r, idx) => {
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          r + Math.sin(s.ripplePhase + idx) * 4,
          r * 0.65 + Math.cos(s.ripplePhase + idx) * 3,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      });

      // Draw Eggs
      for (const egg of s.eggs) {
        const ex = cx + Math.cos(egg.angle) * egg.radius;
        const ey = cy + Math.sin(egg.angle) * (egg.radius * 0.65);

        ctx.save();
        ctx.translate(ex, ey);
        ctx.fillStyle = egg.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 13, 17, 0.2, 0, Math.PI * 2);
        ctx.fill();

        if (egg.kind === 'thai' || egg.kind === 'golden') {
          ctx.strokeStyle = egg.kind === 'golden' ? '#FEF08A' : '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-10, 0);
          ctx.lineTo(10, 0);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(-4, -5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Paper Scoop (กระชอนกระดาษ)
      ctx.save();
      ctx.translate(s.scoopX, s.scoopY + (s.isHolding ? 10 : 0));
      const scale = s.isHolding ? 0.96 : 1.05;
      ctx.scale(scale, scale);

      // Handle
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, 18);
      ctx.lineTo(82, 74);
      ctx.stroke();

      // Rim
      ctx.strokeStyle = s.isHolding ? '#FDE047' : '#F8FAFC';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();

      // Paper mesh transparency reflects integrity
      ctx.fillStyle = s.isHolding
        ? `rgba(254, 240, 138, ${Math.max(0.12, (s.paperIntegrity / 100) * 0.55)})`
        : 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Integrity Meter
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.roundRect(270, 426, 360, 20, 10);
      ctx.fill();
      const integColor = s.paperIntegrity > 50 ? '#34D399' : s.paperIntegrity > 25 ? '#FBBF24' : '#EF4444';
      ctx.fillStyle = integColor;
      ctx.beginPath();
      ctx.roundRect(272, 428, Math.max(0, (s.paperIntegrity / 100) * 356), 16, 8);
      ctx.fill();

      ctx.fillStyle = '#E7E5E4';
      ctx.font = '13px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`ความทนทานช้อนกระดาษ: ${Math.ceil(s.paperIntegrity)}% — เลื่อนเมาส์วางใต้ไข่ กดค้างเพื่อช้อน แล้วปล่อยก่อนขาด`, 450, 415);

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
      <div className="relative overflow-hidden rounded-xl border border-amber-500/25 bg-[#0F0C0A]">
        <canvas
          ref={canvasRef}
          width={900}
          height={480}
          onPointerMove={handlePointerMove}
          onPointerDown={beginDip}
          onPointerUp={releaseLift}
          onPointerLeave={releaseLift}
          className="block w-full h-auto cursor-pointer select-none touch-none"
        />
      </div>
      <div className="flex items-center justify-center">
        <button
          type="button"
          onPointerDown={beginDip}
          onPointerUp={releaseLift}
          onPointerLeave={releaseLift}
          className="w-full sm:w-auto rounded-xl bg-amber-500 px-8 py-3 text-base font-bold text-stone-950 hover:bg-amber-400 active:scale-[0.98] transition-all cursor-pointer select-none touch-none"
        >
          กดค้างเพื่อจุ่มช้อน — ปล่อยเพื่อยกไข่ (Spacebar / เมาส์)
        </button>
      </div>
    </div>
  );
};
