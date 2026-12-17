import React from 'react';
import { Star, RotateCcw, ArrowRight, Compass, Gift } from 'lucide-react';
import { StageConfig, StageOutcome } from '../types/game';

interface StageResultScreenProps {
  stage: StageConfig;
  outcome: StageOutcome;
  hasNextStage: boolean;
  onReplay: () => void;
  onNextStage: () => void;
  onBackToMap: () => void;
}

export const StageResultScreen: React.FC<StageResultScreenProps> = ({
  stage,
  outcome,
  hasNextStage,
  onReplay,
  onNextStage,
  onBackToMap,
}) => {
  return (
    <main className="relative z-10 mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-amber-500/25 bg-[#141115]/95 p-6 sm:p-8 shadow-2xl">
        <div className="text-center">
          <div className="text-sm font-medium text-amber-300">
            สรุปผลด่านที่ {stage.number} · {stage.title}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-amber-50 mt-2">
            {outcome.passed ? 'ผ่านซุ้มอย่างสง่างาม!' : 'เกือบแล้ว ลองแก้มือได้นะ!'}
          </h1>

          {/* Earned Stars */}
          <div className="mt-4 flex items-center justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-8 w-8 ${
                  s <= outcome.stars ? 'fill-amber-400 text-amber-400' : 'text-stone-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Metrics Row */}
        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4 border-y border-stone-800 py-5 text-center">
          <div>
            <div className="text-xs text-stone-400">คะแนนที่ได้</div>
            <div className="font-mono-num text-2xl font-bold text-amber-300 mt-1">
              {outcome.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-400">เป้าหมายผ่านด่าน</div>
            <div className="font-mono-num text-2xl font-bold text-stone-200 mt-1">
              {stage.targetScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-400">คอมโบสูงสุด</div>
            <div className="font-mono-num text-2xl font-bold text-emerald-300 mt-1">
              x{outcome.maxCombo}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-400">ความแม่นยำ</div>
            <div className="font-mono-num text-2xl font-bold text-sky-300 mt-1">{outcome.accuracy}%</div>
          </div>
        </div>

        {/* Prize & Cultural Note */}
        <div className="mt-6 space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
            <Gift className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-amber-200">
                ของรางวัลประจำซุ้ม: {stage.prizeName}
              </div>
              <p className="text-xs sm:text-sm text-stone-300 mt-0.5">{stage.prizeDetail}</p>
            </div>
          </div>

          {outcome.snapshots && outcome.snapshots.length > 0 && (
            <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
              <div className="text-sm font-semibold text-amber-200 mb-1.5">
                ภาพถ่ายมุมสูงที่เก็บได้ ({outcome.snapshots.length} ภาพ):
              </div>
              <div className="text-sm text-stone-300">{outcome.snapshots.join(' · ')}</div>
            </div>
          )}

          <div className="text-sm leading-relaxed text-stone-300">
            <span className="font-semibold text-amber-200">เกร็ดวิถีชีวิตไทย: </span>
            {stage.culturalNote}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-700 bg-stone-900 px-5 py-3 text-sm font-medium text-stone-200 hover:bg-stone-800 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>เล่นซุ้มนี้อีกครั้ง</span>
          </button>

          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-[#1B1614] px-5 py-3 text-sm font-medium text-amber-100 hover:bg-[#251E1B] cursor-pointer"
          >
            <Compass className="h-4 w-4 text-amber-300" />
            <span>กลับแผนที่</span>
          </button>

          <button
            type="button"
            onClick={onNextStage}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
          >
            <span>{hasNextStage ? 'เดินไปด่านถัดไป' : 'ชมสรุปค่ำคืนงานวัด'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </main>
  );
};
