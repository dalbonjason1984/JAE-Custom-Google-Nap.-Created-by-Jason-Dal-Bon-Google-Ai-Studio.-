import type { NapRecord } from './napLogic';

export type WeeklyRangeWeeks = 4 | 8 | 12;
export type WeeklyDurationMetric = 'total' | 'average';

export interface WeeklyNapBucket {
  weekKey: string;
  weekStartMs: number;
  weekEndMs: number;
  shortLabelEs: string;
  shortLabelEn: string;
  rangeLabelEs: string;
  rangeLabelEn: string;
  napCount: number;
  ratedCount: number;
  totalMinutes: number;
  avgMinutes: number;
  avgQuality: number | null;
}

export interface WeeklyNapTrendsSummary {
  buckets: WeeklyNapBucket[];
  rangeWeeks: WeeklyRangeWeeks;
  totalHistoryCount: number;
  napsInRange: number;
  totalMinutesInRange: number;
  activeWeeksCount: number;
  avgWeeklyMinutes: number;
  avgNapMinutesInRange: number;
  avgQualityInRange: number | null;
  bestWeek: WeeklyNapBucket | null;
  durationDeltaPercent: number | null;
  outsideRangeCount: number;
}

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns local midnight (00:00:00.000) of the Monday belonging to the week of `timestampMs`.
 */
export function getLocalWeekStartMs(timestampMs: number): number {
  const d = new Date(timestampMs);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return d.getTime();
}

export function formatWeekKey(weekStartMs: number): string {
  const d = new Date(weekStartMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDayMonth(ms: number, lang: 'es' | 'en'): string {
  const d = new Date(ms);
  const day = d.getDate();
  const month = lang === 'en' ? MONTHS_EN[d.getMonth()] : MONTHS_ES[d.getMonth()];
  return lang === 'en' ? `${month} ${day}` : `${day} ${month}`;
}

/**
 * Aggregates nap records into consecutive Monday–Sunday weekly buckets covering `rangeWeeks`
 * ending with the week containing `nowMs`.
 */
export function buildWeeklyNapTrends(
  history: NapRecord[],
  rangeWeeks: WeeklyRangeWeeks = 8,
  nowMs: number = Date.now(),
): WeeklyNapTrendsSummary {
  const validRecords = history.filter(
    (rec) => Number.isFinite(rec.s) && rec.s > 0 && Number.isFinite(rec.min) && rec.min > 0,
  );

  const currentWeekStartMs = getLocalWeekStartMs(nowMs);
  const bucketMap = new Map<string, { records: NapRecord[]; startMs: number }>();
  const buckets: WeeklyNapBucket[] = [];

  for (let i = rangeWeeks - 1; i >= 0; i--) {
    const startDate = new Date(currentWeekStartMs);
    startDate.setDate(startDate.getDate() - i * 7);
    const startMs = startDate.getTime();
    const key = formatWeekKey(startMs);
    bucketMap.set(key, { records: [], startMs });
  }

  let napsInRange = 0;
  let outsideRangeCount = 0;

  for (const rec of validRecords) {
    const weekStart = getLocalWeekStartMs(rec.s);
    const key = formatWeekKey(weekStart);
    const slot = bucketMap.get(key);
    if (slot) {
      slot.records.push(rec);
      napsInRange += 1;
    } else {
      outsideRangeCount += 1;
    }
  }

  let totalMinutesInRange = 0;
  let ratedSumInRange = 0;
  let ratedCountInRange = 0;
  let activeWeeksCount = 0;
  let bestWeek: WeeklyNapBucket | null = null;

  for (const [weekKey, slot] of bucketMap.entries()) {
    const endDate = new Date(slot.startMs);
    endDate.setDate(endDate.getDate() + 6);
    const weekEndMs = endDate.getTime() + DAY_MS - 1;

    const napCount = slot.records.length;
    const totalMinutes = slot.records.reduce((acc, r) => acc + r.min, 0);
    const rated = slot.records.filter((r) => Number.isFinite(r.q) && r.q > 0);
    const ratedCount = rated.length;
    const qualitySum = rated.reduce((acc, r) => acc + Math.min(5, Math.max(1, r.q)), 0);

    const avgMinutes = napCount > 0 ? Math.round(totalMinutes / napCount) : 0;
    const avgQuality =
      ratedCount > 0 ? Number((qualitySum / ratedCount).toFixed(1)) : null;

    if (napCount > 0) {
      activeWeeksCount += 1;
      totalMinutesInRange += totalMinutes;
    }
    ratedSumInRange += qualitySum;
    ratedCountInRange += ratedCount;

    const bucket: WeeklyNapBucket = {
      weekKey,
      weekStartMs: slot.startMs,
      weekEndMs,
      shortLabelEs: formatDayMonth(slot.startMs, 'es'),
      shortLabelEn: formatDayMonth(slot.startMs, 'en'),
      rangeLabelEs: `${formatDayMonth(slot.startMs, 'es')} – ${formatDayMonth(weekEndMs, 'es')}`,
      rangeLabelEn: `${formatDayMonth(slot.startMs, 'en')} – ${formatDayMonth(weekEndMs, 'en')}`,
      napCount,
      ratedCount,
      totalMinutes,
      avgMinutes,
      avgQuality,
    };

    buckets.push(bucket);

    if (napCount > 0) {
      if (
        !bestWeek ||
        (bucket.avgQuality ?? 0) > (bestWeek.avgQuality ?? 0) ||
        ((bucket.avgQuality ?? 0) === (bestWeek.avgQuality ?? 0) &&
          bucket.totalMinutes > bestWeek.totalMinutes)
      ) {
        bestWeek = bucket;
      }
    }
  }

  const avgWeeklyMinutes =
    activeWeeksCount > 0 ? Math.round(totalMinutesInRange / activeWeeksCount) : 0;
  const avgNapMinutesInRange =
    napsInRange > 0 ? Math.round(totalMinutesInRange / napsInRange) : 0;
  const avgQualityInRange =
    ratedCountInRange > 0 ? Number((ratedSumInRange / ratedCountInRange).toFixed(1)) : null;

  // Compare second half vs first half of the selected window for a clear trend shift signal
  let durationDeltaPercent: number | null = null;
  const half = Math.floor(buckets.length / 2);
  if (half >= 1 && napsInRange >= 2) {
    const firstHalf = buckets.slice(0, half).reduce((sum, b) => sum + b.totalMinutes, 0);
    const secondHalf = buckets.slice(half).reduce((sum, b) => sum + b.totalMinutes, 0);
    if (firstHalf > 0) {
      durationDeltaPercent = Math.round(((secondHalf - firstHalf) / firstHalf) * 100);
    }
  }

  return {
    buckets,
    rangeWeeks,
    totalHistoryCount: validRecords.length,
    napsInRange,
    totalMinutesInRange,
    activeWeeksCount,
    avgWeeklyMinutes,
    avgNapMinutesInRange,
    avgQualityInRange,
    bestWeek,
    durationDeltaPercent,
    outsideRangeCount,
  };
}
