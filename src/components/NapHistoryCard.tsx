import { Download, FileSpreadsheet, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  NAP_MOOD_OPTIONS,
  calculateHistorySummary,
  exportHistoryToCsv,
  formatNapDate,
  getNapMoodLabel,
  getRecentHistory,
  type AppLanguage,
  type NapMoodId,
  type NapRecord,
} from '../utils/napLogic';
import { HistoryWeeklyAnalyticsChart } from './HistoryWeeklyAnalyticsChart';

interface NapHistoryCardProps {
  history: NapRecord[];
  lang: AppLanguage;
  resolvedTheme?: 'light' | 'dark';
  onDelete: (id: number) => void;
  onClearAll: () => void;
}

export function NapHistoryCard({
  history,
  lang,
  resolvedTheme = 'light',
  onDelete,
  onClearAll,
}: NapHistoryCardProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [moodFilter, setMoodFilter] = useState<'all' | NapMoodId>('all');
  const en = lang === 'en';

  const hasMoodTags = useMemo(
    () => history.some((item) => Boolean((item.mood && item.mood !== 'none') || item.moodTag)),
    [history],
  );

  const filteredHistory = useMemo(
    () =>
      moodFilter === 'all'
        ? history
        : history.filter((item) => item.mood === moodFilter),
    [history, moodFilter],
  );

  const recent = getRecentHistory(filteredHistory);
  const summary = calculateHistorySummary(filteredHistory);

  const triggerDownload = (content: string, mime: string, filename: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    triggerDownload(
      JSON.stringify(history, null, 2),
      'application/json;charset=utf-8',
      'google-nap-history.json',
    );
  };

  const handleExportCsv = () => {
    triggerDownload(
      exportHistoryToCsv(history),
      'text/csv;charset=utf-8',
      'google-nap-history.csv',
    );
  };

  return (
    <section
      aria-labelledby="history-heading"
      className="rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-5 sm:p-6 shadow-sm backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="history-heading"
          className="font-ui text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]"
        >
          {en ? 'My Naps' : 'Mis siestas'}
        </h2>

        {history.length > 0 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleExportCsv}
              aria-label={en ? 'Export history as CSV' : 'Exportar historial en CSV'}
              className="font-ui inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs text-[var(--nap-mute)] transition hover:text-[var(--nap-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              aria-label={en ? 'Export history as JSON' : 'Exportar historial en JSON'}
              className="font-ui inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs text-[var(--nap-mute)] transition hover:text-[var(--nap-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>JSON</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="font-ui min-h-[36px] rounded-lg px-2.5 text-xs text-[var(--nap-mute)] transition hover:text-[var(--nap-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
              >
                {en ? 'Clear' : 'Limpiar'}
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="font-ui min-h-[32px] rounded-full bg-[#b6564c] px-2.5 text-xs font-medium text-white"
                >
                  {en ? 'Confirm' : 'Confirmar'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="font-ui min-h-[32px] rounded-full border border-[var(--nap-line)] px-2 text-xs text-[var(--nap-mute)]"
                >
                  {en ? 'No' : 'No'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {hasMoodTags && (
        <div
          className="mt-2.5 flex flex-wrap gap-1.5"
          role="group"
          aria-label={en ? 'Filter naps by mood' : 'Filtrar siestas por estado'}
        >
          <button
            type="button"
            aria-pressed={moodFilter === 'all'}
            onClick={() => setMoodFilter('all')}
            className={`font-ui min-h-[30px] rounded-lg border px-2.5 text-[11px] transition ${
              moodFilter === 'all'
                ? 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                : 'border-[var(--nap-line)] text-[var(--nap-mute)] hover:border-[var(--nap-acc)]'
            }`}
          >
            {en ? 'All' : 'Todas'}
          </button>
          {NAP_MOOD_OPTIONS.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={moodFilter === m.value}
              onClick={() => setMoodFilter(m.value)}
              className={`font-ui min-h-[30px] rounded-lg border px-2.5 text-[11px] transition ${
                moodFilter === m.value
                  ? 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                  : 'border-[var(--nap-line)] text-[var(--nap-mute)] hover:border-[var(--nap-acc)]'
              }`}
            >
              {m.emoji} {en ? m.en : m.es}
            </button>
          ))}
        </div>
      )}

      {summary.count > 0 && (
        <p className="font-ui mt-2 text-xs text-[var(--nap-mute)] tabular-nums">
          {summary.count}{' '}
          {en ? (summary.count === 1 ? 'nap' : 'naps') : summary.count === 1 ? 'siesta' : 'siestas'} ·{' '}
          {summary.totalMinutes} {en ? 'min total' : 'min totales'}
          {summary.averageRating !== null ? ` · ${summary.averageRating} ⭐` : ''}
        </p>
      )}

      <HistoryWeeklyAnalyticsChart
        history={history}
        lang={lang}
        resolvedTheme={resolvedTheme}
      />

      {recent.length === 0 ? (
        <p className="mt-4 py-3 text-sm text-[var(--nap-mute)]">
          {history.length === 0
            ? en
              ? 'No naps recorded yet'
              : 'Todavía no hay siestas'
            : en
              ? 'No naps match this mood tag'
              : 'No hay siestas con este estado'}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--nap-line)]">
          {recent.map((item) => {
            const dateText = formatNapDate(item.s, lang);
            const starsText = item.q > 0 ? ` · ${'⭐'.repeat(item.q)}` : '';
            const moodText =
              item.mood && item.mood !== 'none' ? getNapMoodLabel(item.mood, lang) : '';
            const subParts = [
              moodText,
              item.moodTag,
              item.note?.trim(),
              item.loc || (en ? 'No location' : 'Sin ubicación'),
            ].filter(Boolean);
            return (
              <li
                key={item.s}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0">
                  <div className="text-sm text-[var(--nap-ink)]">
                    {dateText} · {item.min} min{starsText}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-[var(--nap-mute)]">
                    {subParts.join(' · ')}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDelete(item.s)}
                  aria-label={
                    en
                      ? `Delete nap from ${dateText} (${item.min} min)`
                      : `Borrar siesta del ${dateText} (${item.min} min)`
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[var(--nap-mute)] transition hover:bg-black/5 hover:text-[var(--nap-ink)] dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
