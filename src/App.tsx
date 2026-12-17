import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  GameScreen,
  SavedFairProgress,
  StageId,
  StageOutcome,
  StoryChapterId,
  VendorGreetingInfo,
} from './types/game';
import { STAGES } from './data/fairData';
import { LIVE_FAIR_EVENTS, STORY_CHAPTERS } from './data/storyEvents';
import {
  evaluateStoryChapters,
  getActiveChapterEvaluation,
  getClaimableChapterCount,
  getTotalScoreWithStory,
} from './utils/storyProgress';
import { soundEngine, SpeechMessage } from './audio/soundEngine';
import { FairViewport3D, LiveGameHUD, StageFinishPayload, Viewport3DControls } from './three/FairViewport3D';
import { TopBar } from './components/TopBar';
import { FairDock3D } from './components/FairDock3D';
import { StageResultScreen } from './components/StageResultScreen';
import { FinaleScreen } from './components/FinaleScreen';
import { GuideModal } from './components/GuideModal';
import { StoryEventModal } from './components/StoryEventModal';

const STORAGE_KEY = 'thai_temple_fair_progress_v1';
const EVENT_DURATION_SEC = 55;

function createEmptyProgress(bestTotalScore = 0): SavedFairProgress {
  return {
    bestTotalScore,
    completedStages: {},
    collectedLanternIds: [],
    visitedChediShrine: false,
    claimedChapterIds: [],
    storyBonusScore: 0,
    bestFerrisLandmarksCount: 0,
    talkedVendorIds: [],
  };
}

function loadProgress(): SavedFairProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<SavedFairProgress>;
    return {
      bestTotalScore: typeof parsed.bestTotalScore === 'number' ? parsed.bestTotalScore : 0,
      completedStages: parsed.completedStages || {},
      collectedLanternIds: Array.isArray(parsed.collectedLanternIds) ? parsed.collectedLanternIds : [],
      visitedChediShrine: Boolean(parsed.visitedChediShrine),
      claimedChapterIds: Array.isArray(parsed.claimedChapterIds) ? parsed.claimedChapterIds : [],
      storyBonusScore: typeof parsed.storyBonusScore === 'number' ? parsed.storyBonusScore : 0,
      bestFerrisLandmarksCount:
        typeof parsed.bestFerrisLandmarksCount === 'number' ? parsed.bestFerrisLandmarksCount : 0,
      talkedVendorIds: Array.isArray(parsed.talkedVendorIds) ? parsed.talkedVendorIds : [],
    };
  } catch {
    return createEmptyProgress();
  }
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [activeStageId, setActiveStageId] = useState<StageId>('cork-gun');
  const [runSeq, setRunSeq] = useState(1);
  const [countdown, setCountdown] = useState(0);
  const [stageActive, setStageActive] = useState(false);
  const [latestOutcome, setLatestOutcome] = useState<StageOutcome | null>(null);
  const [progress, setProgress] = useState<SavedFairProgress>(loadProgress);
  const [guideOpen, setGuideOpen] = useState(false);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [quality4K, setQuality4K] = useState(true);
  const [exploreViewMode, setExploreViewMode] = useState<'walk' | 'overview'>('walk');
  const [nearbyBoothId, setNearbyBoothId] = useState<StageId | null>(null);
  const [nearbyVendor, setNearbyVendor] = useState<VendorGreetingInfo | null>(null);
  const [autoWalkStageId, setAutoWalkStageId] = useState<StageId | null>(null);

  const [activeEventIndex, setActiveEventIndex] = useState(0);
  const [eventSecondsLeft, setEventSecondsLeft] = useState(EVENT_DURATION_SEC);
  const [eventToast, setEventToast] = useState<{ title: string; detail: string; seq: number } | null>(null);
  const toastSeqRef = useRef(1);

  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechMsg, setSpeechMsg] = useState<SpeechMessage>({
    speaker: 'โฆษกเสียงตามสาย',
    role: 'announcer',
    text: 'ยินดีต้อนรับสู่งานวัดสามมิติยามค่ำคืน กดเริ่มหรือคลิกฟังเสียงประกาศได้เลยจ้า',
    seq: 0,
  });

  const [hud, setHud] = useState<LiveGameHUD>({
    score: 0,
    combo: 0,
    timeLeft: 35,
    extraLabel: '',
    promptText: '',
  });

  const controlsRef = useRef<Viewport3DControls | null>(null);
  const activeEvent = LIVE_FAIR_EVENTS[activeEventIndex % LIVE_FAIR_EVENTS.length];

  const showToast = useCallback((title: string, detail: string) => {
    const seq = toastSeqRef.current++;
    setEventToast({ title, detail, seq });
    window.setTimeout(() => {
      setEventToast((curr) => (curr?.seq === seq ? null : curr));
    }, 4500);
  }, []);

  useEffect(() => {
    soundEngine.setAnnounceListener((msg) => setSpeechMsg(msg));
    return () => {
      soundEngine.setAnnounceListener(null);
      soundEngine.stopBGM();
    };
  }, []);

  // Rotate live temple fair events automatically while walking or playing
  useEffect(() => {
    if (screen !== 'MAP' && screen !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setEventSecondsLeft((prev) => {
        if (prev <= 1) {
          setActiveEventIndex((idx) => {
            const nextIdx = (idx + 1) % LIVE_FAIR_EVENTS.length;
            const nextEv = LIVE_FAIR_EVENTS[nextIdx];
            showToast(nextEv.title, nextEv.bonusRule);
            soundEngine.speak(nextEv.announcerLine, {
              speaker: 'โฆษกเสียงตามสาย',
              role: 'announcer',
              chime: true,
            });
            return nextIdx;
          });
          return EVENT_DURATION_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, showToast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore quota errors
    }
  }, [progress]);

  const activeStage = STAGES.find((s) => s.id === activeStageId) ?? STAGES[0];
  const nextStage = STAGES.find((s) => s.number === activeStage.number + 1);

  // Countdown sequence when entering a 3D stage
  useEffect(() => {
    if (screen !== 'PLAYING') {
      setStageActive(false);
      setCountdown(0);
      return;
    }

    setCountdown(3);
    setStageActive(false);
    setDockCollapsed(false);
    soundEngine.speak(activeStage.mcIntro);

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
      setStageActive(true);
      soundEngine.playCountdown(true);
    }, 2650);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [activeStage, runSeq, screen]);

  const unlockAudio = useCallback(() => {
    soundEngine.unlock();
  }, []);

  const handleToggleMute = () => {
    unlockAudio();
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  const handleVolumeChange = (val: number) => {
    unlockAudio();
    setVolume(val);
    soundEngine.setVolume(val);
    if (val > 0 && isMuted) {
      setIsMuted(false);
      soundEngine.setMuted(false);
    }
  };

  const handleToggleVoice = () => {
    unlockAudio();
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    soundEngine.setVoiceEnabled(next);
  };

  const handleStartTour = () => {
    unlockAudio();
    soundEngine.playClick();
    soundEngine.speak(
      'ยินดีต้อนรับสู่งานวัดสามมิติยามค่ำคืนครับพ่อแม่พี่น้อง! เชิญเดินชมเรือนไทย แวะชิมร้านพ่อค้าแม่ค้า และร่วมสนุกทั้งหกซุ้มได้เลยจ้า!',
      { speaker: 'โฆษกเสียงตามสาย', role: 'announcer', chime: true }
    );
    setScreen('MAP');
  };

  const handleSelectStage = useCallback(
    (stageId: StageId) => {
      unlockAudio();
      soundEngine.playClick();
      setActiveStageId(stageId);
      setRunSeq((k) => k + 1);
      setScreen('PLAYING');
    },
    [unlockAudio]
  );

  const chapterEvaluations = useMemo(() => evaluateStoryChapters(progress), [progress]);
  const activeChapterEval = useMemo(
    () => getActiveChapterEvaluation(chapterEvaluations),
    [chapterEvaluations]
  );
  const claimableCount = useMemo(
    () => getClaimableChapterCount(chapterEvaluations),
    [chapterEvaluations]
  );

  const handleCollectLantern = useCallback(
    (lanternId: string, label: string) => {
      setProgress((prev) => {
        if (prev.collectedLanternIds.includes(lanternId)) return prev;
        const nextLanterns = [...prev.collectedLanternIds, lanternId];
        const nextStoryBonus = prev.storyBonusScore + 60;
        const updated: SavedFairProgress = {
          ...prev,
          collectedLanternIds: nextLanterns,
          storyBonusScore: nextStoryBonus,
        };
        updated.bestTotalScore = Math.max(prev.bestTotalScore, getTotalScoreWithStory(updated));
        return updated;
      });
      showToast(`เก็บ${label}แล้ว (+60 แต้ม)`, 'เดินสำรวจเก็บโคมประทีปทองคำต่อในลานวัดได้เลย!');
      soundEngine.speak(`เก็บ${label}สำเร็จแล้วจ้า!`);
    },
    [showToast]
  );

  const handleVisitChediShrine = useCallback(() => {
    setProgress((prev) => {
      if (prev.visitedChediShrine) return prev;
      const updated: SavedFairProgress = {
        ...prev,
        visitedChediShrine: true,
        storyBonusScore: prev.storyBonusScore + 120,
      };
      updated.bestTotalScore = Math.max(prev.bestTotalScore, getTotalScoreWithStory(updated));
      return updated;
    });
    showToast('สักการะพระมหาธาตุเจดีย์ทองคำสำเร็จ (+120 แต้ม)', 'ขอพรสิริมงคลรับค่ำคืนงานวัดเดือนเพ็ญ');
    soundEngine.speak('สาธุ! สักการะพระมหาธาตุเจดีย์ทองคำเรียบร้อยแล้วจ้า!');
  }, [showToast]);

  const handleClaimChapter = useCallback(
    (chapterId: StoryChapterId) => {
      const ch = STORY_CHAPTERS.find((c) => c.id === chapterId);
      if (!ch) return;
      unlockAudio();
      soundEngine.playFanfare();
      soundEngine.speak(ch.completionSpeech);
      setProgress((prev) => {
        if (prev.claimedChapterIds.includes(chapterId)) return prev;
        const updated: SavedFairProgress = {
          ...prev,
          claimedChapterIds: [...prev.claimedChapterIds, chapterId],
          storyBonusScore: prev.storyBonusScore + ch.rewardScore,
        };
        updated.bestTotalScore = Math.max(prev.bestTotalScore, getTotalScoreWithStory(updated));
        return updated;
      });
      showToast(`สำเร็จภารกิจบทที่ ${ch.number} (+${ch.rewardScore} แต้ม)`, `ปลดล็อก: ${ch.rewardTitle}`);
    },
    [showToast, unlockAudio]
  );

  const handleCycleEvent = useCallback(() => {
    unlockAudio();
    soundEngine.playClick();
    setActiveEventIndex((idx) => {
      const nextIdx = (idx + 1) % LIVE_FAIR_EVENTS.length;
      const nextEv = LIVE_FAIR_EVENTS[nextIdx];
      showToast(nextEv.title, nextEv.bonusRule);
      soundEngine.speak(nextEv.announcerLine, {
        speaker: 'โฆษกเสียงตามสาย',
        role: 'announcer',
        chime: true,
      });
      return nextIdx;
    });
    setEventSecondsLeft(EVENT_DURATION_SEC);
  }, [showToast, unlockAudio]);

  const handleInteractVendor = useCallback(
    (vendor: VendorGreetingInfo) => {
      unlockAudio();
      soundEngine.playClick();
      soundEngine.speak(vendor.talkLine, {
        speaker: `${vendor.vendorName} (${vendor.stallName})`,
        role: 'vendor',
        pitch: vendor.pitch,
        rate: vendor.rate,
      });
      const alreadyTalked = progress.talkedVendorIds.includes(vendor.id);
      if (!alreadyTalked) {
        setProgress((prev) => {
          if (prev.talkedVendorIds.includes(vendor.id)) return prev;
          const updated: SavedFairProgress = {
            ...prev,
            talkedVendorIds: [...prev.talkedVendorIds, vendor.id],
            storyBonusScore: prev.storyBonusScore + 30,
          };
          updated.bestTotalScore = Math.max(prev.bestTotalScore, getTotalScoreWithStory(updated));
          return updated;
        });
        showToast(`คุยกับ ${vendor.vendorName} (+30 แต้ม)`, `${vendor.stallName} · ${vendor.talkLine}`);
      } else {
        showToast(`${vendor.vendorName} (${vendor.stallName})`, vendor.talkLine);
      }
    },
    [progress.talkedVendorIds, showToast, unlockAudio]
  );

  const handleSpeakSample = useCallback(() => {
    unlockAudio();
    soundEngine.playClick();
    soundEngine.triggerNextChatterNow();
  }, [unlockAudio]);

  const handleStageFinish = useCallback(
    (res: StageFinishPayload) => {
      setStageActive(false);
      const isBoosted = activeEvent.boostedStages.includes(activeStage.id);
      const finalScore = isBoosted ? Math.round(res.score * activeEvent.multiplier) : res.score;
      const totalAttempts = res.hits + res.misses;
      const accuracy = totalAttempts > 0 ? Math.round((res.hits / totalAttempts) * 100) : 100;
      const passed = finalScore >= activeStage.targetScore;
      let stars: 1 | 2 | 3 = 1;
      if (finalScore >= activeStage.targetScore * 1.45) stars = 3;
      else if (finalScore >= activeStage.targetScore) stars = 2;

      if (passed) {
        soundEngine.playFanfare();
        soundEngine.speak(activeStage.mcSuccess);
      } else {
        soundEngine.playMiss();
        soundEngine.speak(activeStage.mcEncourage);
      }

      const outcome: StageOutcome = {
        stageId: activeStage.id,
        score: finalScore,
        maxCombo: res.maxCombo,
        hits: res.hits,
        misses: res.misses,
        accuracy,
        passed,
        stars,
        snapshots: res.snapshots,
      };

      setLatestOutcome(outcome);
      setProgress((prev) => {
        const existing = prev.completedStages[outcome.stageId];
        const bestForStage = existing && existing.score > outcome.score ? existing : outcome;
        const updatedMap = { ...prev.completedStages, [outcome.stageId]: bestForStage };
        const updated: SavedFairProgress = {
          ...prev,
          completedStages: updatedMap,
          bestFerrisLandmarksCount: Math.max(
            prev.bestFerrisLandmarksCount || 0,
            res.ferrisLandmarksCaptured ?? 0
          ),
        };
        updated.bestTotalScore = Math.max(prev.bestTotalScore, getTotalScoreWithStory(updated));
        return updated;
      });
      setScreen('STAGE_RESULT');
    },
    [activeEvent, activeStage]
  );

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Persistent Full-Viewport 3D 4K WebGL Scene */}
      <FairViewport3D
        screen={screen}
        activeStageId={activeStageId}
        stageActive={stageActive}
        runSeq={runSeq}
        quality4K={quality4K}
        exploreViewMode={exploreViewMode}
        collectedLanternIds={progress.collectedLanternIds}
        visitedChediShrine={progress.visitedChediShrine}
        activeEventId={activeEvent.id}
        onSelectBoothFrom3D={handleSelectStage}
        onNearbyBoothChange={setNearbyBoothId}
        onNearbyVendorChange={setNearbyVendor}
        onInteractVendor={handleInteractVendor}
        onAutoWalkChange={setAutoWalkStageId}
        onCollectLantern={handleCollectLantern}
        onVisitChediShrine={handleVisitChediShrine}
        onHudUpdate={setHud}
        onStageFinish={handleStageFinish}
        controlsRef={controlsRef}
      />

      {/* Top Navigation Bar */}
      <TopBar
        currentScreen={screen}
        onNavigate={(nextScreen) => {
          unlockAudio();
          soundEngine.playClick();
          setScreen(nextScreen);
        }}
        onOpenGuide={() => {
          unlockAudio();
          soundEngine.playClick();
          setGuideOpen(true);
        }}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        volume={volume}
        onVolumeChange={handleVolumeChange}
        voiceEnabled={voiceEnabled}
        onToggleVoice={handleToggleVoice}
      />

      {/* 3D Interactive Dock for TITLE, MAP, PLAYING */}
      {(screen === 'TITLE' || screen === 'MAP' || screen === 'PLAYING') && (
        <FairDock3D
          screen={screen}
          dockCollapsed={dockCollapsed}
          onToggleDock={() => setDockCollapsed((c) => !c)}
          quality4K={quality4K}
          onToggleQuality={() => {
            setQuality4K((q) => !q);
            window.dispatchEvent(new Event('resize'));
          }}
          exploreViewMode={exploreViewMode}
          onToggleExploreViewMode={() =>
            setExploreViewMode((m) => (m === 'walk' ? 'overview' : 'walk'))
          }
          nearbyBoothId={nearbyBoothId}
          nearbyVendor={nearbyVendor}
          autoWalkStageId={autoWalkStageId}
          completedStages={progress.completedStages}
          talkedVendorIds={progress.talkedVendorIds}
          activeStage={activeStage}
          stageActive={stageActive}
          countdown={countdown}
          hud={hud}
          speechMsg={speechMsg}
          activeChapterEval={activeChapterEval}
          claimableCount={claimableCount}
          activeEvent={activeEvent}
          eventSecondsLeft={eventSecondsLeft}
          collectedLanternCount={progress.collectedLanternIds.length}
          eventToast={eventToast}
          controlsRef={controlsRef}
          onStartTour={handleStartTour}
          onSelectStage={handleSelectStage}
          onSpeakSample={handleSpeakSample}
          onBackToMap={() => {
            soundEngine.playClick();
            setScreen('MAP');
          }}
          onOpenFinale={() => {
            soundEngine.playClick();
            setScreen('FINALE');
          }}
          onSkipCountdown={() => {
            setCountdown(0);
            setStageActive(true);
            soundEngine.playCountdown(true);
          }}
          onOpenStoryModal={() => {
            unlockAudio();
            soundEngine.playClick();
            setStoryModalOpen(true);
          }}
          onClaimActiveChapter={() => handleClaimChapter(activeChapterEval.chapter.id)}
        />
      )}

      {/* Stage Result Overlay */}
      {screen === 'STAGE_RESULT' && latestOutcome && (
        <div className="relative z-20 flex-1 flex items-center justify-center bg-black/55">
          <StageResultScreen
            stage={activeStage}
            outcome={latestOutcome}
            hasNextStage={Boolean(nextStage)}
            onReplay={() => {
              soundEngine.playClick();
              setRunSeq((k) => k + 1);
              setScreen('PLAYING');
            }}
            onNextStage={() => {
              soundEngine.playClick();
              if (nextStage) {
                setActiveStageId(nextStage.id);
                setRunSeq((k) => k + 1);
                setScreen('PLAYING');
              } else {
                soundEngine.speak(
                  'ขอต้อนรับสู่บทสรุปค่ำคืนงานวัดและเรือนไทยอันแสนอบอุ่นครับพี่น้อง!'
                );
                setScreen('FINALE');
              }
            }}
            onBackToMap={() => {
              soundEngine.playClick();
              setScreen('MAP');
            }}
          />
        </div>
      )}

      {/* Finale Cultural Summary Overlay */}
      {screen === 'FINALE' && (
        <div className="relative z-20 flex-1 flex items-center justify-center bg-black/55">
          <FinaleScreen
            completedStages={progress.completedStages}
            bestTotalScore={progress.bestTotalScore}
            storyBonusScore={progress.storyBonusScore}
            claimedChapterIds={progress.claimedChapterIds}
            onPlayAgain={() => {
              unlockAudio();
              soundEngine.playClick();
              setProgress((prev) => createEmptyProgress(prev.bestTotalScore));
              setActiveStageId('cork-gun');
              setRunSeq((k) => k + 1);
              setScreen('MAP');
            }}
            onOpenMap={() => {
              soundEngine.playClick();
              setScreen('MAP');
            }}
          />
        </div>
      )}

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      <StoryEventModal
        open={storyModalOpen}
        onClose={() => setStoryModalOpen(false)}
        evaluations={chapterEvaluations}
        collectedLanternCount={progress.collectedLanternIds.length}
        activeEvent={activeEvent}
        eventSecondsLeft={eventSecondsLeft}
        onCycleEvent={handleCycleEvent}
        onClaimChapter={handleClaimChapter}
        onWalkToBooth={(stageId) => {
          setScreen('MAP');
          controlsRef.current?.walkToBooth(stageId);
        }}
        onWalkToLantern={() => {
          setScreen('MAP');
          controlsRef.current?.walkToNextLantern();
        }}
        onWalkToShrine={() => {
          setScreen('MAP');
          controlsRef.current?.walkToChediShrine();
        }}
      />
    </div>
  );
}
