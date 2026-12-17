import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Radio } from 'lucide-react';
import { StageConfig, StageOutcome } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { CorkGunGame } from '../games/CorkGunGame';
import { BalloonDartGame } from '../games/BalloonDartGame';
import { EggScoopGame } from '../games/EggScoopGame';
import { SackRaceGame } from '../games/SackRaceGame';
import { HauntedHouseGame } from '../games/HauntedHouseGame';
import { FerrisWheelGame } from '../games/FerrisWheelGame';

interface StageRunnerProps {
  stage: StageConfig;
  announcerText: string;
  onBackToMap: () => void;
  onComplete: (outcome: StageOutcome) => void;
}

export const StageRunner: React.FC<StageRunnerProps> = ({
  stage,
  announcerText,
  onBackToMap,
  onComplete,
}) => {
  const [countdown, setCountdown] = useState<number>(3);
  const [active, setActive] = useState<boolean>(false);
  const [hud, setHud] = useState<{
    score: number;
    combo: number;
    timeLeft: number;
    extraLabel?: string;
  }>({
    score: 0,
    combo: 0,
    timeLeft: 35,
  });

  useEffect(() => {
    setCountdown(3);
    setActive(false);
    soundEngine.speak(stage.mcIntro);

    const t1 = window.setTimeout(() => {
      setCountdown(2);
      soundEngine.playCountdown(false);
    }, 900);
    const t2 = window.setTimeout(() => {
      setCountdown(1);
      soundEngine.playCountdown(false);
    }, 1800);
    const t3 = window.setTimeout(() => {
      setCountdown(0);
      setActive(true);
      soundEngine.playCountdown(true);
    }, 2650);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [stage]);

  const handleHudUpdate = useCallback(
    (next: { score: number; combo: number; timeLeft: number; extraLabel?: string }) => {
      setHud(next);
    },
    []
  );

  const handleFinish = useCallback(
    (res: { score: number; maxCombo: number; hits: number; misses: number; snapshots?: string[] }) => {
      setActive(false);
      const totalAttempts = res.hits + res.misses;
      const accuracy = totalAttempts > 0 ? Math.round((res.hits / totalAttempts) * 100) : 100;
      const passed = res.score >= stage.targetScore;

      let stars: 1 | 2 | 3 = 1;
      if (res.score >= stage.targetScore * 1.45) stars = 3;
      else if (res.score >= stage.targetScore) stars = 2;

      if (passed) {
        soundEngine.playFanfare();
        soundEngine.speak(stage.mcSuccess);
      } else {
        soundEngine.playMiss();
        soundEngine.speak(stage.mcEncourage);
      }

      onComplete({
        stageId: stage.id,
        score: res.score,
        maxCombo: res.maxCombo,
        hits: res.hits,
        misses: res.misses,
        accuracy,
        passed,
        stars,
        snapshots: res.snapshots,
      });
    },
    [onComplete, stage]
  );

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {/* Top Stage HUD */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/20 bg-[#141115]/95 px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBackToMap();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-800 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>แผนที่</span>
          </button>
          <div>
            <div className="text-xs text-stone-400">
              ด่านที่ {stage.number} · เป้าหมาย {stage.targetScore.toLocaleString()} แต้ม
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-amber-100">{stage.title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm">
          {hud.extraLabel && <span className="text-stone-300">{hud.extraLabel}</span>}
          <div>
            <span className="text-stone-400 mr-1.5">คอมโบ:</span>
            <span className="font-mono-num font-bold text-emerald-300">x{hud.combo}</span>
          </div>
          <div>
            <span className="text-stone-400 mr-1.5">เวลา:</span>
            <span
              className={`font-mono-num font-bold ${
                hud.timeLeft <= 7 ? 'text-rose-400' : 'text-amber-200'
              }`}
            >
              {hud.timeLeft} วิ
            </span>
          </div>
          <div>
            <span className="text-stone-400 mr-1.5">คะแนน:</span>
            <span className="font-mono-num text-lg font-bold text-amber-300">
              {hud.score.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Live Thai MC Announcer Bar */}
      <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-500/15 bg-[#191410]/90 px-4 py-2.5 text-sm text-amber-100">
        <Radio className="h-4 w-4 shrink-0 text-amber-400" />
        <span className="font-semibold text-amber-300 shrink-0">โฆษกงานวัด:</span>
        <span className="truncate">{announcerText || stage.mcIntro}</span>
      </div>

      {/* Mini-game Viewport */}
      <div className="relative">
        {stage.id === 'cork-gun' && (
          <CorkGunGame active={active} onHudUpdate={handleHudUpdate} onFinish={handleFinish} />
        )}
        {stage.id === 'balloon-dart' && (
          <BalloonDartGame active={active} onHudUpdate={handleHudUpdate} onFinish={handleFinish} />
        )}
        {stage.id === 'egg-scoop' && (
          <EggScoopGame active={active} onHudUpdate={handleHudUpdate} onFinish={handleFinish} />
        )}
        {stage.id === 'sack-race' && (
          <SackRaceGame active={active} onHudUpdate={handleHudUpdate} onFinish={handleFinish} />
        )}
        {stage.id === 'haunted-house' && (
          <HauntedHouseGame active={active} onHudUpdate={handleHudUpdate} onFinish={handleFinish} />
        )}
        {stage.id === 'ferris-wheel' && (
          <FerrisWheelGame active={active} onHudUpdate={handleHudUpdate} onFinish={handleFinish} />
        )}

        {/* 3-2-1 Countdown Overlay */}
        {countdown > 0 && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-black/75 backdrop-blur-xs p-6 text-center">
            <div className="text-sm font-medium text-amber-300">เตรียมตัวให้พร้อม</div>
            <div className="font-mono-num text-6xl font-bold text-amber-400 my-3">{countdown}</div>
            <p className="max-w-md text-sm text-stone-200">{stage.shortControls}</p>
            <button
              type="button"
              onClick={() => {
                setCountdown(0);
                setActive(true);
                soundEngine.playCountdown(true);
              }}
              className="mt-5 rounded-lg border border-amber-400/40 bg-amber-500/20 px-4 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
            >
              เริ่มเล่นทันที
            </button>
          </div>
        )}
      </div>
    </main>
  );
};
