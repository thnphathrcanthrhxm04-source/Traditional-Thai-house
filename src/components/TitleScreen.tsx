import React from 'react';
import { Play, Compass, Award, Volume2 } from 'lucide-react';
import { STAGES } from '../data/fairData';

interface TitleScreenProps {
  bestTotalScore: number;
  completedCount: number;
  onStartTour: () => void;
  onOpenMap: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  bestTotalScore,
  completedCount,
  onStartTour,
  onOpenMap,
}) => {
  return (
    <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        {/* Left Hero Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="text-sm font-medium text-amber-300/90">
            เทศกาลงานวัดยามค่ำคืน · วิถีชีวิตและประเพณีไทย · 6 ด่านจับจังหวะ
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-amber-50">
            เรือนไทย &amp; งานวัด
          </h1>

          <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-stone-300">
            ก้าวเข้าสู่ลานวัดยามค่ำคืนใต้แสงไฟวอร์มไลท์ ธงราวสีสด และเงาเรือนไทยไม้สัก
            ท้าทายสมาธิและปฏิกิริยาตอบสนองผ่าน 6 ซุ้มการละเล่นพื้นบ้าน พร้อมเสียงโฆษกงานวัดพากย์ไทยสดๆ
            และซาวด์เอฟเฟกต์เฉพาะแต่ละด่าน
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onStartTour}
              className="inline-flex items-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3.5 text-base font-semibold text-stone-950 shadow-lg shadow-amber-950/50 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-5 w-5 fill-stone-950" />
              <span>เริ่มเที่ยวงานวัด</span>
            </button>

            <button
              type="button"
              onClick={onOpenMap}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-[#181412]/85 px-5 py-3.5 text-base font-medium text-amber-100 hover:bg-[#231C18] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-5 w-5 text-amber-300" />
              <span>ดูแผนที่ซุ้มทั้งหมด</span>
            </button>
          </div>

          {/* Clean unboxed summary stats */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-sm text-stone-300">
            <span className="inline-flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" />
              คะแนนรวมสูงสุด:{' '}
              <strong className="font-mono-num text-amber-200">{bestTotalScore.toLocaleString()}</strong>
            </span>
            <span aria-hidden="true" className="text-stone-600">
              ·
            </span>
            <span>
              ผ่านแล้ว <strong className="font-mono-num text-amber-200">{completedCount}/6</strong> ซุ้ม
            </span>
            <span aria-hidden="true" className="text-stone-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 text-stone-400">
              <Volume2 className="h-4 w-4 text-amber-400" />
              รองรับเมาส์ แตะหน้าจอ และคีย์บอร์ด
            </span>
          </div>
        </div>

        {/* Right Showcase Card: 6 Fair Attractions Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-amber-500/20 bg-[#141112]/90 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-amber-500/15 pb-3">
              <h2 className="font-display text-lg font-bold text-amber-100">เส้นทางเที่ยวงานวัด 6 ด่าน</h2>
              <span className="text-xs text-stone-400">Timing &amp; Reflex</span>
            </div>

            <ol className="divide-y divide-stone-800/80">
              {STAGES.map((stage) => (
                <li key={stage.id} className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-stone-100">
                      {stage.number}. {stage.title}
                    </div>
                    <div className="text-xs text-stone-400 mt-0.5">{stage.subtitle}</div>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-amber-300/90 mt-0.5">
                    {stage.prizeName.split('&')[0]}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </main>
  );
};
