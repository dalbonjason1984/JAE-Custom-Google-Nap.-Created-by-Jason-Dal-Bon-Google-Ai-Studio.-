import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileDown,
  FileText,
  Fingerprint,
  Send,
} from 'lucide-react';
import { useState } from 'react';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SOUND_ENHANCER,
  GOOGLE_DIRECTORY_CONTACTS,
  GOOGLE_PROPOSAL_PHASES,
  generateGoogleProposalMarkdown,
  type AppLanguage,
  type AppMode,
  type GoogleCommercialScheme,
  type GoogleDealModel,
  type GoogleDeployChannel,
  type GoogleProposalConfig,
  type NapSettings,
  type NapTelemetry,
  type SoundEnhancerConfig,
} from '../utils/napLogic';
import { exportTechnicalAudioPdf } from '../utils/pdfGuide';

interface GoogleProposalPanelProps {
  config: GoogleProposalConfig;
  lang: AppLanguage;
  telemetry: NapTelemetry;
  sha256Digest: string;
  sessionEmail: string;
  mode?: AppMode;
  settings?: NapSettings;
  enhancer?: SoundEnhancerConfig;
  onUpdateConfig: (partial: Partial<GoogleProposalConfig>) => void;
  onDownloadStandaloneHtml: () => void;
}

const SEL =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

export function GoogleProposalPanel({
  config,
  lang,
  telemetry,
  sha256Digest,
  sessionEmail,
  mode = 'av',
  settings = DEFAULT_SETTINGS,
  enhancer = DEFAULT_SOUND_ENHANCER,
  onUpdateConfig,
  onDownloadStandaloneHtml,
}: GoogleProposalPanelProps) {
  const en = lang === 'en';
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const proposalText = generateGoogleProposalMarkdown({
    config,
    telemetry,
    lang,
    sha256Digest,
    sessionEmail,
  });

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const toggleChannel = (channel: GoogleDeployChannel) => {
    const exists = config.channels.includes(channel);
    const next = exists
      ? config.channels.filter((c) => c !== channel)
      : [...config.channels, channel];
    if (next.length > 0) {
      onUpdateConfig({ channels: next });
    }
  };

  const togglePhase = (id: number) => {
    const exists = config.completedPhases.includes(id);
    const next = exists
      ? config.completedPhases.filter((p) => p !== id)
      : [...config.completedPhases, id].sort((a, b) => a - b);
    onUpdateConfig({ completedPhases: next });
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([proposalText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Propuesta_Cesion_Venta_Google_Nap_Jason_Dal_Bon.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportManifest = () => {
    const manifestPayload = {
      project: 'Google Nap by JAE Custom',
      author: config.ownerName,
      primaryEmail: config.ownerEmail,
      alternativeEmail: config.altEmail,
      verifiedBioAccessSession: sessionEmail || config.ownerEmail,
      dealModel: config.dealModel,
      commercialScheme: config.commercialScheme,
      deploymentChannels: config.channels,
      completedPhases: config.completedPhases,
      standaloneBuildSha256: sha256Digest || 'pending',
      liveTelemetry: telemetry,
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(manifestPayload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'google-nap-publication-manifest.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const readinessItems = [
    {
      id: 'single_file',
      es: 'App web de archivo único + HTML5 Stand-Alone autocontenido',
      en: 'Single-file web app + Self-contained HTML5 Stand-Alone build',
    },
    {
      id: 'dsp',
      es: 'Motor DSP Web Audio nativo (Rosa 1/f, Marrón, Lluvia, Océano, Theta/Alpha/Delta)',
      en: 'Native Web Audio DSP engine (Pink 1/f, Brown, Rain, Ocean, Theta/Alpha/Delta)',
    },
    {
      id: 'bioaccess',
      es: 'Portada con arte oficial + BioAccess por correo y Log History local',
      en: 'Cover landing artwork + Email BioAccess and local Log History',
    },
    {
      id: 'ip',
      es: `Atribución íntegra de derechos (${config.ownerName} · JAE Custom)`,
      en: `Full authorship & IP attribution (${config.ownerName} · JAE Custom)`,
    },
  ];

  return (
    <div role="tabpanel" className="mt-4 space-y-4">
      {/* Header summary + SHA-256 Digest */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c9a45c]/50 bg-[#c9a45c]/10 p-3.5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--nap-ink)]">
            {en
              ? 'Google Proposal & Publication Kit (JAE Custom -> Google LLC)'
              : 'Propuesta Google y Publicación (JAE Custom -> Google LLC)'}
          </h3>
          <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">
            {en
              ? 'Configure ownership metadata, deal modality, 6 deployment phases, and exportable CorpDev letter.'
              : 'Configura autoría, modalidad de cesión/licencia, protocolo de 6 fases y exportación oficial para CorpDev.'}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-3 py-1.5">
          <Fingerprint className="h-4 w-4 text-[#c9a45c]" aria-hidden="true" />
          <div className="font-ui text-[11px]">
            <span className="block text-[var(--nap-mute)]">SHA-256 Stand-Alone</span>
            <span className="font-mono font-medium text-[var(--nap-ink)]">
              {sha256Digest ? `${sha256Digest.slice(0, 18)}…` : en ? 'Computing…' : 'Calculando…'}
            </span>
          </div>
          {sha256Digest && (
            <button
              type="button"
              onClick={() => handleCopy('sha', sha256Digest)}
              aria-label={en ? 'Copy SHA-256 hash' : 'Copiar hash SHA-256'}
              className="rounded-lg p-1 text-[var(--nap-mute)] hover:text-[var(--nap-ink)]"
            >
              {copiedId === 'sha' ? (
                <Check className="h-3.5 w-3.5 text-[#6f7f60]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* 1. IP Owner Metadata + Agreement Config */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-[var(--nap-line)] p-3.5">
          <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'IP Author & Contact Metadata' : 'Titular de IP y contacto'}
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="prop-owner" className="font-ui text-[11px] text-[var(--nap-mute)]">
                {en ? 'Author / Rights Owner' : 'Autor / Titular'}
              </label>
              <input
                id="prop-owner"
                type="text"
                value={config.ownerName}
                onChange={(e) => onUpdateConfig({ ownerName: e.target.value })}
                className="font-ui mt-1 min-h-[40px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prop-email1" className="font-ui text-[11px] text-[var(--nap-mute)]">
                {en ? 'Primary Email' : 'Correo principal'}
              </label>
              <input
                id="prop-email1"
                type="email"
                value={config.ownerEmail}
                onChange={(e) => onUpdateConfig({ ownerEmail: e.target.value })}
                className="font-ui mt-1 min-h-[40px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prop-email2" className="font-ui text-[11px] text-[var(--nap-mute)]">
                {en ? 'Alternative Email' : 'Correo alternativo'}
              </label>
              <input
                id="prop-email2"
                type="email"
                value={config.altEmail}
                onChange={(e) => onUpdateConfig({ altEmail: e.target.value })}
                className="font-ui mt-1 min-h-[40px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 2. Deal Model, Commercial Scheme & Channels */}
        <div className="space-y-3 rounded-2xl border border-[var(--nap-line)] p-3.5">
          <div>
            <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
              {en ? 'Proposal Model' : 'Modalidad de propuesta'}
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'acquisition_ip', es: 'Venta Total IP', en: 'Full IP Sale' },
                  { id: 'native_integration', es: 'Google Clock / Fit / Pixel', en: 'Google Clock / Fit / Pixel' },
                  { id: 'b2b_licensing', es: 'Licenciamiento B2B', en: 'B2B Licensing' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={config.dealModel === opt.id}
                  onClick={() => onUpdateConfig({ dealModel: opt.id as GoogleDealModel })}
                  className={`font-ui min-h-[36px] rounded-full border px-3 text-xs transition ${
                    config.dealModel === opt.id ? SEL : UNSEL
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="font-ui block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
              {en ? 'Commercial Terms & Channels' : 'Esquema comercial y canales'}
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'zero_royalty_direct', es: 'Zero Royalty / Cesión Directa', en: 'Zero Royalty Direct' },
                  { id: 'strategic_licensing', es: 'Licencia por Hitos', en: 'Milestone Licensing' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={config.commercialScheme === opt.id}
                  onClick={() =>
                    onUpdateConfig({ commercialScheme: opt.id as GoogleCommercialScheme })
                  }
                  className={`font-ui min-h-[34px] rounded-full border px-3 text-xs transition ${
                    config.commercialScheme === opt.id ? SEL : UNSEL
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'play_store_twa', label: 'Play Store TWA/AAB' },
                  { id: 'chrome_web_store', label: 'Chrome Web Store' },
                  { id: 'pwa_cloud', label: en ? 'Single-File Web Cloud' : 'Web Cloud Autocontenida' },
                ] as const
              ).map((ch) => {
                const active = config.channels.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleChannel(ch.id)}
                    className={`font-ui min-h-[34px] rounded-xl border px-2.5 text-xs transition ${
                      active ? SEL : UNSEL
                    }`}
                  >
                    {ch.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Readiness Checklist & Official Google Contacts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--nap-line)] p-3.5">
          <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Verified Technical Readiness' : 'Estado técnico verificado'}
          </span>
          <ul className="mt-2 space-y-1.5">
            {readinessItems.map((item) => (
              <li key={item.id} className="font-ui flex items-start gap-2 text-xs text-[var(--nap-ink)]">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6f7f60] dark:text-[#b9c9a8]" aria-hidden="true" />
                <span>{en ? item.en : item.es}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--nap-line)] p-3.5">
          <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Official Google Directory' : 'Directorio oficial Google LLC'}
          </span>
          <ul className="mt-2 space-y-2">
            {GOOGLE_DIRECTORY_CONTACTS.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--nap-line)]/70 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="font-ui truncate text-[11px] text-[var(--nap-mute)]">
                    {en ? c.enLabel : c.esLabel}
                  </p>
                  <p className="font-ui truncate text-xs font-medium text-[var(--nap-ink)]">
                    {c.value}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(c.id, c.href ?? c.value)}
                    aria-label={en ? `Copy ${c.value}` : `Copiar ${c.value}`}
                    className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-[var(--nap-line)] text-[var(--nap-mute)] hover:text-[var(--nap-ink)]"
                  >
                    {copiedId === c.id ? (
                      <Check className="h-3.5 w-3.5 text-[#6f7f60]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  {c.href && (
                    <a
                      href={c.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={en ? `Open ${c.value}` : `Abrir ${c.value}`}
                      className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-[var(--nap-line)] text-[var(--nap-mute)] hover:text-[var(--nap-ink)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 4. 6-Phase Deployment & Submission Protocol */}
      <div className="rounded-2xl border border-[var(--nap-line)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-ui text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? '6-Phase Publication & Submission Protocol' : 'Protocolo de publicación en 6 fases'}
          </span>
          <span className="font-ui text-xs font-medium text-[var(--nap-acc2)] dark:text-[#b9c9a8]">
            {config.completedPhases.length}/6 {en ? 'completed' : 'completadas'}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {GOOGLE_PROPOSAL_PHASES.map((phase) => {
            const done = config.completedPhases.includes(phase.id);
            return (
              <button
                key={phase.id}
                type="button"
                aria-pressed={done}
                onClick={() => togglePhase(phase.id)}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  done
                    ? 'border-[var(--nap-acc)] bg-[var(--nap-acc)]/15'
                    : 'border-[var(--nap-line)] hover:border-[var(--nap-acc)]'
                }`}
              >
                <span className="font-ui text-xs font-semibold text-[var(--nap-ink)]">
                  {done ? '✅ ' : '○ '}
                  {en ? phase.enTitle : phase.esTitle}
                </span>
                <span className="font-ui mt-1 text-[11px] leading-snug text-[var(--nap-mute)]">
                  {en ? phase.enDetail : phase.esDetail}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Live Executive Letter Preview + Export Actions */}
      <div className="rounded-2xl border border-[var(--nap-line)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-ui text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Generated Executive Proposal Letter' : 'Carta ejecutiva generada'}
          </span>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleCopy('letter', proposalText)}
              className="font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              {copiedId === 'letter' ? (
                <Check className="h-3.5 w-3.5 text-[#6f7f60]" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {copiedId === 'letter'
                  ? en
                    ? 'Copied'
                    : 'Copiada'
                  : en
                    ? 'Copy Proposal'
                    : 'Copiar Propuesta'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{en ? 'Download .MD' : 'Descargar .MD'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportManifest}
              className="font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{en ? 'Manifest .JSON' : 'Manifiesto .JSON'}</span>
            </button>

            <button
              type="button"
              data-testid="proposal-export-pdf-btn"
              onClick={() =>
                exportTechnicalAudioPdf({
                  lang,
                  mode,
                  settings,
                  enhancer,
                  telemetry,
                  ownerName: config.ownerName || 'Jason Dal Bon',
                })
              }
              className="font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              <FileDown className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
              <span>{en ? 'Technical PDF' : 'PDF Técnico'}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadStandaloneHtml}
              className="font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#5c6b4e] px-3 text-xs font-medium text-white transition hover:opacity-95 dark:bg-[#9fb08e] dark:text-[#1d1c19]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{en ? 'HTML Stand-Alone' : 'HTML Stand-Alone'}</span>
            </button>
          </div>
        </div>

        <pre className="font-ui mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[var(--nap-line)]/80 bg-[var(--nap-bg)]/70 p-3 text-xs leading-relaxed text-[var(--nap-ink)]">
          {proposalText}
        </pre>
      </div>
    </div>
  );
}
