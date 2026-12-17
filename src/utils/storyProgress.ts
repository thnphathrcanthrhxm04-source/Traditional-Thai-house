import { STORY_CHAPTERS } from '../data/storyEvents';
import { SavedFairProgress, StoryChapter, StoryChapterId } from '../types/game';

export interface ChapterObjectiveStatus {
  label: string;
  done: boolean;
  progressText: string;
}

export interface ChapterEvaluation {
  chapter: StoryChapter;
  objectives: ChapterObjectiveStatus[];
  allDone: boolean;
  claimed: boolean;
  unlocked: boolean;
}

export function getTotalScoreWithStory(progress: SavedFairProgress): number {
  const stageTotal = Object.values(progress.completedStages).reduce(
    (sum, item) => sum + (item?.score ?? 0),
    0
  );
  return stageTotal + (progress.storyBonusScore || 0);
}

export function evaluateStoryChapters(progress: SavedFairProgress): ChapterEvaluation[] {
  const totalScore = getTotalScoreWithStory(progress);
  const lanternsCount = progress.collectedLanternIds.length;
  const completed = progress.completedStages;

  const evals: ChapterEvaluation[] = STORY_CHAPTERS.map((chapter) => {
    let objectives: ChapterObjectiveStatus[] = [];

    if (chapter.id === 'ch1') {
      const doneLanterns = lanternsCount >= 3;
      const doneShooter = Boolean(completed['cork-gun']?.passed || completed['balloon-dart']?.passed);
      objectives = [
        {
          label: 'เดินเก็บโคมประทีปทองคำรอบลานวัด',
          done: doneLanterns,
          progressText: `${Math.min(lanternsCount, 3)}/3 ดวง`,
        },
        {
          label: 'ผ่านซุ้มยิงปืนจุกน้ำปลา หรือ ซุ้มปาโป่งหรรษา',
          done: doneShooter,
          progressText: doneShooter ? 'ผ่านแล้ว' : 'ยังไม่ผ่าน',
        },
      ];
    } else if (chapter.id === 'ch2') {
      const doneEgg = Boolean(completed['egg-scoop']?.passed);
      const doneSack = Boolean(completed['sack-race']?.passed);
      objectives = [
        {
          label: 'ผ่านซุ้มตักไข่ปลาช้อนกระดาษ (450+ แต้ม)',
          done: doneEgg,
          progressText: doneEgg ? 'ผ่านแล้ว' : 'ยังไม่ผ่าน',
        },
        {
          label: 'ผ่านลานแข่งวิ่งกระสอบ (550+ แต้ม)',
          done: doneSack,
          progressText: doneSack ? 'ผ่านแล้ว' : 'ยังไม่ผ่าน',
        },
      ];
    } else if (chapter.id === 'ch3') {
      const doneHaunted = Boolean(completed['haunted-house']?.passed);
      const doneShrine = Boolean(progress.visitedChediShrine);
      objectives = [
        {
          label: 'ผ่านบ้านผีสิงเรือนไทยโบราณ (500+ แต้ม)',
          done: doneHaunted,
          progressText: doneHaunted ? 'ผ่านแล้ว' : 'ยังไม่ผ่าน',
        },
        {
          label: 'เดินไปสักการะหน้าบันไดพญานาค พระมหาธาตุเจดีย์ทอง',
          done: doneShrine,
          progressText: doneShrine ? 'สักการะแล้ว' : 'ยังไม่ไป',
        },
      ];
    } else {
      const landmarks = progress.bestFerrisLandmarksCount || 0;
      const donePhotos = landmarks >= 3;
      const doneScore = totalScore >= 2200;
      objectives = [
        {
          label: 'ถ่ายภาพมุมเด่นจากชิงช้าสวรรค์ยักษ์ 360°',
          done: donePhotos,
          progressText: `${Math.min(landmarks, 3)}/3 จุด`,
        },
        {
          label: 'สะสมคะแนนรวมงานวัดถึง 2,200 แต้ม',
          done: doneScore,
          progressText: `${Math.min(totalScore, 2200).toLocaleString()}/2,200`,
        },
      ];
    }

    const allDone = objectives.every((o) => o.done);
    const claimed = progress.claimedChapterIds.includes(chapter.id);

    return {
      chapter,
      objectives,
      allDone,
      claimed,
      unlocked: chapter.number === 1,
    };
  });

  for (let i = 1; i < evals.length; i++) {
    const prev = evals[i - 1];
    evals[i].unlocked = prev.claimed || prev.allDone || evals[i].claimed || evals[i].allDone;
  }

  return evals;
}

export function getActiveChapterEvaluation(evals: ChapterEvaluation[]): ChapterEvaluation {
  return (
    evals.find((e) => !e.claimed) ?? evals[evals.length - 1]
  );
}

export function getClaimableChapterCount(evals: ChapterEvaluation[]): number {
  return evals.filter((e) => e.allDone && !e.claimed).length;
}

export function getChapterTitleLabel(ids: StoryChapterId[]): string[] {
  return STORY_CHAPTERS.filter((c) => ids.includes(c.id)).map((c) => c.rewardTitle);
}
