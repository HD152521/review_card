"use client";

import { ArrowRight, Clock3, Images, Lock, RotateCcw, Sparkles, WandSparkles } from "lucide-react";
import { QUESTION_COUNT } from "@/lib/store";
import SampleCards from "./SampleCards";

interface Props {
  hydrated: boolean;
  hasProgress: boolean;
  completed: boolean;
  step: number;
  onStart: () => void;
  onRestart: () => void;
  onViewCard: () => void;
}

const d = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

const ctaClass =
  "group relative flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-gold-300 via-gold-400 to-ember-400 text-lg font-bold text-night-950 shadow-[0_14px_44px_-12px_rgba(242,198,109,0.75)] transition hover:brightness-105 active:scale-[0.98]";

export default function Landing({ hydrated, hasProgress, completed, step, onStart, onRestart, onViewCard }: Props) {
  const resume = hydrated && hasProgress;
  return (
    <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8">
      <header className="flex items-center justify-between py-2">
        <span className="flex items-center gap-2 text-sm font-bold tracking-wide text-gold-300">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-gold-400/15 text-xs" aria-hidden="true">
            ✦
          </span>
          2026 연말 결산
        </span>
        <span className="serif-italic rounded-full border border-white/15 px-3.5 py-1 text-base text-mist">2026 → 2027</span>
      </header>

      <div className="grid flex-1 items-center gap-6 py-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:py-10">
        <section aria-labelledby="hero-title" className="relative">
          <p className="anim-fade-up inline-flex items-center gap-1.5 rounded-full border border-gold-400/25 bg-gold-400/10 px-3 py-1.5 text-sm font-semibold text-gold-200">
            <Clock3 className="h-4 w-4" aria-hidden="true" /> 3분이면 끝나요
          </p>

          <h1 id="hero-title" className="mt-4">
            <span className="sr-only">2026년, 나의 한 해를 카드 한 장에</span>
            <span aria-hidden="true" className="block">
              <span
                className="anim-zoom-word serif-italic gold-text shimmer-text block text-[7.5rem] leading-[0.82] sm:text-[10rem] lg:text-[12.5rem]"
                style={d(60)}
              >
                2026
              </span>
              <span className="mt-3 block font-display text-[2.35rem] leading-[1.12] tracking-tight sm:text-6xl lg:text-[4.1rem]">
                <span className="anim-word" style={d(260)}>
                  나의
                </span>{" "}
                <span className="anim-word" style={d(340)}>
                  한
                </span>{" "}
                <span className="anim-word" style={d(420)}>
                  해를
                </span>
                <br />
                <span className="anim-word" style={d(560)}>
                  카드
                </span>{" "}
                <span className="anim-word" style={d(640)}>
                  한
                </span>{" "}
                <span className="anim-word bg-gradient-to-r from-rose-300 to-ember-300 bg-clip-text text-transparent" style={d(720)}>
                  장에
                </span>
              </span>
            </span>
          </h1>
          <p className="anim-fade-up mt-5 max-w-md text-base leading-relaxed text-mist sm:text-lg" style={d(860)}>
            질문 {QUESTION_COUNT}개에 답하면 스토리처럼 펼쳐지는 나만의 연말 결산이 완성돼요. 마음에 드는 테마로 골라 인스타
            스토리·피드용 이미지로 저장하세요.
          </p>

          <div className="anim-fade-up mt-7 max-w-md" style={d(980)}>
            {completed && resume ? (
              <button type="button" onClick={onViewCard} className={ctaClass}>
                내 결산 카드 보기
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={onStart} className={ctaClass}>
                {resume ? (
                  <>
                    이어서 하기
                    <span className="rounded-full bg-night-950/15 px-2 py-0.5 text-sm font-semibold">
                      {Math.min(step + 1, QUESTION_COUNT)}/{QUESTION_COUNT}
                    </span>
                  </>
                ) : (
                  "시작하기"
                )}
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            )}
            <div className="mt-2 flex h-11 items-center justify-center">
              {resume && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-mist underline-offset-4 transition hover:text-cream hover:underline"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> 처음부터 다시
                </button>
              )}
            </div>
            <p className="flex items-center justify-center gap-1.5 text-sm text-mist">
              <Lock className="h-4 w-4 text-gold-400" aria-hidden="true" /> 로그인 없이, 모든 답변은 내 기기에만 저장돼요
            </p>
          </div>
        </section>

        <div className="anim-fade-in relative -mx-2 sm:mx-0" style={d(300)}>
          <SampleCards />
          <p className="serif-italic -mt-2 text-center text-lg text-mist/80" aria-hidden="true">
            겨울밤 · 노을 · 오로라 <span className="text-gold-300">+2</span>
          </p>
        </div>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { icon: WandSparkles, n: "01", title: `질문 ${QUESTION_COUNT}개`, desc: "한 화면에 하나씩, 건너뛰어도 괜찮아요" },
          { icon: Sparkles, n: "02", title: "스토리로 돌아보기", desc: "내 답변이 한 편의 스토리로 펼쳐져요" },
          { icon: Images, n: "03", title: "카드 저장·공유", desc: "테마 5종 · 스토리 9:16 / 피드 1:1 PNG" },
        ].map(({ icon: Icon, n, title, desc }) => (
          <li key={title} className="glass flex items-start gap-3 rounded-2xl p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-gold-400/25 to-rose-400/15 text-gold-200">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-bold">{title}</span>
                <span className="serif-italic text-lg text-gold-300/80" aria-hidden="true">
                  {n}
                </span>
              </span>
              <span className="mt-0.5 block text-sm text-mist">{desc}</span>
            </span>
          </li>
        ))}
      </ul>
      <footer className="mt-8 text-center text-xs text-mist/80">
        서버 저장 없이 브라우저에서만 동작하는 연말 결산 카드예요.
      </footer>
    </main>
  );
}
