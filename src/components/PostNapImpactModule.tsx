import {
  Activity,
  CheckCircle2,
  Radio,
  Shield,
  ShieldAlert,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  analyzePostNapSession,
  type AppLanguage,
  type ExtendedNapSessionSnapshot,
  type PostNapFindingSource,
  type SmartNapAnalysis,
} from '../utils/napLogic';

interface PostNapImpactModuleProps {
  snapshot: ExtendedNapSessionSnapshot;
  smartAnalysis: SmartNapAnalysis | null;
  lang: AppLanguage;
}

type SourceFilter = 'all' | PostNapFindingSource;

function formatDeltaPct(val: number): string {
  if (val > 0) return `+${val}%`;
  return `${val}%`;
}

export function PostNapImpactModule({
  snapshot,
  smartAnalysis,
  lang,
}: PostNapImpactModuleProps) {
  const en = lang === 'en';
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');

  const analysis = useMemo(
    () =>
      analyzePostNapSession({
        snapshot,
        smartAnalysis,
        lang,
      }),
    [snapshot, smartAnalysis, lang],
  );

  const { breakdown, findings } = analysis;
  const visibleFindings = useMemo(
    () =>
      sourceFilter === 'all'
        ? findings
        : findings.filter((item) => item.source === sourceFilter),
    [findings, sourceFilter],
  );

  const sourceBadgeLabel = (source: PostNapFindingSource): string => {
    if (source === 'smart_nap') return 'SmartNap';
    if (source === 'noise_event') return en ? 'Acoustic Noise' : 'Ruido Externo';
    return en ? 'Device Log' : 'Log Monitor';
  };

  const statusTone =
    analysis.impactLevel === 'significant'
      ? 'text-[#b6564c]'
      : analysis.impactLevel === 'moderate'
        ? 'text-[#9e7426] dark:text-[#d8b16a]'
        : 'text-[#5c6b4e] dark:text-[#b9c9a8]';

  const statusLabel =
    analysis.impactLevel === 'significant'
      ? en
        ? 'Significant Efficiency Loss'
        : 'Impacto Alto en Eficiencia'
      : analysis.impactLevel === 'moderate'
        ? en
          ? 'Moderate Environmental Drag'
          : 'Impacto Ambiental Moderado'
        : en
          ? 'Protected Rest Efficiency'
          : 'Eficiencia Protegida';

  const barColor =
    analysis.impactLevel === 'significant'
      ? '#b6564c'
      : analysis.impactLevel === 'moderate'
        ? '#c9a45c'
        : '#5c6b4e';

  const deviceFindingsCount = findings.filter((f) => f.source === 'device_log').length;

  return (
    <div
      data-testid="post-nap-impact-module"
      className="mt-5 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/45 p-4 text-left"
    >
      {/* Header & Realized Efficiency Score */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 shrink-0 text-[#c9a45c]" aria-hidden="true" />
            <h3 className="text-base font-medium text-[var(--nap-ink)]">
              {en
                ? 'Post-Nap Efficiency & Impact'
                : 'Análisis Post-Siesta e Impacto'}
            </h3>
          </div>
          <p className={`font-ui mt-0.5 text-xs font-medium ${statusTone}`}>
            {statusLabel}
          </p>
        </div>

        <div className="shrink-0 text-left font-ui sm:text-right">
          <div className="flex items-baseline gap-2 sm:justify-end">
            <span
              data-testid="post-nap-realized-efficiency"
              className="text-2xl font-semibold tabular-nums text-[var(--nap-ink)]"
            >
              {breakdown.realizedEfficiency}%
            </span>
            <span
              data-testid="post-nap-net-delta"
              className={`text-xs font-semibold tabular-nums ${
                breakdown.netImpactDelta < 0
                  ? 'text-[#b6564c]'
                  : 'text-[#5c6b4e] dark:text-[#b9c9a8]'
              }`}
            >
              {breakdown.netImpactDelta === 0
                ? en
                  ? '0% net drag'
                  : '0% pérdida'
                : `${formatDeltaPct(breakdown.netImpactDelta)} vs base`}
            </span>
          </div>
          <span className="block text-[11px] tabular-nums text-[var(--nap-mute)]">
            {en ? 'Undisturbed Baseline:' : 'Potencial base:'} {breakdown.baselineEfficiency}%
          </span>
        </div>
      </div>

      {/* Baseline vs Realized Efficiency Meter */}
      <div className="mt-3">
        <div
          className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--nap-line)]"
          aria-hidden="true"
        >
          <div
            className="absolute inset-y-0 left-0 rounded-full opacity-30 transition-all duration-500"
            style={{
              width: `${breakdown.baselineEfficiency}%`,
              backgroundColor: 'var(--nap-mute)',
            }}
          />
          <div
            className="relative h-full rounded-full transition-all duration-500"
            style={{
              width: `${breakdown.realizedEfficiency}%`,
              backgroundColor: barColor,
            }}
          />
        </div>
      </div>

      {/* 4-Factor Efficiency Delta Grid */}
      <div className="mt-3 grid grid-cols-2 gap-2 font-ui text-xs">
        <div className="rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)]/70 px-3 py-2">
          <span className="flex items-center gap-1.5 text-[11px] text-[var(--nap-mute)]">
            <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{en ? 'SmartNap Room' : 'Sala SmartNap'}</span>
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-sm font-semibold tabular-nums ${
                breakdown.roomVulnerabilityDelta < 0 ? 'text-[#b6564c]' : 'text-[var(--nap-ink)]'
              }`}
            >
              {formatDeltaPct(breakdown.roomVulnerabilityDelta)}
            </span>
            <span className="text-[11px] tabular-nums text-[var(--nap-mute)]">
              {analysis.smartNapSynced
                ? `${analysis.smartNapVulnerabilityScore}/100 ${en ? 'risk' : 'riesgo'}`
                : en
                  ? 'Not profiled'
                  : 'Sin perfil'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)]/70 px-3 py-2">
          <span className="flex items-center gap-1.5 text-[11px] text-[var(--nap-mute)]">
            <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{en ? 'External Noise' : 'Ruido Externo'}</span>
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-sm font-semibold tabular-nums ${
                breakdown.noiseImpactDelta < 0 ? 'text-[#b6564c]' : 'text-[var(--nap-ink)]'
              }`}
            >
              {formatDeltaPct(breakdown.noiseImpactDelta)}
            </span>
            <span className="text-[11px] tabular-nums text-[var(--nap-mute)]">
              {analysis.noiseIntrusionCount} {en ? 'spike(s)' : 'pico(s)'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)]/70 px-3 py-2">
          <span className="flex items-center gap-1.5 text-[11px] text-[var(--nap-mute)]">
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{en ? 'Monitor Logs' : 'Monitores'}</span>
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-sm font-semibold tabular-nums ${
                breakdown.connectivityImpactDelta < 0 ? 'text-[#b6564c]' : 'text-[var(--nap-ink)]'
              }`}
            >
              {formatDeltaPct(breakdown.connectivityImpactDelta)}
            </span>
            <span className="text-[11px] tabular-nums text-[var(--nap-mute)]">
              {deviceFindingsCount} {en ? 'finding(s)' : 'hallazgo(s)'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)]/70 px-3 py-2">
          <span className="flex items-center gap-1.5 text-[11px] text-[var(--nap-mute)]">
            <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{en ? 'Shield Buffer' : 'Escudo Activo'}</span>
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold tabular-nums text-[#5c6b4e] dark:text-[#b9c9a8]">
              +{breakdown.shieldProtectionCredit}%
            </span>
            <span className="text-[11px] text-[var(--nap-mute)]">
              {snapshot.noiseShield}
              {analysis.shieldMatchedRecommendation === false
                ? en
                  ? ' · under-spec'
                  : ' · bajo'
                : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Rendered Narrative Summary */}
      <p
        data-testid="post-nap-efficiency-summary"
        className="mt-3 text-sm leading-relaxed text-[var(--nap-ink)]"
      >
        {analysis.efficiencySummary}
      </p>

      {/* Source Filter Tabs when Findings Exist */}
      {findings.length > 0 && (
        <div
          className="mt-3 flex flex-wrap gap-1.5"
          role="group"
          aria-label={en ? 'Filter environmental findings' : 'Filtrar hallazgos por origen'}
        >
          {(
            [
              { id: 'all', label: en ? `All (${findings.length})` : `Todos (${findings.length})` },
              {
                id: 'smart_nap',
                label: `SmartNap (${findings.filter((f) => f.source === 'smart_nap').length})`,
              },
              {
                id: 'noise_event',
                label: en
                  ? `Noise (${findings.filter((f) => f.source === 'noise_event').length})`
                  : `Ruido (${findings.filter((f) => f.source === 'noise_event').length})`,
              },
              {
                id: 'device_log',
                label: en
                  ? `Devices (${findings.filter((f) => f.source === 'device_log').length})`
                  : `Dispositivos (${findings.filter((f) => f.source === 'device_log').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={sourceFilter === tab.id}
              onClick={() => setSourceFilter(tab.id)}
              className={`font-ui min-h-[34px] rounded-xl border px-2.5 text-xs transition ${
                sourceFilter === tab.id
                  ? 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                  : 'border-[var(--nap-line)] text-[var(--nap-mute)] hover:border-[var(--nap-acc)] hover:text-[var(--nap-ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Findings List */}
      <ul className="mt-2.5 divide-y divide-[var(--nap-line)]">
        {visibleFindings.length === 0 ? (
          <li className="flex items-center gap-2 py-2.5 font-ui text-xs text-[#5c6b4e] dark:text-[#b9c9a8]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {findings.length === 0
                ? en
                  ? 'No environmental vulnerabilities, loud noise spikes, or monitor dropouts degraded this nap.'
                  : 'No se registraron vulnerabilidades de sala, picos de ruido ni fallas de monitores en esta siesta.'
                : en
                  ? 'No findings under this filter category.'
                  : 'Sin hallazgos en esta categoría.'}
            </span>
          </li>
        ) : (
          visibleFindings.map((item) => (
            <li key={item.id} className="py-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-sm font-medium text-[var(--nap-ink)]">
                    {item.title}
                  </span>
                  <span className="font-ui text-[11px] uppercase tracking-[0.06em] text-[var(--nap-mute)]">
                    · {sourceBadgeLabel(item.source)}
                  </span>
                </div>

                <div className="flex items-center gap-2 font-ui text-xs font-medium tabular-nums">
                  {item.efficiencyImpactPts < 0 && (
                    <span className="text-[#b6564c]">{item.efficiencyImpactPts}%</span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 ${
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
                          ? 'High'
                          : 'Alto'
                        : item.severity === 'medium'
                          ? en
                            ? 'Medium'
                            : 'Medio'
                          : en
                            ? 'Protected'
                            : 'Mitigado'}
                    </span>
                  </span>
                </div>
              </div>

              <p className="font-ui mt-0.5 text-xs text-[var(--nap-ink)]">{item.detail}</p>
              <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">
                {en ? 'Sleep Impact:' : 'Efecto en sueño:'} {item.sleepImpactText}
              </p>
              <p className="font-ui mt-0.5 text-xs text-[#5c6b4e] dark:text-[#b9c9a8]">
                {en ? 'Fix:' : 'Recomendación:'} {item.remediation}
              </p>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
