"use client";

import { Check, Download, House, Loader2, Pencil, Play, RefreshCw, RotateCcw, Share2, TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  CARD_SIZE,
  EXPORT_SCALE,
  canvasToBlob,
  collectCardText,
  ensureFontsLoaded,
  readFontFamilies,
  renderCard,
} from "@/lib/card-renderer";
import { setRecap, updateAnswers } from "@/lib/store";
import { THEMES, getTheme } from "@/lib/themes";
import type { CardLayout, RecapState, ThemeId } from "@/lib/types";

interface Props {
  state: RecapState;
  onReplay: () => void;
  onEdit: () => void;
  onRestart: () => void;
  onHome: () => void;
}

type ExportMode = "download" | "share";

const noop = () => () => {};
let shareSupport: boolean | null = null;
function detectShareFiles(): boolean {
  if (shareSupport !== null) return shareSupport;
  try {
    const probe = new File([new Uint8Array([0])], "probe.png", { type: "image/png" });
    shareSupport = typeof navigator !== "undefined" && !!navigator.canShare && navigator.canShare({ files: [probe] });
  } catch {
    shareSupport = false;
  }
  return shareSupport;
}
function useCanShareFiles(): boolean {
  return useSyncExternalStore(noop, detectShareFiles, () => false);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function CardStudio({ state, onReplay, onEdit, onRestart, onHome }: Props) {
  const { answers, theme: themeId, layout } = state;
  const theme = getTheme(themeId);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nonce, setNonce] = useState(0);
  const renderKey = `${JSON.stringify(answers)}|${themeId}|${layout}|${nonce}`;
  const [rendered, setRendered] = useState<{ key: string; ok: boolean }>({ key: "", ok: true });
  const [busy, setBusy] = useState<ExportMode | null>(null);
  const [exportError, setExportError] = useState<ExportMode | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number>(0);
  const canShare = useCanShareFiles();
  const nicknameId = useId();
  const isRendering = rendered.key !== renderKey;
  const renderFailed = !isRendering && !rendered.ok;
  const size = CARD_SIZE[layout];

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    (async () => {
      try {
        const fonts = readFontFamilies();
        await ensureFontsLoaded(fonts, collectCardText(answers));
        if (cancelled) return;
        // draw offscreen first so the visible preview never flashes blank
        const off = document.createElement("canvas");
        renderCard(off, { answers, theme, layout, fonts, scale: EXPORT_SCALE });
        canvas.width = off.width;
        canvas.height = off.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("canvas-unavailable");
        ctx.drawImage(off, 0, 0);
        if (!cancelled) setRendered({ key: renderKey, ok: true });
      } catch {
        if (!cancelled) setRendered({ key: renderKey, ok: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [renderKey, answers, theme, layout]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  };

  const exportImage = async (mode: ExportMode) => {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;
    if (isRendering || renderFailed) {
      setExportError(mode);
      return;
    }
    setBusy(mode);
    setExportError(null);
    const filename = `my-2026-recap-${layout === "story" ? "story" : "feed"}-${themeId}.png`;
    try {
      const blob = await canvasToBlob(canvas);
      if (mode === "share") {
        const file = new File([blob], filename, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: "나의 2026 연말 결산", text: "#나의2026결산" });
        } else {
          downloadBlob(blob, filename);
          showToast("공유를 지원하지 않아 이미지로 저장했어요");
          return;
        }
      } else {
        downloadBlob(blob, filename);
        showToast("이미지를 저장했어요 📥");
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // 사용자가 공유 창을 닫음
      setExportError(mode);
    } finally {
      setBusy(null);
    }
  };

  const retry = () => {
    const mode = exportError;
    setExportError(null);
    if (renderFailed || isRendering) {
      setNonce((n) => n + 1);
      return;
    }
    if (mode) void exportImage(mode);
  };

  const setLayout = (l: CardLayout) => setRecap((s) => ({ ...s, layout: l }));
  const setTheme = (t: ThemeId) => setRecap((s) => ({ ...s, theme: t }));

  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8">
      <header className="flex h-14 items-center justify-between">
        <button
          type="button"
          onClick={onHome}
          aria-label="처음 화면으로"
          className="grid h-11 w-11 place-items-center rounded-full text-cream transition hover:bg-white/10"
        >
          <House className="h-5 w-5" aria-hidden="true" />
        </button>
        <h1 className="flex items-baseline gap-2 text-base font-bold">
          <span className="serif-italic text-xl font-normal text-gold-300" aria-hidden="true">
            2026
          </span>
          내 결산 카드
        </h1>
        <button
          type="button"
          onClick={onReplay}
          aria-label="스토리 다시 보기"
          className="grid h-11 w-11 place-items-center rounded-full text-cream transition hover:bg-white/10"
        >
          <Play className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <div className="mt-2 grid gap-8 lg:mt-6 lg:grid-cols-[minmax(0,auto)_minmax(0,420px)] lg:items-start lg:justify-center lg:gap-12">
        {/* preview */}
        <section aria-label="카드 미리보기" className="relative flex justify-center lg:sticky lg:top-6">
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-3xl transition-[background] duration-500"
            style={{ background: theme.swatch }}
            aria-hidden="true"
          />
          <div
            className="relative overflow-hidden rounded-[22px] shadow-[0_40px_90px_-24px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.1)] transition-[width] duration-300"
            style={{
              aspectRatio: `${size.w} / ${size.h}`,
              width: layout === "story" ? "min(100%, calc(74dvh * 9 / 16), 430px)" : "min(100%, 60dvh, 500px)",
              minWidth: layout === "story" ? "240px" : "260px",
              background: theme.swatch,
            }}
          >
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={`${theme.name} 테마의 ${layout === "story" ? "스토리용" : "피드용"} 결산 카드 미리보기`}
              className="block h-full w-full"
            />
            <div
              className={`absolute inset-0 grid place-items-center bg-night-950/40 backdrop-blur-[2px] transition-opacity ${
                isRendering ? "opacity-100 delay-150 duration-200" : "pointer-events-none opacity-0 duration-150"
              }`}
              aria-hidden={!isRendering}
            >
              <span className="flex items-center gap-2 rounded-full bg-night-900/80 px-4 py-2 text-sm font-semibold">
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> 카드 그리는 중…
              </span>
            </div>
            {renderFailed && (
              <div className="absolute inset-0 grid place-items-center bg-night-950/80 p-6 text-center" role="alert">
                <div>
                  <TriangleAlert className="mx-auto h-8 w-8 text-gold-300" aria-hidden="true" />
                  <p className="mt-3 font-semibold">카드를 그리지 못했어요</p>
                  <p className="mt-1 text-sm text-mist">브라우저 상태가 일시적으로 불안정할 수 있어요.</p>
                  <button
                    type="button"
                    onClick={retry}
                    className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-gold-400 px-4 font-bold text-night-950"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" /> 다시 그리기
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* controls */}
        <section aria-label="카드 꾸미기" className="glass mx-auto w-full max-w-md rounded-[28px] p-5 sm:p-6 lg:max-w-none">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-mist">크기</legend>
            <div className="relative grid grid-cols-2 rounded-2xl bg-night-950/50 p-1 ring-1 ring-inset ring-white/10">
              <span
                className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl bg-gradient-to-br from-gold-300 to-gold-400 shadow-[0_6px_20px_-6px_rgba(242,198,109,0.7)] transition-transform duration-300 ease-out motion-reduce:transition-none"
                style={{ transform: layout === "feed" ? "translateX(100%)" : "none" }}
                aria-hidden="true"
              />
              {(
                [
                  ["story", "스토리", "9:16", "h-5 w-3"],
                  ["feed", "피드", "1:1", "h-4 w-4"],
                ] as [CardLayout, string, string, string][]
              ).map(([value, label, ratio, icon]) => (
                <label
                  key={value}
                  className={`relative z-10 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-400 ${
                    layout === value ? "text-night-950" : "text-cream hover:text-gold-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="card-layout"
                    value={value}
                    checked={layout === value}
                    onChange={() => setLayout(value)}
                    className="sr-only"
                  />
                  <span className={`${icon} rounded-[3px] border-2 border-current`} aria-hidden="true" />
                  {label}
                  <span className={`serif-italic text-base font-normal ${layout === value ? "text-night-950/75" : "text-mist"}`}>{ratio}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-7">
            <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-semibold text-mist">
              <span>테마</span>
              <span className="serif-italic text-base font-normal text-gold-300" aria-hidden="true">
                {theme.tagline}
              </span>
            </legend>
            <div className="grid grid-cols-5 gap-2 sm:gap-3">
              {THEMES.map((t) => {
                const on = t.id === themeId;
                return (
                  <label key={t.id} className="group flex min-w-0 cursor-pointer flex-col items-center gap-1.5">
                    <input
                      type="radio"
                      name="card-theme"
                      value={t.id}
                      checked={on}
                      onChange={() => setTheme(t.id)}
                      className="peer sr-only"
                    />
                    <span
                      className={`relative grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-2xl text-xl ring-offset-2 ring-offset-night-900 transition duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-gold-300 ${
                        on
                          ? "-translate-y-0.5 ring-[3px] ring-gold-400 shadow-[0_12px_28px_-10px_rgba(242,198,109,0.6)]"
                          : "ring-1 ring-white/15 group-hover:-translate-y-0.5 group-hover:ring-white/35"
                      }`}
                      style={{ background: t.swatch }}
                      aria-hidden="true"
                    >
                      <span className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]">{t.emoji}</span>
                      {on && (
                        <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-gold-400 text-night-950">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span className={`w-full truncate text-center text-xs leading-tight ${on ? "font-bold text-gold-200" : "text-mist"}`}>{t.name}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-6">
            <label htmlFor={nicknameId} className="mb-2 block text-sm font-semibold text-mist">
              카드에 표시할 이름 <span className="font-normal text-mist/70">(선택)</span>
            </label>
            <input
              id={nicknameId}
              type="text"
              value={answers.nickname}
              maxLength={12}
              autoComplete="nickname"
              placeholder="예) 용감한 토끼"
              onChange={(e) => updateAnswers({ nickname: e.target.value })}
              className="h-12 w-full rounded-2xl border border-white/12 bg-night-950/45 px-4 text-base text-cream placeholder:text-mist/55 transition focus:border-gold-400 focus:outline-none focus:ring-4 focus:ring-gold-400/20"
            />
          </div>

          <div className="mt-8 grid gap-2">
            <button
              type="button"
              onClick={() => exportImage("download")}
              disabled={busy !== null}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-300 via-gold-400 to-ember-400 text-lg font-bold text-night-950 shadow-[0_12px_40px_-12px_rgba(242,198,109,0.75)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-70"
            >
              {busy === "download" ? (
                <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Download className="h-5 w-5" aria-hidden="true" />
              )}
              이미지 저장 (PNG)
            </button>
            {canShare && (
              <button
                type="button"
                onClick={() => exportImage("share")}
                disabled={busy !== null}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-white/10 text-lg font-bold text-cream transition hover:bg-white/15 active:scale-[0.98] disabled:opacity-70"
              >
                {busy === "share" ? (
                  <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <Share2 className="h-5 w-5" aria-hidden="true" />
                )}
                공유하기
              </button>
            )}
            <p className="text-center text-xs text-mist">
              {size.w * EXPORT_SCALE}×{size.h * EXPORT_SCALE}px 고해상도 PNG로 저장돼요
            </p>
          </div>

          {exportError && (
            <div role="alert" className="mt-4 flex items-start gap-3 rounded-2xl border border-gold-400/30 bg-gold-400/10 p-4">
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-semibold">
                  {isRendering ? "카드를 아직 그리는 중이에요." : "이미지를 만들지 못했어요."}
                </p>
                <p className="mt-0.5 text-sm text-mist">잠시 후 다시 시도해 주세요. 계속 안 되면 화면을 길게 눌러 캡처해도 돼요.</p>
                <button
                  type="button"
                  onClick={retry}
                  className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-gold-400 px-3 text-sm font-bold text-night-950"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" /> 다시 시도
                </button>
              </div>
            </div>
          )}

          <div className="mt-8 grid grid-cols-2 gap-2 border-t border-white/10 pt-6">
            <button
              type="button"
              onClick={onEdit}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-white/[0.06] text-sm font-semibold transition hover:bg-white/10"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" /> 답변 수정하기
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-white/[0.06] text-sm font-semibold transition hover:bg-white/10"
            >
              <Play className="h-4 w-4" aria-hidden="true" /> 스토리 다시 보기
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-mist transition hover:bg-white/[0.06] hover:text-cream"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> 처음부터 다시 쓰기
            </button>
          </div>
          <p className="mt-4 text-center text-xs text-mist/70">🔒 모든 답변은 내 기기에만 저장돼요. 서버로 전송되지 않아요.</p>
        </section>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-5" aria-live="polite">
        {toast && (
          <p className="anim-fade-up rounded-full bg-cream px-5 py-3 text-sm font-bold text-night-950 shadow-2xl">{toast}</p>
        )}
      </div>
    </main>
  );
}
