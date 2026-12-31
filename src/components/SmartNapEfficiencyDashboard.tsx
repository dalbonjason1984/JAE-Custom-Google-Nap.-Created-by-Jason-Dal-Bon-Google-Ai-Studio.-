import {
  Activity,
  BarChart3,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Pause,
  Play,
  Shield,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  FAMILY_BOND_LENSES,
  analyzeNapTimeReservoir,
  analyzeSleepEfficiencyCorrelations,
  getAmbientLabel,
  getAtmosphereLabel,
  getMusicLabel,
  type AppLanguage,
  type AppMode,
  type CorrelationDimensionId,
  type EnvironmentCorrelationItem,
  type FamilyBondLensId,
  type KaleidoscopeScopeId,
  type NapRecord,
  type NapSettings,
} from '../utils/napLogic';
import { NapDurationTrendChart } from './NapDurationTrendChart';
import { NapKaleidoscopeCanvas } from './NapKaleidoscopeCanvas';
import { WeeklyNapTrendsChart } from './WeeklyNapTrendsChart';

interface SmartNapEfficiencyDashboardProps {
  history: NapRecord[];
  lang: AppLanguage;
  dailyGoalMin?: number;
  currentSettings?: Partial<NapSettings>;
  resolvedTheme?: 'light' | 'dark';
  mode?: AppMode;
  audioEngine?: NapAudioEngine | null;
  onApplyOptimalPreset: (partial: Partial<NapSettings>) => void;
}

const DIMENSIONS: ReadonlyArray<{
  id: CorrelationDimensionId;
  es: string;
  en: string;
}> = [
  { id: 'ambient', es: 'Ambiente', en: 'Ambient' },
  { id: 'atmosphere', es: 'Atmósfera', en: 'Atmosphere' },
  { id: 'music', es: 'Música', en: 'Music' },
  { id: 'noiseShield', es: 'Escudo', en: 'Shield' },
  { id: 'mood', es: 'Mood', en: 'Mood' },
  { id: 'durationBucket', es: 'Duración', en: 'Duration' },
  { id: 'timeOfDay', es: 'Horario', en: 'Time' },
];

const KALEIDOSCOPE_SCOPES: ReadonlyArray<{
  id: KaleidoscopeScopeId;
  es: string;
  en: string;
}> = [
  { id: 'first_naps', es: 'Primeras siestas', en: 'First Naps' },
  { id: 'full_reservoir', es: 'Contenedor total', en: 'Full Reservoir' },
  { id: 'shield_cradle', es: 'Escudo acústico', en: 'Shield Cradle' },
];

const SEL_BTN =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL_BTN =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

export function SmartNapEfficiencyDashboard({
  history,
  lang,
  dailyGoalMin = 90,
  currentSettings,
  resolvedTheme = 'light',
  mode = 'av',
  audioEngine = null,
  onApplyOptimalPreset,
}: SmartNapEfficiencyDashboardProps) {
  const en = lang === 'en';
  const [dimension, setDimension] = useState<CorrelationDimensionId>('ambient');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [appliedFlash, setAppliedFlash] = useState(false);

  const [bondLens, setBondLens] = useState<FamilyBondLensId>('mother_cradle');
  const [kaleidoscopeScope, setKaleidoscopeScope] = useState<KaleidoscopeScopeId>('first_naps');
  const [isAnimating, setIsAnimating] = useState(true);
  const [isCradleAudioActive, setIsCradleAudioActive] = useState(false);

  useEffect(() => {
    return () => {
      if (isCradleAudioActive) {
        audioEngine?.stopAll();
      }
    };
  }, [audioEngine, isCradleAudioActive]);

  const data = useMemo(() => analyzeSleepEfficiencyCorrelations(history), [history]);
  const reservoir = useMemo(
    () =>
      analyzeNapTimeReservoir({
        history,
        dailyGoalMin,
        bondLens,
        scope: kaleidoscopeScope,
        currentSettings,
      }),
    [bondLens, currentSettings, dailyGoalMin, history, kaleidoscopeScope],
  );

  const activeBondSpec =
    FAMILY_BOND_LENSES.find((b) => b.id === bondLens) ?? FAMILY_BOND_LENSES[0];

  const activeItems: EnvironmentCorrelationItem[] = useMemo(() => {
    switch (dimension) {
      case 'ambient':
        return data.ambientCorrelations;
      case 'atmosphere':
        return data.atmosphereCorrelations;
      case 'music':
        return data.musicCorrelations;
      case 'noiseShield':
        return data.shieldCorrelations;
      case 'mood':
        return data.moodCorrelations;
      case 'durationBucket':
        return data.durationCorrelations;
      case 'timeOfDay':
        return data.timeOfDayCorrelations;
    }
  }, [data, dimension]);

  const points = data.timelinePoints;
  const activePoint =
    points.length > 0
      ? points[
          selectedIdx !== null && selectedIdx >= 0 && selectedIdx < points.length
            ? selectedIdx
            : points.length - 1
        ]
      : null;

  const handleApplyBest = () => {
    if (!data.optimalPreset) return;
    onApplyOptimalPreset(data.optimalPreset);
    setAppliedFlash(true);
    window.setTimeout(() => setAppliedFlash(false), 1800);
  };

  const handleToggleCradleAudio = () => {
    if (!audioEngine || mode === 'visual') return;
    if (isCradleAudioActive) {
      audioEngine.stopAll();
      setIsCradleAudioActive(false);
      return;
    }
    const amb = reservoir.dominantAmbient === 'none' ? 'pink' : reservoir.dominantAmbient;
    const mus = reservoir.dominantMusic === 'none' ? 'lull' : reservoir.dominantMusic;
    const atmo = reservoir.dominantAtmosphere;
    const shield = reservoir.dominantShield === 'off' ? 'balanced' : reservoir.dominantShield;
    audioEngine.startNapAudio(amb, mus, 34, shield, atmo, 30);
    setIsCradleAudioActive(true);
  };

  // SVG chart geometry
  const svgW = 460;
  const svgH = 144;
  const padX = 24;
  const padY = 18;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padX + plotW / 2
        : padX + (idx / Math.max(1, points.length - 1)) * plotW;
    const y = padY + plotH - (Math.min(100, Math.max(0, pt.efficiency)) / 100) * plotH;
    return { x, y, pt, idx };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x.toFixed(1)},${(padY + plotH).toFixed(1)} ` +
        coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
        ` L ${coords[coords.length - 1].x.toFixed(1)},${(padY + plotH).toFixed(1)} Z`
      : '';

  return (
    <div
      data-testid="smart-nap-efficiency-dashboard"
      className="space-y-4 border-t border-[var(--nap-line)] pt-4"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
          <h3 className="font-ui text-xs font-semibold uppercase tracking-[0.08em] text-[var(--nap-ink)]">
            {en
              ? 'Nap Reservoir & Environment Bench'
              : 'Contenedor de Horas · Mesa de Eficiencia'}
          </h3>
        </div>
        <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
          {data.totalSessions} {en ? 'nap(s)' : 'siesta(s)'} · {data.ratedSessions}{' '}
          {en ? 'rated' : 'calif.'}
        </span>
      </div>

      {/* Reservoir of Nap Time Hours (Contenedor) + Kaleidoscope Visualizer */}
      <div data-testid="nap-reservoir-panel" className="space-y-3">
        {/* Reservoir Metrics Strip (clean hairline grid, tabular-nums, zero nested pill clutter) */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Hours Reservoir' : 'Contenedor total'}
            </span>
            <p
              data-testid="reservoir-total-hours"
              className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--nap-ink)]"
            >
              {reservoir.totalHours} h
            </p>
            <span className="font-ui text-[11px] tabular-nums text-[var(--nap-mute)]">
              {reservoir.totalMinutes} min · {reservoir.reservoirFillPercent}% / {reservoir.reservoirCapacityHours}h
            </span>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Today Cradle' : 'Descanso hoy'}
            </span>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--nap-ink)]">
              {reservoir.todayMinutes} m
            </p>
            <span className="font-ui text-[11px] tabular-nums text-[var(--nap-mute)]">
              {reservoir.goalProgressPercent}% {en ? `of ${reservoir.dailyGoalMin}m` : `de ${reservoir.dailyGoalMin}m`}
            </span>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Crib / Care Naps' : 'Cuna / Cuidado'}
            </span>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--nap-ink)]">
              {reservoir.babyCribNapsCount}
            </p>
            <span className="font-ui text-[11px] tabular-nums text-[var(--nap-mute)]">
              {reservoir.firstNapsCount}/5 {en ? 'first naps' : 'primeras'}
            </span>
          </div>

          <div className="border-b border-[var(--nap-line)] pb-2">
            <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
              {en ? 'Shielded Bed' : 'Manto acústico'}
            </span>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--nap-ink)]">
              {reservoir.shieldCoveragePercent}%
            </p>
            <span className="font-ui text-[11px] text-[var(--nap-mute)]">
              {en ? reservoir.dominantShieldEn : reservoir.dominantShieldEs}
            </span>
          </div>
        </div>

        {/* Reservoir Fill Progress Bar */}
        <div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nap-line)]">
            <div
              data-testid="reservoir-fill-bar"
              className="h-full rounded-full bg-[#c9a45c] transition-all duration-300"
              style={{ width: `${reservoir.reservoirFillPercent}%` }}
            />
          </div>
          <p className="font-ui mt-1.5 text-xs text-[var(--nap-mute)]">
            {en ? reservoir.acousticCradleNoteEn : reservoir.acousticCradleNoteEs}
          </p>
        </div>

        {/* Family Presence / Closed-Eye Care Lens Selector */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-ui flex items-center gap-1.5 text-xs font-medium text-[var(--nap-mute)]">
              <HeartHandshake className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
              <span>
                {en
                  ? 'Family Care Sync · Closed-Eye Listening'
                  : 'Vínculo familiar · Escucha a ojos cerrados'}
              </span>
            </span>
            <span className="font-ui inline-flex items-center gap-1 text-[11px] text-[var(--nap-mute)]">
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>{en ? 'Eyes closed calm' : 'Calma interior'}</span>
            </span>
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={en ? 'Family care lens' : 'Modo de vínculo familiar'}
          >
            {FAMILY_BOND_LENSES.map((lens) => {
              const active = bondLens === lens.id;
              return (
                <button
                  key={lens.id}
                  type="button"
                  data-testid={`bond-lens-${lens.id}`}
                  aria-pressed={active}
                  onClick={() => setBondLens(lens.id)}
                  className={`font-ui min-h-[38px] rounded-xl border px-3 text-xs transition ${
                    active ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {en ? lens.enLabel : lens.esLabel}
                </button>
              );
            })}
          </div>
          <p className="font-ui text-xs text-[var(--nap-mute)]">
            {en ? activeBondSpec.enDesc : activeBondSpec.esDesc}
          </p>
        </div>

        {/* Kaleidoscope Scope + Motion & Gentle Acoustic Bed Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={en ? 'Kaleidoscope source scope' : 'Origen del caleidoscopio'}
          >
            {KALEIDOSCOPE_SCOPES.map((sc) => {
              const active = kaleidoscopeScope === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  data-testid={`kaleidoscope-scope-${sc.id}`}
                  aria-pressed={active}
                  onClick={() => setKaleidoscopeScope(sc.id)}
                  className={`font-ui min-h-[36px] rounded-xl border px-2.5 text-xs transition ${
                    active ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {en ? sc.en : sc.es}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="kaleidoscope-motion-btn"
              onClick={() => setIsAnimating((v) => !v)}
              className="font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              {isAnimating ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isAnimating ? (en ? 'Pause Glow' : 'Pausar luz') : en ? 'Play Glow' : 'Reanudar luz'}</span>
            </button>

            {audioEngine && mode !== 'visual' && (
              <button
                type="button"
                data-testid="kaleidoscope-audio-btn"
                onClick={handleToggleCradleAudio}
                className={`font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-xs transition ${
                  isCradleAudioActive ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {isCradleAudioActive ? (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {isCradleAudioActive
                    ? en
                      ? 'Stop Cradle Audio'
                      : 'Silenciar manto'
                    : en
                      ? 'Gentle Acoustic Bed'
                      : 'Escuchar manto suave'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Kaleidoscope Canvas */}
        <NapKaleidoscopeCanvas
          reservoir={reservoir}
          bondLens={bondLens}
          lang={lang}
          resolvedTheme={resolvedTheme}
          isAnimating={isAnimating}
          audioEngine={audioEngine}
        />

        <p className="font-ui text-[11px] text-[var(--nap-mute)]">
          {en ? 'Layers woven in kaleidoscope:' : 'Capas del caleidoscopio:'}{' '}
          {en ? reservoir.dominantAmbientEn : reservoir.dominantAmbientEs} ·{' '}
          {en ? reservoir.dominantMusicEn : reservoir.dominantMusicEs} ·{' '}
          {en ? reservoir.dominantAtmosphereEn : reservoir.dominantAtmosphereEs} ·{' '}
          <Shield className="inline h-3 w-3 text-[#c9a45c]" aria-hidden="true" />{' '}
          {en ? reservoir.dominantShieldEn : reservoir.dominantShieldEs}
        </p>
      </div>

      {/* Recharts Nap Duration Trend across Sessions with Day & Behavior Filters */}
      <NapDurationTrendChart
        history={history}
        lang={lang}
        resolvedTheme={resolvedTheme}
      />

      {/* Recharts Weekly Duration & Quality Trends (4 / 8 / 12 weeks) */}
      <WeeklyNapTrendsChart
        history={history}
        lang={lang}
        resolvedTheme={resolvedTheme}
      />

      {/* Sleep Efficiency Charts (Unlocked when naps exist, serene guidance when empty) */}
      {data.totalSessions === 0 ? (
        <div className="border-t border-dashed border-[var(--nap-line)] pt-4 text-center">
          <Activity className="mx-auto h-5 w-5 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
          <p className="mt-1.5 text-sm font-medium text-[var(--nap-ink)]">
            {en
              ? 'First-nap cradle preview active'
              : 'Vista previa de primera siesta activa'}
          </p>
          <p className="font-ui mt-1 text-xs leading-relaxed text-[var(--nap-mute)]">
            {en
              ? 'Complete and rate your naps to fill the hour reservoir and unlock sleep efficiency charts across ambient sounds, music, atmosphere, and noise shield levels.'
              : 'Completa y califica tus siestas para llenar el contenedor de horas y desbloquear las gráficas de eficiencia por sonido ambiente, música, atmósfera y escudo.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4 border-t border-[var(--nap-line)] pt-4">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="border-b border-[var(--nap-line)] pb-2.5 sm:border-b-0 sm:border-r sm:pr-3 sm:pb-0">
              <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
                {en ? 'Overall Efficiency' : 'Eficiencia Global'}
              </span>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span
                  data-testid="overall-efficiency-value"
                  className="text-xl font-semibold tabular-nums text-[var(--nap-ink)]"
                >
                  {data.overallEfficiency}%
                </span>
                <span className="font-ui text-xs text-[#5c6b4e] dark:text-[#b9c9a8]">
                  {data.overallEfficiency >= 80
                    ? en
                      ? 'Optimal'
                      : 'Óptima'
                    : data.overallEfficiency >= 60
                      ? en
                        ? 'Steady'
                        : 'Estable'
                      : en
                        ? 'Needs tune'
                        : 'Ajustable'}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--nap-line)]">
                <div
                  className="h-full rounded-full bg-[#5c6b4e] dark:bg-[#9fb08e]"
                  style={{ width: `${data.overallEfficiency}%` }}
                />
              </div>
            </div>

            <div className="border-b border-[var(--nap-line)] pb-2.5 sm:border-b-0 sm:border-r sm:pr-3 sm:pb-0">
              <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
                {en ? 'Mean Nap Quality' : 'Calidad Promedio'}
              </span>
              <div className="mt-1 flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-[#c9a45c] text-[#c9a45c]" aria-hidden="true" />
                <span className="text-xl font-semibold tabular-nums text-[var(--nap-ink)]">
                  {data.avgQualityStars !== null ? `${data.avgQualityStars}` : '—'}
                </span>
                <span className="font-ui text-xs text-[var(--nap-mute)]">/ 5</span>
              </div>
              <p className="font-ui mt-1 text-xs text-[var(--nap-mute)]">
                {data.bestDurationBucket
                  ? en
                    ? `Best: ${data.bestDurationBucket.labelEn}`
                    : `Óptimo: ${data.bestDurationBucket.labelEs}`
                  : ''}
              </p>
            </div>

            <div>
              <span className="font-ui block text-[11px] text-[var(--nap-mute)]">
                {en ? 'Top Environment' : 'Mejor Entorno'}
              </span>
              <p className="mt-1 truncate text-sm font-semibold text-[var(--nap-ink)]">
                {data.bestAmbient
                  ? en
                    ? data.bestAmbient.labelEn
                    : data.bestAmbient.labelEs
                  : '—'}
              </p>
              <p className="font-ui mt-1 truncate text-xs text-[var(--nap-mute)]">
                {data.bestAtmosphere && data.bestAtmosphere.key !== 'none'
                  ? `+ ${en ? data.bestAtmosphere.labelEn : data.bestAtmosphere.labelEs}`
                  : data.bestShield
                    ? en
                      ? data.bestShield.labelEn
                      : data.bestShield.labelEs
                    : en
                      ? 'Base acoustic profile'
                      : 'Perfil acústico base'}
              </p>
            </div>
          </div>

          {/* Trend & Quality-Environment SVG Chart */}
          <div className="border-t border-[var(--nap-line)] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-ui text-xs font-medium text-[var(--nap-ink)]">
                {en
                  ? 'Efficiency Trend Across Recent Naps'
                  : 'Tendencia de Eficiencia por Siesta'}
              </span>
              {activePoint && (
                <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
                  {en ? activePoint.dateLabelEn : activePoint.dateLabelEs} · {activePoint.min}m ·{' '}
                  {activePoint.efficiency}%
                  {activePoint.quality > 0 ? ` · ${activePoint.quality}★` : ''}
                </span>
              )}
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              data-testid="efficiency-trend-chart"
              className="mt-2 h-32 w-full overflow-visible"
              role="img"
              aria-label={
                en
                  ? 'Sleep efficiency trend chart across recent naps'
                  : 'Gráfico de tendencia de eficiencia de sueño en siestas recientes'
              }
            >
              {[80, 50].map((pct) => {
                const y = padY + plotH - (pct / 100) * plotH;
                return (
                  <g key={pct}>
                    <line
                      x1={padX}
                      x2={svgW - padX}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity={0.14}
                      strokeDasharray="3 4"
                    />
                    <text
                      x={2}
                      y={y + 3}
                      fontSize="9"
                      fill="currentColor"
                      opacity={0.55}
                    >
                      {pct}%
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="#5c6b4e" fillOpacity={0.14} />}

              {coords.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#5c6b4e"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              )}

              {coords.map((c) => {
                const isSelected = activePoint?.id === c.pt.id;
                const fillColor =
                  c.pt.quality >= 4
                    ? '#5c6b4e'
                    : c.pt.quality > 0 && c.pt.quality <= 2
                      ? '#c97b5c'
                      : '#c9a45c';
                return (
                  <g
                    key={c.pt.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${en ? c.pt.dateLabelEn : c.pt.dateLabelEs}: ${c.pt.efficiency}%`}
                    className="cursor-pointer focus:outline-none"
                    onClick={() => setSelectedIdx(c.idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedIdx(c.idx);
                      }
                    }}
                  >
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isSelected ? 6.5 : 4.5}
                      fill={fillColor}
                      stroke="var(--nap-card)"
                      strokeWidth="2"
                    />
                    <text
                      x={c.x}
                      y={svgH - 2}
                      textAnchor="middle"
                      fontSize="8.5"
                      fill="currentColor"
                      opacity={isSelected ? 0.95 : 0.55}
                    >
                      {en ? c.pt.dateLabelEn : c.pt.dateLabelEs}
                    </text>
                  </g>
                );
              })}
            </svg>

            {activePoint && (
              <p className="font-ui mt-1 text-xs text-[var(--nap-mute)]">
                {getAmbientLabel(activePoint.amb ?? 'none', lang)} ·{' '}
                {getMusicLabel(activePoint.mus ?? 'none', lang)}
                {activePoint.atmosphere && activePoint.atmosphere !== 'none'
                  ? ` · ${getAtmosphereLabel(activePoint.atmosphere, lang)}`
                  : ''}
                {activePoint.noiseShield
                  ? ` · ${
                      activePoint.noiseShield === 'heavy'
                        ? en
                          ? 'Heavy Shield'
                          : 'Escudo Intenso'
                        : activePoint.noiseShield === 'balanced'
                          ? en
                            ? 'Balanced Shield'
                            : 'Escudo Equil.'
                          : en
                            ? 'Shield Off'
                            : 'Sin escudo'
                    }`
                  : ''}
              </p>
            )}
          </div>

          {/* Dimension Breakdown Bars */}
          <div className="border-t border-[var(--nap-line)] pt-3">
            <span className="font-ui block text-xs font-medium text-[var(--nap-ink)]">
              {en ? 'Correlation by Environmental Setting' : 'Correlación por Factor Ambiental'}
            </span>

            <div
              className="mt-2 flex flex-wrap gap-1.5"
              role="group"
              aria-label={en ? 'Correlation dimension' : 'Factor de correlación'}
            >
              {DIMENSIONS.map((dim) => {
                const active = dimension === dim.id;
                return (
                  <button
                    key={dim.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDimension(dim.id)}
                    className={`font-ui min-h-[34px] rounded-xl border px-2.5 text-xs transition ${
                      active ? SEL_BTN : UNSEL_BTN
                    }`}
                  >
                    {en ? dim.en : dim.es}
                  </button>
                );
              })}
            </div>

            <div key={dimension} className="nap-subpanel-enter mt-2.5 space-y-2">
              {activeItems.length === 0 ? (
                <p className="font-ui text-xs text-[var(--nap-mute)]">
                  {en
                    ? 'No samples recorded for this factor yet.'
                    : 'Todavía no hay datos registrados para este factor.'}
                </p>
              ) : (
                activeItems.map((item) => (
                  <div key={`${item.dimension}-${item.key}`} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--nap-ink)]">
                        {en ? item.labelEn : item.labelEs}
                      </span>
                      <span className="font-ui tabular-nums text-[11px] text-[var(--nap-mute)]">
                        {item.sessionCount}x
                        {item.avgQuality !== null ? ` · ${item.avgQuality}★` : ''} ·{' '}
                        <strong className="text-[var(--nap-ink)]">{item.efficiencyScore}%</strong>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--nap-line)]">
                      <div
                        className="h-full rounded-full bg-[#5c6b4e] transition-all duration-300 dark:bg-[#9fb08e]"
                        style={{ width: `${item.efficiencyScore}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Insights + Apply Optimal Environment */}
          <div className="flex flex-col gap-2.5 border-t border-[var(--nap-line)] pt-3 sm:flex-row sm:items-center sm:justify-between">
            <ul className="space-y-1 text-xs text-[var(--nap-mute)]">
              {(en ? data.insightsEn : data.insightsEs).slice(0, 2).map((line, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c9a45c]" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            {data.optimalPreset && (
              <button
                type="button"
                data-testid="apply-optimal-environment"
                onClick={handleApplyBest}
                className="font-ui inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#5c6b4e] bg-[#5c6b4e] px-3.5 text-xs font-medium text-white transition hover:opacity-95 dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {appliedFlash
                    ? en
                      ? 'Applied!'
                      : '¡Aplicado!'
                    : en
                      ? 'Apply Top Environment'
                      : 'Aplicar mejor entorno'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
