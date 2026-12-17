import React, { useEffect, useState } from 'react';
import { X, ScrollText, Sparkles, CheckCircle2, Circle, Compass, Gift, RefreshCw } from 'lucide-react';
import { LiveFairEvent, StageId, StoryChapterId } from '../types/game';
import { ChapterEvaluation } from '../utils/storyProgress';
import { STAGES } from '../data/fairData';

interface StoryEventModalProps {
  open: boolean;
  onClose: () => void;
  evaluations: ChapterEvaluation[];
  collectedLanternCount: number;
  activeEvent: LiveFairEvent;
  eventSecondsLeft: number;
  onCycleEvent: () => void;
  onClaimChapter: (chapterId: StoryChapterId) => void;
  onWalkToBooth: (stageId: StageId) => void;
  onWalkToLantern: () => void;
  onWalkToShrine: () => void;
}

export const StoryEventModal: React.FC<StoryEventModalProps> = ({
  open,
  onClose,
  evaluations,
  collectedLanternCount,
  activeEvent,
  eventSecondsLeft,
  onCycleEvent,
  onClaimChapter,
  onWalkToBooth,
  onWalkToLantern,
  onWalkToShrine,
}) => {
  const defaultSelected =
    evaluations.find((e) => !e.claimed)?.chapter.id ?? evaluations[0]?.chapter.id ?? 'ch1';
  const [selectedId, setSelectedId] = useState<StoryChapterId>(defaultSelected);

  useEffect(() => {
    if (open) {
      const next =
        evaluations.find((e) => e.allDone && !e.claimed)?.chapter.id ??
        evaluations.find((e) => !e.claimed)?.chapter.id ??
        'ch1';
      setSelectedId(next);
    }
  }, [open, evaluations]);

  if (!open) return null;

  const activeEval = evaluations.find((e) => e.chapter.id === selectedId) ?? evaluations[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="เนื้อเรื่องและอีเว้นงานวัด"
    >
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#121016] p-6 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <div className="text-xs font-medium text-amber-300">
              เนื้อเรื่องค่ำคืนงานวัด · โคมประทีปทอง {collectedLanternCount}/5 ดวง
            </div>
            <h2 className="font-display text-2xl font-bold text-amber-50 mt-1">
              ภารกิจเนื้อเรื่อง &amp; อีเว้นพิเศษ
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างเนื้อเรื่อง"
            className="rounded-lg border border-stone-700 bg-stone-900 p-2 text-stone-300 hover:bg-stone-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Timed Festival Event Card */}
        <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-200 font-semibold text-sm sm:text-base">
              <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
              <span>{activeEvent.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-xs text-amber-200">
                เหลือเวลา {eventSecondsLeft} วินาที
              </span>
              <button
                type="button"
                onClick={onCycleEvent}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-stone-900 px-2.5 py-1 text-xs font-medium text-amber-100 hover:bg-stone-800 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="h-3 w-3" />
                <span>สลับอีเว้น</span>
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-stone-300 mt-1.5">{activeEvent.description}</p>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-emerald-300">{activeEvent.bonusRule}</span>
            <div className="flex flex-wrap gap-2">
              {activeEvent.boostedStages.map((sid) => {
                const st = STAGES.find((s) => s.id === sid);
                if (!st) return null;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      onWalkToBooth(sid);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>ไป{st.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Story Chapter Tabs */}
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {evaluations.map((ev) => {
            const selected = ev.chapter.id === activeEval.chapter.id;
            return (
              <button
                key={ev.chapter.id}
                type="button"
                onClick={() => setSelectedId(ev.chapter.id)}
                className={`rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-amber-400 bg-amber-500/20 text-amber-50'
                    : 'border-stone-800 bg-stone-900/75 text-stone-300 hover:border-amber-500/35'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-stone-400">
                  <span>บทที่ {ev.chapter.number}</span>
                  <span
                    className={
                      ev.claimed
                        ? 'text-emerald-300 font-semibold'
                        : ev.allDone
                        ? 'text-amber-300 font-semibold'
                        : ''
                    }
                  >
                    {ev.claimed ? 'สำเร็จแล้ว' : ev.allDone ? 'รับรางวัล!' : ev.unlocked ? 'กำลังทำ' : 'ล็อก'}
                  </span>
                </div>
                <div className="truncate text-xs font-semibold mt-0.5">{ev.chapter.title}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Chapter Dialogue & Objectives */}
        {activeEval && (
          <div className="mt-5 rounded-xl border border-stone-800 bg-stone-950/70 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-xs text-amber-300">
                  {activeEval.chapter.speaker} · {activeEval.chapter.speakerRole}
                </div>
                <h3 className="font-display text-lg font-bold text-amber-50 mt-0.5">
                  บทที่ {activeEval.chapter.number}: {activeEval.chapter.title}
                </h3>
              </div>
              <div className="text-xs text-amber-200 font-semibold">
                รางวัล: +{activeEval.chapter.rewardScore} แต้ม · {activeEval.chapter.rewardTitle}
              </div>
            </div>

            <div className="rounded-xl border border-stone-800 bg-[#17141C] p-4 text-sm leading-relaxed text-stone-200">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-1.5">
                <ScrollText className="h-3.5 w-3.5" />
                <span>บทสนทนาชาวบ้าน</span>
              </div>
              “{activeEval.chapter.dialogue}”
            </div>

            <div className="space-y-2.5">
              {activeEval.objectives.map((obj, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-lg border border-stone-800/80 bg-stone-900/60 px-3.5 py-2.5 text-xs sm:text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    {obj.done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-stone-500 shrink-0" />
                    )}
                    <span className={obj.done ? 'text-emerald-100' : 'text-stone-200'}>{obj.label}</span>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-semibold whitespace-nowrap ${
                      obj.done ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {obj.progressText}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap gap-2">
                {activeEval.chapter.focusSpot === 'lantern' && collectedLanternCount < 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      onWalkToLantern();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>เดินไปเก็บโคมประทีปทอง</span>
                  </button>
                )}

                {activeEval.chapter.focusSpot === 'chedi' && (
                  <button
                    type="button"
                    onClick={() => {
                      onWalkToShrine();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>เดินไปสักการะพระมหาธาตุเจดีย์</span>
                  </button>
                )}

                {activeEval.chapter.focusBoothId && (
                  <button
                    type="button"
                    onClick={() => {
                      onWalkToBooth(activeEval.chapter.focusBoothId!);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-3.5 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800 cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="h-3.5 w-3.5 text-amber-300" />
                    <span>เดินไปซุ้มภารกิจ</span>
                  </button>
                )}
              </div>

              {activeEval.allDone && !activeEval.claimed ? (
                <button
                  type="button"
                  onClick={() => onClaimChapter(activeEval.chapter.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs sm:text-sm font-bold text-stone-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
                >
                  <Gift className="h-4 w-4" />
                  <span>รับรางวัลภารกิจ (+{activeEval.chapter.rewardScore} แต้ม)</span>
                </button>
              ) : activeEval.claimed ? (
                <span className="text-xs font-semibold text-emerald-300">
                  รับรางวัลและปลดล็อกตราประจำบทนี้แล้ว
                </span>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
