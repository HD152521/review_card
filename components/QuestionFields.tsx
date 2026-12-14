"use client";

import { Check, Plus, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { MONTHS, MOOD_EMOJI, MOOD_LABEL, formatMonths, moodStats, scoreFeedback } from "@/lib/analysis";
import { filledRuns, smoothPath, type Pt } from "@/lib/curve";
import { KEYWORD_POOL, PLACEHOLDERS, WORD_SUGGESTIONS } from "@/lib/questions";
import type { Answers, ContentKind } from "@/lib/types";

export interface FieldProps {
  answers: Answers;
  update: (patch: Partial<Answers>) => void;
  labelId: string;
}

const inputBase =
  "w-full rounded-2xl border border-white/12 bg-night-950/45 px-4 text-lg text-cream shadow-[inset_0_2px_6px_rgba(0,0,0,0.25)] placeholder:text-mist/60 transition focus:border-gold-400 focus:bg-night-950/60 focus:outline-none focus-visible:outline-none focus:ring-4 focus:ring-gold-400/20";

const chipBase =
  "inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-sm font-semibold transition active:scale-95";
const chipOn = "bg-gradient-to-br from-gold-300 to-gold-400 text-night-950 shadow-[0_6px_20px_-6px_rgba(242,198,109,0.7)]";
const chipOff = "bg-white/[0.06] text-cream ring-1 ring-inset ring-white/12 hover:bg-white/[0.1] hover:ring-gold-300/40";

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={`text-xs tabular-nums ${value.length >= max ? "text-gold-300" : "text-mist/70"}`} aria-hidden="true">
      {value.length}/{max}
    </span>
  );
}

function TextField({
  value,
  onChange,
  max,
  placeholder,
  labelId,
  multiline,
  autoFocusField = true,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  max: number;
  placeholder: string;
  labelId?: string;
  multiline?: boolean;
  autoFocusField?: boolean;
  label?: string;
}) {
  const id = useId();
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-2 block text-sm font-semibold text-mist">
          {label}
        </label>
      )}
      {multiline ? (
        <textarea
          id={id}
          data-autofocus={autoFocusField ? "" : undefined}
          aria-labelledby={label ? undefined : labelId}
          value={value}
          maxLength={max}
          rows={3}
          enterKeyHint="next"
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
          className={`${inputBase} min-h-[7.5rem] resize-none py-3.5 leading-relaxed [field-sizing:content]`}
        />
      ) : (
        <input
          id={id}
          type="text"
          data-autofocus={autoFocusField ? "" : undefined}
          aria-labelledby={label ? undefined : labelId}
          value={value}
          maxLength={max}
          enterKeyHint="next"
          autoComplete="off"
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputBase} h-14`}
        />
      )}
      <div className="mt-1.5 flex justify-end">
        <Counter value={value} max={max} />
      </div>
    </div>
  );
}

/* ---------------- 1. 한 단어 ---------------- */

export function WordField({ answers, update, labelId }: FieldProps) {
  return (
    <div>
      <TextField value={answers.word} onChange={(word) => update({ word })} max={12} placeholder={PLACEHOLDERS.word} labelId={labelId} />
      <p className="mb-2 mt-3 text-sm text-mist">이런 단어는 어때요?</p>
      <div className="flex flex-wrap gap-2">
        {WORD_SUGGESTIONS.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={answers.word === w}
            onClick={() => update({ word: answers.word === w ? "" : w })}
            className={`${chipBase} ${answers.word === w ? chipOn : chipOff}`}
          >
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- 2. 키워드 ---------------- */

export function KeywordsField({ answers, update, labelId }: FieldProps) {
  const [custom, setCustom] = useState("");
  const [notice, setNotice] = useState("");
  const selected = answers.keywords;
  const full = selected.length >= 3;
  const inputId = useId();

  const toggle = (k: string) => {
    if (selected.includes(k)) {
      update({ keywords: selected.filter((s) => s !== k) });
      setNotice("");
    } else if (full) {
      setNotice("키워드는 3개까지 고를 수 있어요. 하나를 빼고 다시 골라 주세요.");
    } else {
      update({ keywords: [...selected, k] });
      setNotice("");
    }
  };

  const addCustom = () => {
    const k = custom.replace(/^#/, "").replace(/\s+/g, "").slice(0, 12);
    if (!k) return;
    if (selected.includes(k)) {
      setCustom("");
      return;
    }
    if (full) {
      setNotice("키워드는 3개까지 고를 수 있어요. 하나를 빼고 다시 골라 주세요.");
      return;
    }
    update({ keywords: [...selected, k] });
    setCustom("");
    setNotice("");
  };

  const customSelected = selected.filter((k) => !KEYWORD_POOL.includes(k));

  return (
    <div>
      <div className="mb-3 flex min-h-11 flex-wrap items-center gap-2" aria-live="polite">
        <span className="text-sm font-semibold text-mist">선택 {selected.length}/3</span>
        {selected.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => toggle(k)}
            aria-label={`${k} 키워드 빼기`}
            className={`anim-pop inline-flex min-h-11 items-center gap-1 rounded-full pl-4 pr-3 text-sm font-bold ${chipOn}`}
          >
            #{k}
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          키워드 직접 입력
        </label>
        <input
          id={inputId}
          data-autofocus=""
          type="text"
          value={custom}
          maxLength={13}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="직접 입력 (예: 첫회사)"
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229 && custom.trim()) {
              e.preventDefault();
              e.stopPropagation();
              addCustom();
            }
          }}
          aria-describedby={labelId}
          className={`${inputBase} h-12 text-base`}
        />
        <button
          type="button"
          onClick={addCustom}
          disabled={!custom.trim()}
          aria-label="키워드 추가"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold-400/15 text-gold-200 ring-1 ring-inset ring-gold-300/30 transition hover:bg-gold-400/25 disabled:opacity-40"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 min-h-5 text-sm text-gold-300" role="status">
        {notice}
      </p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="추천 키워드">
        {[...KEYWORD_POOL, ...customSelected].map((k) => {
          const on = selected.includes(k);
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(k)}
              className={`${chipBase} ${on ? chipOn : full ? "bg-white/[0.04] text-mist/70 ring-1 ring-inset ring-white/8" : chipOff}`}
            >
              {on && <Check className="h-3.5 w-3.5" aria-hidden="true" />}#{k}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- 3~5, 7. 단문 ---------------- */

export function ProudField({ answers, update, labelId }: FieldProps) {
  return <TextField multiline value={answers.proud} onChange={(proud) => update({ proud })} max={80} placeholder={PLACEHOLDERS.proud} labelId={labelId} />;
}

export function RegretField({ answers, update, labelId }: FieldProps) {
  return (
    <TextField multiline value={answers.regret} onChange={(regret) => update({ regret })} max={80} placeholder={PLACEHOLDERS.regret} labelId={labelId} />
  );
}

export function PurchaseField({ answers, update, labelId }: FieldProps) {
  return <TextField value={answers.purchase} onChange={(purchase) => update({ purchase })} max={40} placeholder={PLACEHOLDERS.purchase} labelId={labelId} />;
}

export function PlaceField({ answers, update, labelId }: FieldProps) {
  return <TextField value={answers.place} onChange={(place) => update({ place })} max={30} placeholder={PLACEHOLDERS.place} labelId={labelId} />;
}

/* ---------------- 6. 콘텐츠 ---------------- */

const KINDS: { kind: ContentKind; emoji: string }[] = [
  { kind: "노래", emoji: "🎵" },
  { kind: "영화", emoji: "🎬" },
  { kind: "드라마", emoji: "📺" },
  { kind: "책", emoji: "📚" },
  { kind: "게임", emoji: "🎮" },
  { kind: "유튜브", emoji: "▶️" },
  { kind: "기타", emoji: "✨" },
];

export function ContentField({ answers, update, labelId }: FieldProps) {
  const name = useId();
  return (
    <div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-mist">어떤 종류인가요?</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map(({ kind, emoji }) => {
            const on = answers.contentKind === kind;
            return (
              <label
                key={kind}
                className={`${chipBase} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-400 ${
                  on ? chipOn : chipOff
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={kind}
                  checked={on}
                  onChange={() => update({ contentKind: kind })}
                  className="sr-only"
                />
                <span aria-hidden="true">{emoji}</span> {kind}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-5">
        <TextField value={answers.content} onChange={(content) => update({ content })} max={40} placeholder={PLACEHOLDERS.content} labelId={labelId} />
      </div>
    </div>
  );
}

/* ---------------- 8. 고마운 사람 ---------------- */

export function ThanksField({ answers, update }: FieldProps) {
  return (
    <div className="space-y-3">
      <TextField
        label="누구에게 고마웠나요? (이니셜 추천)"
        value={answers.thanksName}
        onChange={(thanksName) => update({ thanksName })}
        max={12}
        placeholder={PLACEHOLDERS.thanksName}
      />
      <TextField
        label="전하고 싶은 한마디 (선택)"
        autoFocusField={false}
        value={answers.thanksMessage}
        onChange={(thanksMessage) => update({ thanksMessage })}
        max={40}
        placeholder={PLACEHOLDERS.thanksMessage}
      />
    </div>
  );
}

/* ---------------- 9. 점수 ---------------- */

export const DEFAULT_SCORE = 70;

export function ScoreField({ answers, update, labelId }: FieldProps) {
  const score = answers.score ?? DEFAULT_SCORE;
  const fb = scoreFeedback(score);
  return (
    <div className="pt-2 text-center">
      <div className="relative mx-auto grid h-28 w-28 place-items-center sm:h-32 sm:w-32" aria-hidden="true">
        <span
          className="absolute inset-0 rounded-full blur-2xl transition-colors duration-500"
          style={{ background: `radial-gradient(closest-side, rgba(${score > 60 ? "242,198,109" : "255,138,107"},0.55), transparent)` }}
        />
        <span key={fb.emoji} className="anim-pop relative text-7xl leading-none sm:text-8xl">
          {fb.emoji}
        </span>
      </div>
      <p className="mt-2 flex items-baseline justify-center tabular-nums" aria-hidden="true">
        <span className="serif-italic gold-text text-[5.5rem] leading-none sm:text-8xl">{score}</span>
        <span className="ml-1 text-2xl font-bold text-cream">점</span>
      </p>
      <p className="mt-2 min-h-7 text-lg font-semibold text-cream" aria-live="polite">
        {fb.label}
      </p>
      <input
        type="range"
        min={1}
        max={100}
        step={1}
        value={score}
        data-autofocus=""
        aria-labelledby={labelId}
        aria-valuetext={`${score}점, ${fb.label}`}
        onChange={(e) => update({ score: Number(e.target.value) })}
        className="score-range mt-6"
        style={{ "--fill": `${((score - 1) / 99) * 100}%` } as React.CSSProperties}
      />
      <div className="mt-1 flex justify-between text-xs font-medium text-mist" aria-hidden="true">
        <span>1점</span>
        <span>50점</span>
        <span>100점</span>
      </div>
      {answers.score === null && <p className="mt-4 text-sm text-mist">슬라이더를 움직여 점수를 매겨 보세요.</p>}
    </div>
  );
}

/* ---------------- 10. 다짐 ---------------- */

export function ResolutionsField({ answers, update }: FieldProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const ids = [useId(), useId(), useId()];
  return (
    <ol className="space-y-3">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex items-center gap-3">
          <label
            htmlFor={ids[i]}
            className="serif-italic grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-400/12 text-2xl text-gold-300 ring-1 ring-inset ring-gold-300/25"
          >
            <span className="sr-only">다짐 </span>
            {i + 1}
          </label>
          <input
            id={ids[i]}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-autofocus={i === 0 ? "" : undefined}
            type="text"
            value={answers.resolutions[i] ?? ""}
            maxLength={40}
            autoComplete="off"
            enterKeyHint={i < 2 ? "next" : "done"}
            placeholder={PLACEHOLDERS.resolutions[i]}
            onKeyDown={(e) => {
              if (e.key === "Enter" && i < 2 && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                e.stopPropagation();
                refs.current[i + 1]?.focus();
              }
            }}
            onChange={(e) => {
              const next = [...answers.resolutions];
              next[i] = e.target.value;
              update({ resolutions: next });
            }}
            className={`${inputBase} h-14 text-base sm:text-lg`}
          />
        </li>
      ))}
    </ol>
  );
}

/* ---------------- 11. 기분 그래프 ---------------- */

const LEVELS = [5, 4, 3, 2, 1];

export function MoodField({ answers, update, labelId }: FieldProps) {
  const mood = answers.mood;
  const gridRef = useRef<HTMLDivElement>(null);
  const colRefs = useRef<(HTMLDivElement | null)[]>([]);
  const drawing = useRef(false);
  const [active, setActive] = useState(0);
  const gradId = `mood${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const stats = moodStats(mood);

  const setMonth = (i: number, v: number) => {
    if (mood[i] === v) return;
    const next = [...mood];
    next[i] = v;
    update({ mood: next });
  };

  const fromPointer = (clientX: number, clientY: number) => {
    const el = gridRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const col = Math.floor(((clientX - r.left) / r.width) * 12);
    const row = Math.floor(((clientY - r.top) / r.height) * 5);
    if (col < 0 || col > 11) return null;
    const level = 5 - Math.min(4, Math.max(0, row));
    return { col, level };
  };

  const runs = filledRuns(mood)
    .filter((r) => r.length > 1)
    .map((r) => {
      const pts: Pt[] = r.map((i) => [(i + 0.5) * 100, (5 - mood[i] + 0.5) * 100]);
      const line = smoothPath(pts);
      return { key: r[0], line, area: `${line} L${pts[pts.length - 1][0]},500 L${pts[0][0]},500 Z` };
    });

  return (
    <div>
      <div className="flex gap-1.5">
        <div className="flex w-7 shrink-0 flex-col justify-around text-center text-lg sm:text-xl" aria-hidden="true">
          {LEVELS.map((l) => (
            <span key={l}>{MOOD_EMOJI[l]}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            ref={gridRef}
            role="group"
            aria-labelledby={labelId}
            className="relative grid h-64 touch-none select-none grid-cols-12 rounded-2xl border border-white/10 bg-night-950/40 sm:h-72"
            onPointerDown={(e) => {
              const hit = fromPointer(e.clientX, e.clientY);
              if (!hit) return;
              drawing.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              setMonth(hit.col, hit.level);
              colRefs.current[hit.col]?.focus({ preventScroll: true });
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const hit = fromPointer(e.clientX, e.clientY);
              if (hit) setMonth(hit.col, hit.level);
            }}
            onPointerUp={() => {
              drawing.current = false;
            }}
            onPointerCancel={() => {
              drawing.current = false;
            }}
          >
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 1200 500"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {[1, 2, 3, 4].map((r) => (
                <line key={r} x1="0" x2="1200" y1={r * 100} y2={r * 100} stroke="rgba(255,255,255,0.06)" vectorEffect="non-scaling-stroke" />
              ))}
              <defs>
                <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#f2c66d" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#f2c66d" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${gradId}-s`} x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#ff8a6b" />
                  <stop offset="100%" stopColor="#ffe2a3" />
                </linearGradient>
              </defs>
              {runs.map((r) => (
                <g key={r.key}>
                  <path d={r.area} fill={`url(#${gradId})`} />
                  <path
                    d={r.line}
                    fill="none"
                    stroke={`url(#${gradId}-s)`}
                    strokeWidth="3"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    style={{ filter: "drop-shadow(0 0 6px rgba(242,198,109,0.7))" }}
                  />
                </g>
              ))}
            </svg>
            {mood.map((m, i) => (
              <div
                key={i}
                ref={(el) => {
                  colRefs.current[i] = el;
                }}
                role="slider"
                tabIndex={i === active ? 0 : -1}
                onFocus={() => setActive(i)}
                aria-label={`${MONTHS[i]} 기분`}
                aria-valuemin={1}
                aria-valuemax={5}
                aria-valuenow={m || undefined}
                aria-valuetext={m ? `${MOOD_LABEL[m]} ${MOOD_EMOJI[m]}` : "아직 고르지 않았어요"}
                data-autofocus={i === 0 ? "" : undefined}
                onKeyDown={(e) => {
                  const key = e.key;
                  if (key === "ArrowUp" || key === "ArrowDown") {
                    e.preventDefault();
                    const base = m || 3;
                    setMonth(i, Math.min(5, Math.max(1, m ? base + (key === "ArrowUp" ? 1 : -1) : base)));
                  } else if (key === "ArrowRight" || key === "ArrowLeft") {
                    e.preventDefault();
                    const ni = Math.min(11, Math.max(0, i + (key === "ArrowRight" ? 1 : -1)));
                    colRefs.current[ni]?.focus();
                  } else if (key === "Home" || key === "End") {
                    e.preventDefault();
                    setMonth(i, key === "Home" ? 1 : 5);
                  } else if (key === "Delete" || key === "Backspace") {
                    e.preventDefault();
                    setMonth(i, 0);
                  } else if (/^[1-5]$/.test(key)) {
                    e.preventDefault();
                    setMonth(i, Number(key));
                  }
                }}
                className="relative z-10 flex flex-col justify-around rounded-xl focus-visible:bg-white/[0.06]"
              >
                {LEVELS.map((l) => (
                  <span key={l} className="flex justify-center" aria-hidden="true">
                    {m === l ? (
                      <span className="anim-pop grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-gold-200 to-gold-400 text-sm shadow-[0_0_0_3px_rgba(242,198,109,0.25),0_0_18px_rgba(242,198,109,0.75)] sm:h-8 sm:w-8 sm:text-base">
                        {MOOD_EMOJI[l]}
                      </span>
                    ) : (
                      <span className={`h-2 w-2 rounded-full ${m ? "bg-white/10" : "bg-white/25"}`} />
                    )}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-12 text-center text-[11px] font-medium text-mist sm:text-xs" aria-hidden="true">
            {MONTHS.map((mm, i) => (
              <span key={mm}>{i + 1}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex min-h-10 flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-mist" aria-live="polite">
          {stats.filled === 0
            ? "점을 누르거나 쓱 그어서 그려 보세요."
            : `${stats.filled}/12개월 · 최고의 달 ${formatMonths(stats.best)} ${MOOD_EMOJI[mood[stats.best[0]]]}`}
        </p>
        {stats.filled > 0 && (
          <button
            type="button"
            onClick={() => update({ mood: Array.from({ length: 12 }, () => 0) })}
            className="rounded-lg px-2 py-1 font-medium text-mist underline-offset-4 hover:text-cream hover:underline"
          >
            모두 지우기
          </button>
        )}
      </div>
      <p className="mt-1 hidden text-xs text-mist/70 [@media(pointer:fine)]:block">
        키보드: ←→ 달 이동 · ↑↓ 기분 조절 · 1~5 바로 선택
      </p>
    </div>
  );
}
