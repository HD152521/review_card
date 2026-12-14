import type { Answers } from "./types";

export const MONTHS = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];
export const MOOD_EMOJI = ["", "😫", "😕", "😐", "🙂", "🤩"];
export const MOOD_LABEL = ["미입력", "힘들었어요", "별로였어요", "그럭저럭", "좋았어요", "최고였어요"];

export interface ScoreFeedback {
  emoji: string;
  label: string;
}

export function scoreFeedback(score: number): ScoreFeedback {
  if (score <= 20) return { emoji: "🫠", label: "버텨낸 것만으로도 대단해요" };
  if (score <= 40) return { emoji: "😮‍💨", label: "쉽지 않았지만 잘 지나왔어요" };
  if (score <= 60) return { emoji: "🙂", label: "무난하게, 나답게 보낸 한 해" };
  if (score <= 80) return { emoji: "😊", label: "꽤 괜찮았던 한 해였네요" };
  if (score <= 95) return { emoji: "🥳", label: "스스로 칭찬해도 되는 한 해!" };
  return { emoji: "👑", label: "전설로 남을 2026년" };
}

export interface MoodStats {
  filled: number;
  average: number | null;
  best: number[]; // month indexes
  worst: number[];
  firstHalf: number | null;
  secondHalf: number | null;
}

function avg(values: number[]): number | null {
  const v = values.filter((n) => n > 0);
  if (v.length === 0) return null;
  return v.reduce((a, b) => a + b, 0) / v.length;
}

export function moodStats(mood: number[]): MoodStats {
  const filledValues = mood.filter((m) => m > 0);
  const max = filledValues.length ? Math.max(...filledValues) : 0;
  const min = filledValues.length ? Math.min(...filledValues) : 0;
  return {
    filled: filledValues.length,
    average: avg(mood),
    best: max ? mood.flatMap((m, i) => (m === max ? [i] : [])) : [],
    worst: min ? mood.flatMap((m, i) => (m === min ? [i] : [])) : [],
    firstHalf: avg(mood.slice(0, 6)),
    secondHalf: avg(mood.slice(6)),
  };
}

export function formatMonths(indexes: number[]): string {
  if (indexes.length === 0) return "";
  if (indexes.length > 3) return `${indexes.slice(0, 3).map((i) => MONTHS[i]).join(", ")} 외`;
  return indexes.map((i) => MONTHS[i]).join(", ");
}

export interface Persona {
  title: string;
  description: string;
  emoji: string;
}

/** A playful "title of the year", derived only from the person's own answers. */
export function persona(a: Answers): Persona {
  const s = moodStats(a.mood);
  const score = a.score ?? 0;
  if (s.filled >= 4 && s.firstHalf !== null && s.secondHalf !== null && s.secondHalf - s.firstHalf >= 1) {
    return { emoji: "🚀", title: "역전의 주인공", description: "하반기로 갈수록 더 빛났어요" };
  }
  if (s.filled >= 4 && s.firstHalf !== null && s.secondHalf !== null && s.firstHalf - s.secondHalf >= 1) {
    return { emoji: "🌱", title: "숨 고르는 여행자", description: "잠시 쉬어 가도 괜찮은 계절이었어요" };
  }
  if (s.filled >= 6) {
    const vals = a.mood.filter((m) => m > 0);
    const spread = Math.max(...vals) - Math.min(...vals);
    if (spread >= 3) return { emoji: "🎢", title: "롤러코스터 라이더", description: "오르락내리락, 그래서 더 생생했던 한 해" };
    if (spread <= 1 && (s.average ?? 0) >= 3) return { emoji: "⛵", title: "꾸준한 항해사", description: "흔들림 없이 내 속도로 나아갔어요" };
  }
  if (score >= 85 || (s.average ?? 0) >= 4.2) return { emoji: "🌟", title: "빛나는 한 해의 주인공", description: "올해의 MVP는 바로 나" };
  if ((score > 0 && score <= 40) || (s.average !== null && s.average <= 2.4)) {
    return { emoji: "🛡️", title: "단단해진 사람", description: "버텨낸 시간만큼 단단해졌어요" };
  }
  if (a.keywords.length >= 3) return { emoji: "🧩", title: "다채로운 탐험가", description: "여러 갈래로 나를 넓힌 한 해" };
  return { emoji: "✨", title: "나답게 걸어온 사람", description: "나만의 속도로 채운 열두 달" };
}

export function contentLabel(kind: Answers["contentKind"]): string {
  return kind === "기타" ? "올해의 콘텐츠" : `올해의 ${kind}`;
}

export function displayWord(a: Answers): string {
  return a.word.trim() || "나의 2026";
}

export function filledResolutions(a: Answers): string[] {
  return a.resolutions.map((r) => r.trim()).filter(Boolean);
}
