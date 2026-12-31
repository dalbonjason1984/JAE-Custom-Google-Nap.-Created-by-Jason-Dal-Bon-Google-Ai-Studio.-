import { BookOpen, ChevronDown, ChevronUp, Clock3, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AGE_SLEEP_GUIDE,
  CAREGIVER_CONCEPT_CARDS,
  calculateAgeSleepRecommendation,
  getNapMoodLabel,
  type AgeGroupId,
  type AppLanguage,
  type CaregiverRoleId,
  type NapSettings,
} from '../utils/napLogic';

interface CaregiverRestGuideProps {
  lang: AppLanguage;
  onApplyRecommendation: (partial: Partial<NapSettings>) => void;
}

export function CaregiverRestGuide({ lang, onApplyRecommendation }: CaregiverRestGuideProps) {
  const en = lang === 'en';
  const [open, setOpen] = useState(false);
  const [ageGroup, setAgeGroup] = useState<AgeGroupId>('adult_18_64y');
  const [role, setRole] = useState<CaregiverRoleId>('parent_caregiver');
  const [appliedHint, setAppliedHint] = useState(false);

  const recommendation = useMemo(
    () => calculateAgeSleepRecommendation({ ageGroup, role }),
    [ageGroup, role],
  );

  const handleApply = () => {
    onApplyRecommendation({
      dur: recommendation.recommendedNapMin,
      mood: recommendation.suggestedMood,
      vol: recommendation.suggestedVolumeCeiling,
      breathingGuide: true,
    });
    setAppliedHint(true);
    window.setTimeout(() => setAppliedHint(false), 1800);
  };

  return (
    <div className="mt-4 border-t border-[var(--nap-line)] pt-3.5">
      <button
        type="button"
        data-testid="caregiver-guide-toggle"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="font-ui flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/45 px-3.5 py-2 text-left text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
      >
        <span className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
          <span>
            {en
              ? 'Age Hours Calculator & Simple Sound/4-7-8 Guide'
              : 'Calculador de horas por edad y guía simple (LFO · 4-7-8)'}
          </span>
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[var(--nap-mute)]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--nap-mute)]" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          data-testid="caregiver-guide-panel"
          className="mt-2.5 space-y-3 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/50 p-3.5 text-left"
        >
          {/* Age & Caregiver Role Calculator */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-ui flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                <Clock3 className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
                {en ? 'Hours by Age & Role' : 'Horas recomendadas por edad y rol'}
              </span>
              <span className="font-ui flex items-center gap-1 text-[11px] text-[#5c6b4e] dark:text-[#b9c9a8]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {en ? 'Local reference only' : 'Referencia local privada'}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="age-sleep-select"
                  className="font-ui block text-[11px] text-[var(--nap-mute)]"
                >
                  {en ? 'Age group' : 'Franja de edad'}
                </label>
                <select
                  id="age-sleep-select"
                  data-testid="age-sleep-select"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value as AgeGroupId)}
                  className="font-ui mt-1 min-h-[38px] w-full rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-2.5 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
                >
                  {AGE_SLEEP_GUIDE.map((band) => (
                    <option key={band.id} value={band.id}>
                      {en ? band.enLabel : band.esLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="caregiver-role-select"
                  className="font-ui block text-[11px] text-[var(--nap-mute)]"
                >
                  {en ? 'Caregiver perception' : 'Rol de cuidado / percepción'}
                </label>
                <select
                  id="caregiver-role-select"
                  data-testid="caregiver-role-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as CaregiverRoleId)}
                  className="font-ui mt-1 min-h-[38px] w-full rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-2.5 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
                >
                  <option value="adult_self">
                    {en ? 'Adult sleeper (self rest)' : 'Adulto descansando solo'}
                  </option>
                  <option value="parent_caregiver">
                    {en ? 'Mother / Father near baby' : 'Madre / Padre cuidando bebé'}
                  </option>
                  <option value="older_sibling">
                    {en ? 'Older sibling / family watch' : 'Hermano/a mayor / cuidador'}
                  </option>
                </select>
              </div>
            </div>

            <div
              data-testid="age-sleep-result"
              className="mt-2.5 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)]/80 p-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 font-ui text-xs">
                <span className="font-semibold text-[var(--nap-ink)] tabular-nums">
                  {recommendation.band.totalDailyHoursMin}–{recommendation.band.totalDailyHoursMax}{' '}
                  {en ? 'h/day total' : 'h/día totales'} ·{' '}
                  {en
                    ? recommendation.band.napsPerDayEn
                    : recommendation.band.napsPerDayEs}
                </span>
                <span className="text-[11px] text-[var(--nap-mute)] tabular-nums">
                  {en ? 'Suggested nap:' : 'Siesta sugerida:'} {recommendation.recommendedNapMin}{' '}
                  min · {getNapMoodLabel(recommendation.suggestedMood, lang)}
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-[var(--nap-ink)]">
                {en ? recommendation.guidanceEn : recommendation.guidanceEs}
              </p>

              <button
                type="button"
                onClick={handleApply}
                className="font-ui mt-2 min-h-[34px] rounded-xl border border-[#5c6b4e] bg-[#5c6b4e]/10 px-3 text-xs font-medium text-[#5c6b4e] transition hover:bg-[#5c6b4e]/20 dark:border-[#9fb08e] dark:text-[#b9c9a8]"
              >
                {appliedHint
                  ? en
                    ? '✓ Applied to setup'
                    : '✓ Aplicado a tu siesta'
                  : en
                    ? `Use ${recommendation.recommendedNapMin}m + ${getNapMoodLabel(recommendation.suggestedMood, lang)}`
                    : `Usar ${recommendation.recommendedNapMin}m + ${getNapMoodLabel(recommendation.suggestedMood, lang)}`}
              </button>
            </div>
          </div>

          {/* Plain-Language Concept Explanations + Real Examples */}
          <div className="border-t border-[var(--nap-line)] pt-3">
            <span className="font-ui block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--nap-mute)]">
              {en
                ? 'Simple Explanations & Real Examples'
                : 'Explicación simple y ejemplos reales'}
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CAREGIVER_CONCEPT_CARDS.map((card) => (
                <div
                  key={card.id}
                  className="rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)]/70 p-2.5"
                >
                  <p className="font-ui text-xs font-semibold text-[var(--nap-ink)]">
                    {en ? card.titleEn : card.titleEs}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--nap-mute)]">
                    {en ? card.simpleEn : card.simpleEs}
                  </p>
                  <p className="font-ui mt-1 text-[11px] text-[#5c6b4e] dark:text-[#b9c9a8]">
                    {en ? card.exampleEn : card.exampleEs}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
