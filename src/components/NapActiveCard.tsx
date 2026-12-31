import { Mic, MicOff, Shield, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  calculateProgressFraction,
  evaluateAmbientNoiseLevel,
  formatCountdown,
  getAmbientLabel,
  getAtmosphereLabel,
  getMusicLabel,
  getWakeLabel,
  type AmbientNoiseReading,
  type AppLanguage,
  type AppMode,
  type NapSessionEvent,
  type NapSettings,
  type NoiseShieldLevel,
} from '../utils/napLogic';
import { BreathingGuide } from './BreathingGuide';
import { NapSoundscapeCanvas } from './NapSoundscapeCanvas';

interface NapActiveCardProps {
  remainingSeconds: number;
  totalSeconds: number;
  isPaused: boolean;
  locationLabel: string;
  settings: NapSettings;
  customAmbFileName?: string | null;
  lang: AppLanguage;
  mode: AppMode;
  resolvedTheme: 'light' | 'dark';
  showVisualizer: boolean;
  syncedMonitorsCount?: number;
  audioEngine: NapAudioEngine | null;
  onVolumeChange: (vol: number) => void;
  onNoiseShieldChange: (level: NoiseShieldLevel) => void;
  onLogSessionEvent?: (event: Omit<NapSessionEvent, 'id' | 'timestamp'>) => void;
  onTogglePause: () => void;
  onReset: () => void;
  onStopEarly: () => void;
}

const RING_RADIUS = 78;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function NapActiveCard({
  remainingSeconds,
  totalSeconds,
  isPaused,
  locationLabel,
  settings,
  customAmbFileName,
  lang,
  mode,
  resolvedTheme,
  showVisualizer,
  syncedMonitorsCount = 0,
  audioEngine,
  onVolumeChange,
  onNoiseShieldChange,
  onLogSessionEvent,
  onTogglePause,
  onReset,
  onStopEarly,
}: NapActiveCardProps) {
  const en = lang === 'en';
  const surgeTimerRef = useRef<number | null>(null);
  const [micSentinelActive, setMicSentinelActive] = useState(false);
  const [mitigatedCount, setMitigatedCount] = useState(0);
  const [sentinelNote, setSentinelNote] = useState<string | null>(null);
  const [surgeActive, setSurgeActive] = useState(false);
  const [noiseReading, setNoiseReading] = useState<AmbientNoiseReading>(() =>
    evaluateAmbientNoiseLevel({
      micActive: false,
      micRms: 0,
      noiseShield: settings.noiseShield,
      shieldBoost: 0,
    }),
  );

  const progressFraction = calculateProgressFraction(totalSeconds, remainingSeconds);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressFraction);
  const shouldShowCanvas = mode !== 'audio' && showVisualizer;

  useEffect(() => {
    return () => {
      audioEngine?.stopMicSentinel();
      if (surgeTimerRef.current !== null) {
        window.clearTimeout(surgeTimerRef.current);
      }
    };
  }, [audioEngine]);

  const handleNoiseReading = useCallback((next: AmbientNoiseReading) => {
    setNoiseReading((prev) =>
      prev.dbEstimate === next.dbEstimate &&
      prev.status === next.status &&
      prev.thresholdDb === next.thresholdDb
        ? prev
        : next,
    );
  }, []);

  const ambientText =
    mode === 'visual'
      ? en
        ? 'Muted'
        : 'Silenciado'
      : settings.amb === 'custom_amb' && customAmbFileName
        ? `📁 ${customAmbFileName}`
        : getAmbientLabel(settings.amb, lang);

  const handleToggleMicSentinel = async () => {
    if (!audioEngine) return;
    if (micSentinelActive) {
      audioEngine.stopMicSentinel();
      setMicSentinelActive(false);
      setSentinelNote(null);
      return;
    }
    const triggerSurgeIndicator = (ms: number) => {
      setSurgeActive(true);
      if (surgeTimerRef.current !== null) {
        window.clearTimeout(surgeTimerRef.current);
      }
      surgeTimerRef.current = window.setTimeout(() => {
        setSurgeActive(false);
        surgeTimerRef.current = null;
      }, ms);
    };

    const res = await audioEngine.startMicSentinel((rms, count) => {
      setMitigatedCount(count);
      setNoiseReading(
        evaluateAmbientNoiseLevel({
          micActive: true,
          micRms: rms,
          noiseShield: settings.noiseShield,
          shieldBoost: 0.22,
        }),
      );
      triggerSurgeIndicator(3000);
      onLogSessionEvent?.({
        kind: 'audio_peak',
        note: en
          ? `Mic Sentinel cushioned noise spike (RMS ${rms.toFixed(2)})`
          : `Centinela Mic mitigó pico de ruido (RMS ${rms.toFixed(2)})`,
        severity: 'warning',
      });
    });
    if (res.ok) {
      setMicSentinelActive(true);
      setSentinelNote(
        en
          ? 'Local room noise guard active (audio stays on device).'
          : 'Centinela local activo (el audio nunca sale del dispositivo).',
      );
    } else {
      setSentinelNote(res.error ?? null);
    }
  };

  const handleBoostDisturbance = () => {
    if (!audioEngine) return;
    const count = audioEngine.triggerDisturbanceBoost();
    setMitigatedCount(count);
    setSurgeActive(true);
    setNoiseReading(
      evaluateAmbientNoiseLevel({
        micActive: micSentinelActive,
        micRms: micSentinelActive ? 0.2 : 0,
        noiseShield: settings.noiseShield,
        shieldBoost: 0.22,
      }),
    );
    onLogSessionEvent?.({
      kind: 'shield_surge',
      note: en
        ? 'Manual 6s acoustic disturbance cushion triggered'
        : 'Refuerzo anti-ruido de 6s activado manualmente',
      severity: 'info',
    });
    if (surgeTimerRef.current !== null) {
      window.clearTimeout(surgeTimerRef.current);
    }
    surgeTimerRef.current = window.setTimeout(() => {
      setSurgeActive(false);
      setNoiseReading(
        evaluateAmbientNoiseLevel({
          micActive: micSentinelActive,
          micRms: 0,
          noiseShield: settings.noiseShield,
          shieldBoost: 0,
        }),
      );
      surgeTimerRef.current = null;
    }, 6000);
  };

  return (
    <section
      aria-labelledby="active-nap-heading"
      className={`rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-5 sm:p-6 text-center shadow-sm backdrop-blur-md transition-opacity duration-300 ${
        mode === 'audio' ? 'opacity-90' : 'opacity-100'
      }`}
    >
      <h2 id="active-nap-heading" className="sr-only">
        {en ? 'Active Nap' : 'Siesta en curso'}
      </h2>

      <p className="font-ui text-xs text-[var(--nap-mute)]">
        {locationLabel}
        {syncedMonitorsCount > 0
          ? ` · ${syncedMonitorsCount} ${en ? 'care monitor(s) synced' : 'monitor(es) sincronizados'}`
          : ''}
      </p>

      {/* Circular SVG Progress Ring + Tabular Clock */}
      <div className="relative mx-auto my-3 flex h-44 w-44 items-center justify-center">
        <svg className="h-44 w-44 -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
          <circle
            cx="90"
            cy="90"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--nap-line)"
            strokeWidth="7"
          />
          <circle
            cx="90"
            cy="90"
            r={RING_RADIUS}
            fill="none"
            stroke={isPaused ? '#c9a45c' : 'var(--nap-acc)'}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-500"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div
            role="timer"
            aria-live="off"
            data-testid="nap-clock"
            className="text-4xl font-normal tracking-tight tabular-nums text-[var(--nap-ink)] sm:text-5xl"
          >
            {formatCountdown(remainingSeconds)}
          </div>
          <span className="font-ui mt-1 text-xs uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {isPaused
              ? en
                ? 'Paused'
                : 'En pausa'
              : en
                ? 'Resting'
                : 'Descansando'}
          </span>
        </div>
      </div>

      <p className="text-sm text-[var(--nap-mute)]">
        {en ? 'Sound:' : 'Sonido:'} {ambientText}
        {mode !== 'visual' && settings.atmosphere !== 'none'
          ? ` + ${getAtmosphereLabel(settings.atmosphere, lang)}`
          : ''}{' '}
        · {en ? 'Music:' : 'Música:'}{' '}
        {mode === 'visual' ? (en ? 'Muted' : 'Silenciada') : getMusicLabel(settings.mus, lang)} ·{' '}
        {en ? 'Wake:' : 'Despertar:'} {getWakeLabel(settings.wake, lang)}
      </p>

      {settings.breathingGuide && !isPaused && <BreathingGuide lang={lang} />}

      {/* Calming Reactive Soundscape Canvas */}
      {shouldShowCanvas && (
        <NapSoundscapeCanvas
          audioEngine={audioEngine}
          isPaused={isPaused}
          noiseShield={settings.noiseShield}
          resolvedTheme={resolvedTheme}
          lang={lang}
          noiseStatus={noiseReading.status}
          ambientDb={noiseReading.dbEstimate}
          mitigatedCount={mitigatedCount}
          onMitigatedCountChange={setMitigatedCount}
          onNoiseReading={handleNoiseReading}
        />
      )}

      {/* Heavy Noise & Ambient Intrusion Monitor Panel */}
      {mode !== 'visual' && (
        <div className="mt-4 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/45 p-3.5 text-left">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#c9a45c]" aria-hidden="true" />
              <span className="font-ui text-xs font-medium text-[var(--nap-ink)]">
                {en ? 'Disturbance & Heavy Noise Shield' : 'Monitor de ruido e intrusiones'}
              </span>
            </div>
            <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
              {surgeActive
                ? en
                  ? 'Shield Surge Active'
                  : 'Impulso protector activo'
                : `${en ? 'Shielded spikes:' : 'Picos mitigados:'} ${mitigatedCount}`}
            </span>
          </div>

          <div
            data-testid="ambient-noise-monitor"
            data-noise-status={noiseReading.status}
            className="mt-2.5 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)]/65 px-3 py-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="font-ui font-medium text-[var(--nap-ink)]">
                {noiseReading.status === 'intrusion'
                  ? en
                    ? 'Sound intrusion detected'
                    : 'Intrusión sonora detectada'
                  : noiseReading.status === 'elevated'
                    ? en
                      ? 'Elevated room noise'
                      : 'Ruido ambiental elevado'
                    : en
                      ? 'Calm acoustic environment'
                      : 'Entorno acústico en calma'}
              </span>
              <span className="font-ui tabular-nums text-[var(--nap-mute)]">
                ~{noiseReading.dbEstimate} dBA ·{' '}
                {en ? `Limit ${noiseReading.thresholdDb} dBA` : `Límite ${noiseReading.thresholdDb} dBA`}
              </span>
            </div>
            <div
              className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--nap-line)]"
              role="progressbar"
              aria-label={en ? 'Ambient noise level' : 'Nivel de ruido ambiental'}
              aria-valuemin={28}
              aria-valuemax={92}
              aria-valuenow={noiseReading.dbEstimate}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  noiseReading.status === 'intrusion'
                    ? 'bg-[#d49638]'
                    : noiseReading.status === 'elevated'
                      ? 'bg-[#c9a45c]'
                      : 'bg-[#5c6b4e] dark:bg-[#9fb08e]'
                }`}
                style={{ width: `${Math.round(noiseReading.normalizedLevel * 100)}%` }}
              />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'off', es: 'Desactivado', en: 'Off' },
                { id: 'balanced', es: 'Equilibrado', en: 'Balanced' },
                { id: 'heavy', es: 'Ruido Intenso', en: 'Heavy Noise' },
              ] as const
            ).map((opt) => {
              const selected = settings.noiseShield === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onNoiseShieldChange(opt.id)}
                  className={`font-ui min-h-[38px] rounded-full border px-3 text-xs transition ${
                    selected
                      ? 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium'
                      : 'border-[var(--nap-line)] text-[var(--nap-ink)] hover:border-[var(--nap-acc)]'
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={micSentinelActive}
              onClick={handleToggleMicSentinel}
              className={`font-ui flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
                micSentinelActive
                  ? 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                  : 'border-[var(--nap-line)] text-[var(--nap-ink)] hover:border-[var(--nap-acc)]'
              }`}
            >
              {micSentinelActive ? (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {micSentinelActive
                  ? en
                    ? 'Room Mic Guard On'
                    : 'Centinela Mic Activo'
                  : en
                    ? 'Enable Room Mic Guard'
                    : 'Activar Centinela Mic'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBoostDisturbance}
              className="font-ui flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#c9a45c]/60 bg-[#c9a45c]/15 px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:bg-[#c9a45c]/25"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
              <span>{en ? 'Mask Sudden Noise (6s)' : 'Mitigar ruido ahora (6s)'}</span>
            </button>
          </div>

          {sentinelNote && (
            <p className="font-ui mt-2 text-[11px] text-[var(--nap-mute)]">{sentinelNote}</p>
          )}
        </div>
      )}

      {mode !== 'visual' && (
        <div className="mx-auto mt-4 max-w-xs text-left">
          <div className="flex items-center justify-between">
            <label
              htmlFor="active-volume"
              className="font-ui text-xs uppercase tracking-[0.08em] text-[var(--nap-mute)]"
            >
              {en ? 'Volume' : 'Volumen'}
            </label>
            <span className="font-ui tabular-nums text-xs text-[var(--nap-mute)]">
              {settings.vol}%
            </span>
          </div>
          <input
            id="active-volume"
            type="range"
            min={5}
            max={100}
            value={settings.vol}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="mt-1 h-8 w-full cursor-pointer accent-[var(--nap-acc2)]"
          />
        </div>
      )}

      {/* Pause / Resume & Reset Controls */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onTogglePause}
          className="flex min-h-[46px] items-center justify-center rounded-2xl border border-[var(--nap-line)] px-4 py-2.5 text-sm font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
        >
          {isPaused ? (en ? '▶ Resume' : '▶ Reanudar') : en ? '⏸ Pause' : '⏸ Pausar'}
        </button>

        <button
          type="button"
          onClick={onReset}
          className="flex min-h-[46px] items-center justify-center rounded-2xl border border-[var(--nap-line)] px-4 py-2.5 text-sm font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
        >
          {en ? '↺ Reset' : '↺ Reiniciar'}
        </button>
      </div>

      <button
        type="button"
        onClick={onStopEarly}
        className="mt-2.5 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#5c6b4e] px-5 py-3 text-base font-medium text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] dark:bg-[#9fb08e] dark:text-[#1d1c19] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
      >
        {en ? '☀️ Wake Up Now' : '☀️ Despertar ahora'}
      </button>
    </section>
  );
}
