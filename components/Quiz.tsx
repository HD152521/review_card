"use client";

import { ArrowLeft, ArrowRight, CloudCheck, House, Sparkles } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { QUESTIONS, type QuestionId } from "@/lib/questions";
import { QUESTION_COUNT, isStorageOk, setRecap, updateAnswers } from "@/lib/store";
import type { Answers, RecapState } from "@/lib/types";
import {
  ContentField,
  DEFAULT_SCORE,
  KeywordsField,
  MoodField,
  PlaceField,
  ProudField,
  PurchaseField,
  RegretField,
  ResolutionsField,
  ScoreField,
  ThanksField,
  WordField,
  type FieldProps,
} from "./QuestionFields";

const FIELDS: Record<QuestionId, (p: FieldProps) => React.ReactNode> = {
  word: WordField,
  keywords: KeywordsField,
  proud: ProudField,
  regret: RegretField,
  purchase: PurchaseField,
  content: ContentField,
  place: PlaceField,
  thanks: ThanksField,
  score: ScoreField,
  resolutions: ResolutionsField,
  mood: MoodField,
};

function isAnswered(id: QuestionId, a: Answers): boolean {
  switch (id) {
    case "word":
      return a.word.trim() !== "";
    case "keywords":
      return a.keywords.length > 0;
    case "proud":
      return a.proud.trim() !== "";
    case "regret":
      return a.regret.trim() !== "";
    case "purchase":
      return a.purchase.trim() !== "";
    case "content":
      return a.content.trim() !== "";
    case "place":
      return a.place.trim() !== "";
    case "thanks":
      return a.thanksName.trim() !== "";
    case "score":
      return a.score !== null;
    case "resolutions":
      return a.resolutions.some((r) => r.trim() !== "");
    case "mood":
      return a.mood.some((m) => m > 0);
  }
}

interface Props {
  state: RecapState;
  onExit: () => void;
  onFinish: () => void;
}

export default function Quiz({ state, onExit, onFinish }: Props) {
  const step = Math.min(state.step, QUESTION_COUNT - 1);
  const q = QUESTIONS[step];
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const answered = isAnswered(q.id, state.answers);
  const last = step === QUESTION_COUNT - 1;
  const Field = FIELDS[q.id];

  // Move focus to the new question: the input on desktop, the heading on touch devices
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const target = fine ? panel.querySelector<HTMLElement>("[data-autofocus]") : null;
    (target ?? panel.querySelector<HTMLElement>("h2"))?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  const goTo = (next: number) => {
    setDirection(next > step ? "forward" : "backward");
    setRecap((s) => ({ ...s, step: Math.min(QUESTION_COUNT - 1, Math.max(0, next)) }));
  };

  const advance = (skip: boolean) => {
    if (q.id === "score" && !skip && state.answers.score === null) updateAnswers({ score: DEFAULT_SCORE });
    if (q.id === "score" && skip) updateAnswers({ score: null });
    if (last) {
      setRecap((s) => ({ ...s, completed: true }));
      onFinish();
    } else goTo(step + 1);
  };

  const back = () => {
    if (step === 0) onExit();
    else goTo(step - 1);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, a")) return;
    e.preventDefault();
    advance(false);
  };

  const progress = ((step + (answered ? 1 : 0.5)) / QUESTION_COUNT) * 100;

  return (
    <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
      <header className="sticky top-0 z-20 -mx-5 bg-night-900/75 px-5 pb-3 pt-2 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex h-11 items-center justify-between">
          <button
            type="button"
            onClick={back}
            aria-label={step === 0 ? "처음 화면으로" : "이전 질문"}
            className="grid h-11 w-11 place-items-center rounded-full text-cream transition hover:bg-white/10"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <p className="flex items-baseline gap-1 tabular-nums text-mist" aria-live="polite">
            <span className="sr-only">질문 </span>
            <span className="serif-italic text-2xl leading-none text-gold-200">{String(step + 1).padStart(2, "0")}</span>
            <span className="text-sm font-semibold">/ {QUESTION_COUNT}</span>
          </p>
          <button
            type="button"
            onClick={onExit}
            aria-label="처음 화면으로 (답변은 저장돼요)"
            className="grid h-11 w-11 place-items-center rounded-full text-cream transition hover:bg-white/10"
          >
            <House className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div
          className="mt-2 flex gap-1"
          role="progressbar"
          aria-label="진행률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          {QUESTIONS.map((qq, i) => {
            const fill = i < step ? 1 : i === step ? (answered ? 1 : 0.5) : 0;
            return (
              <span key={qq.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/12" aria-hidden="true">
                <span
                  className="block h-full origin-left rounded-full bg-gradient-to-r from-ember-400 to-gold-300 transition-transform duration-500 ease-out"
                  style={{ transform: `scaleX(${fill})` }}
                />
              </span>
            );
          })}
        </div>
      </header>

      <div
        key={step}
        ref={panelRef}
        onKeyDown={onKeyDown}
        className={`flex-1 pb-44 pt-6 sm:pt-8 ${direction === "forward" ? "anim-forward" : "anim-backward"}`}
      >
        <div className="flex items-center gap-3">
          <span
            className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-gold-400/25 via-rose-400/10 to-transparent text-3xl ring-1 ring-gold-300/25"
            aria-hidden="true"
          >
            {q.emoji}
          </span>
          <span className="serif-italic text-lg text-gold-300/90" aria-hidden="true">
            Question {String(step + 1).padStart(2, "0")}
          </span>
        </div>
        <h2
          id={titleId}
          tabIndex={-1}
          className="mt-5 text-[1.75rem] font-extrabold leading-[1.28] tracking-tight text-balance focus:outline-none sm:text-[2.35rem]"
        >
          {q.title}
        </h2>
        <p className="mt-2.5 text-base leading-relaxed text-mist">{q.subtitle}</p>
        <div className="glass mt-6 rounded-[28px] p-4 sm:p-6">
          <Field answers={state.answers} update={updateAnswers} labelId={titleId} />
        </div>
      </div>

      <footer className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-night-900 via-night-900/95 to-transparent pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-1 px-5 sm:px-6">
          <button
            type="button"
            onClick={() => advance(false)}
            className="group flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-300 via-gold-400 to-ember-400 text-lg font-bold text-night-950 shadow-[0_12px_40px_-12px_rgba(242,198,109,0.75)] transition hover:brightness-105 active:scale-[0.98]"
          >
            {last ? (
              <>
                <Sparkles className="h-5 w-5" aria-hidden="true" /> 내 결산 보기
              </>
            ) : (
              <>
                다음 <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </>
            )}
          </button>
          <div className="flex h-11 items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 text-mist">
              <CloudCheck className="h-4 w-4" aria-hidden="true" />
              {isStorageOk() ? "내 기기에 자동 저장 중" : "저장 공간을 쓸 수 없어 새로고침하면 사라져요"}
            </span>
            {!answered ? (
              <button
                type="button"
                onClick={() => advance(true)}
                className="h-11 rounded-lg px-3 font-semibold text-mist underline-offset-4 transition hover:text-cream hover:underline"
              >
                건너뛰기
              </button>
            ) : (
              <span className="hidden text-mist/80 [@media(pointer:fine)]:inline">Enter ↵ 다음</span>
            )}
          </div>
        </div>
      </footer>
    </main>
  );
}
