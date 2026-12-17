import React, { useEffect, useRef, useCallback } from 'react';
import { MiniGameProps } from './CorkGunGame';
import { soundEngine } from '../audio/soundEngine';

interface LandmarkTarget {
  id: number;
  name: string;
  angle: number;
  captured: boolean;
}

const LANDMARKS: { name: string; angle: number }[] = [
  { name: 'ซุ้มประตูไฟงานวัด', angle: 0.7 },
  { name: 'เรือนไทยไม้สักริมน้ำ', angle: 2.0 },
  { name: 'พระธาตุเจดีย์ทองยามค่ำ', angle: 3.35 },
  { name: 'เวทีรำวงและโคมลอยคู่', angle: 4.8 },
];

export const FerrisWheelGame: React.FC<MiniGameProps> = ({ active, onHudUpdate, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    timeLeft: 36,
    finished: false,
    wheelAngle: 0,
    sway: 0, // -1 .. 1 balance
    windForce: 0.25,
    windTimer: 2.0,
    snapshots: [] as string[],
    landmarks: LANDMARKS.map((l, idx) => ({ id: idx + 1, name: l.name, angle: l.angle, captured: false })) as LandmarkTarget[],
    shutterFlash: 0,
    creakTimer: 0,
    floats: [] as { x: number; y: number; text: string; color: string; alpha: number }[],
    lastTick: 0,
    heldDir: 0 as -1 | 0 | 1,
  });

  const nudgeBalance = useCallback((dir: -1 | 1) => {
    const s = stateRef.current;
    if (!active || s.finished) return;
    s.sway = Math.max(-1, Math.min(1, s.sway + dir * 0.28));
  }, [active]);

  const takeSnapshot = useCallback(() => {
    const s = stateRef.current;
    if (!active || s.finished) return;

    s.shutterFlash = 1;
    soundEngine.playCameraClick();

    // Check if wheelAngle is close to any uncaptured landmark (or wrap modulo 2pi)
    const normWheel = ((s.wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let matched: LandmarkTarget | null = null;
    for (const lm of s.landmarks) {
      if (lm.captured) continue;
      const diff = Math.abs(normWheel - lm.angle);
      if (diff <= 0.42 || Math.abs(diff - Math.PI * 2) <= 0.42) {
        matched = lm;
        break;
      }
    }

    if (matched) {
      matched.captured = true;
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      s.hits += 1;
      const balanceBonus = Math.abs(s.sway) < 0.35 ? 60 : 20;
      const gained = 140 + balanceBonus;
      s.score += gained;
      s.snapshots.push(matched.name);

      s.floats.push({
        x: 450,
        y: 190,
        text: `บันทึกภาพ "${matched.name}" +${gained}`,
        color: '#FDE68A',
        alpha: 1,
      });
      soundEngine.speak(`ภาพสวยมากจ้า! เก็บภาพ ${matched.name} ได้แล้ว!`);
    } else {
      s.combo = 0;
      s.misses += 1;
      s.floats.push({
        x: 450,
        y: 210,
        text: 'รอให้จุดสำคัญเข้ากรอบสีทองก่อนกดถ่าย!',
        color: '#FBBF24',
        alpha: 1,
      });
    }

    onHudUpdate({
      score: s.score,
      combo: s.combo,
      timeLeft: Math.ceil(s.timeLeft),
      extraLabel: `ภาพถ่าย: ${s.snapshots.length}/4`,
    });
  }, [active, onHudUpdate]);

  useEffect(() => {
    onHudUpdate({
      score: 0,
      combo: 0,
      timeLeft: 36,
      extraLabel: 'ภาพถ่าย: 0/4',
    });
  }, [onHudUpdate]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        stateRef.current.heldDir = -1;
        nudgeBalance(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        stateRef.current.heldDir = 1;
        nudgeBalance(1);
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        takeSnapshot();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        stateRef.current.heldDir = 0;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [active, nudgeBalance, takeSnapshot]);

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
        s.wheelAngle += dt * 0.175;
        s.shutterFlash = Math.max(0, s.shutterFlash - dt * 4);

        s.creakTimer += dt;
        if (s.creakTimer >= 4.2) {
          s.creakTimer = 0;
          soundEngine.playWheelCreak();
        }

        // Gentle night wind gusts
        s.windTimer -= dt;
        if (s.windTimer <= 0) {
          s.windTimer = 2.4 + Math.random() * 1.6;
          s.windForce = (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.22);
        }

        s.sway += (s.windForce + s.heldDir * 0.65) * dt;
        s.sway = Math.max(-1, Math.min(1, s.sway));

        // Passive steady score when balanced in calm center
        if (Math.abs(s.sway) < 0.35) {
          s.score += dt * 14;
        }

        for (const f of s.floats) {
          f.y -= 26 * dt;
          f.alpha -= 1.0 * dt;
        }
        s.floats = s.floats.filter((f) => f.alpha > 0);

        onHudUpdate({
          score: Math.floor(s.score),
          combo: s.combo,
          timeLeft: Math.ceil(s.timeLeft),
          extraLabel: `ภาพถ่าย: ${s.snapshots.length}/4`,
        });

        if (s.timeLeft <= 0 && !s.finished) {
          s.finished = true;
          onFinish({
            score: Math.floor(s.score),
            maxCombo: s.maxCombo,
            hits: s.hits,
            misses: s.misses,
            snapshots: s.snapshots,
          });
        }
      }

      // Draw Panoramic Night Sky from Ferris Wheel
      ctx.clearRect(0, 0, 900, 480);
      const sky = ctx.createLinearGradient(0, 0, 0, 480);
      sky.addColorStop(0, '#090D1A');
      sky.addColorStop(0.6, '#171E38');
      sky.addColorStop(1, '#291D16');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 900, 480);

      // Ferris wheel height factor
      const elevation = Math.sin(s.wheelAngle * 0.5);
      const horizonY = 315 + elevation * 55;

      // Floating lanterns in sky
      for (let i = 0; i < 8; i++) {
        const lx = ((i * 125 + ts * 0.015) % 920) - 10;
        const ly = 75 + ((i * 47) % 130) + Math.sin(ts * 0.002 + i) * 8;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.beginPath();
        ctx.roundRect(lx - 6, ly - 8, 12, 16, 3);
        ctx.fill();
      }

      // Distant fairground lights & Temple Chedi & Teak house
      ctx.fillStyle = '#120F12';
      ctx.fillRect(0, horizonY, 900, 480 - horizonY);

      // Golden Chedi Spire
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.moveTo(640, horizonY);
      ctx.lineTo(665, horizonY - 95);
      ctx.lineTo(690, horizonY);
      ctx.closePath();
      ctx.fill();

      // Teak House Roof
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.moveTo(190, horizonY);
      ctx.lineTo(255, horizonY - 58);
      ctx.lineTo(320, horizonY);
      ctx.closePath();
      ctx.fill();

      // Warm fairground dots
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#FBBF24' : i % 3 === 1 ? '#FB7185' : '#34D399';
        ctx.beginPath();
        ctx.arc(30 + i * 32, horizonY + 18 + (i % 2) * 14, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Panoramic Landmark Viewfinder
      const normWheel = ((s.wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const activeLandmark = s.landmarks.find((lm) => {
        if (lm.captured) return false;
        const diff = Math.abs(normWheel - lm.angle);
        return diff <= 0.42 || Math.abs(diff - Math.PI * 2) <= 0.42;
      });

      ctx.save();
      ctx.translate(450, 185);
      ctx.rotate(s.sway * 0.14);

      // Camera viewfinder frame
      ctx.strokeStyle = activeLandmark ? '#FDE047' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = activeLandmark ? 4 : 2;
      ctx.strokeRect(-165, -95, 330, 190);

      if (activeLandmark) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.15)';
        ctx.fillRect(-165, -95, 330, 190);
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 18px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`พร้อมถ่ายภาพ: ${activeLandmark.name}`, 0, -108);
      } else {
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '14px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ชมวิวงานวัด... รอจุดสำคัญเข้ากรอบสีทอง', 0, -108);
      }
      ctx.restore();

      // Gondola Balance Meter at Bottom
      const meterX = 270;
      const meterY = 415;
      const meterW = 360;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(meterX, meterY, meterW, 24, 12);
      ctx.fill();

      ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
      ctx.fillRect(meterX + meterW * 0.33, meterY + 2, meterW * 0.34, 20);

      const dotX = meterX + ((s.sway + 1) / 2) * meterW;
      ctx.fillStyle = Math.abs(s.sway) < 0.35 ? '#34D399' : '#F59E0B';
      ctx.beginPath();
      ctx.arc(dotX, meterY + 12, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E7E5E4';
      ctx.font = '13px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `สมดุลกระเช้าต้านลม (${s.windForce > 0 ? 'ลมพัดขวา →' : '← ลมพัดซ้าย'}) — กด ← / → ประคองให้อยู่ตรงกลาง`,
        450,
        400
      );

      if (s.shutterFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${s.shutterFlash * 0.55})`;
        ctx.fillRect(0, 0, 900, 480);
      }

      for (const f of s.floats) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.alpha);
        ctx.font = 'bold 19px "IBM Plex Sans Thai", sans-serif';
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
      <div className="relative overflow-hidden rounded-xl border border-amber-500/25 bg-[#090D1A]">
        <canvas ref={canvasRef} width={900} height={480} className="block w-full h-auto select-none" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => nudgeBalance(-1)}
          className="rounded-xl border border-amber-500/35 bg-[#191614] py-3 text-sm sm:text-base font-bold text-amber-100 hover:bg-amber-500/20 cursor-pointer"
        >
          ← เอียงซ้าย
        </button>
        <button
          type="button"
          onClick={takeSnapshot}
          className="rounded-xl bg-amber-500 py-3 text-sm sm:text-base font-bold text-stone-950 hover:bg-amber-400 active:scale-[0.98] transition-all cursor-pointer"
        >
          ถ่ายภาพมุมสูง (Space)
        </button>
        <button
          type="button"
          onClick={() => nudgeBalance(1)}
          className="rounded-xl border border-amber-500/35 bg-[#191614] py-3 text-sm sm:text-base font-bold text-amber-100 hover:bg-amber-500/20 cursor-pointer"
        >
          เอียงขวา →
        </button>
      </div>
    </div>
  );
};
