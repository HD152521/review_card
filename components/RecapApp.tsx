"use client";

import { useCallback, useState } from "react";
import { hasProgress, resetRecap, setRecap, useHydrated, useRecap } from "@/lib/store";
import type { Phase } from "@/lib/types";
import CardStudio from "./CardStudio";
import ConfirmDialog from "./ConfirmDialog";
import Landing from "./Landing";
import Quiz from "./Quiz";
import Snow from "./Snow";
import StoryViewer from "./StoryViewer";

export default function RecapApp() {
  const state = useRecap();
  const hydrated = useHydrated();
  const [confirmRestart, setConfirmRestart] = useState(false);

  const go = useCallback((phase: Phase) => {
    setRecap((s) => ({ ...s, phase }));
    window.scrollTo({ top: 0 });
  }, []);
  const toCard = useCallback(() => go("card"), [go]);

  const restart = () => {
    resetRecap();
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="bg-festive grain grain-fixed relative min-h-dvh overflow-x-clip">
      <Snow density={state.phase === "quiz" ? 0.5 : 1} />

      {state.phase === "landing" && (
        <Landing
          hydrated={hydrated}
          hasProgress={hasProgress(state)}
          completed={state.completed}
          step={state.step}
          onStart={() => go("quiz")}
          onRestart={() => setConfirmRestart(true)}
          onViewCard={toCard}
        />
      )}

      {state.phase === "quiz" && <Quiz state={state} onExit={() => go("landing")} onFinish={() => go("story")} />}

      {state.phase === "card" && (
        <CardStudio
          state={state}
          onHome={() => go("landing")}
          onReplay={() => go("story")}
          onEdit={() => {
            setRecap((s) => ({ ...s, step: 0, phase: "quiz" }));
            window.scrollTo({ top: 0 });
          }}
          onRestart={() => setConfirmRestart(true)}
        />
      )}

      {state.phase === "story" && <StoryViewer answers={state.answers} onClose={toCard} />}

      <ConfirmDialog
        open={confirmRestart}
        title="처음부터 다시 쓸까요?"
        description="지금까지 적은 답변과 카드 설정이 모두 지워져요. 지운 답변은 되돌릴 수 없어요."
        confirmLabel="모두 지우고 시작"
        cancelLabel="계속 이어서 할게요"
        danger
        onConfirm={restart}
        onClose={() => setConfirmRestart(false)}
      />
    </div>
  );
}
