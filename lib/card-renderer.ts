import {
  MOOD_EMOJI,
  contentLabel,
  displayWord,
  filledResolutions,
  formatMonths,
  moodStats,
  persona,
  scoreFeedback,
} from "./analysis";
import { filledRuns, monotoneSegments, type Pt } from "./curve";
import type { CardTheme } from "./themes";
import type { Answers, CardLayout } from "./types";

export interface FontFamilies {
  /** Korean display face (Black Han Sans) */
  display: string;
  /** Korean body face (Noto Sans KR) */
  body: string;
  /** Latin editorial serif for numerals & small caps (Instrument Serif) */
  serif: string;
}

export const CARD_SIZE: Record<CardLayout, { w: number; h: number }> = {
  story: { w: 540, h: 960 },
  feed: { w: 540, h: 540 },
};
/** logical px → output px. 540×960 @2x = 1080×1920 (인스타 스토리 규격) */
export const EXPORT_SCALE = 2;

const EMOJI_FONTS = `"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;

type Ctx = CanvasRenderingContext2D;

/* ---------------- fonts ---------------- */

export function readFontFamilies(): FontFamilies {
  const cs = getComputedStyle(document.documentElement);
  const display = cs.getPropertyValue("--font-black-han").trim();
  const body = cs.getPropertyValue("--font-noto").trim();
  const serif = cs.getPropertyValue("--font-instrument").trim();
  return {
    display: display || "sans-serif",
    body: body || "sans-serif",
    serif: serif || "Georgia, serif",
  };
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | void> {
  return Promise.race([p, new Promise<void>((resolve) => setTimeout(resolve, ms))]);
}

/**
 * Korean web fonts are split by unicode-range, so we ask the browser to load
 * exactly the slices that cover the text we're about to draw.
 */
export async function ensureFontsLoaded(fonts: FontFamilies, text: string): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  const sample = Array.from(new Set(Array.from(text + "0123456789점월#·…—'"))).join("") || "가";
  const latin = "0123456789 RECAPMYBESTOF2026SCORENo.→/'";
  const specs = [
    `400 32px ${fonts.display}`,
    `400 32px ${fonts.body}`,
    `500 32px ${fonts.body}`,
    `700 32px ${fonts.body}`,
    `900 32px ${fonts.body}`,
  ];
  await withTimeout(
    Promise.all([
      document.fonts.ready,
      ...specs.map((s) => document.fonts.load(s, sample).catch(() => [])),
      document.fonts.load(`400 32px ${fonts.serif}`, latin).catch(() => []),
      document.fonts.load(`italic 400 32px ${fonts.serif}`, latin).catch(() => []),
    ]),
    6000,
  );
}

export function collectCardText(a: Answers): string {
  return [
    a.word,
    a.nickname,
    ...a.keywords,
    a.proud,
    a.purchase,
    a.content,
    a.place,
    a.thanksName,
    a.thanksMessage,
    ...a.resolutions,
    persona(a).title,
    persona(a).description,
    scoreFeedback(a.score ?? 70).label,
    "올해를 한 단어로 가장 잘한 일 올해의 소비 노래 영화 드라마 책 게임 유튜브 콘텐츠 장소 고마운 사람 기분 그래프 최고의 달 내 점수 다짐 연말 결산 나의 RECAP 타이틀",
  ].join(" ");
}

/* ---------------- text helpers ---------------- */

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("ko", { granularity: "grapheme" }) : null;

export function graphemes(text: string): string[] {
  return segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);
}

function ellipsize(ctx: Ctx, text: string, maxWidth: number, onlyIfNeeded = false): string {
  if (onlyIfNeeded && ctx.measureText(text).width <= maxWidth) return text;
  let g = graphemes(text);
  while (g.length > 0 && ctx.measureText(g.join("") + "…").width > maxWidth) g = g.slice(0, -1);
  return g.join("").trimEnd() + "…";
}

/** Word-first wrapping (Korean keep-all style), falling back to grapheme breaks for long words. */
export function wrapText(ctx: Ctx, text: string, maxWidth: number, maxLines: number, balance = false): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const fits = (s: string) => ctx.measureText(s).width <= maxWidth;
  if (balance) {
    const words = clean.split(" ");
    if (words.length === 1 && !fits(clean) && maxLines >= 2) {
      const g = graphemes(clean);
      let best: string[] | null = null;
      let bestW = Infinity;
      for (let i = 1; i < g.length; i++) {
        const l1 = g.slice(0, i).join("");
        const l2 = g.slice(i).join("");
        const w = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width);
        if (w <= maxWidth && w < bestW) {
          bestW = w;
          best = [l1, l2];
        }
      }
      if (best) return best;
    }
    if (words.length > 1 && !fits(clean)) {
      // two lines with the most even widths
      let best: string[] | null = null;
      let bestW = Infinity;
      for (let i = 1; i < words.length; i++) {
        const l1 = words.slice(0, i).join(" ");
        const l2 = words.slice(i).join(" ");
        const w = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width);
        if (w <= maxWidth && w < bestW) {
          bestW = w;
          best = [l1, l2];
        }
      }
      if (best && maxLines >= 2) return best;
    }
  }
  const lines: string[] = [];
  let line = "";
  for (const word of clean.split(" ")) {
    const candidate = line ? `${line} ${word}` : word;
    if (fits(candidate)) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    if (fits(word)) {
      line = word;
      continue;
    }
    let chunk = "";
    for (const g of graphemes(word)) {
      if (fits(chunk + g) || chunk === "") chunk += g;
      else {
        lines.push(chunk);
        chunk = g;
      }
    }
    line = chunk;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = ellipsize(ctx, `${kept[maxLines - 1]} ${lines[maxLines]}`, maxWidth);
    return kept;
  }
  return lines;
}

/** letter-spaced text; returns the drawn width */
function spacedText(ctx: Ctx, text: string, x: number, y: number, spacing: number, align: "left" | "right" = "left"): number {
  const chars = graphemes(text);
  const total = chars.reduce((w, c) => w + ctx.measureText(c).width, 0) + spacing * (chars.length - 1);
  let cx = align === "right" ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = "left";
  for (const c of chars) {
    ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + spacing;
  }
  ctx.textAlign = prevAlign;
  return total;
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const m = hex.replace("#", "");
  const n = parseInt(m.length === 3 ? m.split("").map((c) => c + c).join("") : m, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/* ---------------- painter ---------------- */

interface Block {
  h: number;
  /** higher = kept longer when space runs out */
  priority: number;
  draw: (y: number) => void;
}

interface Item {
  label: string;
  value: string;
  sub?: string;
}

type Family = "display" | "body" | "serif";

class Painter {
  constructor(
    readonly ctx: Ctx,
    readonly t: CardTheme,
    readonly fonts: FontFamilies,
    readonly W: number,
    readonly H: number,
  ) {}

  font(weight: number, size: number, family: Family = "body", italic = false) {
    const fam = family === "display" ? this.fonts.display : family === "serif" ? `${this.fonts.serif}, Georgia, serif` : this.fonts.body;
    this.ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${fam}, ${EMOJI_FONTS}`;
  }

  /**
   * Blurred shape via the off-canvas shadow trick (works where ctx.filter
   * doesn't, e.g. Safari). shadowOffset/blur are in device pixels.
   */
  soft(path: () => void, color: string, blur: number) {
    const { ctx } = this;
    const m = ctx.getTransform();
    const off = 4000;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = blur * m.a;
    ctx.shadowOffsetX = off * m.a;
    ctx.translate(-off, 0);
    ctx.fillStyle = "#000";
    ctx.beginPath();
    path();
    ctx.fill();
    ctx.restore();
  }

  glow(x: number, y: number, r: number, color: string, sx = 1, sy = 1) {
    const { ctx, W, H } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
    ctx.fillStyle = g;
    ctx.fillRect(-W / sx - x, -H / sy - y, (W * 3) / sx, (H * 3) / sy);
    ctx.restore();
  }

  stars(rand: () => number, count: number, color: (a: number) => string, maxR: number, yMax = 1) {
    const { ctx, W, H } = this;
    for (let i = 0; i < count; i++) {
      const r = rand() * maxR + 0.3;
      ctx.fillStyle = color(rand() * 0.55 + 0.15);
      ctx.beginPath();
      ctx.arc(rand() * W, rand() * H * yMax, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** a four-pointed twinkle */
  sparkle(x: number, y: number, r: number, color: string) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r * 0.7, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r * 0.7, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
    ctx.restore();
  }

  /** fine film grain */
  grain(seed: number, density: number, light: string, dark: string) {
    const { ctx, W, H } = this;
    const rand = mulberry32(seed);
    const n = Math.round(W * H * density);
    for (const color of [light, dark]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < n / 2; i++) ctx.rect(rand() * W, rand() * H, 0.55, 0.55);
      ctx.fill();
    }
  }

  hRule(x1: number, x2: number, y: number, color = this.t.rule, dash?: number[]) {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, Math.round(y) + 0.5);
    ctx.lineTo(x2, Math.round(y) + 0.5);
    ctx.stroke();
    ctx.restore();
  }

  /* ----- background & decoration per theme ----- */

  background(story: boolean) {
    const { ctx, t, W, H } = this;
    const g = ctx.createLinearGradient(0, 0, W * 0.25, H);
    t.bg.forEach((c, i) => g.addColorStop(i / Math.max(1, t.bg.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(t.id.length * 977 + H);

    switch (t.id) {
      case "winter": {
        this.glow(W * 0.88, H * 0.02, W * 0.85, "rgba(242,198,109,0.26)");
        this.glow(W * 0.05, H * 0.95, W * 0.8, "rgba(255,138,128,0.12)");
        this.glow(W * 0.2, H * 0.45, W * 0.6, "rgba(90,120,255,0.12)");
        this.stars(rand, story ? 120 : 80, (a) => `rgba(255,255,255,${a.toFixed(2)})`, 1.4);
        for (let i = 0; i < 7; i++) this.sparkle(rand() * W, rand() * H, 3 + rand() * 5, `rgba(255,226,163,${(0.45 + rand() * 0.4).toFixed(2)})`);
        // crescent moon
        const mx = W - 74;
        const my = story ? 118 : 96;
        ctx.save();
        ctx.shadowColor = "rgba(255,226,163,0.7)";
        ctx.shadowBlur = 24;
        ctx.fillStyle = "#ffe8b0";
        ctx.beginPath();
        ctx.arc(mx, my, 20, 0, Math.PI * 2);
        ctx.arc(mx + 9, my - 6, 17, 0, Math.PI * 2, true);
        ctx.fill("evenodd");
        ctx.restore();
        this.grain(11, 0.05, "rgba(255,255,255,0.07)", "rgba(0,0,0,0.12)");
        // double frame
        ctx.save();
        ctx.strokeStyle = "rgba(242,198,109,0.38)";
        ctx.lineWidth = 1;
        roundRectPath(ctx, 12.5, 12.5, W - 25, H - 25, 14);
        ctx.stroke();
        ctx.strokeStyle = "rgba(242,198,109,0.16)";
        roundRectPath(ctx, 17.5, 17.5, W - 35, H - 35, 11);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case "sunset": {
        this.glow(W * 0.8, H * 0.2, W * 0.9, "rgba(255,150,110,0.32)");
        this.glow(W * 0.1, H * 0.85, W * 0.8, "rgba(255,100,140,0.18)");
        // retro striped sun, top-right
        const cx = W - (story ? 92 : 78);
        const cy = story ? 168 : 158;
        const r = story ? 112 : 82;
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - r, cy - r, r * 2, r);
        let by = cy + 3;
        let band = 11;
        let gapB = 3;
        while (by < cy + r) {
          ctx.rect(cx - r, by, r * 2, band);
          by += band + gapB;
          band = Math.max(2.5, band - 1.7);
          gapB += 1.1;
        }
        ctx.clip();
        const sg = ctx.createLinearGradient(0, cy - r, 0, cy + r);
        sg.addColorStop(0, "rgba(255,238,170,0.92)");
        sg.addColorStop(0.55, "rgba(255,170,110,0.75)");
        sg.addColorStop(1, "rgba(255,95,120,0.55)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        this.glow(cx, cy, r * 1.8, "rgba(255,200,130,0.18)");
        this.stars(rand, 46, (a) => `rgba(255,240,220,${(a * 0.7).toFixed(2)})`, 1.2, 0.45);
        // horizon lines near the bottom
        for (let i = 0; i < 6; i++) {
          const yy = H - (story ? 150 : 96) + i * i * 4.2;
          this.hRule(0, W, yy, `rgba(255,214,180,${(0.05 + i * 0.018).toFixed(3)})`);
        }
        this.grain(23, 0.06, "rgba(255,240,220,0.08)", "rgba(40,0,30,0.12)");
        break;
      }
      case "mint": {
        this.glow(W * 0.12, H * 0.06, W * 0.6, "rgba(255,255,255,0.9)");
        this.glow(W * 0.95, H * 0.42, W * 0.55, "rgba(120,220,190,0.45)");
        this.glow(W * 0.02, H * 0.9, W * 0.6, "rgba(255,190,170,0.35)");
        this.glow(W * 0.9, H * 0.05, W * 0.35, "rgba(255,214,140,0.35)");
        // confetti ribbons & dots
        const colors = ["#0a7a5e", "#f4845f", "#6cb8f0", "#f2a3bd", "#f5c04a"];
        for (let i = 0; i < (story ? 34 : 22); i++) {
          const x = rand() * W;
          const yy = rand() * H;
          ctx.save();
          ctx.translate(x, yy);
          ctx.rotate(rand() * Math.PI);
          ctx.globalAlpha = 0.28 + rand() * 0.3;
          ctx.fillStyle = colors[i % colors.length];
          if (i % 3 === 0) {
            ctx.beginPath();
            ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
            ctx.fill();
          } else {
            roundRectPath(ctx, -6, -2, 12, 4, 2);
            ctx.fill();
          }
          ctx.restore();
        }
        for (let i = 0; i < 5; i++) this.sparkle(rand() * W, rand() * H, 4 + rand() * 4, "rgba(10,122,94,0.35)");
        this.grain(37, 0.045, "rgba(255,255,255,0.35)", "rgba(10,60,45,0.06)");
        break;
      }
      case "film": {
        this.glow(W, 0, W * 0.95, "rgba(255,110,30,0.38)");
        this.glow(0, H * 0.75, W * 0.6, "rgba(255,170,60,0.18)");
        this.grain(41, 0.12, "rgba(255,255,255,0.16)", "rgba(60,35,15,0.12)");
        // dust & scratches
        ctx.save();
        ctx.strokeStyle = "rgba(60,35,15,0.10)";
        ctx.lineWidth = 0.6;
        for (let i = 0; i < 5; i++) {
          const x = 30 + rand() * (W - 60);
          ctx.beginPath();
          ctx.moveTo(x, rand() * H * 0.4);
          ctx.lineTo(x + rand() * 4 - 2, H * 0.5 + rand() * H * 0.5);
          ctx.stroke();
        }
        ctx.restore();
        const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.78);
        vig.addColorStop(0, "rgba(70,35,10,0)");
        vig.addColorStop(1, "rgba(70,35,10,0.32)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
        // sprocket strips with edge print
        const strip = 18;
        ctx.save();
        {
          ctx.fillStyle = "rgba(185,60,11,0.55)";
          ctx.font = `700 7px ${this.fonts.body}, sans-serif`;
          const labels = ["▸ 2026  FILM 400", "12A", "▸ 24A", "RECAP 2026 ▸"];
          for (let k = 0; k < labels.length; k++) {
            ctx.save();
            ctx.translate(strip + 5, (H / labels.length) * (k + 0.5));
            ctx.rotate(-Math.PI / 2);
            ctx.textAlign = "center";
            ctx.fillText(labels[k], 0, 0);
            ctx.restore();
          }
        }
        ctx.restore();
        ctx.fillStyle = "#1c130d";
        ctx.fillRect(0, 0, strip, H);
        ctx.fillRect(W - strip, 0, strip, H);
        ctx.fillStyle = "#f1e3c4";
        for (let yy = 8; yy < H - 8; yy += 20) {
          roundRectPath(ctx, 5, yy, strip - 10, 11, 2);
          ctx.fill();
          roundRectPath(ctx, W - strip + 5, yy, strip - 10, 11, 2);
          ctx.fill();
        }
        break;
      }
      case "aurora": {
        this.glow(W * 0.5, H * 0.05, W * 0.9, "rgba(34,211,238,0.14)");
        this.glow(W * 0.85, H * 0.9, W * 0.7, "rgba(139,92,246,0.16)");
        // curtains of light
        const ribbons: [number, number, string, string][] = [
          [0.12, 0.22, "rgba(56,239,170,0.55)", "rgba(56,239,170,0)"],
          [0.2, 0.3, "rgba(34,211,238,0.4)", "rgba(34,211,238,0)"],
          [0.08, 0.36, "rgba(139,92,246,0.42)", "rgba(139,92,246,0)"],
        ];
        ribbons.forEach(([y0, , c0], k) => {
          const base = H * y0;
          const curtain = (thick: number) => {
            ctx.moveTo(-40, base + 40);
            ctx.bezierCurveTo(W * 0.25, base - 60 + k * 30, W * 0.55, base + 110 - k * 20, W + 40, base - 10 + k * 25);
            ctx.lineTo(W + 40, base - 10 + k * 25 + thick);
            ctx.bezierCurveTo(W * 0.55, base + 110 - k * 20 + thick, W * 0.25, base - 60 + k * 30 + thick * 0.6, -40, base + 40 + thick);
            ctx.closePath();
          };
          this.soft(() => curtain(story ? 130 : 90), c0.replace(/[\d.]+\)$/, "0.32)"), 40);
          this.soft(() => curtain(story ? 26 : 18), c0, 14);
        });
        this.stars(rand, story ? 130 : 85, (a) => `rgba(230,255,248,${a.toFixed(2)})`, 1.2);
        for (let i = 0; i < 5; i++) this.sparkle(rand() * W, rand() * H, 3 + rand() * 4, "rgba(184,255,230,0.65)");
        // mountain silhouette at the bottom
        ctx.save();
        ctx.fillStyle = "rgba(2,8,20,0.55)";
        ctx.beginPath();
        const base = H - (story ? 70 : 46);
        ctx.moveTo(0, H);
        ctx.lineTo(0, base);
        const peaks = [0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.92, 1];
        peaks.forEach((px, i) => ctx.lineTo(W * px, base - (i % 2 === 0 ? 26 + rand() * 22 : 4 + rand() * 10)));
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        this.grain(53, 0.05, "rgba(255,255,255,0.06)", "rgba(0,0,0,0.15)");
        break;
      }
    }
  }

  /* ----- pieces ----- */

  /** pill chips. "solid" = accent fill, "outline" = hairline border */
  chipsLayout(chips: { text: string; solid?: boolean }[], maxWidth: number, size: number, gap = 7) {
    const { ctx, t } = this;
    const padX = size * 0.85;
    const h = Math.round(size * 2.05);
    const rows: { x: number; w: number; text: string; solid?: boolean }[][] = [[]];
    let x = 0;
    for (const c of chips) {
      this.font(c.solid ? 800 : 700, size);
      const label = ctx.measureText(c.text).width + padX * 2 > maxWidth ? ellipsize(ctx, c.text, maxWidth - padX * 2) : c.text;
      const w = ctx.measureText(label).width + padX * 2;
      if (x > 0 && x + w > maxWidth) {
        rows.push([]);
        x = 0;
      }
      rows[rows.length - 1].push({ x, w, text: label, solid: c.solid });
      x += w + gap;
    }
    const height = rows.length * h + (rows.length - 1) * gap;
    const draw = (ox: number, oy: number) => {
      rows.forEach((row, ri) => {
        row.forEach((c) => {
          const cy = oy + ri * (h + gap);
          roundRectPath(ctx, ox + c.x + 0.5, cy + 0.5, c.w - 1, h - 1, h / 2);
          if (c.solid) {
            ctx.fillStyle = t.accent;
            ctx.fill();
          } else {
            ctx.fillStyle = t.chipBg;
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = t.panelBorder;
            ctx.stroke();
          }
          this.font(c.solid ? 800 : 700, size);
          ctx.fillStyle = c.solid ? t.accentText : t.chipText;
          ctx.textBaseline = "middle";
          ctx.textAlign = "left";
          ctx.fillText(c.text, ox + c.x + padX, cy + h / 2 + 1);
          ctx.textBaseline = "alphabetic";
        });
      });
    };
    return { height, rows: rows.length, draw };
  }

  /** small-caps section header with a hairline running to the right edge */
  sectionHeader(x: number, y: number, w: number, en: string, ko: string, size = 10.5) {
    const { ctx, t } = this;
    ctx.textBaseline = "middle";
    this.font(800, size);
    ctx.fillStyle = t.accent;
    const enW = spacedText(ctx, en, x, y, size * 0.28);
    this.font(600, size + 1.5);
    ctx.fillStyle = t.sub;
    ctx.textAlign = "left";
    const koX = x + enW + 8;
    ctx.fillText(ko, koX, y + 0.5);
    const end = koX + ctx.measureText(ko).width + 10;
    ctx.textBaseline = "alphabetic";
    if (end < x + w - 8) this.hRule(end, x + w, y);
  }

  /** ticket outline with semicircle notches on top & bottom edges at notchX */
  ticketPath(x: number, y: number, w: number, h: number, r: number, notchX: number | null, nr: number) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    if (notchX !== null) {
      ctx.lineTo(notchX - nr, y);
      ctx.arc(notchX, y, nr, Math.PI, 0, true);
    }
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    if (notchX !== null) {
      ctx.lineTo(notchX + nr, y + h);
      ctx.arc(notchX, y + h, nr, 0, Math.PI, true);
    }
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  ticket(x: number, y: number, w: number, h: number, notchX: number | null) {
    const { ctx, t } = this;
    const nr = 9;
    ctx.save();
    if (t.dark) {
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
    } else {
      ctx.shadowColor = "rgba(40,30,10,0.12)";
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 8;
    }
    this.ticketPath(x, y, w, h, 16, notchX, nr);
    ctx.fillStyle = t.panel;
    ctx.fill();
    ctx.restore();
    // top sheen
    ctx.save();
    this.ticketPath(x, y, w, h, 16, notchX, nr);
    ctx.clip();
    const sheen = ctx.createLinearGradient(0, y, 0, y + h);
    sheen.addColorStop(0, t.dark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.5)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    this.ticketPath(x + 0.5, y + 0.5, w - 1, h - 1, 16, notchX === null ? null : notchX, nr);
    ctx.lineWidth = 1;
    ctx.strokeStyle = t.panelBorder;
    ctx.stroke();
    if (notchX !== null) {
      ctx.save();
      ctx.strokeStyle = t.panelBorder;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(notchX + 0.5, y + nr + 5);
      ctx.lineTo(notchX + 0.5, y + h - nr - 5);
      ctx.stroke();
      ctx.restore();
    }
  }

  moodChart(mood: number[], x: number, y: number, w: number, h: number, compact: boolean) {
    const { ctx, t } = this;
    const labelSpace = compact ? 14 : 16;
    const top = y + (compact ? 16 : 20);
    const chartH = Math.max(10, h - labelSpace - (compact ? 20 : 24));
    const step = w / 12;
    const px = (i: number) => x + step * i + step / 2;
    const py = (v: number) => top + chartH - ((v - 1) / 4) * chartH;

    ctx.save();
    ctx.strokeStyle = t.rule;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1;
    ctx.setLineDash([1.5, 4]);
    for (let v = 1; v <= 5; v += 2) {
      ctx.beginPath();
      ctx.moveTo(x, Math.round(py(v)) + 0.5);
      ctx.lineTo(x + w, Math.round(py(v)) + 0.5);
      ctx.stroke();
    }
    ctx.restore();

    for (const run of filledRuns(mood)) {
      if (run.length < 2) continue;
      const pts: Pt[] = run.map((i) => [px(i), py(mood[i])]);
      const segs = monotoneSegments(pts);
      const trace = () => {
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (const s of segs) ctx.bezierCurveTo(s.c1[0], s.c1[1], s.c2[0], s.c2[1], s.to[0], s.to[1]);
      };
      const area = ctx.createLinearGradient(0, top, 0, top + chartH);
      area.addColorStop(0, hexToRgba(t.line, t.dark ? 0.34 : 0.24));
      area.addColorStop(1, hexToRgba(t.line, 0));
      ctx.beginPath();
      trace();
      ctx.lineTo(pts[pts.length - 1][0], top + chartH);
      ctx.lineTo(pts[0][0], top + chartH);
      ctx.closePath();
      ctx.fillStyle = area;
      ctx.fill();

      ctx.save();
      if (t.dark) {
        ctx.shadowColor = hexToRgba(t.line, 0.8);
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      trace();
      ctx.strokeStyle = t.line;
      ctx.lineWidth = compact ? 2.4 : 2.8;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    }
    const best = Math.max(...mood);
    const bestIdx = mood.indexOf(best);
    mood.forEach((m, i) => {
      if (!m) return;
      const isBest = i === bestIdx;
      ctx.save();
      if (t.dark) {
        ctx.shadowColor = hexToRgba(t.line, 0.9);
        ctx.shadowBlur = isBest ? 14 : 8;
      }
      ctx.beginPath();
      ctx.arc(px(i), py(m), isBest ? (compact ? 4.5 : 5.5) : compact ? 3 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = isBest ? t.line : t.dark ? t.bg[0] : "#ffffff";
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(px(i), py(m), isBest ? (compact ? 4.5 : 5.5) : compact ? 3 : 3.6, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = t.line;
      ctx.stroke();
    });
    if (best > 0) {
      this.font(400, compact ? 14 : 17);
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(MOOD_EMOJI[best], px(bestIdx), py(best) - 7);
    }
    this.font(600, compact ? 9.5 : 10.5);
    ctx.fillStyle = t.sub;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (let i = 0; i < 12; i++) {
      ctx.globalAlpha = mood[i] ? 1 : 0.55;
      ctx.fillText(String(i + 1), px(i), y + h - 2);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }
}

/* ---------------- layout ---------------- */

function highlightItems(a: Answers): Item[] {
  const items: Item[] = [];
  if (a.proud.trim()) items.push({ label: "🏆 가장 잘한 일", value: a.proud.trim() });
  if (a.purchase.trim()) items.push({ label: "🛍️ 올해의 소비", value: a.purchase.trim() });
  if (a.content.trim()) items.push({ label: `🎧 ${contentLabel(a.contentKind)}`, value: a.content.trim() });
  if (a.place.trim()) items.push({ label: "📍 올해의 장소", value: a.place.trim() });
  if (a.thanksName.trim())
    items.push({ label: "💌 고마운 사람", value: a.thanksName.trim(), sub: a.thanksMessage.trim() ? `“${a.thanksMessage.trim()}”` : undefined });
  return items;
}

function sumHeights(blocks: (Block | null)[], gap: number): number {
  const list = blocks.filter((b): b is Block => b !== null);
  return list.reduce((s, b) => s + b.h, 0) + gap * Math.max(0, list.length - 1);
}

function stackBlocks(blocks: (Block | null)[], top: number, bottom: number, minGap: number, maxGap: number) {
  let list = blocks.filter((b): b is Block => b !== null);
  const total = () => list.reduce((s, b) => s + b.h, 0) + minGap * Math.max(0, list.length - 1);
  while (total() > bottom - top && list.length > 1) {
    const lowest = list.reduce((lo, b) => (b.priority < lo.priority ? b : lo), list[0]);
    if (lowest.priority >= 100) break;
    list = list.filter((b) => b !== lowest);
  }
  const content = list.reduce((s, b) => s + b.h, 0);
  const gaps = Math.max(0, list.length - 1);
  const gap = gaps ? Math.min(maxGap, Math.max(minGap, (bottom - top - content) / gaps)) : 0;
  const used = content + gap * gaps;
  // sit slightly above centre: posters breathe better with more air at the bottom
  let y = top + Math.max(0, (bottom - top - used) * 0.42);
  for (const b of list) {
    b.draw(y);
    y += b.h + gap;
  }
}

export interface RenderOptions {
  answers: Answers;
  theme: CardTheme;
  layout: CardLayout;
  fonts: FontFamilies;
  scale?: number;
}

export function renderCard(canvas: HTMLCanvasElement, opts: RenderOptions) {
  const { answers: a, theme: t, layout, fonts } = opts;
  const scale = opts.scale ?? EXPORT_SCALE;
  const { w: W, h: H } = CARD_SIZE[layout];
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas-unavailable");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingQuality = "high";
  const story = layout === "story";
  const p = new Painter(ctx, t, fonts, W, H);
  p.background(story);

  const film = t.id === "film";
  const padX = story ? (film ? 46 : 42) : film ? 40 : 36;
  const innerW = W - padX * 2;
  const per = persona(a);
  const stats = moodStats(a.mood);
  const items = highlightItems(a);
  const resolutions = filledResolutions(a);
  const hasScore = a.score !== null;
  const hasMood = stats.filled > 0;

  /* header */
  const headerY = story ? 50 : 40;
  ctx.textBaseline = "middle";
  p.font(800, story ? 11.5 : 10.5);
  ctx.fillStyle = t.accent;
  spacedText(ctx, "2026 RECAP", padX, headerY, 3.4);
  const nick = a.nickname.trim();
  p.font(600, story ? 12.5 : 11.5);
  ctx.fillStyle = t.sub;
  ctx.textAlign = "right";
  ctx.fillText(ellipsize(ctx, nick ? `${nick}의 연말 결산` : "나의 연말 결산", innerW - 150, true), W - padX, headerY + 0.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  p.hRule(padX, W - padX, headerY + (story ? 16 : 13));

  /* footer */
  const footerY = H - (story ? 46 : 34);
  p.hRule(padX, W - padX, footerY - (story ? 16 : 13));
  ctx.textBaseline = "middle";
  p.font(800, story ? 12.5 : 11.5);
  ctx.fillStyle = t.text;
  ctx.fillText("#나의2026결산", padX, footerY);
  if (film) {
    // orange date-stamp, like a point-and-shoot
    ctx.save();
    p.font(700, story ? 15 : 13, "serif", true);
    ctx.fillStyle = "#ff6a1a";
    ctx.shadowColor = "rgba(255,90,20,0.6)";
    ctx.shadowBlur = 6;
    ctx.textAlign = "right";
    spacedText(ctx, "'26 12 31", W - padX, footerY, 1.6, "right");
    ctx.restore();
  } else {
    p.font(400, story ? 15 : 13, "serif", true);
    ctx.fillStyle = t.sub;
    spacedText(ctx, "2026 → 2027", W - padX, footerY + 0.5, 0.6, "right");
  }
  ctx.textBaseline = "alphabetic";

  /* ---- hero: the word ---- */
  const word = displayWord(a);
  const heroBlock = (maxSize: number, minSize: number): Block => {
    const labelH = story ? 18 : 15;
    let size = maxSize;
    let lines: string[] = [];
    for (; size >= minSize; size -= 3) {
      p.font(400, size, "display");
      lines = wrapText(ctx, word, innerW, 9, true);
      if (lines.length === 1 || (lines.length === 2 && size <= maxSize * 0.74)) break;
    }
    size = Math.max(size, minSize);
    p.font(400, size, "display");
    lines = wrapText(ctx, word, innerW, 2, true);
    const lineH = size * 1.02;
    const gapAfterLabel = story ? 14 : 10;
    const h = labelH + gapAfterLabel + lines.length * lineH;
    return {
      h,
      priority: 100,
      draw: (y) => {
        // giant "2026" watermark behind the word (sunset has its sun instead)
        if (t.id !== "sunset" && a.word.trim()) {
          ctx.save();
          const wmSize = story ? 196 : 150;
          p.font(400, wmSize, "serif", true);
          ctx.textAlign = "right";
          ctx.textBaseline = "alphabetic";
          const wmY = y + labelH + gapAfterLabel + lines.length * lineH + (story ? 34 : 24);
          ctx.globalAlpha = t.dark ? 0.07 : 0.09;
          ctx.fillStyle = t.dark ? t.text : t.accent;
          ctx.fillText("2026", W - padX + 8, wmY);
          ctx.globalAlpha = t.dark ? 0.28 : 0.3;
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = t.accent;
          ctx.strokeText("2026", W - padX + 8, wmY);
          ctx.restore();
        }

        // label
        ctx.textBaseline = "middle";
        ctx.fillStyle = t.accent;
        ctx.fillRect(padX, y + labelH / 2 - 0.5, 18, 1.5);
        p.font(700, story ? 13 : 11.5);
        ctx.fillStyle = t.sub;
        ctx.fillText("올해를 한 단어로", padX + 26, y + labelH / 2 + 0.5);
        ctx.textBaseline = "alphabetic";

        // word
        p.font(400, size, "display");
        const top = y + labelH + gapAfterLabel;
        const grad = ctx.createLinearGradient(0, top, 0, top + lines.length * lineH);
        t.word.forEach((c, i) => grad.addColorStop(i / Math.max(1, t.word.length - 1), c));
        ctx.save();
        if (t.wordGlow) {
          ctx.shadowColor = t.wordGlow;
          ctx.shadowBlur = 28;
        } else {
          ctx.shadowColor = hexToRgba(t.text, 0.12);
          ctx.shadowOffsetY = 3;
          ctx.shadowBlur = 0;
        }
        ctx.fillStyle = grad;
        lines.forEach((l, i) => ctx.fillText(l, padX - size * 0.03, top + i * lineH + size * 0.86));
        ctx.restore();
      },
    };
  };

  /* ---- persona + keywords ---- */
  const personaBlock = (showDesc: boolean, size: number): Block => {
    const pill = p.chipsLayout([{ text: `${per.emoji} ${per.title}`, solid: true }], innerW, size + 1);
    const descSize = story ? 13 : 11.5;
    p.font(500, descSize);
    const descW = ctx.measureText(per.description).width;
    const pillW = (() => {
      p.font(800, size + 1);
      return ctx.measureText(`${per.emoji} ${per.title}`).width + (size + 1) * 0.85 * 2;
    })();
    const descInline = showDesc && pillW + 12 + descW <= innerW;
    const kw = a.keywords.length ? p.chipsLayout(a.keywords.map((k) => ({ text: `#${k}` })), innerW, size - 1) : null;
    const descH = showDesc && !descInline ? descSize * 1.5 + 6 : 0;
    const h = pill.height + descH + (kw ? 10 + kw.height : 0);
    return {
      h,
      priority: 90,
      draw: (y) => {
        pill.draw(padX, y);
        if (showDesc) {
          p.font(500, descSize);
          ctx.fillStyle = t.sub;
          ctx.textBaseline = "middle";
          if (descInline) ctx.fillText(per.description, padX + pillW + 12, y + pill.height / 2 + 1);
          else ctx.fillText(per.description, padX + 2, y + pill.height + 6 + descSize * 0.75);
          ctx.textBaseline = "alphabetic";
        }
        kw?.draw(padX, y + pill.height + descH + 10);
      },
    };
  };

  /* ---- ticket: score stub + mood graph ---- */
  const ticketBlock = (h: number): Block | null => {
    if (!hasScore && !hasMood) return null;
    const compact = !story;
    const stubW = hasMood ? (story ? 150 : 140) : innerW;
    const notchX = hasScore && hasMood ? padX + stubW : null;
    const score = a.score ?? 0;
    const fb = scoreFeedback(score);
    const pad = compact ? 14 : 18;
    return {
      h,
      priority: 70,
      draw: (y) => {
        p.ticket(padX, y, innerW, h, notchX);
        ctx.textBaseline = "middle";
        if (hasScore) {
          const sx = padX + pad;
          p.font(800, 9.5);
          ctx.fillStyle = t.accent;
          spacedText(ctx, "SCORE", sx, y + pad + 4, 2.6);
          const lh = compact ? 14 : 16;
          const fbReserve = hasMood ? lh * 2 + 4 : 0;
          const numSize = Math.min(compact ? 56 : 70, Math.round((h - pad * 2 - 20 - fbReserve) * 1.12));
          p.font(400, numSize, "serif", true);
          ctx.textBaseline = "alphabetic";
          const numStr = String(score);
          const numY = hasMood ? y + pad + 20 + numSize * 0.72 : y + h / 2 + numSize * 0.38;
          ctx.fillStyle = t.text;
          ctx.fillText(numStr, sx - 2, numY);
          const nw = ctx.measureText(numStr).width;
          p.font(800, compact ? 13 : 15);
          ctx.fillStyle = t.accent;
          ctx.fillText("점", sx + nw + 3, numY - 4);
          if (hasMood) {
            p.font(400, compact ? 20 : 24);
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.fillText(fb.emoji, padX + stubW - pad + 4, y + pad + 6);
            ctx.textAlign = "left";
            p.font(600, compact ? 10.5 : 11.5);
            ctx.fillStyle = t.sub;
            ctx.textBaseline = "alphabetic";
            const fbLines = wrapText(ctx, fb.label, stubW - pad * 2, 2, true);
            fbLines.forEach((l, i) => ctx.fillText(l, sx, y + h - pad - (fbLines.length - 1 - i) * lh));
          } else {
            // wide stub: emoji + label on the right
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            p.font(400, compact ? 34 : 40);
            ctx.fillText(fb.emoji, padX + innerW - pad, y + h / 2 - 12);
            p.font(700, compact ? 12.5 : 14);
            ctx.fillStyle = t.sub;
            ctx.fillText(fb.label, padX + innerW - pad, y + h / 2 + 22);
            ctx.textAlign = "left";
          }
        }
        if (hasMood) {
          const mx = hasScore ? padX + stubW + pad : padX + pad;
          const mw = padX + innerW - pad - mx;
          ctx.textBaseline = "middle";
          p.font(800, 9.5);
          ctx.fillStyle = t.accent;
          spacedText(ctx, "MOOD", mx, y + pad + 4, 2.6);
          if (stats.best.length) {
            p.font(700, compact ? 11 : 12);
            ctx.fillStyle = t.text;
            ctx.textAlign = "right";
            ctx.fillText(`최고의 달 ${formatMonths(stats.best.slice(0, 2))}`, mx + mw, y + pad + 4.5);
            ctx.textAlign = "left";
          }
          ctx.textBaseline = "alphabetic";
          p.moodChart(a.mood, mx - 4, y + pad + 12, mw + 8, h - pad * 2 - 10, compact);
        }
      },
    };
  };

  /* ---- highlights: editorial label / value rows ---- */
  const highlightsBlock = (list: Item[], valueSize: number, maxLines: number, withHeader: boolean, priority: number, firstLines = maxLines): Block | null => {
    if (!list.length) return null;
    const labelW = story ? 112 : 104;
    const valueW = innerW - labelW;
    const rowPad = story ? 9 : 7;
    const lineH = valueSize * 1.4;
    const subSize = valueSize - 2.5;
    const rows = list.map((it, idx) => {
      p.font(700, valueSize);
      const lines = wrapText(ctx, it.value, valueW, idx === 0 ? firstLines : maxLines);
      let subLines: string[] = [];
      if (it.sub) {
        p.font(500, subSize);
        subLines = wrapText(ctx, it.sub, valueW, 1);
      }
      const h = rowPad * 2 + lines.length * lineH + subLines.length * subSize * 1.45;
      return { it, lines, subLines, h };
    });
    const headH = withHeader ? 24 : 0;
    const h = headH + rows.reduce((s, r) => s + r.h, 0);
    return {
      h,
      priority,
      draw: (y) => {
        if (withHeader) p.sectionHeader(padX, y + 7, innerW, "MY BEST OF 2026", "올해의 발견");
        let cy = y + headH;
        rows.forEach((r, i) => {
          if (i > 0 || !withHeader) p.hRule(padX, W - padX, cy, t.rule, i === 0 ? undefined : [2, 3]);
          ctx.textBaseline = "middle";
          p.font(700, story ? 11.5 : 10.5);
          ctx.fillStyle = t.sub;
          ctx.fillText(r.it.label, padX, cy + rowPad + lineH / 2);
          p.font(700, valueSize);
          ctx.fillStyle = t.text;
          let ly = cy + rowPad + lineH / 2;
          for (const l of r.lines) {
            ctx.fillText(l, padX + labelW, ly + 0.5);
            ly += lineH;
          }
          if (r.subLines.length) {
            p.font(500, subSize);
            ctx.fillStyle = t.sub;
            ctx.fillText(r.subLines[0], padX + labelW, ly - lineH / 2 + subSize * 0.95);
          }
          ctx.textBaseline = "alphabetic";
          cy += r.h;
        });
        if (!withHeader) p.hRule(padX, W - padX, cy, t.rule);
      },
    };
  };

  /* ---- 2027 resolutions ---- */
  const resolutionsBlock = (size: number): Block | null => {
    if (!resolutions.length) return null;
    const rowH = size * 1.95;
    const numW = 34;
    p.font(700, size);
    const rows = resolutions.slice(0, 3).map((r) => wrapText(ctx, r, innerW - numW, 1)[0] ?? "");
    const h = 26 + rows.length * rowH;
    return {
      h,
      priority: 60,
      draw: (y) => {
        p.sectionHeader(padX, y + 7, innerW, "2027 RESOLUTIONS", "다짐");
        let cy = y + 26;
        rows.forEach((r, i) => {
          ctx.textBaseline = "middle";
          p.font(400, size + 7, "serif", true);
          ctx.fillStyle = t.accent;
          ctx.fillText(`0${i + 1}`, padX, cy + rowH / 2 + 1);
          p.font(700, size);
          ctx.fillStyle = t.text;
          ctx.fillText(r, padX + numW, cy + rowH / 2 + 0.5);
          ctx.textBaseline = "alphabetic";
          cy += rowH;
        });
      },
    };
  };

  /* ---- closing line, only when the card has room to breathe ---- */
  const closingBlock = (): Block => {
    const size = story ? 44 : 30;
    const koSize = story ? 13.5 : 12;
    const h = size * 1.04 * 2 + 12 + koSize * 1.4;
    return {
      h,
      priority: 10,
      draw: (y) => {
        ctx.textBaseline = "alphabetic";
        p.font(400, size, "serif", true);
        ctx.fillStyle = t.text;
        ctx.fillText("Goodbye 2026,", padX - 1, y + size * 0.82);
        ctx.fillStyle = t.accent;
        ctx.fillText("Hello 2027.", padX - 1, y + size * 1.04 + size * 0.82);
        p.font(600, koSize);
        ctx.fillStyle = t.sub;
        ctx.textBaseline = "middle";
        ctx.fillText("열두 달 동안 정말 수고 많았어요.", padX, y + size * 2.08 + 12 + (koSize * 1.4) / 2);
        ctx.textBaseline = "alphabetic";
      },
    };
  };

  const buildStory = (lv: number): (Block | null)[] => {
    const L = [
      { word: 132, min: 60, chip: 13.5, desc: true, ticket: 150, item: 15, lines: 2, first: 2, res: 15 },
      { word: 116, min: 56, chip: 13, desc: true, ticket: 140, item: 14.5, lines: 1, first: 2, res: 14.5 },
      { word: 104, min: 52, chip: 12.5, desc: false, ticket: 132, item: 14, lines: 1, first: 2, res: 14 },
      { word: 92, min: 48, chip: 12, desc: false, ticket: 124, item: 13.5, lines: 1, first: 1, res: 13.5 },
    ][lv];
    return [
      heroBlock(L.word, L.min),
      personaBlock(L.desc, L.chip),
      ticketBlock(L.ticket),
      highlightsBlock(items, L.item, L.lines, true, 50, L.first),
      resolutionsBlock(L.res),
    ];
  };

  const buildFeed = (lv: number): (Block | null)[] => {
    const L = [
      { word: 96, min: 44, chip: 12, ticket: 116, item: 13, lines: 1, n: 2 },
      { word: 84, min: 40, chip: 11.5, ticket: 108, item: 12.5, lines: 1, n: 2 },
      { word: 72, min: 36, chip: 11, ticket: 100, item: 12.5, lines: 1, n: 1 },
    ][lv];
    return [
      heroBlock(L.word, L.min),
      personaBlock(false, L.chip),
      ticketBlock(L.ticket),
      highlightsBlock(items.slice(0, L.n), L.item, L.lines, false, 40),
    ];
  };

  const top = headerY + (story ? 34 : 26);
  const bottom = footerY - (story ? 34 : 26);
  const minGap = story ? 16 : 13;
  const build = story ? buildStory : buildFeed;
  let blocks = build(0);
  const levels = story ? 4 : 3;
  for (let lv = 1; lv < levels && sumHeights(blocks, minGap) > bottom - top; lv++) blocks = build(lv);
  const closing = closingBlock();
  if (bottom - top - sumHeights(blocks, minGap) > closing.h + (story ? 140 : 90)) blocks = [...blocks, closing];
  stackBlocks(blocks, top, bottom, minGap, story ? 46 : 26);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob-failed"))), "image/png");
    } catch (e) {
      reject(e);
    }
  });
}
