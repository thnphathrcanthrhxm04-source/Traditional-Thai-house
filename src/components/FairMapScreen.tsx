import React from 'react';
import { Play, Star, Trophy, Sparkles } from 'lucide-react';
import { STAGES } from '../data/fairData';
import { StageId, StageOutcome } from '../types/game';

interface FairMapScreenProps {
  completedStages: Partial<Record<StageId, StageOutcome>>;
  onSelectStage: (stageId: StageId) => void;
  onOpenFinale: () => void;
}

const StageIconGlyph: React.FC<{ id: StageId }> = ({ id }) => {
  switch (id) {
    case 'cork-gun':
      return (
        <svg viewBox="0 0 48 48" className="h-9 w-9 text-amber-300" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="24" cy="24" r="16" strokeOpacity="0.45" />
          <circle cx="24" cy="24" r="7" />
          <path d="M24 4v8M24 36v8M4 24h8M36 24h8" strokeLinecap="round" />
        </svg>
      );
    case 'balloon-dart':
      return (
        <svg viewBox="0 0 48 48" className="h-9 w-9 text-rose-300" fill="none" stroke="currentColor" strokeWidth="2">
          <ellipse cx="20" cy="20" rx="10" ry="13" fill="currentColor" fillOpacity="0.16" />
          <path d="M20 33c0 5-3 7-3 10" strokeLinecap="round" />
          <path d="M39 10L25 24m14-14l-5 1m5-1l-1 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'egg-scoop':
      return (
        <svg viewBox="0 0 48 48" className="h-9 w-9 text-sky-300" fill="none" stroke="currentColor" strokeWidth="2">
          <ellipse cx="22" cy="24" rx="11" ry="8" fill="currentColor" fillOpacity="0.14" />
          <path d="M31 20l11-9" strokeLinecap="round" strokeWidth="2.5" />
          <ellipse cx="21" cy="23" rx="4" ry="5" className="text-amber-300" stroke="currentColor" />
          <path d="M9 36c5 3 11 3 16 0s11-3 16 0" strokeOpacity="0.5" strokeLinecap="round" />
        </svg>
      );
    case 'sack-race':
      return (
        <svg viewBox="0 0 48 48" className="h-9 w-9 text-emerald-300" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M16 14h16l3 24H13l3-24z" fill="currentColor" fillOpacity="0.15" strokeLinejoin="round" />
          <path d="M18 14c0-4 3-6 6-6s6 2 6 6" strokeLinecap="round" />
          <path d="M11 42h26" strokeOpacity="0.45" strokeLinecap="round" />
        </svg>
      );
    case 'haunted-house':
      return (
        <svg viewBox="0 0 48 48" className="h-9 w-9 text-amber-200" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M8 22L24 8l16 14" strokeLinejoin="round" />
          <path d="M13 20v18h22V20" />
          <path d="M21 38v-9a3 3 0 0 1 6 0v9" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
    case 'ferris-wheel':
      return (
        <svg viewBox="0 0 48 48" className="h-9 w-9 text-amber-300" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="24" cy="21" r="14" />
          <circle cx="24" cy="21" r="3" fill="currentColor" />
          <path d="M24 7v28M10 21h28M14 11l20 20M34 11L14 31" strokeOpacity="0.5" />
          <path d="M15 41l9-18 9 18" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const FairMapScreen: React.FC<FairMapScreenProps> = ({
  completedStages,
  onSelectStage,
  onOpenFinale,
}) => {
  const completedCount = Object.keys(completedStages).length;
  const totalScore = Object.values(completedStages).reduce((acc, s) => acc + (s?.score ?? 0), 0);
  const nextStage = STAGES.find((s) => !completedStages[s.id]) ?? STAGES[0];

  return (
    <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header strip */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-amber-500/15 pb-6">
        <div>
          <div className="text-sm text-amber-300/90">แผนที่ทางเดินงานวัดยามค่ำคืน</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-amber-50 mt-1">
            เลือกซุ้มละเล่นที่ต้องการเดินเข้า
          </h1>
          <p className="text-sm text-stone-400 mt-1.5">
            เดินตามเส้นทางเรือนไทยสู่ลานวัด หรือเลือกเข้าเล่นซุ้มที่ชอบได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-sm text-stone-300 mr-2">
            คะแนนรวมค่ำคืนนี้:{' '}
            <strong className="font-mono-num text-lg text-amber-300">{totalScore.toLocaleString()}</strong>
          </div>

          <button
            type="button"
            onClick={() => onSelectStage(nextStage.id)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-stone-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-stone-950" />
            <span>
              {completedCount === 0
                ? 'เริ่มด่านที่ 1'
                : completedCount < STAGES.length
                ? `ไปด่านถัดไป (ด่าน ${nextStage.number})`
                : 'เล่นต่อซุ้มแรก'}
            </span>
          </button>

          {completedCount > 0 && (
            <button
              type="button"
              onClick={onOpenFinale}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-[#191513] px-4 py-2.5 text-sm font-medium text-amber-100 hover:bg-[#241D1A] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              <span>สรุปรางวัล ({completedCount}/6)</span>
            </button>
          )}
        </div>
      </div>

      {/* Scenic Landmark Strip */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/15 bg-[#141114]/85 px-5 py-3.5 text-sm text-stone-300">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
          <span>บรรยากาศรอบลานวัด: เรือนไทยไม้สัก · เวทีรำวงลูกทุ่ง · ร้านขนมไทย · ซุ้มธงราว</span>
        </div>
        <div className="text-xs text-stone-400">
          ผ่านครบ 6 ด่านเพื่อรับฉายาขวัญใจงานวัดและภาพมุมสูง
        </div>
      </div>

      {/* 6 Booth Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {STAGES.map((stage) => {
          const outcome = completedStages[stage.id];
          const isNext = nextStage.id === stage.id && !outcome;

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(stage.id)}
              className={`group text-left rounded-2xl border p-5 transition-all cursor-pointer flex flex-col justify-between ${
                isNext
                  ? 'border-amber-400/60 bg-[#1B1612]/95 shadow-lg shadow-amber-950/30 hover:border-amber-300'
                  : 'border-amber-500/15 bg-[#131115]/90 hover:border-amber-400/40 hover:bg-[#191519]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/20 bg-stone-950/60">
                    <StageIconGlyph id={stage.id} />
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-medium text-stone-400">
                      ด่านที่ {stage.number} {isNext ? '· แนะนำถัดไป' : ''}
                    </div>
                    {outcome ? (
                      <div className="mt-1 flex items-center justify-end gap-0.5 text-amber-400">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-4 w-4 ${s <= outcome.stars ? 'fill-amber-400 text-amber-400' : 'text-stone-700'}`}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-stone-500">ยังไม่เข้าเล่น</div>
                    )}
                  </div>
                </div>

                <h2 className="font-display text-xl font-bold text-amber-50 mt-4 group-hover:text-amber-200 transition-colors">
                  {stage.title}
                </h2>
                <p className="text-sm text-stone-300 mt-1.5 leading-relaxed">{stage.mechanicsSummary}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-stone-800/90 pt-3.5 text-xs">
                <span className="text-stone-400 truncate pr-2">ของรางวัล: {stage.prizeName}</span>
                {outcome ? (
                  <span className="font-mono-num font-semibold text-emerald-300 shrink-0">
                    {outcome.score.toLocaleString()} แต้ม
                  </span>
                ) : (
                  <span className="font-semibold text-amber-300 shrink-0 group-hover:translate-x-0.5 transition-transform">
                    เข้าซุ้ม →
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
};
