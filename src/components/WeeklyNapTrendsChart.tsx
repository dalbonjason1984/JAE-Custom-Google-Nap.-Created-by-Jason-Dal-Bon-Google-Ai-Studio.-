import { BarChart3, Star, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { type AppLanguage, type NapRecord } from '../utils/napLogic';
import {
  buildWeeklyNapTrends,
  type WeeklyDurationMetric,
  type WeeklyNapBucket,
  type WeeklyRangeWeeks,
} from '../utils/weeklyTrends';

interface WeeklyNapTrendsChartProps {
  history: NapRecord[];
  lang: AppLanguage;
  resolvedTheme?: 'light' | 'dark';
}

const WEEK_RANGES: ReadonlyArray<{ value: WeeklyRangeWeeks; es: string; en: string }> = [
  { value: 4, es: '4 sem', en: '4 wks' },
  { value: 8, es: '8 sem', en: '8 wks' },
  { value: 12, es: '12 sem', en: '12 wks' },
];

const SEL_BTN =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL_BTN =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

interface WeeklyTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: WeeklyNapBucket }>;
  en: boolean;
}

function WeeklyTrendTooltip({ active, payload, en }: WeeklyTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const bucket = payload[0]?.payload;
  if (!bucket) return null;

  return (
    <div
      data-testid="weekly-trends-tooltip"
      className="rounded-xl border border-[var(--nap-line)] bg-[#fffaf2] px-3 py-2 text-xs shadow-lg dark:bg-[#2a2824]"
    >
      <p className="font-ui font-semibold text-[var(--nap-ink)]">
        {en ? bucket.rangeLabelEn : bucket.rangeLabelEs}
      </p>
      {bucket.napCount === 0 ? (
        <p className="font-ui mt-1 text-[11px] text-[var(--nap-mute)]">
          {en ? 'No naps logged this week' : 'Sin siestas esta semana'}
        </p>
      ) : (
        <div className="mt-1 space-y-0.5 tabular-nums">
          <p className="font-ui text-[11px] text-[#5c6b4e] dark:text-[#9fb08e]">
            {en
              ? `Total: ${bucket.totalMinutes} min · Avg: ${bucket.avgMinutes} min (${bucket.napCount} ${bucket.napCount === 1 ? 'nap' : 'naps'})`
              : `Total: ${bucket.totalMinutes} min · Promedio: ${bucket.avgMinutes} min (${bucket.napCount} ${bucket.napCount === 1 ? 'siesta' : 'siestas'})`}
          </p>
          <p className="font-ui text-[11px] text-[#9e7426] dark:text-[#d8b16a]">
            {bucket.avgQuality !== null
              ? en
                ? `Quality: ${bucket.avgQuality.toFixed(1)} / 5 ★ (${bucket.ratedCount} rated)`
                : `Calidad: ${bucket.avgQuality.toFixed(1)} / 5 ★ (${bucket.ratedCount} calif.)`
              : en
                ? 'Quality: Unrated'
                : 'Calidad: Sin calificar'}
          </p>
        </div>
      )}
    </div>
  );
}

export function WeeklyNapTrendsChart({
  history,
  lang,
  resolvedTheme = 'light',
}: WeeklyNapTrendsChartProps) {
  const en = lang === 'en';
  const [rangeWeeks, setRangeWeeks] = useState<WeeklyRangeWeeks>(8);
  const [durationMetric, setDurationMetric] = useState<WeeklyDurationMetric>('total');

  const summary = useMemo(
    () => buildWeeklyNapTrends(history, rangeWeeks),
    [history, rangeWeeks],
  );

  const barFill = resolvedTheme === 'dark' ? '#9fb08e' : '#5c6b4e';
  const qualityStroke = resolvedTheme === 'dark' ? '#e0bd77' : '#c9a45c';
  const gridStroke = resolvedTheme === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(29,28,25,0.09)';
  const axisTickColor = resolvedTheme === 'dark' ? '#a6a199' : '#6c685f';

  const durationKey = durationMetric === 'total' ? 'totalMinutes' : 'avgMinutes';
  const hasAnyQuality = summary.buckets.some((b) => b.avgQuality !== null);

  return (
    <section
      data-testid="weekly-nap-trends-section"
      className="space-y-3 border-t border-[var(--nap-line)] pt-4"
      aria-labelledby="weekly-nap-trends-heading"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3
            className="h-4 w-4 text-[#5c6b4e] dark:text-[#9fb08e]"
            aria-hidden="true"
          />
          <h3
            id="weekly-nap-trends-heading"
            className="font-ui text-xs font-semibold uppercase tracking-[0.08em] text-[var(--nap-ink)]"
          >
            {en
              ? 'Weekly Duration & Quality Trends'
              : 'Tendencias Semanales de Duración y Calidad'}
          </h3>
        </div>
        <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
          {summary.napsInRange}{' '}
          {en
            ? `${summary.napsInRange === 1 ? 'nap' : 'naps'} · ${summary.activeWeeksCount}/${summary.rangeWeeks} wks`
            : `${summary.napsInRange === 1 ? 'siesta' : 'siestas'} · ${summary.activeWeeksCount}/${summary.rangeWeeks} sem`}
        </span>
      </div>

      {/* Controls: Range + Metric */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={en ? 'Weekly window' : 'Rango semanal'}
        >
          {WEEK_RANGES.map((opt) => {
            const active = rangeWeeks === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                data-testid={`weekly-range-${opt.value}`}
                aria-pressed={active}
                onClick={() => setRangeWeeks(opt.value)}
                className={`font-ui min-h-[34px] shrink-0 whitespace-nowrap rounded-xl border px-2.5 text-xs transition ${
                  active ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {en ? opt.en : opt.es}
              </button>
            );
          })}
        </div>

        <div
          className="flex items-center gap-1.5"
          role="group"
          aria-label={en ? 'Duration metric' : 'Métrica de duración'}
        >
          <button
            type="button"
            data-testid="weekly-metric-total"
            aria-pressed={durationMetric === 'total'}
            onClick={() => setDurationMetric('total')}
            className={`font-ui min-h-[34px] shrink-0 whitespace-nowrap rounded-xl border px-2.5 text-xs transition ${
              durationMetric === 'total' ? SEL_BTN : UNSEL_BTN
            }`}
          >
            {en ? 'Total min' : 'Total min'}
          </button>
          <button
            type="button"
            data-testid="weekly-metric-average"
            aria-pressed={durationMetric === 'average'}
            onClick={() => setDurationMetric('average')}
            className={`font-ui min-h-[34px] shrink-0 whitespace-nowrap rounded-xl border px-2.5 text-xs transition ${
              durationMetric === 'average' ? SEL_BTN : UNSEL_BTN
            }`}
          >
            {en ? 'Avg / nap' : 'Promedio'}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      {summary.napsInRange > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Weekly Avg' : 'Media semanal'}
            </span>
            <p
              data-testid="weekly-kpi-duration"
              className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--nap-ink)]"
            >
              {summary.avgWeeklyMinutes} min
            </p>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Avg Quality' : 'Calidad media'}
            </span>
            <p
              data-testid="weekly-kpi-quality"
              className="mt-0.5 flex items-center gap-1 text-lg font-semibold tabular-nums text-[var(--nap-ink)]"
            >
              <span>{summary.avgQualityInRange !== null ? summary.avgQualityInRange.toFixed(1) : '—'}</span>
              {summary.avgQualityInRange !== null && (
                <Star className="h-3.5 w-3.5 fill-[#c9a45c] text-[#c9a45c]" aria-hidden="true" />
              )}
            </p>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Best Week' : 'Mejor semana'}
            </span>
            <p className="mt-0.5 truncate text-sm font-semibold tabular-nums text-[var(--nap-ink)]">
              {summary.bestWeek
                ? en
                  ? summary.bestWeek.shortLabelEn
                  : summary.bestWeek.shortLabelEs
                : '—'}
              {summary.bestWeek && summary.bestWeek.avgQuality !== null
                ? ` · ${summary.bestWeek.avgQuality.toFixed(1)}★`
                : ''}
            </p>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Period Shift' : 'Variación'}
            </span>
            <p
              className={`mt-0.5 flex items-center gap-1 text-lg font-semibold tabular-nums ${
                summary.durationDeltaPercent !== null && summary.durationDeltaPercent > 0
                  ? 'text-[#5c6b4e] dark:text-[#9fb08e]'
                  : summary.durationDeltaPercent !== null && summary.durationDeltaPercent < 0
                    ? 'text-[#9e7426] dark:text-[#d8b16a]'
                    : 'text-[var(--nap-ink)]'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
              <span>
                {summary.durationDeltaPercent === null
                  ? '—'
                  : summary.durationDeltaPercent > 0
                    ? `+${summary.durationDeltaPercent}%`
                    : `${summary.durationDeltaPercent}%`}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Recharts Dual-Axis Composed Chart OR Empty State */}
      {summary.napsInRange === 0 ? (
        <div
          data-testid="weekly-trends-empty"
          className="border-t border-dashed border-[var(--nap-line)] py-5 text-center"
        >
          <p className="text-sm font-medium text-[var(--nap-ink)]">
            {summary.totalHistoryCount === 0
              ? en
                ? 'Weekly duration and quality trends appear after your first nap'
                : 'Las tendencias semanales aparecerán tras tu primera siesta'
              : en
                ? `No naps recorded in the last ${rangeWeeks} weeks`
                : `No hay siestas registradas en las últimas ${rangeWeeks} semanas`}
          </p>
          <p className="font-ui mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--nap-mute)]">
            {summary.totalHistoryCount === 0
              ? en
                ? 'Complete and rate your naps to compare weekly rest volume (bars) alongside average sleep quality (1–5★ line).'
                : 'Completa y califica tus siestas para comparar el volumen semanal (barras) frente a la calidad promedio (línea 1–5★).'
              : en
                ? `${summary.outsideRangeCount} older ${summary.outsideRangeCount === 1 ? 'nap exists' : 'naps exist'} outside this range.`
                : `Hay ${summary.outsideRangeCount} ${summary.outsideRangeCount === 1 ? 'siesta anterior' : 'siestas anteriores'} fuera de este rango.`}
          </p>
          {summary.outsideRangeCount > 0 && rangeWeeks < 12 && (
            <button
              type="button"
              onClick={() => setRangeWeeks(12)}
              className="font-ui mt-3 inline-flex min-h-[34px] items-center rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              {en ? 'Expand to 12 weeks' : 'Ampliar a 12 semanas'}
            </button>
          )}
        </div>
      ) : (
        <div
          key={`${rangeWeeks}-${durationMetric}`}
          className="nap-subpanel-enter space-y-2"
        >
          <div
            data-testid="weekly-recharts-wrapper"
            className="h-60 w-full min-w-0"
            role="img"
            aria-label={
              en
                ? 'Combined bar and line chart comparing weekly nap duration and average quality'
                : 'Gráfico combinado de barras y línea comparando duración semanal y calidad promedio'
            }
          >
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart
                data={summary.buckets}
                margin={{ top: 10, right: 6, left: -10, bottom: 4 }}
              >
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey={en ? 'shortLabelEn' : 'shortLabelEs'}
                  tick={{ fontSize: 11, fill: axisTickColor }}
                  tickLine={false}
                  axisLine={{ stroke: gridStroke }}
                  minTickGap={12}
                />
                <YAxis
                  yAxisId="duration"
                  unit="m"
                  tick={{ fontSize: 11, fill: axisTickColor }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  domain={[0, 'auto']}
                />
                <YAxis
                  yAxisId="quality"
                  orientation="right"
                  domain={[0, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tickFormatter={(v) => `${v}★`}
                  tick={{ fontSize: 11, fill: qualityStroke }}
                  tickLine={false}
                  axisLine={false}
                  width={34}
                />
                <Tooltip
                  cursor={{
                    fill: resolvedTheme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(92,107,78,0.06)',
                  }}
                  content={({ active, payload }) => (
                    <WeeklyTrendTooltip
                      active={active}
                      payload={payload as ReadonlyArray<{ payload?: WeeklyNapBucket }>}
                      en={en}
                    />
                  )}
                />
                <Bar
                  yAxisId="duration"
                  dataKey={durationKey}
                  name={
                    durationMetric === 'total'
                      ? en
                        ? 'Total minutes'
                        : 'Minutos totales'
                      : en
                        ? 'Avg min / nap'
                        : 'Promedio min / siesta'
                  }
                  fill={barFill}
                  fillOpacity={0.85}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="quality"
                  type="monotone"
                  dataKey="avgQuality"
                  name={en ? 'Avg quality (1–5★)' : 'Calidad media (1–5★)'}
                  stroke={qualityStroke}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: qualityStroke, stroke: 'var(--nap-card)', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: barFill, stroke: 'var(--nap-card)', strokeWidth: 2 }}
                  connectNulls
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-ui text-[var(--nap-mute)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: barFill }}
                />
                <span>
                  {durationMetric === 'total'
                    ? en
                      ? 'Weekly total duration (min)'
                      : 'Duración total semanal (min)'
                    : en
                      ? 'Average nap duration (min)'
                      : 'Duración promedio por siesta (min)'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-0.5 w-4 rounded-full"
                  style={{ backgroundColor: qualityStroke }}
                />
                <span>
                  {hasAnyQuality
                    ? en
                      ? 'Average quality (1–5★)'
                      : 'Calidad promedio (1–5★)'
                    : en
                      ? 'Quality line (rate naps to populate)'
                      : 'Línea de calidad (califica tus siestas)'}
                </span>
              </span>
            </div>
            <span className="tabular-nums">
              {en
                ? `${summary.totalMinutesInRange} min total`
                : `${summary.totalMinutesInRange} min totales`}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
