/**
 * Monotone cubic interpolation (Fritsch–Carlson). Gives a smooth curve through
 * the points that never overshoots above/below neighbouring values, so a mood
 * line never pokes outside its 1–5 range.
 */
export type Pt = [number, number];
export interface CubicSeg {
  c1: Pt;
  c2: Pt;
  to: Pt;
}

export function monotoneSegments(pts: Pt[]): CubicSeg[] {
  const n = pts.length;
  if (n < 2) return [];
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    m[i] = dx[i] === 0 ? 0 : (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  const t: number[] = new Array(n);
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      t[i] = k * a * m[i];
      t[i + 1] = k * b * m[i];
    }
  }
  const segs: CubicSeg[] = [];
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = dx[i] / 3;
    segs.push({ c1: [x0 + h, y0 + t[i] * h], c2: [x1 - h, y1 - t[i + 1] * h], to: [x1, y1] });
  }
  return segs;
}

/** SVG path data for a smooth curve through the points. */
export function smoothPath(pts: Pt[]): string {
  if (pts.length === 0) return "";
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = `M${r(pts[0][0])},${r(pts[0][1])}`;
  for (const s of monotoneSegments(pts)) {
    d += ` C${r(s.c1[0])},${r(s.c1[1])} ${r(s.c2[0])},${r(s.c2[1])} ${r(s.to[0])},${r(s.to[1])}`;
  }
  return d;
}

/** Split 12 monthly values into runs of consecutive filled months. */
export function filledRuns(values: number[]): number[][] {
  const runs: number[][] = [];
  let run: number[] = [];
  values.forEach((v, i) => {
    if (v > 0) run.push(i);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  });
  if (run.length) runs.push(run);
  return runs;
}
