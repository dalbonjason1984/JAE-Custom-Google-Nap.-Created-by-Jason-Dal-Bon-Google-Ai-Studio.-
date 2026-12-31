import { Baby, CheckCircle2, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  calculatePediatricNapPlan,
  clampChildAgeMonths,
  getAmbientLabel,
  getAtmosphereLabel,
  type AppLanguage,
  type NapSettings,
  type PediatricSettlingState,
} from '../utils/napLogic';

interface PediatricNapCalculatorProps {
  lang: AppLanguage;
  onApplyProfile: (partial: Partial<NapSettings>, startImmediately: boolean) => void;
}

const MONTH_MILESTONES: ReadonlyArray<{ months: number; label: string }> = [
  { months: 2, label: '2m' },
  { months: 6, label: '6m' },
  { months: 10, label: '10m' },
  { months: 15, label: '15m' },
  { months: 24, label: '24m' },
  { months: 36, label: '36m' },
  { months: 48, label: '48m' },
];

const SETTLING_OPTIONS: ReadonlyArray<{
  id: PediatricSettlingState;
  es: string;
  en: string;
  bufferLabel: string;
}> = [
  { id: 'calm_ready', es: 'Calmo / Listo', en: 'Calm / Ready', bufferLabel: '0m' },
  { id: 'fussy_rocking', es: 'Inquieto / Arrullo', en: 'Restless / Rocking', bufferLabel: '+5m' },
  { id: 'post_feeding', es: 'Tras leche / Toma', en: 'Post-Feeding / Milk', bufferLabel: '+10m' },
  { id: 'long_wind_down', es: 'Transición lenta', en: 'Long Wind-down', bufferLabel: '+20m' },
];

const SEL_BTN =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] font-medium';
const UNSEL_BTN =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

export function PediatricNapCalculator({ lang, onApplyProfile }: PediatricNapCalculatorProps) {
  const en = lang === 'en';
  const [ageMonthsText, setAgeMonthsText] = useState<string>('8');
  const [settling, setSettling] = useState<PediatricSettlingState>('post_feeding');
  const [appliedFeedback, setAppliedFeedback] = useState(false);

  const parsedMonths = useMemo(() => {
    const raw = Number.parseInt(ageMonthsText, 10);
    return Number.isFinite(raw) ? clampChildAgeMonths(raw) : 6;
  }, [ageMonthsText]);

  const plan = useMemo(
    () => calculatePediatricNapPlan(parsedMonths, settling),
    [parsedMonths, settling],
  );

  const ageDisplay = useMemo(() => {
    if (plan.ageMonths < 12) {
      return en ? `${plan.ageMonths} mo` : `${plan.ageMonths} meses`;
    }
    const yrs = Math.floor(plan.ageMonths / 12);
    const remMo = plan.ageMonths % 12;
    if (remMo === 0) {
      return en
        ? `${plan.ageMonths} mo (${yrs} yr${yrs > 1 ? 's' : ''})`
        : `${plan.ageMonths} meses (${yrs} ${yrs > 1 ? 'años' : 'año'})`;
    }
    return en
      ? `${plan.ageMonths} mo (${yrs}y ${remMo}m)`
      : `${plan.ageMonths} meses (${yrs}a ${remMo}m)`;
  }, [en, plan.ageMonths]);

  const handleMonthsInputChange = (value: string) => {
    if (value === '') {
      setAgeMonthsText('');
      return;
    }
    const num = Number.parseInt(value, 10);
    if (Number.isFinite(num)) {
      setAgeMonthsText(String(clampChildAgeMonths(num)));
    }
  };

  const handleApply = (startImmediately: boolean) => {
    onApplyProfile(plan.suggestedSettings, startImmediately);
    if (!startImmediately) {
      setAppliedFeedback(true);
      window.setTimeout(() => setAppliedFeedback(false), 1800);
    }
  };

  return (
    <div
      data-testid="pediatric-nap-calculator"
      className="mt-4 border-t border-[var(--nap-line)] pt-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <Baby className="h-4 w-4 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--nap-ink)]">
            {en ? 'Age-Based Pediatric Nap Calculator' : 'Calculador Pediátrico de Siesta por Edad'}
          </h3>
        </div>
        <span className="font-ui text-xs text-[var(--nap-mute)]">
          {en ? 'Standard pediatric rest guidelines' : 'Guías pediátricas de descanso'}
        </span>
      </div>

      {/* Child's Age in Months Input + Milestone Selector */}
      <div className="mt-3 space-y-2.5">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="pediatric-age-months"
              className="font-ui text-xs font-medium text-[var(--nap-mute)]"
            >
              {en ? "Child's age (months)" : 'Edad del niño o bebé (meses)'}
            </label>
            <span
              data-testid="pediatric-age-display"
              className="font-ui whitespace-nowrap text-xs font-medium tabular-nums text-[var(--nap-ink)]"
            >
              {ageDisplay}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-3">
            <input
              id="pediatric-age-months"
              data-testid="pediatric-age-months-input"
              type="number"
              min={0}
              max={72}
              step={1}
              value={ageMonthsText}
              onChange={(e) => handleMonthsInputChange(e.target.value)}
              onBlur={() => setAgeMonthsText(String(parsedMonths))}
              className="font-ui min-h-[42px] w-20 shrink-0 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/50 px-3 text-sm font-medium tabular-nums text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            />
            <input
              type="range"
              min={0}
              max={72}
              step={1}
              aria-label={en ? 'Child age slider in months' : 'Selector deslizante de edad en meses'}
              value={parsedMonths}
              onChange={(e) => setAgeMonthsText(String(clampChildAgeMonths(Number(e.target.value))))}
              className="h-7 w-full cursor-pointer accent-[var(--nap-acc2)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={en ? 'Age milestones' : 'Hitos de edad'}>
          <span className="font-ui mr-1 text-xs font-medium text-[var(--nap-mute)]">
            {en ? 'Milestones:' : 'Hitos:'}
          </span>
          {MONTH_MILESTONES.map((m) => {
            const selected = parsedMonths === m.months;
            return (
              <button
                key={m.months}
                type="button"
                data-testid={`pediatric-milestone-${m.months}`}
                aria-pressed={selected}
                onClick={() => setAgeMonthsText(String(m.months))}
                className={`font-ui min-h-[36px] rounded-xl border px-3 text-xs tabular-nums transition ${
                  selected ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Settling Latency Context (5m unsettled, 10m post-feeding milk, 20m wind-down) */}
      <div className="mt-3">
        <span className="font-ui block text-xs font-medium text-[var(--nap-mute)]">
          {en
            ? 'Pre-sleep latency buffer (settling / feeding)'
            : 'Latencia previa para conciliar el sueño (arrullo / toma)'}
        </span>
        <div
          data-testid="pediatric-settling-group"
          className="mt-1.5 grid grid-cols-2 gap-2"
          role="group"
          aria-label={en ? 'Pre-sleep latency buffer' : 'Latencia previa'}
        >
          {SETTLING_OPTIONS.map((opt) => {
            const selected = settling === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`pediatric-settling-${opt.id}`}
                aria-pressed={selected}
                onClick={() => setSettling(opt.id)}
                className={`font-ui flex min-h-[40px] items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                  selected ? SEL_BTN : UNSEL_BTN
                }`}
              >
                <span>{en ? opt.en : opt.es}</span>
                <span
                  className={`shrink-0 tabular-nums text-[11px] ${
                    selected
                      ? 'text-white/85 dark:text-[#1d1c19]/80'
                      : 'text-[var(--nap-mute)]'
                  }`}
                >
                  {opt.bufferLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pediatric Guideline Readout */}
      <div
        data-testid="pediatric-plan-summary"
        className="mt-3.5 border-t border-[var(--nap-line)] pt-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span
            data-testid="pediatric-stage-label"
            className="text-sm font-medium text-[var(--nap-ink)]"
          >
            {en ? plan.band.stageEn : plan.band.stageEs}
          </span>
          <span className="font-ui text-xs text-[var(--nap-mute)] tabular-nums">
            {plan.band.totalDailyHoursMin}–{plan.band.totalDailyHoursMax}{' '}
            {en ? 'h total/day' : 'h totales/día'} ·{' '}
            {en ? plan.band.napsPerDayEn : plan.band.napsPerDayEs}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-3 border-y border-[var(--nap-line)] py-2.5 sm:grid-cols-4">
          <div>
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Optimal nap' : 'Siesta óptima'}
            </span>
            <span
              data-testid="pediatric-optimal-nap"
              className="font-ui mt-0.5 block text-sm font-semibold tabular-nums text-[var(--nap-ink)]"
            >
              {plan.band.optimalNapMin} min
            </span>
            <span className="font-ui block text-[11px] tabular-nums text-[var(--nap-mute)]">
              ({plan.band.napRangeMin}–{plan.band.napRangeMax}m)
            </span>
          </div>

          <div>
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Awake window' : 'Ventana despierta'}
            </span>
            <span className="font-ui mt-0.5 block text-sm font-semibold tabular-nums text-[var(--nap-ink)]">
              {en ? plan.band.wakeWindowEn : plan.band.wakeWindowEs}
            </span>
          </div>

          <div>
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Latency buffer' : 'Buffer latencia'}
            </span>
            <span
              data-testid="pediatric-latency-out"
              className="font-ui mt-0.5 block text-sm font-semibold tabular-nums text-[var(--nap-ink)]"
            >
              +{plan.suggestedLatencyMin} min
            </span>
          </div>

          <div>
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Safe fade-out' : 'Fade-out seguro'}
            </span>
            <span className="font-ui mt-0.5 block text-sm font-semibold tabular-nums text-[var(--nap-ink)]">
              {plan.band.recommendedFadeSec} s · ≤ {plan.band.safeVolumeMax}%
            </span>
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[var(--nap-ink)]">
          {en ? plan.band.guidelineNoteEn : plan.band.guidelineNoteEs}
        </p>

        <p className="font-ui mt-1.5 text-xs leading-relaxed text-[var(--nap-mute)]">
          {getAmbientLabel(plan.band.recommendedAmbient, lang)} +{' '}
          {getAtmosphereLabel(plan.band.recommendedAtmosphere, lang)} ·{' '}
          {en ? plan.maskingSafetyEn : plan.maskingSafetyEs}
        </p>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            data-testid="pediatric-apply-btn"
            onClick={() => handleApply(false)}
            className="font-ui flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-4 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
            <span>
              {appliedFeedback
                ? en
                  ? '✓ Pediatric profile applied'
                  : '✓ Perfil pediátrico aplicado'
                : en
                  ? `Apply ${plan.band.optimalNapMin}m (+${plan.suggestedLatencyMin}m) Profile`
                  : `Aplicar perfil ${plan.band.optimalNapMin}m (+${plan.suggestedLatencyMin}m)`}
            </span>
          </button>

          <button
            type="button"
            data-testid="pediatric-start-btn"
            onClick={() => handleApply(true)}
            className="font-ui flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#5c6b4e] px-4 text-xs font-medium text-white transition hover:opacity-95 dark:bg-[#9fb08e] dark:text-[#1d1c19]"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {en
                ? `Apply & Start ${plan.band.optimalNapMin}m Nap`
                : `Aplicar e iniciar (${plan.band.optimalNapMin}m)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
