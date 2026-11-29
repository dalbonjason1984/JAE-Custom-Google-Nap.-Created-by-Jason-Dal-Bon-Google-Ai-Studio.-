import { Mic, MicOff, Shield, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  calculateProgressFraction,
  formatCountdown,
  getAmbientLabel,
  getMusicLabel,
  getWakeLabel,
  type AppLanguage,
  type AppMode,
  type NapSessionEvent,
  type NapSettings,
  type NoiseShieldLevel,
} from '../utils/napLogic';
import { BreathingGuide } from './BreathingGuide';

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

interface Particle {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const mitigatedRef = useRef<number>(0);
  const surgeTimerRef = useRef<number | null>(null);
  const [micSentinelActive, setMicSentinelActive] = useState(false);
  const [mitigatedCount, setMitigatedCount] = useState(0);
  const [sentinelNote, setSentinelNote] = useState<string | null>(null);
  const [surgeActive, setSurgeActive] = useState(false);

  const progressFraction = calculateProgressFraction(totalSeconds, remainingSeconds);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressFraction);
  const shouldShowCanvas = mode !== 'audio' && showVisualizer;

  useEffect(() => {
    if (particlesRef.current.length === 0) {
      particlesRef.current = Array.from({ length: 24 }, (_, idx) => ({
        x: ((idx * 37) % 100) / 100,
        y: ((idx * 53 + 17) % 100) / 100,
        r: 1.2 + (idx % 3) * 0.7,
        speed: 0.00018 + (idx % 4) * 0.00006,
        phase: idx * 0.85,
      }));
    }
  }, []);

  useEffect(() => {
    return () => {
      audioEngine?.stopMicSentinel();
      if (surgeTimerRef.current !== null) {
        window.clearTimeout(surgeTimerRef.current);
      }
    };
  }, [audioEngine]);

  useEffect(() => {
    if (!shouldShowCanvas) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let smoothLow = 0.08;
    let smoothMid = 0.06;
    let smoothHigh = 0.04;
    let t = 0;

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
      const cssW = canvas.clientWidth || 520;
      const cssH = canvas.clientHeight || 192;
      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const snap = audioEngine?.getSpectrumSnapshot();
      const targetLow = isPaused ? 0.03 : Math.max(0.05, snap?.low ?? 0.08);
      const targetMid = isPaused ? 0.02 : Math.max(0.04, snap?.mid ?? 0.06);
      const targetHigh = isPaused ? 0.01 : Math.max(0.02, snap?.high ?? 0.04);
      const boost = snap?.shieldBoost ?? 0;

      smoothLow += (targetLow - smoothLow) * 0.08;
      smoothMid += (targetMid - smoothMid) * 0.08;
      smoothHigh += (targetHigh - smoothHigh) * 0.08;

      if (snap && snap.mitigatedCount !== mitigatedRef.current) {
        mitigatedRef.current = snap.mitigatedCount;
        setMitigatedCount(snap.mitigatedCount);
      }

      const dark = resolvedTheme === 'dark';

      // Serene backdrop gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
      if (dark) {
        bgGrad.addColorStop(0, '#191815');
        bgGrad.addColorStop(1, '#23211c');
      } else {
        bgGrad.addColorStop(0, '#f3ede2');
        bgGrad.addColorStop(1, '#eae2d3');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      // Warm central halo reacting to low frequencies + protective shield boost
      const centerX = cssW / 2;
      const centerY = cssH * 0.52;
      const haloRadius = Math.max(70, cssW * (0.28 + smoothLow * 0.14 + boost * 0.25));
      const halo = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, haloRadius);
      halo.addColorStop(
        0,
        dark
          ? `rgba(201, 164, 92, ${(0.22 + smoothLow * 0.22 + boost * 0.25).toFixed(3)})`
          : `rgba(201, 164, 92, ${(0.26 + smoothLow * 0.2 + boost * 0.22).toFixed(3)})`,
      );
      halo.addColorStop(
        0.55,
        dark
          ? `rgba(139, 154, 123, ${(0.12 + smoothMid * 0.14).toFixed(3)})`
          : `rgba(111, 127, 96, ${(0.14 + smoothMid * 0.14).toFixed(3)})`,
      );
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, cssW, cssH);

      // Protective acoustic cocoon rings when shield is active
      if (settings.noiseShield !== 'off') {
        const ringCount = settings.noiseShield === 'heavy' ? 3 : 2;
        for (let r = 0; r < ringCount; r++) {
          const pulse = Math.sin(t * 0.7 + r * 1.4) * 5;
          const radius = 34 + r * 24 + pulse + boost * 35;
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
          ctx.strokeStyle =
            boost > 0.02
              ? `rgba(201, 164, 92, ${(0.34 - r * 0.08).toFixed(2)})`
              : dark
                ? `rgba(159, 176, 142, ${(0.18 - r * 0.04).toFixed(2)})`
                : `rgba(111, 127, 96, ${(0.18 - r * 0.04).toFixed(2)})`;
          ctx.lineWidth = boost > 0.02 ? 1.8 : 1.1;
          ctx.stroke();
        }
      }

      // Three layered breathing acoustic ribbons reacting to Low / Mid / High bands
      const layers = [
        {
          amp: 14 + smoothLow * 34 + boost * 16,
          freq: 0.011,
          speed: 0.55,
          yOffset: cssH * 0.56,
          stroke: dark ? 'rgba(159, 176, 142, 0.58)' : 'rgba(92, 107, 78, 0.55)',
          fill: dark ? 'rgba(139, 154, 123, 0.12)' : 'rgba(139, 154, 123, 0.15)',
          width: 2.2,
        },
        {
          amp: 10 + smoothMid * 28,
          freq: 0.017,
          speed: 0.85,
          yOffset: cssH * 0.5,
          stroke: dark ? 'rgba(220, 185, 114, 0.65)' : 'rgba(182, 141, 64, 0.58)',
          fill: dark ? 'rgba(201, 164, 92, 0.09)' : 'rgba(201, 164, 92, 0.12)',
          width: 1.8,
        },
        {
          amp: 6 + smoothHigh * 22,
          freq: 0.025,
          speed: 1.15,
          yOffset: cssH * 0.44,
          stroke: dark ? 'rgba(239, 233, 220, 0.35)' : 'rgba(92, 107, 78, 0.28)',
          fill: 'rgba(0,0,0,0)',
          width: 1.2,
        },
      ];

      for (const layer of layers) {
        ctx.beginPath();
        const step = 6;
        for (let x = 0; x <= cssW; x += step) {
          const env = Math.sin((x / cssW) * Math.PI);
          const y =
            layer.yOffset +
            Math.sin(x * layer.freq + t * layer.speed) * layer.amp * (0.45 + 0.55 * env) +
            Math.cos(x * layer.freq * 0.5 - t * layer.speed * 0.7) * (layer.amp * 0.25);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth = layer.width;
        ctx.stroke();

        if (layer.fill !== 'rgba(0,0,0,0)') {
          ctx.lineTo(cssW, cssH);
          ctx.lineTo(0, cssH);
          ctx.closePath();
          ctx.fillStyle = layer.fill;
          ctx.fill();
        }
      }

      // Serene floating golden dust reacting gently to high frequencies
      for (const p of particlesRef.current) {
        if (!reducedMotion && !isPaused) {
          p.y -= p.speed * (1 + smoothHigh * 4);
          if (p.y < -0.05) p.y = 1.05;
        }
        const px = p.x * cssW + Math.sin(t * 0.6 + p.phase) * 8;
        const py = p.y * cssH;
        const alpha = 0.2 + Math.sin(t + p.phase) * 0.14 + smoothHigh * 0.3;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? `rgba(244, 215, 147, ${Math.min(0.85, Math.max(0.1, alpha)).toFixed(2)})`
          : `rgba(176, 134, 58, ${Math.min(0.75, Math.max(0.1, alpha)).toFixed(2)})`;
        ctx.fill();
      }

      ctx.restore();

      if (!reducedMotion && !isPaused) {
        t += 0.024;
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [shouldShowCanvas, isPaused, audioEngine, resolvedTheme, settings.noiseShield]);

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
      mitigatedRef.current = count;
      setMitigatedCount(count);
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
    mitigatedRef.current = count;
    setMitigatedCount(count);
    setSurgeActive(true);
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
        {en ? 'Sound:' : 'Sonido:'} {ambientText} · {en ? 'Music:' : 'Música:'}{' '}
        {mode === 'visual' ? (en ? 'Muted' : 'Silenciada') : getMusicLabel(settings.mus, lang)} ·{' '}
        {en ? 'Wake:' : 'Despertar:'} {getWakeLabel(settings.wake, lang)}
      </p>

      {settings.breathingGuide && !isPaused && <BreathingGuide lang={lang} />}

      {/* Calming Reactive Canvas Visualizer */}
      {shouldShowCanvas && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--nap-line)]">
          <canvas
            ref={canvasRef}
            aria-label={
              en
                ? 'Calming reactive soundscape and noise shield canvas visualizer'
                : 'Visualizador calmante reactivo al paisaje sonoro y escudo anti-ruido'
            }
            data-testid="nap-visualizer-canvas"
            className="block h-44 w-full sm:h-48"
          />
        </div>
      )}

      {/* Heavy Noise & Disturbance Control Panel */}
      {mode !== 'visual' && (
        <div className="mt-4 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/45 p-3.5 text-left">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#c9a45c]" aria-hidden="true" />
              <span className="font-ui text-xs font-medium text-[var(--nap-ink)]">
                {en ? 'Disturbance & Heavy Noise Shield' : 'Control de ruidos intensos'}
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
