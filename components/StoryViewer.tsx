"use client";

import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MONTHS,
  MOOD_EMOJI,
  contentLabel,
  displayWord,
  filledResolutions,
  formatMonths,
  moodStats,
  persona,
  scoreFeedback,
} from "@/lib/analysis";
import { filledRuns, smoothPath, type Pt } from "@/lib/curve";
import type { Answers } from "@/lib/types";
import Confetti from "./Confetti";

const SLIDE_MS = 6500;

interface Slide {
  id: string;
  bg: string;
  /** two drifting light orbs layered over the background */
  orbs: [string, string];
  label: string;
  render: (active: boolean) => React.ReactNode;
  final?: boolean;
}

const d = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

function Kicker({ children, delay = 0, n }: { children: React.ReactNode; delay?: number; n?: string }) {
  return (
    <p className="anim-fade-up flex items-center gap-3 text-xs font-bold tracking-[0.28em] text-white/80" style={d(delay)}>
      {n && <span className="serif-italic text-xl tracking-normal text-white/90">{n}</span>}
      <span className="h-px w-6 bg-white/50" aria-hidden="true" />
      {children}
    </p>
  );
}

/** Words that rise in one after another. Text stays plain for screen readers. */
function Words({ text, start = 0, step = 90, className = "" }: { text: string; start?: number; step?: number; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span className={className}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="anim-word" style={d(start + i * step)}>
            {w}
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

function CountUp({ to, run }: { to: number; run: boolean }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const start = performance.now() + 500;
    const tick = (now: number) => {
      if (reduce) {
        setValue(to);
        return;
      }
      const p = Math.min(1, Math.max(0, (now - start) / 1400));
      setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, run]);
  return <>{value}</>;
}

function wordSize(len: number) {
  if (len > 9) return "text-5xl sm:text-6xl";
  if (len > 6) return "text-6xl sm:text-7xl";
  if (len > 3) return "text-7xl sm:text-8xl";
  return "text-8xl sm:text-9xl";
}

function buildSlides(a: Answers, onMakeCard: () => void): Slide[] {
  const slides: Slide[] = [];
  const word = displayWord(a);
  const stats = moodStats(a.mood);
  const per = persona(a);
  const resolutions = filledResolutions(a);
  let n = 0;
  const num = () => String(++n).padStart(2, "0");

  {
    const k = num();
    slides.push({
      id: "intro",
      label: "올해의 한 단어",
      bg: "radial-gradient(90% 60% at 80% 0%, #33407e 0%, transparent 60%), radial-gradient(80% 50% at 0% 100%, #5a1f4f 0%, transparent 60%), linear-gradient(180deg, #0a1230 0%, #060b1f 100%)",
      orbs: ["rgba(242,198,109,0.45)", "rgba(255,111,145,0.35)"],
      render: () => (
        <div className="relative flex h-full flex-col justify-center">
          <p
            className="anim-fade-in serif-italic text-outline pointer-events-none absolute -right-4 top-2 text-[9rem] leading-none sm:text-[10.5rem]"
            style={d(100)}
            aria-hidden="true"
          >
            2026
          </p>
          <Kicker n={k}>2026 RECAP</Kicker>
          <p className="mt-7 text-2xl font-bold leading-snug text-white/90">
            <Words text={`${a.nickname.trim() ? `${a.nickname.trim()}님의` : "당신의"} 2026년을`} start={300} />
            <br />
            <Words text="한 단어로 말하면" start={560} />
          </p>
          <p
            className={`anim-zoom-word mt-8 break-keep font-display leading-[1.02] ${wordSize(word.length)}`}
            style={d(1100)}
          >
            <span className="bg-gradient-to-b from-gold-200 via-gold-300 to-ember-400 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(242,198,109,0.35)]">
              {word}
            </span>
          </p>
          <p className="anim-fade-up mt-10 text-base text-white/80" style={d(2200)}>
            열두 달을 천천히 넘겨 볼게요 ✨
          </p>
        </div>
      ),
    });
  }

  if (a.keywords.length) {
    const k = num();
    slides.push({
      id: "keywords",
      label: "올해의 키워드",
      bg: "radial-gradient(70% 55% at 15% 10%, #ff6f91 0%, transparent 62%), radial-gradient(70% 60% at 100% 90%, #6d3bd8 0%, transparent 60%), linear-gradient(170deg, #3a0f45 0%, #1c0b3a 100%)",
      orbs: ["rgba(255,210,122,0.35)", "rgba(125,211,252,0.3)"],
      render: () => (
        <div className="relative flex h-full flex-col justify-center">
          <p className="serif-italic pointer-events-none absolute -right-2 -top-4 text-[14rem] leading-none text-white/[0.07]" aria-hidden="true">
            #
          </p>
          <Kicker n={k}>KEYWORDS</Kicker>
          <h3 className="mt-5 text-[2rem] font-extrabold leading-snug">
            <Words text="올해의 나를 만든" start={200} />
            <br />
            <Words text={`키워드 ${a.keywords.length}개`} start={420} />
          </h3>
          <ul className="mt-10 space-y-4">
            {a.keywords.map((kw, i) => (
              <li key={kw} className="anim-pop" style={d(900 + i * 550)}>
                <span
                  className="inline-block max-w-full rounded-2xl px-6 py-3 font-display text-4xl text-night-950 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)] [overflow-wrap:anywhere] sm:text-5xl"
                  style={{
                    background: ["linear-gradient(135deg,#ffe2a3,#f2c66d)", "linear-gradient(135deg,#ffc2d1,#ff8fa3)", "linear-gradient(135deg,#c9ecff,#7dd3fc)"][i % 3],
                    transform: `rotate(${[-3, 2, -1.5][i % 3]}deg) translateX(${[0, 18, 6][i % 3]}px)`,
                  }}
                >
                  #{kw}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ),
    });
  }

  if (a.proud.trim() || a.regret.trim()) {
    const k = num();
    slides.push({
      id: "proud",
      label: "잘한 일과 아쉬운 일",
      bg: "radial-gradient(80% 55% at 100% 0%, #1f8a6e 0%, transparent 60%), radial-gradient(70% 50% at 0% 100%, #0e4d6b 0%, transparent 62%), linear-gradient(180deg, #072a2a 0%, #061a2a 100%)",
      orbs: ["rgba(111,240,196,0.35)", "rgba(242,198,109,0.25)"],
      render: () => (
        <div className="flex h-full flex-col justify-center">
          {a.proud.trim() && (
            <>
              <Kicker n={k}>BEST MOMENT</Kicker>
              <p className="anim-fade-up mt-4 text-lg font-semibold text-emerald-200" style={d(200)}>
                🏆 올해 가장 잘한 일
              </p>
              <p className="serif-italic -mb-6 mt-2 text-8xl leading-none text-emerald-200/40" aria-hidden="true">
                “
              </p>
              <p className="text-3xl font-extrabold leading-snug sm:text-4xl">
                <Words text={a.proud.trim()} start={600} step={70} />
              </p>
              <p className="anim-fade-up mt-5 text-base text-white/80" style={d(1600)}>
                정말 수고했어요. 박수 👏
              </p>
            </>
          )}
          {a.regret.trim() && (
            <div className="anim-fade-up mt-12 rounded-3xl bg-white/[0.08] p-5 ring-1 ring-white/15 backdrop-blur-sm" style={d(a.proud.trim() ? 2400 : 300)}>
              <p className="text-sm font-semibold text-white/80">🌧️ 조금 아쉬웠던 일</p>
              <p className="mt-2 text-xl font-semibold leading-snug">{a.regret.trim()}</p>
              <p className="mt-3 text-sm text-white/75">그것마저 2026년의 소중한 일부예요 🤍</p>
            </div>
          )}
        </div>
      ),
    });
  }

  const finds = [
    a.purchase.trim() && { icon: "🛍️", label: "올해의 소비", value: a.purchase.trim() },
    a.content.trim() && { icon: "🎧", label: contentLabel(a.contentKind), value: a.content.trim() },
    a.place.trim() && { icon: "📍", label: "올해의 장소", value: a.place.trim() },
  ].filter(Boolean) as { icon: string; label: string; value: string }[];
  if (finds.length) {
    const k = num();
    slides.push({
      id: "finds",
      label: "올해의 발견",
      bg: "radial-gradient(90% 55% at 85% 15%, #ffb36b 0%, transparent 55%), radial-gradient(80% 60% at 0% 40%, #a3365d 0%, transparent 60%), linear-gradient(175deg, #45165a 0%, #8a2a62 55%, #b4464f 100%)",
      orbs: ["rgba(255,226,163,0.4)", "rgba(255,111,145,0.35)"],
      render: () => (
        <div className="flex h-full flex-col justify-center">
          <Kicker n={k}>MY BEST OF 2026</Kicker>
          <h3 className="mt-5 font-display text-5xl leading-tight">
            <Words text="올해의 발견" start={200} />
          </h3>
          <ul className="mt-8 space-y-3">
            {finds.map((f, i) => (
              <li
                key={f.label}
                className="anim-fade-up relative flex items-center gap-4 rounded-[22px] bg-black/25 p-4 pr-5 ring-1 ring-white/20 backdrop-blur-sm"
                style={d(700 + i * 600)}
              >
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-3xl" aria-hidden="true">
                  {f.icon}
                </span>
                <span className="h-10 border-l border-dashed border-white/35" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white/85">{f.label}</span>
                  <span className="mt-0.5 block text-xl font-bold leading-snug">{f.value}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ),
    });
  }

  if (stats.filled > 0) {
    const k = num();
    const px = (i: number) => i * 100 + 50;
    const py = (m: number) => (5 - m) * 80 + 40;
    const runs = filledRuns(a.mood).map((r) => r.map((i) => [px(i), py(a.mood[i])] as Pt));
    const best = stats.best[0];
    slides.push({
      id: "mood",
      label: "기분 그래프",
      bg: "radial-gradient(90% 50% at 20% 0%, rgba(56,239,170,0.35) 0%, transparent 60%), radial-gradient(80% 50% at 100% 30%, rgba(139,92,246,0.4) 0%, transparent 60%), linear-gradient(180deg, #03101f 0%, #0b2540 60%, #0f3050 100%)",
      orbs: ["rgba(34,211,238,0.3)", "rgba(111,240,196,0.3)"],
      render: () => (
        <div className="flex h-full flex-col justify-center">
          <Kicker n={k}>MOOD GRAPH</Kicker>
          <h3 className="mt-5 text-[2rem] font-extrabold leading-snug">
            <Words text="가장 빛났던 달은" start={200} />
            <br />
            <span className="anim-fade-up inline-block text-cyan-200" style={d(500)}>
              {formatMonths(stats.best)} {MOOD_EMOJI[a.mood[best]]}
            </span>
          </h3>
          <div className="anim-fade-in mt-10" style={d(600)}>
            <svg viewBox="0 0 1200 400" className="w-full overflow-visible" role="img" aria-label="월별 기분 그래프">
              <defs>
                <linearGradient id="story-mood-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#6ff0c4" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#6ff0c4" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="story-mood-line" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#7dd3fc" />
                  <stop offset="55%" stopColor="#6ff0c4" />
                  <stop offset="100%" stopColor="#c4b5fd" />
                </linearGradient>
                <filter id="story-mood-glow" x="-20%" y="-50%" width="140%" height="200%">
                  <feGaussianBlur stdDeviation="10" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {[0, 1, 2, 3, 4].map((r) => (
                <line key={r} x1="0" x2="1200" y1={r * 80 + 40} y2={r * 80 + 40} stroke="rgba(255,255,255,0.1)" strokeWidth="2" strokeDasharray="4 12" />
              ))}
              {runs
                .filter((pts) => pts.length > 1)
                .map((pts) => {
                  const line = smoothPath(pts);
                  return (
                    <g key={pts[0][0]}>
                      <path
                        d={`${line} L${pts[pts.length - 1][0]},400 L${pts[0][0]},400 Z`}
                        fill="url(#story-mood-fill)"
                        className="anim-fade-in"
                        style={d(1600)}
                      />
                      <path
                        d={line}
                        pathLength={1000}
                        fill="none"
                        stroke="url(#story-mood-line)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        filter="url(#story-mood-glow)"
                        className="anim-draw"
                        style={{ ...d(900), "--len": 1000 } as React.CSSProperties}
                      />
                    </g>
                  );
                })}
              {runs.flat().map(([x, y], i) => (
                <circle
                  key={x}
                  cx={x}
                  cy={y}
                  r={x === px(best) ? 20 : 13}
                  fill={x === px(best) ? "#6ff0c4" : "#03101f"}
                  stroke="#6ff0c4"
                  strokeWidth="6"
                  filter="url(#story-mood-glow)"
                  className="anim-fade-in"
                  style={d(900 + i * 110)}
                />
              ))}
            </svg>
            <div className="mt-2 grid grid-cols-12 text-center text-xs text-white/75">
              {MONTHS.map((m, i) => (
                <span key={m} className={a.mood[i] ? "" : "opacity-50"}>
                  {i + 1}
                </span>
              ))}
            </div>
          </div>
          <p className="anim-fade-up mt-8 text-lg text-white/85" style={d(2600)}>
            평균 기분 <b className="serif-italic text-3xl font-normal text-white">{stats.average?.toFixed(1)}</b> / 5
            {stats.worst.length > 0 && stats.worst[0] !== stats.best[0] && (
              <>
                <br />
                {formatMonths(stats.worst)}의 나도 잘 버텼어요
              </>
            )}
          </p>
        </div>
      ),
    });
  }

  if (a.score !== null || a.thanksName.trim()) {
    const k = num();
    const fb = a.score !== null ? scoreFeedback(a.score) : null;
    const C = 2 * Math.PI * 120;
    slides.push({
      id: "score",
      label: "올해의 점수",
      bg: "radial-gradient(80% 55% at 50% 45%, #a8661a 0%, transparent 62%), radial-gradient(70% 50% at 100% 100%, #7a2a3a 0%, transparent 60%), linear-gradient(180deg, #1a1208 0%, #120c05 100%)",
      orbs: ["rgba(255,210,122,0.4)", "rgba(255,138,107,0.3)"],
      render: (active) => (
        <div className="flex h-full flex-col justify-center text-center">
          {fb && a.score !== null && (
            <>
              <Kicker n={k}>SCORE</Kicker>
              <p className="anim-fade-up mt-4 text-xl font-semibold text-white/90" style={d(200)}>
                내가 매긴 올해의 점수
              </p>
              <div className="relative mx-auto mt-4 grid aspect-square w-[min(62vw,34dvh,260px)] place-items-center">
                <svg viewBox="0 0 280 280" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="140" cy="140" r="120" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
                  <circle
                    cx="140"
                    cy="140"
                    r="120"
                    fill="none"
                    stroke="url(#score-ring)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - a.score / 100)}
                    className="anim-ring"
                    style={{ ...d(500), "--len": C } as React.CSSProperties}
                  />
                  <defs>
                    <linearGradient id="score-ring" x1="0" x2="1" y1="0" y2="1">
                      <stop offset="0%" stopColor="#ff8a6b" />
                      <stop offset="100%" stopColor="#ffe2a3" />
                    </linearGradient>
                  </defs>
                </svg>
                <p className="tabular-nums" aria-label={`${a.score}점`}>
                  <span className="serif-italic gold-text text-[min(6.5rem,13dvh)] leading-none sm:text-[min(7.5rem,14dvh)]">
                    <CountUp to={a.score} run={active} />
                  </span>
                  <span className="ml-1 text-2xl font-bold text-cream">점</span>
                </p>
              </div>
              <p className="anim-pop mt-3 text-5xl" style={d(1900)} aria-hidden="true">
                {fb.emoji}
              </p>
              <p className="anim-fade-up mt-2 text-lg font-semibold" style={d(2100)}>
                {fb.label}
              </p>
            </>
          )}
          {a.thanksName.trim() && (
            <div
              className="anim-fade-up mx-auto mt-8 w-full rounded-3xl bg-white/[0.08] p-5 text-left ring-1 ring-gold-400/35 backdrop-blur-sm"
              style={d(fb ? 3000 : 300)}
            >
              <p className="text-sm font-semibold text-gold-200">💌 올해 고마운 사람</p>
              <p className="mt-1 text-2xl font-bold">{a.thanksName.trim()}</p>
              {a.thanksMessage.trim() && <p className="mt-2 text-base leading-relaxed text-white/85">“{a.thanksMessage.trim()}”</p>}
            </div>
          )}
        </div>
      ),
    });
  }

  {
    const k = num();
    slides.push({
      id: "finale",
      label: "올해의 타이틀과 2027 다짐",
      final: true,
      bg: "radial-gradient(90% 55% at 50% 0%, #2a3a80 0%, transparent 62%), radial-gradient(70% 45% at 100% 100%, #5a1f4f 0%, transparent 60%), linear-gradient(180deg, #0a1230 0%, #060b1f 100%)",
      orbs: ["rgba(242,198,109,0.45)", "rgba(255,111,145,0.3)"],
      render: (active) => (
        <div className="relative flex h-full flex-col justify-center">
          {active && <Confetti />}
          <Kicker n={k}>YOUR 2026 TITLE</Kicker>
          <p className="anim-pop mt-5 text-6xl" style={d(200)} aria-hidden="true">
            {per.emoji}
          </p>
          <h3 className="anim-zoom-word mt-3 font-display text-[2.6rem] leading-tight sm:text-5xl" style={d(400)}>
            <span className="gold-text">{per.title}</span>
          </h3>
          <p className="anim-fade-up mt-2 text-lg text-white/85" style={d(700)}>
            {per.description}
          </p>
          {resolutions.length > 0 && (
            <div className="anim-fade-up relative mt-7 rounded-3xl bg-white/[0.07] p-5 ring-1 ring-white/15 backdrop-blur-sm" style={d(1100)}>
              <p className="flex items-baseline justify-between text-sm font-semibold text-gold-200">
                <span>🎯 2027년의 나에게</span>
                <span className="serif-italic text-lg text-gold-300/80">2027</span>
              </p>
              <ol className="mt-3 space-y-2">
                {resolutions.map((r, i) => (
                  <li key={i} className="flex items-baseline gap-3 text-lg font-semibold">
                    <span className="serif-italic text-2xl font-normal text-gold-300">0{i + 1}</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <button
            type="button"
            onClick={onMakeCard}
            data-story-control=""
            className="anim-fade-up relative z-40 mt-7 h-14 w-full rounded-2xl bg-gradient-to-r from-gold-300 via-gold-400 to-ember-400 text-lg font-bold text-night-950 shadow-[0_12px_40px_-10px_rgba(242,198,109,0.8)] transition hover:brightness-105 active:scale-[0.98]"
            style={d(1500)}
          >
            내 결산 카드 만들기 →
          </button>
        </div>
      ),
    });
  }

  return slides;
}
interface Props {
  answers: Answers;
  onClose: () => void;
}

export default function StoryViewer({ answers, onClose }: Props) {
  const slides = useMemo(() => buildSlides(answers, onClose), [answers, onClose]);
  const [index, setIndex] = useState(0);
  const [manualPause, setManualPause] = useState(false);
  const [holding, setHolding] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; t: number; timer: number; held: boolean } | null>(null);
  const paused = manualPause || holding;
  const slide = slides[Math.min(index, slides.length - 1)];

  const next = useCallback(() => {
    if (index >= slides.length - 1) onClose();
    else setIndex(index + 1);
  }, [index, slides.length, onClose]);
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("[data-story-control]") && (e.key === "Enter" || e.key === " ")) return;
    switch (e.key) {
      case "ArrowRight":
      case "PageDown":
        e.preventDefault();
        if (!slide.final) next();
        break;
      case "ArrowLeft":
      case "PageUp":
        e.preventDefault();
        prev();
        break;
      case " ":
        e.preventDefault();
        setManualPause((p) => !p);
        break;
      case "Escape":
        e.preventDefault();
        onClose();
        break;
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-story-control]")) return;
    const timer = window.setTimeout(() => {
      if (press.current) press.current.held = true;
      setHolding(true);
    }, 220);
    press.current = { x: e.clientX, y: e.clientY, t: performance.now(), timer, held: false };
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    window.clearTimeout(p.timer);
    setHolding(false);
    if (p.held) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        if (!slide.final) next();
      } else prev();
      return;
    }
    if (Math.abs(dy) > 30) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev();
    else if (!slide.final) next();
  };

  const onPointerCancel = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
    setHolding(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-night-950">
      <div
        ref={rootRef}
        tabIndex={-1}
        role="region"
        aria-roledescription="스토리"
        aria-label="나의 2026 결산 스토리"
        onKeyDown={onKeyDown}
        className={`relative h-dvh w-full overflow-hidden text-white outline-none sm:h-[min(92dvh,860px)] sm:max-w-[min(480px,calc(92dvh*9/16))] sm:rounded-[32px] sm:shadow-2xl sm:ring-1 sm:ring-white/10 ${
          paused ? "story-paused" : ""
        }`}
        style={{ background: slide.bg, transition: "background 0.6s ease" }}
      >
        {/* drifting light + grain: each slide its own mesh */}
        <div key={`orbs-${slide.id}`} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div
            className="anim-drift absolute -left-1/4 -top-1/4 h-3/4 w-3/4 rounded-full blur-3xl"
            style={{ background: `radial-gradient(closest-side, ${slide.orbs[0]}, transparent)` }}
          />
          <div
            className="anim-drift absolute -bottom-1/4 -right-1/4 h-3/4 w-3/4 rounded-full blur-3xl"
            style={{ background: `radial-gradient(closest-side, ${slide.orbs[1]}, transparent)`, animationDelay: "-7s" }}
          />
        </div>
        <div className="grain pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* progress segments */}
        <div className="absolute inset-x-0 top-0 z-40 flex gap-1 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]" aria-hidden="true">
          {slides.map((s, i) => (
            <div key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              {i < index && <div className="h-full w-full bg-white" />}
              {i === index && (
                <div
                  key={`fill-${index}`}
                  className={`h-full w-full bg-white ${s.final ? "" : "story-fill"}`}
                  style={{ "--story-duration": `${SLIDE_MS}ms` } as React.CSSProperties}
                  onAnimationEnd={next}
                />
              )}
            </div>
          ))}
        </div>

        {/* top controls */}
        <div className="absolute inset-x-0 top-0 z-40 flex items-center justify-between px-3 pt-[max(1.5rem,calc(env(safe-area-inset-top)+0.75rem))]">
          <span className="flex items-baseline gap-1 pl-1 text-xs font-bold tracking-[0.2em] text-white/85">
            <span className="serif-italic text-lg tracking-normal text-white">{String(index + 1).padStart(2, "0")}</span>/ {String(slides.length).padStart(2, "0")}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              data-story-control=""
              onClick={() => setManualPause((p) => !p)}
              aria-label={manualPause ? "스토리 재생" : "스토리 일시정지"}
              className="grid h-11 w-11 place-items-center rounded-full text-white transition hover:bg-white/15"
            >
              {manualPause ? <Play className="h-5 w-5" aria-hidden="true" /> : <Pause className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button
              type="button"
              data-story-control=""
              onClick={onClose}
              aria-label="스토리 닫고 카드 만들기"
              className="grid h-11 w-11 place-items-center rounded-full text-white transition hover:bg-white/15"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {`${slides.length}장 중 ${index + 1}번째, ${slide.label}${paused ? ", 일시정지됨" : ""}`}
        </p>

        {/* slide body: tap left = 이전, right = 다음, hold = 일시정지, swipe = 넘기기 */}
        <div
          className="absolute inset-0 touch-pan-y select-none px-7 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-24"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onPointerLeave={onPointerCancel}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div key={slide.id} className="h-full">
            {slide.render(true)}
          </div>
        </div>

        {paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-40 flex justify-center" aria-hidden="true">
            <span className="rounded-full bg-black/40 px-3 py-1 text-xs font-semibold backdrop-blur">일시정지</span>
          </div>
        )}
      </div>

      {/* desktop arrows */}
      <button
        type="button"
        onClick={prev}
        disabled={index === 0}
        aria-label="이전 슬라이드"
        className="absolute left-[max(1rem,calc(50%-min(240px,46dvh*9/16)-4.5rem))] top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-30 sm:grid"
      >
        <ChevronLeft className="h-6 w-6" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={slide.final ? onClose : next}
        aria-label={slide.final ? "카드 만들기" : "다음 슬라이드"}
        className="absolute right-[max(1rem,calc(50%-min(240px,46dvh*9/16)-4.5rem))] top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:grid"
      >
        <ChevronRight className="h-6 w-6" aria-hidden="true" />
      </button>
    </div>
  );
}
