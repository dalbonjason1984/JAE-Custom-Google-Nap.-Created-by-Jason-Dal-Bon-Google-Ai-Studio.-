import { ArrowRight, ChevronLeft, ChevronRight, Compass, LayoutGrid, X } from 'lucide-react';
import { useState } from 'react';
import {
  APP_INTRO_STEPS,
  buildIntroOverviewText,
  getIntroStep,
  getNextIntroStepId,
  type MainWorkspaceTab,
} from '../utils/appIntro';
import type { AppLanguage } from '../utils/napLogic';

interface AppIntroGuideProps {
  lang: AppLanguage;
  activeTab: MainWorkspaceTab;
  onJumpToTab: (tab: MainWorkspaceTab) => void;
  onOpenDashboard: () => void;
  onDismiss: () => void;
}

export function AppIntroGuide({
  lang,
  activeTab,
  onJumpToTab,
  onOpenDashboard,
  onDismiss,
}: AppIntroGuideProps) {
  const en = lang === 'en';
  const [selectedStepId, setSelectedStepId] = useState<MainWorkspaceTab>(activeTab);
  const overview = buildIntroOverviewText(lang);
  const step = getIntroStep(selectedStepId);

  return (
    <section
      aria-labelledby="app-intro-heading"
      data-testid="app-intro-guide"
      className="mt-4 rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-4 sm:p-5 shadow-sm backdrop-blur-md"
    >
      {/* Top editorial header & dismiss control */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-ui flex flex-wrap items-center gap-2 text-xs text-[var(--nap-mute)]">
            <Compass className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
            <span>{en ? 'Interactive Walkthrough' : 'Recorrido Interactivo'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? '5 Core Tools' : '5 Herramientas'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? 'Tap any step below' : 'Elige un paso'}</span>
          </div>

          <h2
            id="app-intro-heading"
            className="mt-1 text-lg sm:text-xl font-semibold tracking-tight text-[var(--nap-ink)] [text-wrap:balance]"
          >
            {overview.heading}
          </h2>
          <p className="font-ui mt-1 max-w-3xl text-xs sm:text-sm leading-relaxed text-[var(--nap-mute)]">
            {overview.subheading}
          </p>
        </div>

        <button
          type="button"
          data-testid="dismiss-intro-btn"
          onClick={onDismiss}
          className="font-ui inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3.5 text-xs font-medium text-[var(--nap-ink)] whitespace-nowrap transition hover:border-[var(--nap-acc)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{en ? 'Hide Guide' : 'Ocultar Guía'}</span>
        </button>
      </div>

      {/* 5-step interactive navigator strip */}
      <div
        role="tablist"
        aria-label={en ? 'App walkthrough steps' : 'Pasos de introducción a la app'}
        className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-5"
      >
        {APP_INTRO_STEPS.map((item) => {
          const isSelected = item.id === selectedStepId;
          const isCurrentTab = item.targetTab === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-testid={`intro-step-${item.id}`}
              onClick={() => setSelectedStepId(item.id)}
              className={`font-ui flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                isSelected
                  ? 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] font-semibold'
                  : 'border-[var(--nap-line)] bg-[var(--nap-bg)]/45 text-[var(--nap-ink)] hover:border-[var(--nap-acc)]'
              }`}
            >
              <span className="whitespace-nowrap">
                {item.order}. {en ? item.enTabLabel : item.esTabLabel}
              </span>
              {isCurrentTab && !isSelected && (
                <span className="shrink-0 text-[10px] text-[var(--nap-mute)]">
                  {en ? 'Open' : 'Activo'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Step Detail & Direct Action Bar */}
      <div
        role="tabpanel"
        data-testid="intro-step-detail"
        className="mt-3 flex flex-col justify-between gap-4 border-t border-[var(--nap-line)] pt-3.5 lg:flex-row lg:items-center"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="font-ui flex flex-wrap items-baseline gap-2">
            <h3 className="text-sm font-semibold text-[var(--nap-ink)]">
              {step.order}. {en ? step.enTitle : step.esTitle}
            </h3>
            <span className="text-xs text-[var(--nap-mute)]">
              · {en ? step.enSubtitle : step.esSubtitle}
            </span>
          </div>
          <p className="font-ui text-xs sm:text-sm leading-relaxed text-[var(--nap-ink)]/90">
            {en ? step.enHowToInteract : step.esHowToInteract}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label={en ? 'Previous step' : 'Paso anterior'}
            onClick={() => setSelectedStepId(getNextIntroStepId(selectedStepId, 'prev'))}
            className="font-ui inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] whitespace-nowrap transition hover:border-[var(--nap-acc)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>{en ? 'Prev' : 'Ant.'}</span>
          </button>

          <button
            type="button"
            aria-label={en ? 'Next step' : 'Siguiente paso'}
            onClick={() => setSelectedStepId(getNextIntroStepId(selectedStepId, 'next'))}
            className="font-ui inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] whitespace-nowrap transition hover:border-[var(--nap-acc)]"
          >
            <span>{en ? 'Next' : 'Sig.'}</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="font-ui inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3.5 text-xs font-medium text-[var(--nap-ink)] whitespace-nowrap transition hover:border-[var(--nap-acc)]"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
            <span>{en ? 'Dashboard' : 'Panel'}</span>
          </button>

          <button
            type="button"
            data-testid="intro-jump-btn"
            onClick={() => onJumpToTab(step.targetTab)}
            className="font-ui inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#5c6b4e] px-4 text-xs font-semibold text-white whitespace-nowrap shadow-sm transition hover:opacity-95 dark:bg-[#9fb08e] dark:text-[#1d1c19]"
          >
            <span>{en ? step.enActionLabel : step.esActionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
