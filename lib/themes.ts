import type { ThemeId } from "./types";

export interface CardTheme {
  id: ThemeId;
  name: string;
  /** short English tagline printed on the theme tile */
  tagline: string;
  emoji: string;
  /** vertical gradient stops, top → bottom */
  bg: string[];
  /** is the card dark? (drives grain blend & glow) */
  dark: boolean;
  text: string;
  sub: string;
  accent: string;
  accentText: string;
  /** gradient for the huge title word, top → bottom */
  word: string[];
  /** soft glow behind the title word (or "" for none) */
  wordGlow: string;
  panel: string;
  panelBorder: string;
  /** hairline rules */
  rule: string;
  chipBg: string;
  chipText: string;
  line: string;
  /** CSS background for the theme picker swatch */
  swatch: string;
}

export const THEMES: CardTheme[] = [
  {
    id: "winter",
    name: "겨울밤",
    tagline: "Silent Night",
    emoji: "🌙",
    bg: ["#060b22", "#0b1640", "#13225a", "#1b2c66"],
    dark: true,
    text: "#f7f2e4",
    sub: "#bcc6e8",
    accent: "#f2c66d",
    accentText: "#1a1430",
    word: ["#fff6dc", "#f6d58e", "#e0a948"],
    wordGlow: "rgba(242,198,109,0.35)",
    panel: "rgba(255,248,230,0.06)",
    panelBorder: "rgba(242,198,109,0.32)",
    rule: "rgba(242,198,109,0.32)",
    chipBg: "rgba(242,198,109,0.10)",
    chipText: "#ffe2a3",
    line: "#f2c66d",
    swatch:
      "radial-gradient(80% 60% at 80% 10%, rgba(242,198,109,0.55), transparent 60%), linear-gradient(165deg,#060b22 0%,#13225a 70%,#1b2c66 100%)",
  },
  {
    id: "sunset",
    name: "노을",
    tagline: "Golden Hour",
    emoji: "🌇",
    bg: ["#1a0936", "#43155a", "#792363", "#a3365d", "#b1444f"],
    dark: true,
    text: "#fff6ec",
    sub: "#ffdccb",
    accent: "#ffd27a",
    accentText: "#3d1030",
    word: ["#fff4cf", "#ffc977", "#ff8a6b"],
    wordGlow: "rgba(255,170,110,0.35)",
    panel: "rgba(30,6,34,0.30)",
    panelBorder: "rgba(255,210,122,0.38)",
    rule: "rgba(255,226,190,0.34)",
    chipBg: "rgba(255,255,255,0.10)",
    chipText: "#fff1df",
    line: "#ffd27a",
    swatch:
      "radial-gradient(45% 30% at 78% 22%, #ffd27a 0%, #ff8a6b 55%, transparent 58%), linear-gradient(175deg,#1a0936 0%,#5a1a5e 45%,#a3365d 80%,#b1444f 100%)",
  },
  {
    id: "mint",
    name: "민트",
    tagline: "Fresh Start",
    emoji: "🍃",
    bg: ["#f6fdf9", "#e2f7ee", "#c9eee0", "#b4e6d4"],
    dark: false,
    text: "#0b3a2f",
    sub: "#2d5c50",
    accent: "#0a7a5e",
    accentText: "#ffffff",
    word: ["#10a07c", "#0a7a5e", "#08503e"],
    wordGlow: "",
    panel: "rgba(255,255,255,0.78)",
    panelBorder: "rgba(10,122,94,0.24)",
    rule: "rgba(10,122,94,0.26)",
    chipBg: "rgba(255,255,255,0.7)",
    chipText: "#08604a",
    line: "#0a7a5e",
    swatch:
      "radial-gradient(40% 40% at 25% 20%, #ffffff, transparent 70%), radial-gradient(40% 40% at 85% 80%, #ffb4a2, transparent 70%), linear-gradient(160deg,#f6fdf9 0%,#c9eee0 70%,#8fdcc0 100%)",
  },
  {
    id: "film",
    name: "레트로 필름",
    tagline: "Film 2026",
    emoji: "🎞️",
    bg: ["#f5ead0", "#efdfbb", "#e7d1a4", "#dec391"],
    dark: false,
    text: "#2b1c12",
    sub: "#5b412e",
    accent: "#b93c0b",
    accentText: "#fff4e2",
    word: ["#d9480f", "#b93c0b", "#7c2d12"],
    wordGlow: "",
    panel: "rgba(255,250,238,0.62)",
    panelBorder: "rgba(43,28,18,0.26)",
    rule: "rgba(43,28,18,0.28)",
    chipBg: "rgba(255,250,238,0.5)",
    chipText: "#8a2e0b",
    line: "#b93c0b",
    swatch:
      "radial-gradient(70% 50% at 100% 0%, rgba(255,120,40,0.6), transparent 65%), linear-gradient(90deg,#1f1510 0 9%,#f5ead0 9% 91%,#1f1510 91% 100%)",
  },
  {
    id: "aurora",
    name: "오로라",
    tagline: "Northern Lights",
    emoji: "🌌",
    bg: ["#020814", "#04142a", "#071d33", "#0a2235"],
    dark: true,
    text: "#eafff7",
    sub: "#a9d9ce",
    accent: "#6ff0c4",
    accentText: "#03221a",
    word: ["#f0fffa", "#7ff3cc", "#9aa6ff"],
    wordGlow: "rgba(111,240,196,0.35)",
    panel: "rgba(255,255,255,0.05)",
    panelBorder: "rgba(111,240,196,0.28)",
    rule: "rgba(111,240,196,0.28)",
    chipBg: "rgba(111,240,196,0.08)",
    chipText: "#b8ffe6",
    line: "#6ff0c4",
    swatch:
      "radial-gradient(60% 35% at 30% 20%, rgba(56,239,170,0.75), transparent 70%), radial-gradient(55% 35% at 80% 35%, rgba(139,92,246,0.7), transparent 70%), linear-gradient(170deg,#020814 0%,#071d33 100%)",
  },
];

export function getTheme(id: ThemeId): CardTheme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
