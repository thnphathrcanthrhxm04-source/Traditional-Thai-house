import React, { useEffect, useRef, useCallback } from 'react';
import { MiniGameProps } from './CorkGunGame';
import { soundEngine } from '../audio/soundEngine';
import { MC_HIT_QUOTES, MC_MISS_QUOTES } from '../data/fairData';

interface BeatNote {
  id: number;
  side: 'left' | 'right';
  targetTime: number;
  hit: boolean;
  missed: boolean;
}

export const SackRaceGame: React.FC<MiniGameProps> = ({ active, onHudUpdate, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    timeLeft: 36,
    elapsed: 0,
    finished: false,
    playerProgress: 0, // 0..100
    rival1Progress: 0,
    rival2Progress: 0,
    playerHopAnim: 0,
    stumbleTimer: 0,
    notes: [] as BeatNote[],
    nextBeatTime: 0.9,
    nextNoteId: 1,
    nextSide: 'left' as 'left' | 'right',
    floats: [] as { x: number; y: number; text: string; color: string; alpha: number }[],
    lastTick: 0,
  });

  const handleStep = useCallback(
    (side: 'left' | 'right') => {
      const s = stateRef.current;
      if (!active || s.finished) return;

      // Find nearest unhit note matching or close to current elapsed
      const candidate = s.notes.find(
        (n) => !n.hit && !n.missed && Math.abs(n.targetTime - s.elapsed) <= 0.28
      );

      if (candidate && candidate.side === side) {
        candidate.hit = true;
        const delta = Math.abs(candidate.targetTime - s.elapsed);
        const perfect = delta <= 0.11;

        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        s.hits += 1;
        s.playerHopAnim = 1;

        const stepGain = perfect ? 4.4 : 3.2;
        s.playerProgress = Math.min(100, s.playerProgress + stepGain);

        const gained = (perfect ? 110 : 75) + Math.min(s.combo - 1, 6) * 15;
        s.score += gained;
        soundEngine.playSackHop(true);

        s.floats.push({
          x: 120 + (s.playerProgress / 100) * 640,
          y: 235,
          text: perfect ? `จังหวะเป๊ะ! +${gained}` : `กระโดด! +${gained}`,
          color: perfect ? '#FDE68A' : '#34D399',
          alpha: 1,
        });

        if (s.combo > 0 && s.combo % 5 === 0) {
          soundEngine.speak(MC_HIT_QUOTES[Math.floor(Math.random() * MC_HIT_QUOTES.length)]);
        }

        if (s.playerProgress >= 100 && !s.finished) {
          s.finished = true;
          s.score += Math.ceil(s.timeLeft) * 15;
          soundEngine.speak('เข้าเส้นชัยแล้วจ้า! เสียงปรบมือให้ผู้ชนะหน่อยพี่น้อง!');
          window.setTimeout(() => {
            onFinish({
              score: s.score,
              maxCombo: s.maxCombo,
              hits: s.hits,
              misses: s.misses,
            });
          }, 500);
        }
      } else {
        // Stumble on wrong side or off-beat
        if (candidate && candidate.side !== side) {
          candidate.missed = true;
        }
        s.combo = 0;
        s.misses += 1;
        s.stumbleTimer = 0.35;
        soundEngine.playSackHop(false);
        s.floats.push({
          x: 120 + (s.playerProgress / 100) * 640,
          y: 245,
          text: 'สะดุดจังหวะ!',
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
        extraLabel: `ระยะทาง: ${Math.floor(s.playerProgress)}%`,
      });
    },
    [active, onFinish, onHudUpdate]
  );

  useEffect(() => {
    onHudUpdate({
      score: 0,
      combo: 0,
      timeLeft: 36,
      extraLabel: 'ระยะทาง: 0%',
    });
  }, [onHudUpdate]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        handleStep('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        handleStep('right');
      } else if (e.code === 'Space') {
        e.preventDefault();
        const s = stateRef.current;
        const next = s.notes.find((n) => !n.hit && !n.missed);
        handleStep(next ? next.side : 'left');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, handleStep]);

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
        s.elapsed += dt;
        s.timeLeft = Math.max(0, s.timeLeft - dt);
        s.playerHopAnim = Math.max(0, s.playerHopAnim - dt * 4.2);
        s.stumbleTimer = Math.max(0, s.stumbleTimer - dt);

        // Spawn rhythm notes at ~94 BPM (0.64s)
        while (s.nextBeatTime < s.elapsed + 2.4) {
          s.notes.push({
            id: s.nextNoteId++,
            side: s.nextSide,
            targetTime: s.nextBeatTime,
            hit: false,
            missed: false,
          });
          s.nextSide = s.nextSide === 'left' ? 'right' : 'left';
          s.nextBeatTime += 0.64;
        }

        // Mark missed notes and play metronome drum pulse
        for (const n of s.notes) {
          if (!n.hit && !n.missed && s.elapsed - n.targetTime > 0.28) {
            n.missed = true;
            s.combo = 0;
            s.misses += 1;
          }
        }
        s.notes = s.notes.filter((n) => s.elapsed - n.targetTime < 1.0);

        // Rival racers hop steadily
        s.rival1Progress = Math.min(98, s.rival1Progress + dt * 2.55);
        s.rival2Progress = Math.min(96, s.rival2Progress + dt * 2.25);

        for (const f of s.floats) {
          f.y -= 28 * dt;
          f.alpha -= 1.2 * dt;
        }
        s.floats = s.floats.filter((f) => f.alpha > 0);

        onHudUpdate({
          score: s.score,
          combo: s.combo,
          timeLeft: Math.ceil(s.timeLeft),
          extraLabel: `ระยะทาง: ${Math.floor(s.playerProgress)}%`,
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

      // Render Temple Courtyard Dirt Track
      ctx.clearRect(0, 0, 900, 480);
      const sky = ctx.createLinearGradient(0, 0, 0, 220);
      sky.addColorStop(0, '#101526');
      sky.addColorStop(1, '#1E253B');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 900, 220);

      // Temple courtyard ground
      ctx.fillStyle = '#3B281B';
      ctx.fillRect(0, 210, 900, 270);

      // Lane dividers
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.22)';
      ctx.setLineDash([12, 10]);
      [255, 305].forEach((ly) => {
        ctx.beginPath();
        ctx.moveTo(60, ly);
        ctx.lineTo(830, ly);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Finish Ribbon
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(775, 195, 6, 155);
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 13px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('เส้นชัย', 778, 186);

      // Draw Racers (Rival 1, Rival 2, Player)
      const drawRacer = (
        progress: number,
        y: number,
        shirtColor: string,
        label: string,
        hopVal: number,
        isPlayer: boolean
      ) => {
        const x = 110 + (progress / 100) * 655;
        const hopOffset = Math.sin(hopVal * Math.PI) * 26;
        ctx.save();
        ctx.translate(x, y - hopOffset);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 26 + hopOffset, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Burlap Sack
        ctx.fillStyle = '#B4834E';
        ctx.beginPath();
        ctx.roundRect(-14, -4, 28, 30, 6);
        ctx.fill();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Shirt & Head
        ctx.fillStyle = shirtColor;
        ctx.fillRect(-10, -22, 20, 18);
        ctx.fillStyle = '#FCD34D';
        ctx.beginPath();
        ctx.arc(0, -32, 10, 0, Math.PI * 2);
        ctx.fill();

        if (isPlayer) {
          // Red Thai headband
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(-10, -38, 20, 5);
        }

        ctx.fillStyle = isPlayer ? '#FDE68A' : '#CBD5E1';
        ctx.font = '12px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, 0, -48);
        ctx.restore();
      };

      drawRacer(s.rival1Progress, 232, '#38BDF8', 'คู่แข่ง ๑', Math.abs(Math.sin(s.elapsed * 5)), false);
      drawRacer(s.rival2Progress, 282, '#F472B6', 'คู่แข่ง ๒', Math.abs(Math.cos(s.elapsed * 4.5)), false);
      drawRacer(
        s.playerProgress,
        332,
        s.stumbleTimer > 0 ? '#EF4444' : '#F59E0B',
        'คุณ',
        s.playerHopAnim,
        true
      );

      // Rhythm Beat Track at Bottom
      const trackY = 416;
      const targetX = 210;
      ctx.fillStyle = '#141110';
      ctx.beginPath();
      ctx.roundRect(70, trackY - 34, 760, 68, 14);
      ctx.fill();

      // Target Beat Ring
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(targetX, trackY, 24, 0, Math.PI * 2);
      ctx.stroke();

      // Notes sliding from right to targetX
      for (const n of s.notes) {
        if (n.hit || n.missed) continue;
        const timeDiff = n.targetTime - s.elapsed;
        const nx = targetX + timeDiff * 310;
        if (nx < 95 || nx > 815) continue;

        const isLeft = n.side === 'left';
        ctx.fillStyle = isLeft ? '#38BDF8' : '#FB7185';
        ctx.beginPath();
        ctx.arc(nx, trackY, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 14px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isLeft ? '← ซ้าย' : 'ขวา →', nx, trackY + 5);
      }

      for (const f of s.floats) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.alpha);
        ctx.font = 'bold 18px "IBM Plex Sans Thai", sans-serif';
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
      <div className="relative overflow-hidden rounded-xl border border-amber-500/25 bg-[#120D0A]">
        <canvas ref={canvasRef} width={900} height={480} className="block w-full h-auto select-none" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleStep('left')}
          className="rounded-xl border border-sky-400/40 bg-sky-500/20 py-3.5 text-base font-bold text-sky-100 hover:bg-sky-500/30 active:scale-[0.98] transition-all cursor-pointer"
        >
          ← ก้าวซ้าย (ArrowLeft / A)
        </button>
        <button
          type="button"
          onClick={() => handleStep('right')}
          className="rounded-xl border border-rose-400/40 bg-rose-500/20 py-3.5 text-base font-bold text-rose-100 hover:bg-rose-500/30 active:scale-[0.98] transition-all cursor-pointer"
        >
          ก้าวขวา (ArrowRight / D) →
        </button>
      </div>
    </div>
  );
};
