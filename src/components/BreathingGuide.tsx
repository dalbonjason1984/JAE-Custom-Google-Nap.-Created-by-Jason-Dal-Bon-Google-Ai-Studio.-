import { useEffect, useState } from 'react';
import { type AppLanguage } from '../utils/napLogic';

interface BreathingGuideProps {
  lang: AppLanguage;
}

const CYCLE_TOTAL = 19; // 4s Inhale + 7s Hold + 8s Exhale

export function BreathingGuide({ lang }: BreathingGuideProps) {
  const en = lang === 'en';
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const startMs = Date.now();
    const id = window.setInterval(() => {
      const secs = Math.floor((Date.now() - startMs) / 1000) % CYCLE_TOTAL;
      setElapsedSec(secs);
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  let stage: 'inhale' | 'hold' | 'exhale' = 'inhale';
  let stageRemaining = 4;
  let scale = 1;

  if (elapsedSec < 4) {
    stage = 'inhale';
    stageRemaining = 4 - elapsedSec;
    scale = 0.78 + ((elapsedSec + 1) / 4) * 0.34;
  } else if (elapsedSec < 11) {
    stage = 'hold';
    stageRemaining = 11 - elapsedSec;
    scale = 1.12;
  } else {
    stage = 'exhale';
    stageRemaining = 19 - elapsedSec;
    scale = 1.12 - ((elapsedSec - 11 + 1) / 8) * 0.34;
  }

  const label =
    stage === 'inhale'
      ? en
        ? 'Inhale gently (4s)'
        : 'Inhala suave (4s)'
      : stage === 'hold'
        ? en
          ? 'Hold calmly (7s)'
          : 'Sostén en calma (7s)'
        : en
          ? 'Exhale slowly (8s)'
          : 'Exhala lento (8s)';

  return (
    <div
      aria-live="off"
      className="mx-auto mt-3 flex max-w-xs items-center justify-between gap-3 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/60 px-4 py-2.5 text-left"
    >
      <div className="flex items-center gap-3">
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
          <span
            aria-hidden="true"
            className="block h-9 w-9 rounded-full border-2 border-[var(--nap-acc)] bg-[var(--nap-acc)]/25 transition-transform duration-700 ease-in-out"
            style={{ transform: `scale(${scale.toFixed(2)})` }}
          />
          <span className="font-ui absolute text-xs font-semibold tabular-nums text-[var(--nap-ink)]">
            {stageRemaining}
          </span>
        </div>

        <div>
          <p className="font-ui text-[11px] uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Parasympathetic 4-7-8' : 'Respiración 4-7-8'}
          </p>
          <p className="text-sm font-medium text-[var(--nap-ink)]">{label}</p>
        </div>
      </div>
    </div>
  );
}
