export type GameScreen = 'TITLE' | 'MAP' | 'PLAYING' | 'STAGE_RESULT' | 'FINALE';

export type StageId =
  | 'cork-gun'
  | 'balloon-dart'
  | 'egg-scoop'
  | 'sack-race'
  | 'haunted-house'
  | 'ferris-wheel';

export interface StageConfig {
  id: StageId;
  number: number;
  title: string;
  subtitle: string;
  shortControls: string;
  mechanicsSummary: string;
  prizeName: string;
  prizeDetail: string;
  culturalNote: string;
  targetScore: number;
  mcIntro: string;
  mcSuccess: string;
  mcEncourage: string;
}

export interface StageOutcome {
  stageId: StageId;
  score: number;
  maxCombo: number;
  hits: number;
  misses: number;
  accuracy: number;
  passed: boolean;
  stars: 1 | 2 | 3;
  snapshots?: string[];
}

export type StoryChapterId = 'ch1' | 'ch2' | 'ch3' | 'ch4';

export type LiveEventId = 'ramwong-fever' | 'fireworks-gala' | 'golden-rush';

export interface StoryChapter {
  id: StoryChapterId;
  number: number;
  title: string;
  speaker: string;
  speakerRole: string;
  dialogue: string;
  completionSpeech: string;
  rewardScore: number;
  rewardTitle: string;
  focusBoothId?: StageId;
  focusSpot?: 'lantern' | 'chedi';
}

export interface LiveFairEvent {
  id: LiveEventId;
  title: string;
  description: string;
  bonusRule: string;
  announcerLine: string;
  boostedStages: StageId[];
  multiplier: number;
}

export interface VendorGreetingInfo {
  id: string;
  stallName: string;
  vendorName: string;
  greetingLine: string;
  talkLine: string;
  pitch: number;
  rate: number;
}

export interface SavedFairProgress {
  bestTotalScore: number;
  completedStages: Partial<Record<StageId, StageOutcome>>;
  collectedLanternIds: string[];
  visitedChediShrine: boolean;
  claimedChapterIds: StoryChapterId[];
  storyBonusScore: number;
  bestFerrisLandmarksCount: number;
  talkedVendorIds: string[];
}
