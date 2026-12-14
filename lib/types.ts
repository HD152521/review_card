export type ContentKind = "노래" | "영화" | "드라마" | "책" | "게임" | "유튜브" | "기타";

export interface Answers {
  word: string;
  keywords: string[];
  proud: string;
  regret: string;
  purchase: string;
  contentKind: ContentKind;
  content: string;
  place: string;
  thanksName: string;
  thanksMessage: string;
  score: number | null;
  resolutions: string[];
  /** 12 entries, Jan-Dec. 0 = 미입력, 1-5 = 감정 */
  mood: number[];
  nickname: string;
}

export type Phase = "landing" | "quiz" | "story" | "card";
export type CardLayout = "story" | "feed";
export type ThemeId = "winter" | "sunset" | "mint" | "film" | "aurora";

export interface RecapState {
  version: number;
  phase: Phase;
  step: number;
  completed: boolean;
  answers: Answers;
  theme: ThemeId;
  layout: CardLayout;
}
