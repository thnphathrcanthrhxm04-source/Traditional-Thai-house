import React from 'react';
import { Trophy, RotateCcw, Compass, Award, Camera, ScrollText } from 'lucide-react';
import { STAGES } from '../data/fairData';
import { StageId, StageOutcome, StoryChapterId } from '../types/game';
import { getChapterTitleLabel } from '../utils/storyProgress';

interface FinaleScreenProps {
  completedStages: Partial<Record<StageId, StageOutcome>>;
  bestTotalScore: number;
  storyBonusScore: number;
  claimedChapterIds: StoryChapterId[];
  onPlayAgain: () => void;
  onOpenMap: () => void;
}

export const FinaleScreen: React.FC<FinaleScreenProps> = ({
  completedStages,
  bestTotalScore,
  storyBonusScore,
  claimedChapterIds,
  onPlayAgain,
  onOpenMap,
}) => {
  const outcomes = STAGES.map((stage) => ({
    stage,
    outcome: completedStages[stage.id],
  }));

  const stageScore = outcomes.reduce((acc, item) => acc + (item.outcome?.score ?? 0), 0);
  const totalScore = stageScore + storyBonusScore;
  const completedCount = outcomes.filter((item) => Boolean(item.outcome)).length;
  const totalStars = outcomes.reduce((acc, item) => acc + (item.outcome?.stars ?? 0), 0);
  const ferrisSnapshots = completedStages['ferris-wheel']?.snapshots ?? [];
  const storyTitles = getChapterTitleLabel(claimedChapterIds);

  const rankTitle =
    totalScore >= 3200
      ? 'ขวัญใจงานวัดระดับตำนาน'
      : totalScore >= 2000
      ? 'เซียนประจำซุ้มงานวัด'
      : completedCount >= 3
      ? 'นักเที่ยวงานวัดผู้คล่องแคล่ว'
      : 'ผู้มาเยือนเรือนไทยยามค่ำ';

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-amber-500/25 bg-[#141115]/95 p-6 sm:p-8 shadow-2xl">
        <div className="text-center border-b border-amber-500/15 pb-7">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
            <Trophy className="h-7 w-7" />
          </div>
          <div className="text-sm font-medium text-amber-300">บทสรุปค่ำคืนงานวัด &amp; เรือนไทย</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-amber-50 mt-1">{rankTitle}</h1>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-stone-300">
            <span>
              คะแนนรวมครั้งนี้:{' '}
              <strong className="font-mono-num text-xl text-amber-300">{totalScore.toLocaleString()}</strong>
            </span>
            <span aria-hidden="true" className="text-stone-600">
              ·
            </span>
            <span>
              ดาวสะสม:{' '}
              <strong className="font-mono-num text-amber-200">{totalStars}/18</strong>
            </span>
            <span aria-hidden="true" className="text-stone-600">
              ·
            </span>
            <span>
              บทภารกิจ:{' '}
              <strong className="font-mono-num text-sky-300">{claimedChapterIds.length}/4</strong>
            </span>
            <span aria-hidden="true" className="text-stone-600">
              ·
            </span>
            <span>
              สถิติสูงสุดตลอดกาล:{' '}
              <strong className="font-mono-num text-emerald-300">{bestTotalScore.toLocaleString()}</strong>
            </span>
          </div>
        </div>

        {/* Collected Souvenirs & Stage Breakdown */}
        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-xl font-bold text-amber-100 flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-400" />
              <span>ของรางวัลและผลงานแต่ละซุ้ม</span>
            </h2>

            <div className="divide-y divide-stone-800 rounded-xl border border-stone-800 bg-stone-950/50">
              {outcomes.map(({ stage, outcome }) => (
                <div key={stage.id} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-stone-100">
                      {stage.number}. {stage.title}
                    </div>
                    <div className="text-xs text-stone-400 mt-0.5">
                      {outcome ? `ได้รับ: ${stage.prizeName}` : 'ยังไม่ได้แวะซุ้มนี้'}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {outcome ? (
                      <>
                        <div className="font-mono-num text-sm font-bold text-amber-300">
                          {outcome.score.toLocaleString()} แต้ม
                        </div>
                        <div className="text-xs text-stone-400">ความแม่นยำ {outcome.accuracy}%</div>
                      </>
                    ) : (
                      <span className="text-xs text-stone-500">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cultural Reflection & Story Titles */}
          <div className="lg:col-span-5 space-y-5">
            {storyTitles.length > 0 && (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-200 mb-2">
                  <ScrollText className="h-4 w-4 text-amber-300" />
                  <span>เกียรติยศภารกิจเนื้อเรื่อง (+{storyBonusScore.toLocaleString()} แต้ม)</span>
                </div>
                <ul className="space-y-1 text-sm text-stone-200">
                  {storyTitles.map((t, idx) => (
                    <li key={idx}>• {t}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5 space-y-3">
              <h2 className="font-display text-xl font-bold text-amber-100">
                สิ่งที่ได้เรียนรู้จากเรือนไทย &amp; งานวัด
              </h2>
              <p className="text-sm leading-relaxed text-stone-300">
                งานวัดไทยไม่ใช่เพียงพื้นที่แห่งความบันเทิงยามค่ำคืน แต่เป็นศูนย์รวมวิถีชีวิตชุมชนที่เชื่อมโยง
                <strong className="text-amber-200"> วัด เรือนไทยไม้สัก และการละเล่นพื้นบ้าน</strong> เข้าด้วยกัน
                การยิงปืนจุกน้ำปลา ปาโป่ง และตักไข่ช้อนกระดาษฝึกสมาธิและความประณีต
                การวิ่งกระสอบสะท้อนพลังสามัคคีและเสียงหัวเราะ ส่วนบ้านผีสิงและชิงช้าสวรรค์คือความทรงจำร่วมที่อบอุ่นของคนไทยทุกยุคสมัย
              </p>
            </div>

            {ferrisSnapshots.length > 0 && (
              <div className="rounded-xl border border-stone-800 bg-stone-950/50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-200 mb-2">
                  <Camera className="h-4 w-4 text-amber-400" />
                  <span>อัลบั้มภาพจากชิงช้าสวรรค์</span>
                </div>
                <ul className="space-y-1 text-sm text-stone-300">
                  {ferrisSnapshots.map((snap, idx) => (
                    <li key={idx}>• {snap}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenMap}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/35 bg-[#1B1614] px-5 py-3 text-sm font-medium text-amber-100 hover:bg-[#241D1A] cursor-pointer"
          >
            <Compass className="h-4 w-4 text-amber-300" />
            <span>เลือกซุ้มจากแผนที่</span>
          </button>

          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>เริ่มเที่ยวงานวัดรอบใหม่</span>
          </button>
        </div>
      </div>
    </main>
  );
};
