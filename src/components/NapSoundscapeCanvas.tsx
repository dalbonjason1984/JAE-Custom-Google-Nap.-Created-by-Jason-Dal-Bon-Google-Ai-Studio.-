import { useEffect, useRef } from 'react';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  evaluateAmbientNoiseLevel,
  type AmbientNoiseReading,
  type AmbientNoiseStatusLevel,
  type AppLanguage,
  type NoiseShieldLevel,
} from '../utils/napLogic';

interface NapSoundscapeCanvasProps {
  audioEngine: NapAudioEngine | null;
  isPaused: boolean;
  noiseShield: NoiseShieldLevel;
  resolvedTheme: 'light' | 'dark';
  lang: AppLanguage;
  noiseStatus: AmbientNoiseStatusLevel;
  ambientDb: number;
  mitigatedCount: number;
  onMitigatedCountChange?: (count: number) => void;
  onNoiseReading?: (reading: AmbientNoiseReading) => void;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

const SPECTRUM_BAR_COUNT = 28;

export function NapSoundscapeCanvas({
  audioEngine,
  isPaused,
  noiseShield,
  resolvedTheme,
  lang,
  noiseStatus,
  ambientDb,
  mitigatedCount,
  onMitigatedCountChange,
  onNoiseReading,
}: NapSoundscapeCanvasProps) {
  const en = lang === 'en';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const smoothBinsRef = useRef<Float32Array>(new Float32Array(SPECTRUM_BAR_COUNT));
  const mitigatedRef = useRef<number>(mitigatedCount);
  const lastTelemetryEmitRef = useRef<number>(0);

  const onMitigatedRef = useRef(onMitigatedCountChange);
  const onNoiseRef = useRef(onNoiseReading);
  onMitigatedRef.current = onMitigatedCountChange;
  onNoiseRef.current = onNoiseReading;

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
      const cssH = canvas.clientHeight || 200;
      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
      }

      const binCount = audioEngine?.getBinCount() ?? 64;
      if (!freqBufRef.current || freqBufRef.current.length !== binCount) {
        freqBufRef.current = new Uint8Array(new ArrayBuffer(binCount));
      }
      const freqBuf = freqBufRef.current;
      const hasRawBins = !isPaused && Boolean(audioEngine?.getFrequencyData(freqBuf));

      const snap = audioEngine?.getSpectrumSnapshot();
      const targetLow = isPaused ? 0.03 : Math.max(0.05, snap?.low ?? 0.08);
      const targetMid = isPaused ? 0.02 : Math.max(0.04, snap?.mid ?? 0.06);
      const targetHigh = isPaused ? 0.01 : Math.max(0.02, snap?.high ?? 0.04);
      const boost = snap?.shieldBoost ?? 0;

      smoothLow += (targetLow - smoothLow) * 0.09;
      smoothMid += (targetMid - smoothMid) * 0.09;
      smoothHigh += (targetHigh - smoothHigh) * 0.09;

      if (snap && snap.mitigatedCount !== mitigatedRef.current) {
        mitigatedRef.current = snap.mitigatedCount;
        onMitigatedRef.current?.(snap.mitigatedCount);
      }

      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (nowMs - lastTelemetryEmitRef.current >= 220) {
        lastTelemetryEmitRef.current = nowMs;
        const reading = evaluateAmbientNoiseLevel({
          micActive: Boolean(snap?.micActive),
          micRms: snap?.micRms ?? 0,
          noiseShield,
          shieldBoost: boost,
        });
        onNoiseRef.current?.(reading);
      }

      const dark = resolvedTheme === 'dark';

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Calming backdrop gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
      if (dark) {
        bgGrad.addColorStop(0, '#171614');
        bgGrad.addColorStop(1, '#23201b');
      } else {
        bgGrad.addColorStop(0, '#f4eee4');
        bgGrad.addColorStop(1, '#eae1d1');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      // 2. Central acoustic halo reacting to low frequencies + shield surge
      const centerX = cssW / 2;
      const centerY = cssH * 0.52;
      const haloRadius = Math.max(75, cssW * (0.28 + smoothLow * 0.16 + boost * 0.28));
      const halo = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, haloRadius);
      halo.addColorStop(
        0,
        boost > 0.02
          ? `rgba(214, 158, 68, ${(0.34 + boost * 0.3).toFixed(3)})`
          : dark
            ? `rgba(201, 164, 92, ${(0.22 + smoothLow * 0.22).toFixed(3)})`
            : `rgba(201, 164, 92, ${(0.26 + smoothLow * 0.2).toFixed(3)})`,
      );
      halo.addColorStop(
        0.55,
        dark
          ? `rgba(139, 154, 123, ${(0.12 + smoothMid * 0.16).toFixed(3)})`
          : `rgba(111, 127, 96, ${(0.14 + smoothMid * 0.15).toFixed(3)})`,
      );
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, cssW, cssH);

      // 3. Protective acoustic cocoon rings (reactive to disturbance intrusion surge)
      if (noiseShield !== 'off' || boost > 0.02) {
        const ringCount = noiseShield === 'heavy' || boost > 0.02 ? 3 : 2;
        for (let r = 0; r < ringCount; r++) {
          const pulse = Math.sin(t * 0.75 + r * 1.4) * 5;
          const radius = 32 + r * 24 + pulse + boost * 38;
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
          ctx.strokeStyle =
            boost > 0.02
              ? `rgba(218, 160, 62, ${(0.42 - r * 0.09).toFixed(2)})`
              : dark
                ? `rgba(159, 176, 142, ${(0.2 - r * 0.04).toFixed(2)})`
                : `rgba(111, 127, 96, ${(0.2 - r * 0.04).toFixed(2)})`;
          ctx.lineWidth = boost > 0.02 ? 2 : 1.1;
          ctx.stroke();
        }
      }

      // 4. Real-time mirrored harmonic FFT frequency bars from NapAudioEngine
      const smoothBins = smoothBinsRef.current;
      const barSpan = cssW * 0.78;
      const startX = (cssW - barSpan) / 2;
      const stepW = barSpan / SPECTRUM_BAR_COUNT;
      const barW = Math.max(2.5, stepW * 0.48);

      for (let i = 0; i < SPECTRUM_BAR_COUNT; i++) {
        // Mirror low frequencies softly toward the center for a serene horizon curve
        const mirrorDist = Math.abs(i - (SPECTRUM_BAR_COUNT - 1) / 2) / ((SPECTRUM_BAR_COUNT - 1) / 2);
        const binIdx = Math.min(binCount - 1, Math.floor(mirrorDist * Math.min(binCount - 1, 36)));
        const rawNorm = hasRawBins
          ? freqBuf[binIdx] / 255
          : 0.07 + 0.04 * Math.sin(t * 1.1 + i * 0.35);

        const targetVal = isPaused ? 0.03 : Math.max(0.05, rawNorm);
        smoothBins[i] += (targetVal - smoothBins[i]) * 0.18;

        const envelope = 0.55 + 0.45 * (1 - mirrorDist * 0.65);
        const barH = Math.max(4, smoothBins[i] * cssH * 0.42 * envelope);
        const bx = startX + i * stepW + (stepW - barW) / 2;
        const by = centerY - barH / 2;

        ctx.fillStyle =
          boost > 0.02
            ? `rgba(216, 158, 64, ${(0.24 + smoothBins[i] * 0.32).toFixed(2)})`
            : dark
              ? `rgba(159, 176, 142, ${(0.18 + smoothBins[i] * 0.28).toFixed(2)})`
              : `rgba(92, 107, 78, ${(0.16 + smoothBins[i] * 0.26).toFixed(2)})`;
        ctx.beginPath();
        ctx.roundRect(bx, by, barW, barH, barW / 2);
        ctx.fill();
      }

      // 5. Three layered breathing acoustic ribbons reacting to Low / Mid / High bands
      const layers = [
        {
          amp: 12 + smoothLow * 32 + boost * 16,
          freq: 0.011,
          speed: 0.55,
          yOffset: cssH * 0.58,
          stroke: dark ? 'rgba(159, 176, 142, 0.58)' : 'rgba(92, 107, 78, 0.55)',
          fill: dark ? 'rgba(139, 154, 123, 0.11)' : 'rgba(139, 154, 123, 0.14)',
          width: 2.1,
        },
        {
          amp: 9 + smoothMid * 26,
          freq: 0.017,
          speed: 0.85,
          yOffset: cssH * 0.51,
          stroke: dark ? 'rgba(220, 185, 114, 0.65)' : 'rgba(182, 141, 64, 0.58)',
          fill: dark ? 'rgba(201, 164, 92, 0.08)' : 'rgba(201, 164, 92, 0.11)',
          width: 1.7,
        },
        {
          amp: 5 + smoothHigh * 20,
          freq: 0.025,
          speed: 1.15,
          yOffset: cssH * 0.44,
          stroke: dark ? 'rgba(239, 233, 220, 0.34)' : 'rgba(92, 107, 78, 0.28)',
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

      // 6. Serene floating dust reacting gently to high frequencies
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
  }, [audioEngine, isPaused, noiseShield, resolvedTheme]);

  const statusText =
    noiseStatus === 'intrusion'
      ? en
        ? 'INTRUSION SHIELDED'
        : 'INTRUSIÓN MITIGADA'
      : noiseStatus === 'elevated'
        ? en
          ? 'ELEVATED AMBIENT'
          : 'RUIDO ELEVADO'
        : en
          ? 'CALM FIELD'
          : 'CAMPO EN CALMA';

  return (
    <div
      data-noise-status={noiseStatus}
      data-mitigated-count={mitigatedCount}
      className="relative mt-4 overflow-hidden rounded-2xl border border-[var(--nap-line)]"
    >
      <canvas
        ref={canvasRef}
        aria-label={
          en
            ? 'Calming reactive soundscape frequency visualizer and ambient intrusion monitor'
            : 'Visualizador Canvas calmante reactivo a frecuencias y monitor de intrusión sonora'
        }
        data-testid="nap-visualizer-canvas"
        className="block h-44 w-full sm:h-48"
      />
      <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
        <span
          className={`font-ui inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-medium tracking-[0.06em] backdrop-blur-sm ${
            noiseStatus === 'intrusion'
              ? 'border-[#c9a45c]/70 bg-[#c9a45c]/20 text-[var(--nap-ink)]'
              : 'border-[var(--nap-line)] bg-[var(--nap-card)]/75 text-[var(--nap-mute)]'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              noiseStatus === 'intrusion'
                ? 'bg-[#d49638]'
                : noiseStatus === 'elevated'
                  ? 'bg-[#c9a45c]'
                  : 'bg-[#5c6b4e] dark:bg-[#9fb08e]'
            }`}
          />
          {statusText}
        </span>
        <span className="font-ui rounded-lg border border-[var(--nap-line)] bg-[var(--nap-card)]/75 px-2 py-0.5 text-[10px] tabular-nums text-[var(--nap-mute)] backdrop-blur-sm">
          ~{ambientDb} dBA
        </span>
      </div>
    </div>
  );
}
