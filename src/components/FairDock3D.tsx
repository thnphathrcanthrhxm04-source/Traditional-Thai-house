import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Play,
  Star,
  Trophy,
  Radio,
  ArrowLeft,
  Camera,
  RotateCcw,
  Footprints,
  Eye,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  ScrollText,
  Sparkles,
  Gift,
  Store,
  Volume2,
} from 'lucide-react';
import { STAGES } from '../data/fairData';
import {
  GameScreen,
  LiveFairEvent,
  StageConfig,
  StageId,
  StageOutcome,
  VendorGreetingInfo,
} from '../types/game';
import { SpeechMessage } from '../audio/soundEngine';
import { LiveGameHUD, Viewport3DControls } from '../three/FairViewport3D';
import { ChapterEvaluation } from '../utils/storyProgress';

const VENDOR_SHORTCUTS = [
  { id: 'vendor_kanom', label: 'ป้าน้อย · ขนมครก' },
  { id: 'vendor_cotton', label: 'พี่บอย · สายไหม' },
  { id: 'vendor_grill', label: 'เจ๊แดง · ไก่ย่าง' },
  { id: 'vendor_ice', label: 'ลุงมิ่ง · น้ำแข็งไส' },
] as const;

interface FairDock3DProps {
  screen: GameScreen;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  quality4K: boolean;
  onToggleQuality: () => void;
  exploreViewMode: 'walk' | 'overview';
  onToggleExploreViewMode: () => void;
  nearbyBoothId: StageId | null;
  nearbyVendor: VendorGreetingInfo | null;
  autoWalkStageId: StageId | null;
  completedStages: Partial<Record<StageId, StageOutcome>>;
  talkedVendorIds: string[];
  activeStage: StageConfig;
  stageActive: boolean;
  countdown: number;
  hud: LiveGameHUD;
  speechMsg: SpeechMessage;
  activeChapterEval: ChapterEvaluation;
  claimableCount: number;
  activeEvent: LiveFairEvent;
  eventSecondsLeft: number;
  collectedLanternCount: number;
  eventToast: { title: string; detail: string; seq: number } | null;
  controlsRef: React.MutableRefObject<Viewport3DControls | null>;
  onStartTour: () => void;
  onSelectStage: (stageId: StageId) => void;
  onSpeakSample: () => void;
  onBackToMap: () => void;
  onOpenFinale: () => void;
  onSkipCountdown: () => void;
  onOpenStoryModal: () => void;
  onClaimActiveChapter: () => void;
}

export const FairDock3D: React.FC<FairDock3DProps> = ({
  screen,
  dockCollapsed,
  onToggleDock,
  quality4K,
  onToggleQuality,
  exploreViewMode,
  onToggleExploreViewMode,
  nearbyBoothId,
  nearbyVendor,
  autoWalkStageId,
  completedStages,
  talkedVendorIds,
  activeStage,
  stageActive,
  countdown,
  hud,
  speechMsg,
  activeChapterEval,
  claimableCount,
  activeEvent,
  eventSecondsLeft,
  collectedLanternCount,
  eventToast,
  controlsRef,
  onStartTour,
  onSelectStage,
  onSpeakSample,
  onBackToMap,
  onOpenFinale,
  onSkipCountdown,
  onOpenStoryModal,
  onClaimActiveChapter,
}) => {
  const completedCount = Object.keys(completedStages).length;
  const totalScore = Object.values(completedStages).reduce((acc, s) => acc + (s?.score ?? 0), 0);
  const nextStage = STAGES.find((s) => !completedStages[s.id]) ?? STAGES[0];
  const nearbyStage = nearbyBoothId ? STAGES.find((s) => s.id === nearbyBoothId) ?? null : null;
  const autoWalkStage = autoWalkStageId ? STAGES.find((s) => s.id === autoWalkStageId) ?? null : null;
  const isEventBoostedStage = activeEvent.boostedStages.includes(activeStage.id);
  const speakerToneClass =
    speechMsg.role === 'vendor'
      ? 'text-cyan-300'
      : speechMsg.role === 'villager'
      ? 'text-emerald-300'
      : 'text-amber-300';

  return (
    <>
      {/* MAP MODE: COMPACT STORY QUEST & LIVE EVENT TRACKER */}
      {screen === 'MAP' && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-20 flex justify-center px-4">
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-[#0D101B]/95 px-4 py-2.5 shadow-xl max-w-5xl w-full">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300">
                <span className="font-semibold">
                  ภารกิจบทที่ {activeChapterEval.chapter.number}/4
                </span>
                <span aria-hidden="true" className="text-stone-600">
                  ·
                </span>
                <span className="text-stone-300 truncate">{activeChapterEval.chapter.title}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-stone-400">
                {activeChapterEval.objectives.map((obj, idx) => (
                  <span key={idx} className={obj.done ? 'text-emerald-300' : 'text-stone-300'}>
                    {obj.done ? '✓' : '•'} {obj.label} ({obj.progressText})
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="hidden lg:flex items-center gap-1.5 text-xs text-amber-200 mr-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                <span className="truncate max-w-[210px]">{activeEvent.title}</span>
                <span className="font-mono-num text-stone-400">({eventSecondsLeft}วิ)</span>
              </div>

              {activeChapterEval.allDone && !activeChapterEval.claimed ? (
                <button
                  type="button"
                  onClick={onClaimActiveChapter}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
                >
                  <Gift className="h-3.5 w-3.5" />
                  <span>รับรางวัล +{activeChapterEval.chapter.rewardScore}</span>
                </button>
              ) : activeChapterEval.chapter.focusSpot === 'lantern' && collectedLanternCount < 3 ? (
                <button
                  type="button"
                  onClick={() => controlsRef.current?.walkToNextLantern()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                >
                  <Footprints className="h-3.5 w-3.5 text-amber-300" />
                  <span>เดินหาโคม ({collectedLanternCount}/5)</span>
                </button>
              ) : activeChapterEval.chapter.focusSpot === 'chedi' ? (
                <button
                  type="button"
                  onClick={() => controlsRef.current?.walkToChediShrine()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                >
                  <Footprints className="h-3.5 w-3.5 text-amber-300" />
                  <span>เดินไปเจดีย์ทอง</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={onOpenStoryModal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-stone-800 cursor-pointer whitespace-nowrap"
              >
                <ScrollText className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  เนื้อเรื่อง &amp; อีเว้น{claimableCount > 0 ? ` (${claimableCount})` : ''}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EVENT / COLLECTIBLE TOAST */}
      {eventToast && (screen === 'MAP' || screen === 'PLAYING') && (
        <div
          key={eventToast.seq}
          className="pointer-events-none fixed inset-x-0 top-32 z-30 flex justify-center px-4"
        >
          <div className="rounded-xl border border-amber-400/45 bg-[#16121A]/95 px-4 py-2.5 text-center shadow-2xl max-w-lg">
            <div className="text-xs sm:text-sm font-bold text-amber-300">{eventToast.title}</div>
            <div className="text-xs text-stone-200 mt-0.5">{eventToast.detail}</div>
          </div>
        </div>
      )}

      {/* PROXIMITY BOOTH ENTRY PROMPT WHEN WALKING UP TO A BOOTH */}
      {screen === 'MAP' && nearbyStage && (
        <div className="pointer-events-none fixed inset-x-0 top-36 z-20 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-emerald-400/50 bg-[#0C1618]/95 px-4 py-2.5 shadow-2xl">
            <Footprints className="h-4 w-4 text-emerald-300 shrink-0" />
            <div className="text-xs sm:text-sm text-emerald-50">
              <span className="text-emerald-300 font-semibold">ถึงหน้า{nearbyStage.title}แล้ว</span>
              <span className="hidden sm:inline text-stone-300"> · กด E หรือ Spacebar</span>
            </div>
            <button
              type="button"
              onClick={() => controlsRef.current?.enterNearbyBooth()}
              className="rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-emerald-300 cursor-pointer whitespace-nowrap"
            >
              เข้าเล่นซุ้มนี้
            </button>
          </div>
        </div>
      )}

      {/* PROXIMITY VENDOR STALL PROMPT WHEN WALKING UP TO A MERCHANT */}
      {screen === 'MAP' && !nearbyStage && nearbyVendor && (
        <div className="pointer-events-none fixed inset-x-0 top-36 z-20 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-cyan-400/50 bg-[#0A1722]/95 px-4 py-2.5 shadow-2xl max-w-2xl">
            <Store className="h-4 w-4 text-cyan-300 shrink-0" />
            <div className="text-xs sm:text-sm text-cyan-50 min-w-0">
              <span className="text-cyan-300 font-semibold">
                {nearbyVendor.vendorName} · {nearbyVendor.stallName}
              </span>
              <span className="hidden sm:inline text-stone-300"> · กด E เพื่อพูดคุย</span>
            </div>
            <button
              type="button"
              onClick={() => controlsRef.current?.interactNearbyVendor()}
              className="rounded-lg bg-cyan-400 px-3.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              คุย / อุดหนุน
            </button>
          </div>
        </div>
      )}

      {/* AUTO-WALK STATUS BANNER */}
      {screen === 'MAP' && autoWalkStage && !nearbyStage && (
        <div className="pointer-events-none fixed inset-x-0 top-36 z-20 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-amber-400/40 bg-[#121016]/95 px-4 py-2 shadow-xl text-xs sm:text-sm">
            <Footprints className="h-4 w-4 text-amber-300 shrink-0" />
            <span className="text-amber-100">กำลังเดินไปยัง {autoWalkStage.title}...</span>
            <button
              type="button"
              onClick={() => {
                controlsRef.current?.cancelAutoWalk();
                onSelectStage(autoWalkStage.id);
              }}
              className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-stone-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
            >
              เข้าเล่นทันที
            </button>
            <button
              type="button"
              onClick={() => controlsRef.current?.cancelAutoWalk()}
              className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-xs text-stone-300 hover:bg-stone-800 cursor-pointer whitespace-nowrap"
            >
              เดินเอง
            </button>
          </div>
        </div>
      )}

      {/* PLAYING MODE: Compact Top-Center HUD + Center Countdown + Bottom Action Dock */}
      {screen === 'PLAYING' && (
        <>
          <div className="pointer-events-none fixed inset-x-0 top-16 z-20 flex justify-center px-4">
            <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/25 bg-[#0D101B]/90 px-4 py-2.5 shadow-xl max-w-4xl w-full">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onBackToMap}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-800 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>เดินกลับลานวัด</span>
                </button>
                <div>
                  <div className="text-xs text-stone-400">
                    ด่านที่ {activeStage.number} · เป้า {activeStage.targetScore.toLocaleString()}
                    {isEventBoostedStage ? ' · อีเว้นโบนัส x1.25' : ''}
                  </div>
                  <div className="font-display text-base font-bold text-amber-100">{activeStage.title}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                {hud.extraLabel && <span className="text-stone-300">{hud.extraLabel}</span>}
                <div>
                  <span className="text-stone-400 mr-1">คอมโบ:</span>
                  <span className="font-mono-num font-bold text-emerald-300">x{hud.combo}</span>
                </div>
                <div>
                  <span className="text-stone-400 mr-1">เวลา:</span>
                  <span
                    className={`font-mono-num font-bold ${
                      hud.timeLeft <= 7 ? 'text-rose-400' : 'text-amber-200'
                    }`}
                  >
                    {hud.timeLeft} วิ
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 mr-1">คะแนน:</span>
                  <span className="font-mono-num text-lg font-bold text-amber-300">
                    {hud.score.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {hud.feedbackText && stageActive && (
            <div
              key={hud.feedbackText.seq}
              className="pointer-events-none fixed left-1/2 top-36 z-20 -translate-x-1/2 text-center"
            >
              <span
                className={`rounded-lg px-4 py-1.5 text-base font-bold shadow-lg ${
                  hud.feedbackText.tone === 'gold'
                    ? 'bg-amber-500/95 text-stone-950'
                    : hud.feedbackText.tone === 'good'
                    ? 'bg-emerald-600/95 text-white'
                    : 'bg-rose-600/95 text-white'
                }`}
              >
                {hud.feedbackText.text}
              </span>
            </div>
          )}

          {activeStage.id === 'ferris-wheel' && stageActive && (
            <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
              <div
                className={`flex h-44 w-72 sm:h-52 sm:w-88 flex-col justify-between rounded-xl border-2 p-2.5 transition-colors ${
                  hud.ferrisLandmarkReady
                    ? 'border-amber-300 bg-amber-400/10'
                    : 'border-white/35'
                }`}
              >
                <div className="text-center text-xs font-bold text-amber-200">
                  {hud.ferrisLandmarkReady
                    ? `มุมเด่น: ${hud.ferrisLandmarkReady}`
                    : 'เล็งอิสระ 360° · ถ่ายมุมไหนก็ได้'}
                </div>
                <div className="text-center text-[11px] text-stone-200/85">
                  ลากเมาส์ / กดลูกศร-WASD หมุนมุมกล้อง · คลิกหรือกด Space ถ่ายภาพ
                </div>
              </div>
            </div>
          )}

          {countdown > 0 && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
              <div className="max-w-md rounded-2xl border border-amber-500/35 bg-[#121016]/95 p-6 text-center shadow-2xl">
                <div className="text-sm font-medium text-amber-300">{activeStage.title}</div>
                <div className="font-mono-num text-6xl font-bold text-amber-400 my-3">{countdown}</div>
                <p className="text-sm text-stone-200">{activeStage.shortControls}</p>
                <button
                  type="button"
                  onClick={onSkipCountdown}
                  className="mt-4 rounded-lg border border-amber-400/40 bg-amber-500/20 px-4 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                >
                  เริ่มเล่นทันที
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* UNIFIED COLLAPSIBLE BOTTOM DOCK */}
      <div
        className={`fixed bottom-4 left-1/2 z-20 w-[min(960px,94vw)] -translate-x-1/2 transition-transform duration-300 ${
          dockCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onToggleDock}
            className="inline-flex items-center gap-1.5 rounded-t-xl border border-b-0 border-amber-500/25 bg-[#0E111B]/95 px-4 py-1.5 text-xs font-medium text-amber-200 hover:text-amber-100 cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>แสดงแผงควบคุม</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>ซ่อนแผงควบคุมเพื่อชมวิว 3 มิติ</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-2xl border border-amber-500/25 bg-[#0E111B]/95 p-4 shadow-2xl">
          {/* TITLE OVERLAY DOCK */}
          {screen === 'TITLE' && (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="text-xs font-medium text-amber-300">
                  เรือนไทยผีสิง · ชิงช้าสวรรค์ยักษ์ · สระบัวอุโบสถ · 6 ซุ้มการละเล่น 3 มิติ
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-amber-50">
                  เรือนไทย &amp; งานวัด 3D
                </h1>
                <p className="text-xs sm:text-sm text-stone-300">
                  เดินเที่ยวงานวัดยามค่ำคืนด้วยตัวเอง คลิกเดินหรือใช้ WASD เดินเข้าซุ้มที่อยากเล่นได้เลย
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onToggleQuality}
                  className="rounded-xl border border-stone-700 bg-stone-900 px-3.5 py-2.5 text-xs font-medium text-stone-200 hover:bg-stone-800 cursor-pointer whitespace-nowrap"
                >
                  ความละเอียด: {quality4K ? '4K Ultra' : 'มาตรฐาน'}
                </button>
                <button
                  type="button"
                  onClick={onStartTour}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-stone-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-stone-950" />
                  <span>เริ่มเดินเที่ยวงานวัด 3 มิติ</span>
                </button>
              </div>
            </div>
          )}

          {/* MAP / WALKABLE 3D EXPLORATION DOCK */}
          {screen === 'MAP' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-stone-300">
                  <span className="text-amber-200 font-medium">เดินเที่ยวเอง:</span> กด WASD / ลูกศร หรือคลิกพื้นเพื่อเดินไปหาซุ้ม · คะแนนรวม:{' '}
                  <strong className="font-mono-num text-amber-300">{totalScore.toLocaleString()}</strong>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Compact Touch / Mouse D-Pad for Walking */}
                  <div className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900/90 p-1">
                    <button
                      type="button"
                      aria-label="เดินซ้าย"
                      onPointerDown={() => controlsRef.current?.setVirtualMove(-1, 0)}
                      onPointerUp={() => controlsRef.current?.setVirtualMove(0, 0)}
                      onPointerLeave={() => controlsRef.current?.setVirtualMove(0, 0)}
                      className="rounded p-1.5 text-stone-200 hover:bg-stone-800 active:bg-amber-500/30 cursor-pointer touch-none"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="เดินหน้า"
                      onPointerDown={() => controlsRef.current?.setVirtualMove(0, 1)}
                      onPointerUp={() => controlsRef.current?.setVirtualMove(0, 0)}
                      onPointerLeave={() => controlsRef.current?.setVirtualMove(0, 0)}
                      className="rounded p-1.5 text-stone-200 hover:bg-stone-800 active:bg-amber-500/30 cursor-pointer touch-none"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="ถอยหลัง"
                      onPointerDown={() => controlsRef.current?.setVirtualMove(0, -1)}
                      onPointerUp={() => controlsRef.current?.setVirtualMove(0, 0)}
                      onPointerLeave={() => controlsRef.current?.setVirtualMove(0, 0)}
                      className="rounded p-1.5 text-stone-200 hover:bg-stone-800 active:bg-amber-500/30 cursor-pointer touch-none"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="เดินขวา"
                      onPointerDown={() => controlsRef.current?.setVirtualMove(1, 0)}
                      onPointerUp={() => controlsRef.current?.setVirtualMove(0, 0)}
                      onPointerLeave={() => controlsRef.current?.setVirtualMove(0, 0)}
                      className="rounded p-1.5 text-stone-200 hover:bg-stone-800 active:bg-amber-500/30 cursor-pointer touch-none"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleExploreViewMode}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{exploreViewMode === 'walk' ? 'มุมเดินบุคคลที่ 3' : 'มุมมองภาพรวม'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => controlsRef.current?.resetCamera()}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-300 hover:bg-stone-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>ตั้งกล้อง</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleQuality}
                    className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-300 hover:bg-stone-800 cursor-pointer"
                  >
                    {quality4K ? '4K Ultra' : 'มาตรฐาน'}
                  </button>
                  {completedCount > 0 && (
                    <button
                      type="button"
                      onClick={onOpenFinale}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      <span>สรุป ({completedCount}/6)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* LIVE THAI ANNOUNCEMENT & CROWD CHATTER BAR */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-950/90 px-3 py-2 text-xs">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Radio className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className={`font-semibold shrink-0 ${speakerToneClass}`}>
                    {speechMsg.speaker}:
                  </span>
                  <span className="truncate text-stone-200">{speechMsg.text}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {VENDOR_SHORTCUTS.map((v) => {
                    const isNearVendor = nearbyVendor?.id === v.id;
                    const talked = talkedVendorIds.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => controlsRef.current?.walkToVendor(v.id)}
                        className={`hidden md:inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                          isNearVendor
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                            : talked
                            ? 'border-stone-700 bg-stone-900 text-stone-300 hover:border-cyan-500/40'
                            : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
                        }`}
                      >
                        <Store className="h-3 w-3 shrink-0" />
                        <span>{v.label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={onSpeakSample}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="h-3 w-3 shrink-0 text-amber-300" />
                    <span>ฟังเสียงประกาศ / ชาวบ้าน</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {STAGES.map((stage) => {
                  const outcome = completedStages[stage.id];
                  const isNear = nearbyBoothId === stage.id;
                  const isTarget = autoWalkStageId === stage.id;
                  const isNext = nextStage.id === stage.id && !outcome;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => controlsRef.current?.walkToBooth(stage.id)}
                      className={`rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                        isNear
                          ? 'border-emerald-400 bg-emerald-500/20 hover:bg-emerald-500/30'
                          : isTarget || isNext
                          ? 'border-amber-400 bg-amber-500/15 hover:bg-amber-500/25'
                          : 'border-stone-800 bg-stone-900/80 hover:border-amber-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-stone-400">
                        <span>{isNear ? 'ถึงซุ้มแล้ว' : isTarget ? 'กำลังเดินไป' : `เดินไปด่าน ${stage.number}`}</span>
                        {outcome && (
                          <span className="inline-flex items-center gap-0.5 text-amber-400">
                            <Star className="h-3 w-3 fill-amber-400" />
                            {outcome.stars}
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs font-semibold text-amber-50 mt-0.5">
                        {stage.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* PLAYING STAGE CONTROLS & LIVE MC DOCK */}
          {screen === 'PLAYING' && (
            <div className="space-y-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs">
                <div className="flex items-center gap-2 text-amber-200 truncate">
                  <Radio className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className={`font-semibold shrink-0 ${speakerToneClass}`}>
                    {speechMsg.speaker}:
                  </span>
                  <span className="truncate text-stone-200">{speechMsg.text || activeStage.mcIntro}</span>
                </div>
                <span className="text-stone-400 shrink-0">{hud.promptText}</span>
              </div>

              {typeof hud.meterValue === 'number' && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-stone-300">
                    <span>{hud.meterLabel}</span>
                    <span className="font-mono-num">{Math.round(hud.meterValue * 100)}%</span>
                  </div>
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-stone-900 border border-stone-700">
                    <div className="absolute inset-y-0 left-[34%] w-[32%] bg-amber-500/25" />
                    <div
                      className="absolute inset-y-0 w-3 -translate-x-1/2 rounded-full bg-amber-400"
                      style={{ left: `${Math.max(2, Math.min(98, hud.meterValue * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              {activeStage.id === 'sack-race' && hud.sackNotes && (
                <div className="relative h-10 w-full overflow-hidden rounded-xl border border-stone-700 bg-stone-950">
                  <div className="absolute left-20 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full border-2 border-amber-400" />
                  {hud.sackNotes.map((n) => {
                    const leftPx = 80 + n.offset * 220;
                    if (leftPx < 10 || leftPx > 860) return null;
                    return (
                      <div
                        key={n.id}
                        className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          n.side === 'left'
                            ? 'bg-sky-400 text-stone-950'
                            : 'bg-rose-400 text-stone-950'
                        }`}
                        style={{ left: `${leftPx}px` }}
                      >
                        {n.side === 'left' ? '← ซ้าย' : 'ขวา →'}
                      </div>
                    );
                  })}
                </div>
              )}

              {(activeStage.id === 'cork-gun' || activeStage.id === 'balloon-dart') && (
                <button
                  type="button"
                  onClick={() => controlsRef.current?.triggerPrimary()}
                  className="w-full rounded-xl bg-amber-500 py-3 text-sm sm:text-base font-bold text-stone-950 hover:bg-amber-400 active:scale-[0.99] transition-all cursor-pointer"
                >
                  {activeStage.id === 'cork-gun'
                    ? 'เลื่อนเมาส์ / ลูกศรเล็งเป้าเอง แล้วคลิกที่ฉากหรือกด Spacebar เพื่อยิง'
                    : 'เลื่อนเมาส์ / ลูกศรเล็งเป้าเอง แล้วคลิกที่ลูกโป่งหรือกด Spacebar เพื่อปา'}
                </button>
              )}

              {activeStage.id === 'egg-scoop' && (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerSecondaryLeft()}
                    className="rounded-xl border border-stone-700 bg-stone-900 py-2.5 text-xs sm:text-sm font-semibold text-stone-200 hover:bg-stone-800 cursor-pointer"
                  >
                    ← เลื่อนซ้าย
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => controlsRef.current?.holdStart()}
                    onPointerUp={() => controlsRef.current?.holdEnd()}
                    onPointerLeave={() => controlsRef.current?.holdEnd()}
                    className="rounded-xl bg-amber-500 py-2.5 text-xs sm:text-sm font-bold text-stone-950 hover:bg-amber-400 cursor-pointer select-none touch-none"
                  >
                    กดค้างตัก / ปล่อยยก (Space)
                  </button>
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerSecondaryRight()}
                    className="rounded-xl border border-stone-700 bg-stone-900 py-2.5 text-xs sm:text-sm font-semibold text-stone-200 hover:bg-stone-800 cursor-pointer"
                  >
                    เลื่อนขวา →
                  </button>
                </div>
              )}

              {activeStage.id === 'sack-race' && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerSecondaryLeft()}
                    className="rounded-xl border border-sky-400/40 bg-sky-500/20 py-3 text-sm font-bold text-sky-100 hover:bg-sky-500/30 cursor-pointer"
                  >
                    ← ก้าวซ้าย (ArrowLeft / A)
                  </button>
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerSecondaryRight()}
                    className="rounded-xl border border-rose-400/40 bg-rose-500/20 py-3 text-sm font-bold text-rose-100 hover:bg-rose-500/30 cursor-pointer"
                  >
                    ก้าวขวา (ArrowRight / D) →
                  </button>
                </div>
              )}

              {activeStage.id === 'haunted-house' && (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerSecondaryLeft()}
                    className="rounded-xl border border-emerald-500/35 bg-stone-900 py-3 text-xs sm:text-sm font-bold text-emerald-100 hover:bg-emerald-500/20 cursor-pointer"
                  >
                    ← หน้าต่างซ้าย
                  </button>
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerPrimary()}
                    className="rounded-xl border border-amber-500/50 bg-amber-500/20 py-3 text-xs sm:text-sm font-bold text-amber-100 hover:bg-amber-500/30 cursor-pointer"
                  >
                    ↑ ประตูกลาง (Space)
                  </button>
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerSecondaryRight()}
                    className="rounded-xl border border-emerald-500/35 bg-stone-900 py-3 text-xs sm:text-sm font-bold text-emerald-100 hover:bg-emerald-500/20 cursor-pointer"
                  >
                    หน้าต่างขวา →
                  </button>
                </div>
              )}

              {activeStage.id === 'ferris-wheel' && (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerSecondaryLeft()}
                    className="rounded-xl border border-amber-500/35 bg-stone-900 py-3 text-xs sm:text-sm font-bold text-amber-100 hover:bg-amber-500/20 cursor-pointer"
                  >
                    ← หมุนกล้องซ้าย
                  </button>
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerPrimary()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-3 text-xs sm:text-sm font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    <span>ถ่ายภาพมุมนี้ (Space)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => controlsRef.current?.triggerSecondaryRight()}
                    className="rounded-xl border border-amber-500/35 bg-stone-900 py-3 text-xs sm:text-sm font-bold text-amber-100 hover:bg-amber-500/20 cursor-pointer"
                  >
                    หมุนกล้องขวา →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
