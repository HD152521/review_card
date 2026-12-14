"use client";

import { useSyncExternalStore } from "react";
import type { Answers, CardLayout, ContentKind, Phase, RecapState, ThemeId } from "./types";

export const STORAGE_KEY = "year-recap-2026";
export const SCHEMA_VERSION = 1;
export const QUESTION_COUNT = 11;

const CONTENT_KINDS: ContentKind[] = ["노래", "영화", "드라마", "책", "게임", "유튜브", "기타"];
const PHASES: Phase[] = ["landing", "quiz", "story", "card"];
const THEMES: ThemeId[] = ["winter", "sunset", "mint", "film", "aurora"];
const LAYOUTS: CardLayout[] = ["story", "feed"];

export function emptyAnswers(): Answers {
  return {
    word: "",
    keywords: [],
    proud: "",
    regret: "",
    purchase: "",
    contentKind: "노래",
    content: "",
    place: "",
    thanksName: "",
    thanksMessage: "",
    score: null,
    resolutions: ["", "", ""],
    mood: Array.from({ length: 12 }, () => 0),
    nickname: "",
  };
}

export function initialState(): RecapState {
  return {
    version: SCHEMA_VERSION,
    phase: "landing",
    step: 0,
    completed: false,
    answers: emptyAnswers(),
    theme: "winter",
    layout: "story",
  };
}

const SERVER_STATE: RecapState = initialState();

/* ---------- sanitizing (never trust what's in storage) ---------- */

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

function pick<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

export function sanitizeAnswers(raw: unknown): Answers {
  const base = emptyAnswers();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  const keywords = Array.isArray(r.keywords)
    ? r.keywords.filter((k): k is string => typeof k === "string" && k.trim() !== "").map((k) => k.slice(0, 12)).slice(0, 3)
    : [];
  const resolutions = Array.isArray(r.resolutions)
    ? [0, 1, 2].map((i) => str(r.resolutions && (r.resolutions as unknown[])[i], 40))
    : base.resolutions;
  const mood = Array.isArray(r.mood)
    ? Array.from({ length: 12 }, (_, i) => {
        const n = Number((r.mood as unknown[])[i]);
        return Number.isInteger(n) && n >= 0 && n <= 5 ? n : 0;
      })
    : base.mood;
  const scoreNum = Number(r.score);
  const score = r.score === null || r.score === undefined || !Number.isFinite(scoreNum) ? null : Math.min(100, Math.max(1, Math.round(scoreNum)));
  return {
    word: str(r.word, 12),
    keywords,
    proud: str(r.proud, 80),
    regret: str(r.regret, 80),
    purchase: str(r.purchase, 40),
    contentKind: pick(r.contentKind, CONTENT_KINDS, "노래"),
    content: str(r.content, 40),
    place: str(r.place, 30),
    thanksName: str(r.thanksName, 12),
    thanksMessage: str(r.thanksMessage, 40),
    score,
    resolutions,
    mood,
    nickname: str(r.nickname, 12),
  };
}

function sanitizeState(raw: unknown): RecapState {
  const base = initialState();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  // Future schema versions: migrate here. Unknown/older versions are sanitized field by field.
  const step = Number(r.step);
  const state: RecapState = {
    version: SCHEMA_VERSION,
    phase: pick(r.phase, PHASES, "landing"),
    step: Number.isInteger(step) ? Math.min(QUESTION_COUNT - 1, Math.max(0, step)) : 0,
    completed: r.completed === true,
    answers: sanitizeAnswers(r.answers),
    theme: pick(r.theme, THEMES, "winter"),
    layout: pick(r.layout, LAYOUTS, "story"),
  };
  // Story/card only make sense once the questionnaire is done.
  if ((state.phase === "story" || state.phase === "card") && !state.completed) state.phase = "quiz";
  // A reload in the middle of the story lands on the finished card instead.
  if (state.phase === "story") state.phase = "card";
  return state;
}

/* ---------- external store ---------- */

let current: RecapState | null = null;
let storageOk = true;
const listeners = new Set<() => void>();

function load(): RecapState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    storageOk = false;
    return initialState();
  }
}

function persist(state: RecapState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageOk = true;
  } catch {
    storageOk = false;
  }
}

function getSnapshot(): RecapState {
  if (current === null) current = load();
  return current;
}

function getServerSnapshot(): RecapState {
  return SERVER_STATE;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setRecap(updater: (prev: RecapState) => RecapState) {
  const next = updater(getSnapshot());
  if (next === current) return;
  current = next;
  persist(next);
  listeners.forEach((l) => l());
}

export function updateAnswers(patch: Partial<Answers>) {
  setRecap((s) => ({ ...s, answers: { ...s.answers, ...patch } }));
}

export function resetRecap() {
  setRecap(() => ({ ...initialState(), phase: "quiz" }));
}

export function isStorageOk() {
  return storageOk;
}

export function useRecap(): RecapState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const noopSubscribe = () => () => {};
/** true only after hydration on the client */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Has the person typed anything yet? */
export function hasProgress(state: RecapState): boolean {
  const a = state.answers;
  return (
    state.step > 0 ||
    state.completed ||
    a.word !== "" ||
    a.keywords.length > 0 ||
    a.proud !== "" ||
    a.mood.some((m) => m > 0)
  );
}
