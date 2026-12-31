import { CalendarDays, Compass, RotateCcw, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildNapDurationTrend,
  type AppLanguage,
  type NapBehaviorFilter,
  type NapDayCharacteristicFilter,
  type NapDurationTrendPoint,
  type NapRecord,
  type NapSessionWindowFilter,
} from '../utils/napLogic';

interface NapDurationTrendChartProps {
  history: NapRecord[];
  lang: AppLanguage;
  resolvedTheme?: 'light' | 'dark';
}

const SESSION_WINDOWS: ReadonlyArray<{
  value: NapSessionWindowFilter;
  es: string;
  en: string;
}> = [
  { value: 5, es: 'Últ. 5', en: 'Last 5' },
  { value: 10, es: 'Últ. 10', en: 'Last 10' },
  { value: 20, es: 'Últ. 20', en: 'Last 20' },
  { value: 'all', es: 'Todas', en: 'All' },
];

const SEL_BTN =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL_BTN =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: NapDurationTrendPoint }>;
  en: boolean;
}

function DurationTooltip({ active, payload, en }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div
      data-testid="duration-chart-tooltip"
      className="rounded-xl border border-[var(--nap-line)] bg-[#fffaf2] px-3 py-2 text-xs shadow-lg dark:bg-[#2a2824]"
    >
      <p className="font-ui font-semibold text-[var(--nap-ink)]">
        {en ? pt.fullDateLabelEn : pt.fullDateLabelEs}
      </p>
      <div className="mt-1 flex items-baseline gap-3 tabular-nums">
        <span className="font-semibold text-[#5c6b4e] dark:text-[#9fb08e]">
          {pt.durationMin} min
        </span>
        <span className="font-ui text-[11px] text-[var(--nap-mute)]">
          {en ? `3-nap avg: ${pt.rollingAvgMin} min` : `Media 3 ses.: ${pt.rollingAvgMin} min`}
        </span>
      </div>
      <p className="font-ui mt-1 text-[11px] text-[var(--nap-mute)]">
        {en ? pt.ambientLabelEn : pt.ambientLabelEs}
        {pt.mood !== 'none' ? ` · ${en ? pt.moodLabelEn : pt.moodLabelEs}` : ''}
        {` · ${en ? pt.shieldLabelEn : pt.shieldLabelEs}`}
        {pt.quality > 0 ? ` · ${pt.quality}★` : ''}
      </p>
    </div>
  );
}

export function NapDurationTrendChart({
  history,
  lang,
  resolvedTheme = 'light',
}: NapDurationTrendChartProps) {
  const en = lang === 'en';
  const [sessionWindow, setSessionWindow] = useState<NapSessionWindowFilter>(10);
  const [dayFilter, setDayFilter] = useState<NapDayCharacteristicFilter>('all');
  const [behaviorFilter, setBehaviorFilter] = useState<NapBehaviorFilter>('all');

  const summary = useMemo(
    () =>
      buildNapDurationTrend(history, {
        sessionWindow,
        dayFilter,
        behaviorFilter,
      }),
    [behaviorFilter, dayFilter, history, sessionWindow],
  );

  const hasActiveFilter = dayFilter !== 'all' || behaviorFilter !== 'all' || sessionWindow !== 10;

  const lineStroke = resolvedTheme === 'dark' ? '#9fb08e' : '#5c6b4e';
  const rollingStroke = '#c9a45c';
  const gridStroke = resolvedTheme === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(29,28,25,0.09)';
  const axisTickColor = resolvedTheme === 'dark' ? '#a6a199' : '#6c685f';

  const handleResetFilters = () => {
    setSessionWindow(10);
    setDayFilter('all');
    setBehaviorFilter('all');
  };

  return (
    <section
      data-testid="nap-duration-trend-section"
      className="space-y-3 border-t border-[var(--nap-line)] pt-4"
      aria-labelledby="nap-duration-trend-heading"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp
            className="h-4 w-4 text-[#5c6b4e] dark:text-[#9fb08e]"
            aria-hidden="true"
          />
          <h3
            id="nap-duration-trend-heading"
            className="font-ui text-xs font-semibold uppercase tracking-[0.08em] text-[var(--nap-ink)]"
          >
            {en
              ? 'Nap Duration Trend by Day & Behavior'
              : 'Tendencia de Duración por Día y Comportamiento'}
          </h3>
        </div>
        <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
          {summary.points.length}/{summary.matchingFilteredCount}{' '}
          {en ? 'sessions shown' : 'sesiones visibles'}
        </span>
      </div>

      {/* Interactive Filters Bar: Session Window + Day Characteristic + Behavior */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        {/* Session Count Window */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={en ? 'Session window' : 'Ventana de sesiones'}
        >
          {SESSION_WINDOWS.map((win) => {
            const active = sessionWindow === win.value;
            return (
              <button
                key={String(win.value)}
                type="button"
                data-testid={`duration-window-${String(win.value)}`}
                aria-pressed={active}
                onClick={() => setSessionWindow(win.value)}
                className={`font-ui min-h-[34px] shrink-0 whitespace-nowrap rounded-xl border px-2.5 text-xs transition ${
                  active ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {en ? win.en : win.es}
              </button>
            );
          })}
        </div>

        {/* Selectors for Day Characteristic & Behavior */}
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <label className="font-ui flex flex-col gap-1 text-[11px] text-[var(--nap-mute)]">
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3 text-[#c9a45c]" aria-hidden="true" />
              <span>{en ? 'Select days' : 'Seleccionar días'}</span>
            </span>
            <select
              data-testid="duration-day-filter"
              aria-label={en ? 'Filter sessions by day characteristic' : 'Filtrar sesiones por tipo de día'}
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value as NapDayCharacteristicFilter)}
              className="font-ui min-h-[36px] rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-2.5 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            >
              {summary.dayOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {en ? opt.labelEn : opt.labelEs} ({opt.count})
                </option>
              ))}
            </select>
          </label>

          <label className="font-ui flex flex-col gap-1 text-[11px] text-[var(--nap-mute)]">
            <span className="flex items-center gap-1">
              <Compass className="h-3 w-3 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
              <span>{en ? 'Select behavior' : 'Comportamiento'}</span>
            </span>
            <select
              data-testid="duration-behavior-filter"
              aria-label={en ? 'Filter sessions by behavior' : 'Filtrar sesiones por comportamiento'}
              value={behaviorFilter}
              onChange={(e) => setBehaviorFilter(e.target.value as NapBehaviorFilter)}
              className="font-ui min-h-[36px] rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-2.5 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            >
              {summary.behaviorOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {en ? opt.labelEn : opt.labelEs} ({opt.count})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* KPI Metrics Strip */}
      {summary.points.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Avg Duration' : 'Duración media'}
            </span>
            <p
              data-testid="duration-trend-avg"
              className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--nap-ink)]"
            >
              {summary.avgDurationMin} min
            </p>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Latest Session' : 'Última siesta'}
            </span>
            <p
              data-testid="duration-trend-latest"
              className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--nap-ink)]"
            >
              {summary.latestDurationMin !== null ? `${summary.latestDurationMin} min` : '—'}
            </p>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Min – Max Range' : 'Rango mín – máx'}
            </span>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--nap-ink)]">
              {summary.shortestDurationMin}–{summary.longestDurationMin} m
            </p>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Trend Shift' : 'Cambio de tendencia'}
            </span>
            <p
              className={`mt-0.5 text-lg font-semibold tabular-nums ${
                summary.trendDeltaMin > 0
                  ? 'text-[#5c6b4e] dark:text-[#9fb08e]'
                  : summary.trendDeltaMin < 0
                    ? 'text-[#9e7426] dark:text-[#d8b16a]'
                    : 'text-[var(--nap-ink)]'
              }`}
            >
              {summary.trendDeltaMin > 0
                ? `+${summary.trendDeltaMin} min`
                : `${summary.trendDeltaMin} min`}
            </p>
          </div>
        </div>
      )}

      {/* Populated Recharts LineChart OR Empty / Filtered-Empty State */}
      {summary.points.length === 0 ? (
        <div
          data-testid="duration-trend-empty"
          className="border-t border-dashed border-[var(--nap-line)] py-5 text-center"
        >
          <p className="text-sm font-medium text-[var(--nap-ink)]">
            {en ? summary.dayCharacteristicTitleEn : summary.dayCharacteristicTitleEs}
          </p>
          <p className="font-ui mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--nap-mute)]">
            {en ? summary.mentorNoteEn : summary.mentorNoteEs}
          </p>
          {summary.totalHistoryCount > 0 && hasActiveFilter && (
            <button
              type="button"
              data-testid="duration-reset-filters"
              onClick={handleResetFilters}
              className="font-ui mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{en ? 'Reset filters' : 'Restablecer filtros'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div
            data-testid="duration-recharts-wrapper"
            className="h-56 w-full min-w-0"
            role="img"
            aria-label={
              en
                ? 'Line chart showing nap duration trend across filtered sessions'
                : 'Gráfico de líneas con la tendencia de duración de siestas filtradas'
            }
          >
            <ResponsiveContainer width="100%" height={224}>
              <LineChart
                data={summary.points}
                margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
              >
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey={en ? 'shortLabelEn' : 'shortLabelEs'}
                  tick={{ fontSize: 11, fill: axisTickColor }}
                  tickLine={false}
                  axisLine={{ stroke: gridStroke }}
                  minTickGap={16}
                />
                <YAxis
                  unit="m"
                  tick={{ fontSize: 11, fill: axisTickColor }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  domain={[0, 'auto']}
                />
                <Tooltip
                  content={({ active, payload }) => (
                    <DurationTooltip
                      active={active}
                      payload={payload as ReadonlyArray<{ payload?: NapDurationTrendPoint }>}
                      en={en}
                    />
                  )}
                />
                <ReferenceLine
                  y={summary.avgDurationMin}
                  stroke={rollingStroke}
                  strokeDasharray="4 4"
                  strokeOpacity={0.7}
                />
                <Line
                  type="monotone"
                  dataKey="durationMin"
                  name={en ? 'Duration (min)' : 'Duración (min)'}
                  stroke={lineStroke}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: lineStroke, stroke: 'var(--nap-card)', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: rollingStroke, stroke: 'var(--nap-card)', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="rollingAvgMin"
                  name={en ? '3-nap rolling avg' : 'Media móvil (3)'}
                  stroke={rollingStroke}
                  strokeWidth={1.75}
                  strokeDasharray="4 3"
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Minimal Legend + Day-Characteristic Mentor Guidance */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-ui text-[var(--nap-mute)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-0.5 w-4 rounded-full"
                  style={{ backgroundColor: lineStroke }}
                />
                <span>{en ? 'Session duration (min)' : 'Duración sesión (min)'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-0.5 w-4 border-t-2 border-dashed"
                  style={{ borderColor: rollingStroke }}
                />
                <span>{en ? '3-nap trend · dashed avg' : 'Tendencia (3) · promedio'}</span>
              </span>
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                data-testid="duration-reset-filters-inline"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--nap-ink)] underline-offset-2 hover:underline"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>{en ? 'Reset filters' : 'Limpiar filtros'}</span>
              </button>
            )}
          </div>

          <div
            data-testid="duration-mentor-note"
            className="border-t border-[var(--nap-line)] pt-2.5 text-xs leading-relaxed text-[var(--nap-mute)]"
          >
            <span className="font-ui font-semibold text-[var(--nap-ink)]">
              {en ? 'Day Characteristic Guide:' : 'Lectura del día:'}
            </span>{' '}
            <span>{en ? summary.mentorNoteEn : summary.mentorNoteEs}</span>
          </div>
        </div>
      )}
    </section>
  );
}
