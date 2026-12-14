"use client";

import { useEffect, useRef, useState } from "react";
import { ensureFontsLoaded, collectCardText, readFontFamilies, renderCard } from "@/lib/card-renderer";
import { emptyAnswers } from "@/lib/store";
import { getTheme } from "@/lib/themes";
import type { Answers, ThemeId } from "@/lib/types";

/** Real cards drawn by the same renderer people export with — the hero is a true preview. */
const SAMPLES: { theme: ThemeId; answers: Answers; className: string; rot: string; delay: number }[] = [
  {
    theme: "sunset",
    className: "left-[2%] top-[9%] w-[44%] sm:left-[4%]",
    rot: "-9deg",
    delay: 600,
    answers: {
      ...emptyAnswers(),
      word: "롤러코스터",
      keywords: ["이사", "번아웃", "여행"],
      proud: "혼자 이사하고 집을 내 취향으로 꾸민 것",
      purchase: "작은 빔프로젝터",
      contentKind: "드라마",
      content: "매주 기다렸던 그 드라마",
      place: "새 동네 단골 빵집",
      score: 64,
      resolutions: ["번아웃 오기 전에 쉬기", "한 달에 한 번 여행", ""],
      mood: [3, 2, 1, 2, 4, 5, 3, 2, 3, 4, 4, 5],
    },
  },
  {
    theme: "aurora",
    className: "right-[2%] top-[11%] w-[44%] sm:right-[4%]",
    rot: "8deg",
    delay: 1300,
    answers: {
      ...emptyAnswers(),
      word: "쉼표",
      keywords: ["명상", "독서"],
      proud: "매일 10분 명상을 지킨 것",
      content: "잠들기 전 읽은 에세이",
      contentKind: "책",
      place: "새벽 한강",
      score: 72,
      resolutions: ["책 24권", "디지털 디톡스", ""],
      mood: [2, 2, 3, 3, 3, 4, 4, 4, 4, 5, 4, 4],
    },
  },
  {
    theme: "winter",
    className: "left-1/2 top-0 w-[54%] -translate-x-1/2",
    rot: "-1.5deg",
    delay: 0,
    answers: {
      ...emptyAnswers(),
      word: "도약",
      nickname: "용감한 토끼",
      keywords: ["이직", "러닝", "사이드프로젝트"],
      proud: "미루던 운동을 6개월째 하고 있어요",
      purchase: "노이즈캔슬링 이어폰",
      contentKind: "노래",
      content: "매일 아침 듣던 플레이리스트",
      place: "혼자 다녀온 제주 동쪽 바다",
      thanksName: "J",
      thanksMessage: "말없이 밥 사 줘서 고마워",
      score: 87,
      resolutions: ["주 3회 운동하기", "책 12권 읽기", "나에게 더 다정하기"],
      mood: [3, 2, 2, 3, 4, 5, 4, 3, 3, 4, 5, 4],
    },
  },
];

function SampleCard({ sample }: { sample: (typeof SAMPLES)[number] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const theme = getTheme(sample.theme);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const canvas = ref.current;
      if (!canvas) return;
      try {
        const fonts = readFontFamilies();
        await ensureFontsLoaded(fonts, collectCardText(sample.answers));
        if (cancelled) return;
        renderCard(canvas, { answers: sample.answers, theme, layout: "story", fonts, scale: 1 });
        setReady(true);
      } catch {
        // decorative only: the gradient placeholder stays
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sample, theme]);

  return (
    <div className={`absolute ${sample.className}`}>
      <div className="anim-float" style={{ "--rot": sample.rot, "--delay": `${sample.delay}ms`, transform: `rotate(${sample.rot})` } as React.CSSProperties}>
        <div
          className="relative overflow-hidden rounded-[18px] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.08)] sm:rounded-[22px]"
          style={{ aspectRatio: "9 / 16", background: theme.swatch }}
        >
          <canvas
            ref={ref}
            className={`block h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
          />
          {/* soft light sweep across the glossy card */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,0.12)_48%,transparent_60%)]" />
        </div>
      </div>
    </div>
  );
}

export default function SampleCards() {
  return (
    <div className="relative mx-auto aspect-[10/11] w-full max-w-[460px]" aria-hidden="true">
      <div className="absolute inset-[10%] rounded-full bg-[radial-gradient(closest-side,rgba(242,198,109,0.35),rgba(255,111,145,0.12)_55%,transparent)] blur-2xl" />
      {SAMPLES.map((s) => (
        <SampleCard key={s.theme} sample={s} />
      ))}
    </div>
  );
}
