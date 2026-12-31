import { BarChart3, ChevronDown, ChevronUp, Star } from 'lucide-react';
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

interface HistoryWeeklyAnalyticsChartProps {
  history: NapRecord[];
  lang: AppLanguage;
  resolvedTheme?: 'light' | 'dark';
}

const WEEK_OPTIONS: ReadonlyArray<{ value: WeeklyRangeWeeks; labelEs: string; labelEn: string }> = [
  { value: 4, labelEs: '4 sem', labelEn: '4 wks' },
  { value: 8, labelEs: '8 sem', labelEn: '8 wks' },
  { value: 12, labelEs: '12 sem', labelEn: '12 wks' },
];

const SEL_CHIP =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL_CHIP =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

interface HistoryChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: WeeklyNapBucket }>;
  en: boolean;
}

function HistoryWeeklyTooltip({ active, payload, en }: HistoryChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const bucket = payload[0]?.payload;
  if (!bucket) return null;

  return (
    <div
      data-testid="history-weekly-tooltip"
      className="rounded-xl border border-[var(--nap-line)] bg-[#fffaf2] px-2.5 py-2 text-[11px] shadow-lg dark:bg-[#2a2824]"
    >
      <p className="font-ui font-semibold text-[var(--nap-ink)]">
        {en ? bucket.rangeLabelEn : bucket.rangeLabelEs}
      </p>
      {bucket.napCount === 0 ? (
        <p className="font-ui mt-0.5 text-[var(--nap-mute)]">
          {en ? 'No naps logged' : 'Sin siestas registradas'}
        </p>
      ) : (
        <div className="mt-1 space-y-0.5 tabular-nums">
          <p className="font-ui text-[#5c6b4e] dark:text-[#9fb08e]">
            {en
              ? `${bucket.totalMinutes} min total · ${bucket.avgMinutes} min avg (${bucket.napCount})`
              : `${bucket.totalMinutes} min total · ${bucket.avgMinutes} min prom. (${bucket.napCount})`}
          </p>
          <p className="font-ui text-[#9e7426] dark:text-[#d8b16a]">
            {bucket.avgQuality !== null
              ? en
                ? `Quality: ${bucket.avgQuality.toFixed(1)} / 5 ★`
                : `Calidad: ${bucket.avgQuality.toFixed(1)} / 5 ★`
              : en
                ? 'Quality: Unrated'
                : 'Calidad: Sin calificar'}
          </p>
        </div>
      )}
    </div>
  );
}

export function HistoryWeeklyAnalyticsChart({
  history,
  lang,
  resolvedTheme = 'light',
}: HistoryWeeklyAnalyticsChartProps) {
  const en = lang === 'en';
  const [expanded, setExpanded] = useState(true);
  const [rangeWeeks, setRangeWeeks] = useState<WeeklyRangeWeeks>(8);
  const [metric, setMetric] = useState<WeeklyDurationMetric>('total');

  const summary = useMemo(
    () => buildWeeklyNapTrends(history, rangeWeeks),
    [history, rangeWeeks],
  );

  const barFill = resolvedTheme === 'dark' ? '#9fb08e' : '#5c6b4e';
  const qualityStroke = resolvedTheme === 'dark' ? '#e0bd77' : '#c9a45c';
  const gridStroke = resolvedTheme === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(29,28,25,0.09)';
  const axisTickColor = resolvedTheme === 'dark' ? '#a6a199' : '#6c685f';
  const dataKey = metric === 'total' ? 'totalMinutes' : 'avgMinutes';

  return (
    <div
      data-testid="history-weekly-analytics"
      className="mt-3 border-y border-[var(--nap-line)] py-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <BarChart3
            className="h-3.5 w-3.5 text-[#5c6b4e] dark:text-[#9fb08e]"
            aria-hidden="true"
          />
          <span className="font-ui text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--nap-ink)]">
            {en ? 'Weekly Analytics' : 'Tendencia semanal'}
          </span>
        </div>

        <button
          type="button"
          data-testid="history-analytics-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="font-ui inline-flex min-h-[28px] items-center gap-1 rounded-lg px-2 text-[11px] text-[var(--nap-mute)] transition hover:text-[var(--nap-ink)]"
        >
          <span>{expanded ? (en ? 'Hide' : 'Ocultar') : en ? 'Show' : 'Ver gráfico'}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="nap-subpanel-enter mt-2.5 space-y-2.5">
          {/* Range & Metric Controls */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label={en ? 'Analytics week range' : 'Rango semanal'}
            >
              {WEEK_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  data-testid={`history-weekly-range-${opt.value}`}
                  aria-pressed={rangeWeeks === opt.value}
                  onClick={() => setRangeWeeks(opt.value)}
                  className={`font-ui min-h-[28px] whitespace-nowrap rounded-lg border px-2 text-[11px] transition ${
                    rangeWeeks === opt.value ? SEL_CHIP : UNSEL_CHIP
                  }`}
                >
                  {en ? opt.labelEn : opt.labelEs}
                </button>
              ))}
            </div>

            <div
              className="flex items-center gap-1"
              role="group"
              aria-label={en ? 'Duration display metric' : 'Métrica de minutos'}
            >
              <button
                type="button"
                data-testid="history-weekly-metric-total"
                aria-pressed={metric === 'total'}
                onClick={() => setMetric('total')}
                className={`font-ui min-h-[28px] rounded-lg border px-2 text-[11px] transition ${
                  metric === 'total' ? SEL_CHIP : UNSEL_CHIP
                }`}
              >
                {en ? 'Total' : 'Total'}
              </button>
              <button
                type="button"
                data-testid="history-weekly-metric-average"
                aria-pressed={metric === 'average'}
                onClick={() => setMetric('average')}
                className={`font-ui min-h-[28px] rounded-lg border px-2 text-[11px] transition ${
                  metric === 'average' ? SEL_CHIP : UNSEL_CHIP
                }`}
              >
                {en ? 'Avg' : 'Prom.'}
              </button>
            </div>
          </div>

          {/* Summary Row */}
          {summary.napsInRange > 0 && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[var(--nap-line)]/80 py-1.5 px-1">
                <span className="font-ui block text-[10px] text-[var(--nap-mute)]">
                  {en ? 'Total min' : 'Min totales'}
                </span>
                <span
                  data-testid="history-weekly-total-min"
                  className="text-sm font-semibold tabular-nums text-[var(--nap-ink)]"
                >
                  {summary.totalMinutesInRange}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--nap-line)]/80 py-1.5 px-1">
                <span className="font-ui block text-[10px] text-[var(--nap-mute)]">
                  {en ? 'Avg / wk' : 'Prom. / sem'}
                </span>
                <span className="text-sm font-semibold tabular-nums text-[var(--nap-ink)]">
                  {summary.avgWeeklyMinutes}m
                </span>
              </div>
              <div className="rounded-xl border border-[var(--nap-line)]/80 py-1.5 px-1">
                <span className="font-ui block text-[10px] text-[var(--nap-mute)]">
                  {en ? 'Avg quality' : 'Calidad'}
                </span>
                <span
                  data-testid="history-weekly-avg-quality"
                  className="inline-flex items-center justify-center gap-0.5 text-sm font-semibold tabular-nums text-[var(--nap-ink)]"
                >
                  <span>
                    {summary.avgQualityInRange !== null
                      ? summary.avgQualityInRange.toFixed(1)
                      : '—'}
                  </span>
                  {summary.avgQualityInRange !== null && (
                    <Star
                      className="h-3 w-3 fill-[#c9a45c] text-[#c9a45c]"
                      aria-hidden="true"
                    />
                  )}
                </span>
              </div>
            </div>
          )}

          {/* Chart OR Empty State */}
          {summary.napsInRange === 0 ? (
            <p
              data-testid="history-weekly-empty"
              className="font-ui rounded-xl border border-dashed border-[var(--nap-line)] px-3 py-4 text-center text-[11px] leading-relaxed text-[var(--nap-mute)]"
            >
              {summary.totalHistoryCount === 0
                ? en
                  ? 'Log and rate your first nap to unlock the weekly minutes & quality chart.'
                  : 'Registra y califica tu primera siesta para ver el gráfico semanal de minutos y calidad.'
                : en
                  ? `No naps recorded in the last ${rangeWeeks} weeks.`
                  : `Sin siestas registradas en las últimas ${rangeWeeks} semanas.`}
            </p>
          ) : (
            <div key={`${rangeWeeks}-${metric}`} className="nap-subpanel-enter space-y-1.5">
              <div
                data-testid="history-weekly-recharts-wrapper"
                className="h-44 w-full min-w-0"
                role="img"
                aria-label={
                  en
                    ? 'Weekly chart of minutes slept and nap quality in history panel'
                    : 'Gráfico semanal de minutos dormidos y calidad de siesta en historial'
                }
              >
                <ResponsiveContainer width="100%" height={176}>
                  <ComposedChart
                    data={summary.buckets}
                    margin={{ top: 8, right: 2, left: 2, bottom: 0 }}
                  >
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 4" vertical={false} />
                    <XAxis
                      dataKey={en ? 'shortLabelEn' : 'shortLabelEs'}
                      tick={{ fontSize: 10, fill: axisTickColor }}
                      tickLine={false}
                      axisLine={{ stroke: gridStroke }}
                      minTickGap={14}
                    />
                    <YAxis
                      yAxisId="duration"
                      unit="m"
                      tick={{ fontSize: 10, fill: axisTickColor }}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                      domain={[0, 'auto']}
                    />
                    <YAxis
                      yAxisId="quality"
                      orientation="right"
                      domain={[0, 5]}
                      ticks={[1, 3, 5]}
                      tickFormatter={(v) => `${v}★`}
                      tick={{ fontSize: 10, fill: qualityStroke }}
                      tickLine={false}
                      axisLine={false}
                      width={30}
                    />
                    <Tooltip
                      cursor={{
                        fill:
                          resolvedTheme === 'dark'
                            ? 'rgba(255,255,255,0.04)'
                            : 'rgba(92,107,78,0.06)',
                      }}
                      content={({ active, payload }) => (
                        <HistoryWeeklyTooltip
                          active={active}
                          payload={payload as ReadonlyArray<{ payload?: WeeklyNapBucket }>}
                          en={en}
                        />
                      )}
                    />
                    <Bar
                      yAxisId="duration"
                      dataKey={dataKey}
                      fill={barFill}
                      fillOpacity={0.85}
                      radius={[5, 5, 0, 0]}
                      maxBarSize={28}
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="quality"
                      type="monotone"
                      dataKey="avgQuality"
                      stroke={qualityStroke}
                      strokeWidth={2.2}
                      dot={{ r: 3.5, fill: qualityStroke, stroke: 'var(--nap-card)', strokeWidth: 1.5 }}
                      activeDot={{ r: 5, fill: barFill, stroke: 'var(--nap-card)', strokeWidth: 1.5 }}
                      connectNulls
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 font-ui text-[10px] text-[var(--nap-mute)]">
                <span className="inline-flex items-center gap-1">
                  <span
                    className="inline-block h-2 w-2 rounded-sm"
                    style={{ backgroundColor: barFill }}
                  />
                  <span>
                    {metric === 'total'
                      ? en
                        ? 'Minutes / week'
                        : 'Minutos / semana'
                      : en
                        ? 'Avg min / nap'
                        : 'Prom. min / siesta'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span
                    className="inline-block h-0.5 w-3.5 rounded-full"
                    style={{ backgroundColor: qualityStroke }}
                  />
                  <span>{en ? 'Quality (1–5★)' : 'Calidad (1–5★)'}</span>
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
