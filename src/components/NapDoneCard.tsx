import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  FolderOpen,
  HardDrive,
  Shield,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildNapSessionExportFiles,
  evaluateDeviceTelemetryFindings,
  formatShareMessage,
  getAmbientLabel,
  getMusicLabel,
  getNapMoodLabel,
  getWakeLabel,
  normalizeNapSessionAudit,
  pad2,
  type AppLanguage,
  type ExtendedNapSessionSnapshot,
  type NapRecord,
  type NapSessionAuditReport,
  type SmartNapAnalysis,
} from '../utils/napLogic';
import { PostNapImpactModule } from './PostNapImpactModule';

interface NapDoneCardProps {
  record: NapRecord;
  sessionSnapshot: ExtendedNapSessionSnapshot | null;
  smartAnalysis: SmartNapAnalysis | null;
  lang: AppLanguage;
  ownerName?: string;
  onRate: (rating: number) => void;
  onUpdateNote: (note: string) => void;
  onSaveAuditReport: (report: NapSessionAuditReport) => void;
  onNewNap: () => void;
}

type ExportFormat = 'json' | 'md' | 'html';

interface SavePickerWindow extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }) => Promise<{
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

export function NapDoneCard({
  record,
  sessionSnapshot,
  smartAnalysis,
  lang,
  ownerName,
  onRate,
  onUpdateNote,
  onSaveAuditReport,
  onNewNap,
}: NapDoneCardProps) {
  const en = lang === 'en';
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [savePanelOpen, setSavePanelOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('json');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  useEffect(() => {
    setShareState('idle');
    setSaveFeedback(null);
    setAuditError(null);
  }, [record.s]);

  const effectiveSnapshot: ExtendedNapSessionSnapshot = useMemo(() => {
    if (sessionSnapshot) {
      return {
        ...sessionSnapshot,
        record,
      };
    }
    return {
      record,
      startedAt: record.s,
      endedAt: record.s + record.min * 60_000,
      plannedMin: record.min,
      latencyMin: 0,
      noiseShield: 'balanced',
      mitigatedSpikes: 0,
      syncedDevices: [],
      events: [],
      auditReport: null,
    };
  }, [record, sessionSnapshot]);

  const baselineAnomalies = useMemo(
    () => evaluateDeviceTelemetryFindings(effectiveSnapshot.syncedDevices, lang),
    [effectiveSnapshot.syncedDevices, lang],
  );

  const displayedAudit = effectiveSnapshot.auditReport;
  const anomaliesToDisplay =
    displayedAudit && displayedAudit.deviceAnomalies.length > 0
      ? displayedAudit.deviceAnomalies
      : baselineAnomalies;

  const startDt = new Date(effectiveSnapshot.startedAt);
  const endDt = new Date(effectiveSnapshot.endedAt);
  const windowLabel = `${pad2(startDt.getHours())}:${pad2(startDt.getMinutes())} – ${pad2(endDt.getHours())}:${pad2(endDt.getMinutes())}`;

  const exportFiles = useMemo(
    () =>
      buildNapSessionExportFiles({
        snapshot: effectiveSnapshot,
        smartAnalysis,
        lang,
        ownerName,
      }),
    [effectiveSnapshot, smartAnalysis, lang, ownerName],
  );

  const selectedPayload = useMemo(() => {
    if (exportFormat === 'md') {
      return {
        fileName: `${exportFiles.baseFileName}.md`,
        mime: 'text/markdown;charset=utf-8',
        content: exportFiles.markdownContent,
        ext: '.md',
      };
    }
    if (exportFormat === 'html') {
      return {
        fileName: `${exportFiles.baseFileName}.html`,
        mime: 'text/html;charset=utf-8',
        content: exportFiles.htmlContent,
        ext: '.html',
      };
    }
    return {
      fileName: `${exportFiles.baseFileName}.json`,
      mime: 'application/json;charset=utf-8',
      content: exportFiles.jsonContent,
      ext: '.json',
    };
  }, [exportFiles, exportFormat]);

  const shareText = formatShareMessage(record, lang);

  const handleShare = async () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ text: shareText });
        return;
      }
    } catch {
      // Fallback to clipboard below
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        setShareState('copied');
        return;
      }
    } catch {
      // Fallback to displaying selectable text below
    }

    setShareState('manual');
  };

  const triggerBlobDownload = (fileName: string, mime: string, content: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveDesktopOrDriveFolder = async () => {
    setSaveFeedback(null);
    const pickerWin = window as SavePickerWindow;
    if (typeof pickerWin.showSaveFilePicker === 'function') {
      try {
        const handle = await pickerWin.showSaveFilePicker({
          suggestedName: selectedPayload.fileName,
          types: [
            {
              description: 'Google Nap Session File',
              accept: { [selectedPayload.mime.split(';')[0]]: [selectedPayload.ext] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(selectedPayload.content);
        await writable.close();
        setSaveFeedback(
          en
            ? `Saved "${selectedPayload.fileName}" directly to your chosen Desktop/Cloud folder.`
            : `Guardado «${selectedPayload.fileName}» en la carpeta de Desktop o Drive elegida.`,
        );
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setSaveFeedback(en ? 'Save canceled.' : 'Guardado cancelado.');
          return;
        }
      }
    }

    triggerBlobDownload(selectedPayload.fileName, selectedPayload.mime, selectedPayload.content);
    setSaveFeedback(
      en
        ? `Downloaded "${selectedPayload.fileName}" (ready to move to Desktop, Drive, or Cloud).`
        : `Descargado «${selectedPayload.fileName}» (listo para Desktop, Google Drive o Cloud).`,
    );
  };

  const handleDirectDownload = () => {
    triggerBlobDownload(selectedPayload.fileName, selectedPayload.mime, selectedPayload.content);
    setSaveFeedback(
      en
        ? `Downloaded "${selectedPayload.fileName}".`
        : `Archivo «${selectedPayload.fileName}» descargado.`,
    );
  };

  const handleCloudOrDriveShare = async () => {
    setSaveFeedback(null);
    const file = new File([selectedPayload.content], selectedPayload.fileName, {
      type: selectedPayload.mime.split(';')[0],
    });
    const navAny = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };

    if (typeof navAny.share === 'function' && navAny.canShare?.({ files: [file] })) {
      try {
        await navAny.share({
          title: 'Google Nap Session Report',
          text: shareText,
          files: [file],
        });
        setSaveFeedback(
          en
            ? 'Sent session file to your Drive / Cloud share target.'
            : 'Archivo de sesión enviado al destino Drive / Cloud seleccionado.',
        );
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(selectedPayload.content);
      }
    } catch {
      // Ignore clipboard failure
    }
    triggerBlobDownload(selectedPayload.fileName, selectedPayload.mime, selectedPayload.content);
    setSaveFeedback(
      en
        ? `Web Share file handoff is unavailable in this browser; downloaded "${selectedPayload.fileName}" and copied data for Cloud/Drive upload.`
        : `El envío directo a apps Drive/Cloud no está disponible en este navegador; se descargó «${selectedPayload.fileName}» y se copió el paquete.`,
    );
  };

  const handleCopyBundle = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(selectedPayload.content);
        setSaveFeedback(
          en
            ? `Copied ${exportFormat.toUpperCase()} session & care report to clipboard.`
            : `Informe ${exportFormat.toUpperCase()} copiado al portapapeles.`,
        );
        return;
      }
    } catch {
      // Ignore
    }
    setSaveFeedback(
      en
        ? 'Clipboard unavailable; use Download File instead.'
        : 'Portapapeles no disponible; usa Descargar archivo.',
    );
  };

  const handleRunAiCareAudit = async () => {
    setIsAuditing(true);
    setAuditError(null);
    try {
      const response = await fetch('/api/nap-session/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sleptMinutes: effectiveSnapshot.record.min,
          plannedMinutes: effectiveSnapshot.plannedMin,
          latencyMinutes: effectiveSnapshot.latencyMin,
          mitigatedSpikes: effectiveSnapshot.mitigatedSpikes,
          noiseShield: effectiveSnapshot.noiseShield,
          ambient: effectiveSnapshot.record.amb || 'none',
          music: effectiveSnapshot.record.mus || 'none',
          wakeSound: effectiveSnapshot.record.wake || 'soft',
          qualityStars: effectiveSnapshot.record.q,
          location: effectiveSnapshot.record.loc,
          note: effectiveSnapshot.record.note || '',
          lang,
          devices: effectiveSnapshot.syncedDevices,
          events: effectiveSnapshot.events,
        }),
      });

      const payload = (await response.json()) as Record<string, unknown>;
      if (!response.ok) {
        setAuditError(
          typeof payload.error === 'string'
            ? payload.error
            : en
              ? 'Could not complete AI care audit.'
              : 'No se pudo completar la auditoría IA.',
        );
        return;
      }

      const normalized = normalizeNapSessionAudit(payload);
      if (!normalized) {
        setAuditError(en ? 'Unexpected AI audit format.' : 'Formato de auditoría inesperado.');
        return;
      }
      onSaveAuditReport(normalized);
    } catch {
      setAuditError(
        en
          ? 'Network error contacting the JAE Custom Care Auditor.'
          : 'Error de red al conectar con el Auditor de Cuidado JAE Custom.',
      );
    } finally {
      setIsAuditing(false);
    }
  };

  const totalSpanMs = Math.max(60_000, effectiveSnapshot.endedAt - effectiveSnapshot.startedAt);
  const syncedCount = effectiveSnapshot.syncedDevices.filter((d) => d.status !== 'standby').length;
  const highRisks = anomaliesToDisplay.filter((a) => a.severity === 'high').length;

  return (
    <section
      aria-labelledby="done-nap-heading"
      className="rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-5 sm:p-6 shadow-sm backdrop-blur-md"
    >
      {/* Top Finished Summary + Rating */}
      <div className="text-center">
        <h2 id="done-nap-heading" className="text-xl sm:text-2xl font-normal text-[var(--nap-ink)]">
          {en ? `You slept ${record.min} min` : `Dormiste ${record.min} min`}
          {record.loc ? ` · 📍 ${record.loc}` : ''}
        </h2>
        <p className="font-ui mt-1 text-xs tabular-nums text-[var(--nap-mute)]">
          {windowLabel} · {getAmbientLabel(record.amb || 'none', lang)} ·{' '}
          {getMusicLabel(record.mus || 'none', lang)} · {getWakeLabel(record.wake || 'soft', lang)}
          {record.mood && record.mood !== 'none'
            ? ` · ${getNapMoodLabel(record.mood, lang)}`
            : ''}
          {record.moodTag ? ` · ${record.moodTag}` : ''}
        </p>

        <p className="font-ui mt-4 text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
          {en ? 'How was your rest?' : '¿Cómo dormiste?'}
        </p>

        <div
          className="mt-2 flex justify-center gap-2"
          role="group"
          aria-label={en ? 'Rest quality rating' : 'Calificación de descanso'}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= record.q;
            return (
              <button
                key={star}
                type="button"
                aria-label={
                  en
                    ? `Rate ${star} ${star === 1 ? 'star' : 'stars'}`
                    : `Calificar con ${star} ${star === 1 ? 'estrella' : 'estrellas'}`
                }
                aria-pressed={active}
                onClick={() => onRate(star)}
                className={`min-h-[44px] min-w-[44px] rounded-xl text-3xl transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                  active ? 'opacity-100' : 'opacity-35 hover:opacity-70'
                }`}
              >
                ⭐
              </button>
            );
          })}
        </div>

        <div className="mt-4 text-left">
          <label htmlFor="nap-done-note" className="sr-only">
            {en ? 'Optional note' : 'Nota opcional'}
          </label>
          <input
            id="nap-done-note"
            type="text"
            maxLength={120}
            value={record.note ?? ''}
            onChange={(e) => onUpdateNote(e.target.value)}
            placeholder={
              en
                ? 'Optional note (e.g. Sofa, Nursery Check, Post-workout)...'
                : 'Nota opcional (ej. Sofá, Control cuna, Post-entrenamiento)...'
            }
            className="font-ui min-h-[44px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3.5 text-sm text-[var(--nap-ink)] placeholder:text-[var(--nap-mute)] focus:border-[var(--nap-acc)] focus:outline-none"
          />
        </div>
      </div>

      {/* 01. Complete Nap Session Rendering & Timeline */}
      <div
        data-testid="nap-session-rendering"
        className="mt-6 border-t border-[var(--nap-line)] pt-4 text-left"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-medium text-[var(--nap-ink)]">
            {en
              ? '01. Complete Nap Session Rendering'
              : '01. Rendering Total de la Sesión'}
          </h3>
          <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
            {en ? 'Shield:' : 'Escudo:'} {effectiveSnapshot.noiseShield} ·{' '}
            {effectiveSnapshot.mitigatedSpikes} {en ? 'spikes mitigated' : 'picos mitigados'}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4 font-ui text-xs">
          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="block text-[var(--nap-mute)]">
              {en ? 'Effective / Planned' : 'Real / Planificada'}
            </span>
            <span className="font-semibold tabular-nums text-[var(--nap-ink)]">
              {record.min} / {effectiveSnapshot.plannedMin} min
            </span>
          </div>
          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="block text-[var(--nap-mute)]">
              {en ? 'Synced Monitors' : 'Monitores activos'}
            </span>
            <span className="font-semibold tabular-nums text-[var(--nap-ink)]">
              {syncedCount} / {effectiveSnapshot.syncedDevices.length}
            </span>
          </div>
          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="block text-[var(--nap-mute)]">
              {en ? 'Noise Shield Surges' : 'Picos mitigados'}
            </span>
            <span className="font-semibold tabular-nums text-[var(--nap-ink)]">
              {effectiveSnapshot.mitigatedSpikes}
            </span>
          </div>
          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="block text-[var(--nap-mute)]">
              {en ? 'Care Findings' : 'Hallazgos cuidado'}
            </span>
            <span
              className={`font-semibold tabular-nums ${
                highRisks > 0
                  ? 'text-[#b6564c]'
                  : anomaliesToDisplay.length > 0
                    ? 'text-[#9e7426] dark:text-[#d8b16a]'
                    : 'text-[#5c6b4e] dark:text-[#b9c9a8]'
              }`}
            >
              {anomaliesToDisplay.length} ({highRisks} {en ? 'high' : 'altos'})
            </span>
          </div>
        </div>

        {/* SVG Timeline of Nap Continuity & Events */}
        <div className="mt-3">
          <svg
            viewBox="0 0 420 56"
            className="h-14 w-full"
            role="img"
            aria-label={
              en
                ? 'Timeline of nap acoustic stability and monitoring events'
                : 'Línea de tiempo de estabilidad de la siesta y eventos de monitores'
            }
          >
            <line
              x1="16"
              y1="28"
              x2="404"
              y2="28"
              stroke="var(--nap-line)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              x1="16"
              y1="28"
              x2="404"
              y2="28"
              stroke="var(--nap-acc)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="16" cy="28" r="5" fill="#5c6b4e" />
            <circle cx="404" cy="28" r="5" fill="#c9a45c" />
            {effectiveSnapshot.events.map((ev) => {
              const frac = Math.min(
                1,
                Math.max(0, (ev.timestamp - effectiveSnapshot.startedAt) / totalSpanMs),
              );
              const cx = 16 + frac * 388;
              const color =
                ev.severity === 'critical'
                  ? '#b6564c'
                  : ev.severity === 'warning'
                    ? '#c9a45c'
                    : '#5c6b4e';
              return <circle key={ev.id} cx={cx} cy="28" r="5" fill={color} />;
            })}
            <text x="16" y="48" fontSize="10" fill="var(--nap-mute)">
              {pad2(startDt.getHours())}:{pad2(startDt.getMinutes())}
            </text>
            <text x="210" y="14" textAnchor="middle" fontSize="10" fill="var(--nap-mute)">
              {effectiveSnapshot.events.length > 0
                ? `${effectiveSnapshot.events.length} ${en ? 'telemetry event(s)' : 'evento(s) de sesión'}`
                : en
                  ? 'Continuous Acoustic Cocoon'
                  : 'Cobertura continua de siesta'}
            </text>
            <text x="404" y="48" textAnchor="end" fontSize="10" fill="var(--nap-mute)">
              {pad2(endDt.getHours())}:{pad2(endDt.getMinutes())}
            </text>
          </svg>
        </div>
      </div>

      {/* Post-Nap SmartNap + Device Log Sleep Efficiency Impact Module */}
      <PostNapImpactModule
        snapshot={effectiveSnapshot}
        smartAnalysis={smartAnalysis}
        lang={lang}
      />

      {/* 02. Device Care Anomalies & Vulnerability Analysis */}
      <div className="mt-4 border-t border-[var(--nap-line)] pt-4 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#c9a45c]" aria-hidden="true" />
            <h3 className="text-base font-medium text-[var(--nap-ink)]">
              {en
                ? '02. Connected Device Anomalies & Care Vulnerabilities'
                : '02. Anomalías y Vulnerabilidades de Dispositivos'}
            </h3>
          </div>

          {displayedAudit && (
            <span className="font-ui text-xs font-medium tabular-nums text-[var(--nap-ink)]">
              {en ? 'Care Safety:' : 'Índice de Cuidado:'} {displayedAudit.careSafetyScore}/100 ·{' '}
              {displayedAudit.overallStatus === 'optimal'
                ? en
                  ? 'Optimal'
                  : 'Óptimo'
                : displayedAudit.overallStatus === 'critical'
                  ? en
                    ? 'Critical Attention'
                    : 'Atención Crítica'
                  : en
                    ? 'Needs Attention'
                    : 'Requiere Revisión'}
            </span>
          )}
        </div>

        {displayedAudit?.sessionNarrative && (
          <p className="mt-2 text-sm leading-relaxed text-[var(--nap-ink)]">
            {displayedAudit.sessionNarrative}
          </p>
        )}
        {displayedAudit?.sleepEnvironmentCorrelation && (
          <p className="font-ui mt-1 text-xs text-[var(--nap-mute)]">
            {displayedAudit.sleepEnvironmentCorrelation}
          </p>
        )}

        <ul className="mt-2.5 divide-y divide-[var(--nap-line)]">
          {anomaliesToDisplay.length === 0 ? (
            <li className="flex items-center gap-2 py-2.5 font-ui text-xs text-[#5c6b4e] dark:text-[#b9c9a8]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {en
                  ? 'All synchronized care monitors operated with encrypted transport, healthy signal, and zero detected anomalies.'
                  : 'Todos los monitores sincronizados operaron cifrados, con buena señal y sin anomalías de cuidado.'}
              </span>
            </li>
          ) : (
            anomaliesToDisplay.map((item, idx) => (
              <li key={`${item.deviceName}-${idx}`} className="py-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--nap-ink)]">
                    {item.deviceName}{' '}
                    <span className="font-ui text-xs font-normal text-[var(--nap-mute)]">
                      · {item.brand} · {item.category}
                    </span>
                  </span>
                  <span
                    className={`font-ui inline-flex items-center gap-1 text-xs font-medium ${
                      item.severity === 'high'
                        ? 'text-[#b6564c]'
                        : item.severity === 'medium'
                          ? 'text-[#9e7426] dark:text-[#d8b16a]'
                          : 'text-[#5c6b4e] dark:text-[#b9c9a8]'
                    }`}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {item.severity === 'high'
                        ? en
                          ? 'High Risk'
                          : 'Riesgo Alto'
                        : item.severity === 'medium'
                          ? en
                            ? 'Medium Risk'
                            : 'Riesgo Medio'
                          : en
                            ? 'Low Risk'
                            : 'Riesgo Bajo'}
                    </span>
                  </span>
                </div>
                <p className="font-ui mt-0.5 text-xs text-[var(--nap-ink)]">{item.anomaly}</p>
                <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">
                  {en ? 'Vulnerability:' : 'Vulnerabilidad:'} {item.vulnerability}
                </p>
                <p className="font-ui mt-0.5 text-xs text-[#5c6b4e] dark:text-[#b9c9a8]">
                  {en ? 'Action:' : 'Solución:'} {item.remediation}
                </p>
              </li>
            ))
          )}
        </ul>

        {displayedAudit && displayedAudit.nextNapChecklist.length > 0 && (
          <div className="mt-2.5 border-t border-[var(--nap-line)] pt-2.5">
            <span className="font-ui block text-xs font-medium text-[var(--nap-mute)]">
              {en ? 'Pre-Nap Care Checklist' : 'Lista de verificación antes de la próxima siesta'}
            </span>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 font-ui text-xs text-[var(--nap-ink)]">
              {displayedAudit.nextNapChecklist.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ul>
          </div>
        )}

        {auditError && (
          <div
            role="alert"
            className="font-ui mt-2.5 flex items-start gap-2 rounded-2xl border border-[#b6564c]/60 bg-[#b6564c]/12 px-3 py-2 text-xs text-[var(--nap-ink)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#b6564c]" aria-hidden="true" />
            <span>{auditError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleRunAiCareAudit}
          disabled={isAuditing}
          className="font-ui mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#c9a45c]/70 bg-[#c9a45c]/15 px-4 text-xs font-semibold text-[var(--nap-ink)] transition hover:bg-[#c9a45c]/25 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4 text-[#c9a45c]" aria-hidden="true" />
          <span>
            {isAuditing
              ? en
                ? 'Auditing nap session & synced devices…'
                : 'Analizando sesión y dispositivos con IA…'
              : en
                ? 'Analyze Full Nap & Device Anomalies with JAE Custom AI'
                : 'Analizar sesión y anomalías de cuidado con JAE Custom IA'}
          </span>
        </button>
      </div>

      {/* 03. Save Finished Nap Hub (Drive / Cloud / Desktop / Download) */}
      <div className="mt-5 space-y-2.5 border-t border-[var(--nap-line)] pt-4 text-left">
        <button
          type="button"
          aria-expanded={savePanelOpen}
          onClick={() => setSavePanelOpen((prev) => !prev)}
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#c9a45c] px-5 py-3 text-base font-semibold text-[#151419] shadow-sm transition hover:bg-[#d6b36c] active:scale-[0.99]"
        >
          <CloudUpload className="h-5 w-5" aria-hidden="true" />
          <span>
            {en
              ? 'Save Finished Nap (Drive · Cloud · Desktop · Download)'
              : 'Guardar siesta (Drive · Cloud · Desktop · Descarga)'}
          </span>
        </button>

        {savePanelOpen && (
          <div
            data-testid="nap-save-destinations"
            className="space-y-3 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/50 p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-ui text-xs font-medium text-[var(--nap-mute)]">
                {en ? 'Export Format' : 'Formato del archivo'}
              </span>
              <div className="flex gap-1.5" role="group" aria-label={en ? 'Export format' : 'Formato'}>
                {(
                  [
                    { id: 'json', label: 'JSON' },
                    { id: 'md', label: 'Markdown (.md)' },
                    { id: 'html', label: 'HTML Report' },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    aria-pressed={exportFormat === fmt.id}
                    onClick={() => setExportFormat(fmt.id)}
                    className={`font-ui min-h-[36px] rounded-xl border px-3 text-xs transition ${
                      exportFormat === fmt.id
                        ? 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                        : 'border-[var(--nap-line)] text-[var(--nap-ink)] hover:border-[var(--nap-acc)]'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleSaveDesktopOrDriveFolder}
                className="font-ui flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
              >
                <FolderOpen className="h-4 w-4 text-[#c9a45c]" aria-hidden="true" />
                <span>
                  {en ? 'Desktop / Cloud Sync Folder' : 'Desktop / Carpeta Drive'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCloudOrDriveShare}
                className="font-ui flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
              >
                <HardDrive className="h-4 w-4 text-[#5c6b4e] dark:text-[#b9c9a8]" aria-hidden="true" />
                <span>{en ? 'Send to Drive / Cloud App' : 'Subir a Drive / Cloud'}</span>
              </button>

              <button
                type="button"
                onClick={handleDirectDownload}
                className="font-ui flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>
                  {en
                    ? `Download ${selectedPayload.ext}`
                    : `Descargar archivo ${selectedPayload.ext}`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyBundle}
                className="font-ui flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>{en ? 'Copy Full Report' : 'Copiar paquete completo'}</span>
              </button>
            </div>

            {saveFeedback && (
              <p role="status" className="font-ui text-xs text-[#5c6b4e] dark:text-[#b9c9a8]">
                {saveFeedback}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleShare}
            className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#5c6b4e] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] dark:bg-[#9fb08e] dark:text-[#1d1c19]"
          >
            {shareState === 'copied'
              ? en
                ? '✅ Copied'
                : '✅ Copiado'
              : en
                ? '📤 Share Summary'
                : '📤 Compartir resumen'}
          </button>

          <button
            type="button"
            onClick={onNewNap}
            className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-[var(--nap-line)] bg-transparent px-5 py-3 text-sm text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)] active:scale-[0.99]"
          >
            {en ? 'New Nap' : 'Nueva siesta'}
          </button>
        </div>

        {shareState === 'manual' && (
          <p className="font-ui select-all rounded-xl border border-[var(--nap-line)] px-3 py-2 text-xs text-[var(--nap-mute)]">
            {shareText}
          </p>
        )}
      </div>
    </section>
  );
}
