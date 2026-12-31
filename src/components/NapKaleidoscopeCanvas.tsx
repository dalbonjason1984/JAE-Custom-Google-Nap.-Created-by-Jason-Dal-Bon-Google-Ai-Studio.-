import { useEffect, useRef } from 'react';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  type AppLanguage,
  type FamilyBondLensId,
  type NapReservoirSummary,
} from '../utils/napLogic';

interface NapKaleidoscopeCanvasProps {
  reservoir: NapReservoirSummary;
  bondLens: FamilyBondLensId;
  lang: AppLanguage;
  resolvedTheme: 'light' | 'dark';
  isAnimating: boolean;
  audioEngine?: NapAudioEngine | null;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16) || 180;
  const g = Number.parseInt(clean.slice(2, 4), 16) || 160;
  const b = Number.parseInt(clean.slice(4, 6), 16) || 120;
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha)).toFixed(3)})`;
}

export function NapKaleidoscopeCanvas({
  reservoir,
  bondLens,
  lang,
  resolvedTheme,
  isAnimating,
  audioEngine = null,
}: NapKaleidoscopeCanvasProps) {
  const en = lang === 'en';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { kaleidoscope } = reservoir;

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
      const cssW = canvas.clientWidth || 460;
      const cssH = canvas.clientHeight || 228;
      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
      }

      const snap = audioEngine?.getSpectrumSnapshot();
      const audioEnergy = snap ? Math.min(0.45, (snap.low + snap.mid) * 0.55) : 0;
      const dark = resolvedTheme === 'dark';

      ctx.save();
      ctx.scale(dpr, dpr);

      const cx = cssW / 2;
      const cy = cssH / 2;
      const maxR = Math.min(cssW, cssH) * 0.44;

      // 1. Soft closed-eye luminous backdrop
      const bgGrad = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, Math.max(cssW, cssH) * 0.72);
      if (dark) {
        bgGrad.addColorStop(0, '#27231c');
        bgGrad.addColorStop(0.55, '#1d1b18');
        bgGrad.addColorStop(1, '#141311');
      } else {
        bgGrad.addColorStop(0, '#fbf6ec');
        bgGrad.addColorStop(0.6, '#f1e8d8');
        bgGrad.addColorStop(1, '#e6dcc9');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      // Gentle breathing cadence tuned to the active family lens
      const breathFreq = (kaleidoscope.pulseBpm / 60) * 1.4;
      const breath = 0.5 + 0.5 * Math.sin(phase * breathFreq);
      const scaleMod = 0.94 + breath * 0.08 + audioEnergy * 0.14;

      // 2. Soft atmospheric glow & subtle lightning shimmer threads (no harsh flashing)
      const shimmerPulse = Math.max(0, Math.sin(phase * 0.65) * Math.cos(phase * 0.31));
      const shimmerAlpha = (0.06 + kaleidoscope.lightningShimmer * 0.14 * shimmerPulse) * (dark ? 1.15 : 0.85);
      const auraGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 1.18);
      auraGrad.addColorStop(0, hexToRgba(kaleidoscope.palettePrimary, 0.24 + kaleidoscope.warmthRatio * 0.14));
      auraGrad.addColorStop(0.55, hexToRgba(kaleidoscope.paletteAccent, shimmerAlpha));
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      // 3. Outer Contenedor Shield Arc (progress of Nap Time Reservoir hours + acoustic shield ring)
      const shieldRadius = maxR * 0.98;
      ctx.beginPath();
      ctx.arc(cx, cy, shieldRadius, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(
        kaleidoscope.paletteSecondary,
        dark ? 0.2 + kaleidoscope.shieldThickness * 0.18 : 0.18 + kaleidoscope.shieldThickness * 0.16,
      );
      ctx.lineWidth = 1.2 + kaleidoscope.shieldThickness * 2.4;
      ctx.stroke();

      // Reservoir fill arc around the outer cradle ring
      const fillRatio = Math.max(0.06, reservoir.reservoirFillPercent / 100);
      ctx.beginPath();
      ctx.arc(cx, cy, shieldRadius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fillRatio);
      ctx.strokeStyle = hexToRgba(kaleidoscope.palettePrimary, dark ? 0.78 : 0.72);
      ctx.lineWidth = 2.4 + kaleidoscope.shieldThickness * 1.4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // 4. Mirrored Kaleidoscope Facets (driven by ambient, music, atmosphere, and shield levels)
      const petals = kaleidoscope.petalCount;
      const stepAngle = (Math.PI * 2) / petals;
      const rotationBase = phase * (bondLens === 'mother_cradle' ? 0.11 : bondLens === 'father_watch' ? 0.08 : 0.14);

      for (let i = 0; i < petals; i++) {
        const angle = rotationBase + i * stepAngle;
        for (const mirror of [1, -1]) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);
          ctx.scale(1, mirror);

          // Outer petal blade (Ambient sound + Atmosphere layer)
          const outerLen = maxR * (0.76 + breath * 0.06) * scaleMod;
          const bladeSpread = stepAngle * 0.42;
          ctx.beginPath();
          ctx.moveTo(maxR * 0.14, 0);
          ctx.quadraticCurveTo(
            outerLen * 0.52,
            Math.sin(bladeSpread) * outerLen * 0.44,
            outerLen,
            0,
          );
          ctx.quadraticCurveTo(
            outerLen * 0.55,
            Math.sin(bladeSpread) * outerLen * 0.1,
            maxR * 0.14,
            0,
          );
          ctx.fillStyle = hexToRgba(
            i % 2 === 0 ? kaleidoscope.palettePrimary : kaleidoscope.paletteSecondary,
            dark ? 0.2 + kaleidoscope.warmthRatio * 0.12 : 0.18 + kaleidoscope.warmthRatio * 0.12,
          );
          ctx.fill();
          ctx.strokeStyle = hexToRgba(
            i % 2 === 0 ? kaleidoscope.palettePrimary : kaleidoscope.paletteSecondary,
            dark ? 0.45 : 0.36,
          );
          ctx.lineWidth = 1;
          ctx.stroke();

          // Inner lotus harmonic facet (Music / Lullaby + Family Sync)
          const innerLen = maxR * (0.48 + audioEnergy * 0.2) * (1.03 - breath * 0.05);
          ctx.beginPath();
          ctx.moveTo(maxR * 0.06, 0);
          ctx.quadraticCurveTo(
            innerLen * 0.45,
            Math.sin(bladeSpread * 0.85) * innerLen * 0.38,
            innerLen,
            0,
          );
          ctx.strokeStyle = hexToRgba(
            kaleidoscope.paletteAccent,
            dark ? 0.46 : 0.4,
          );
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // Gentle atmospheric starlight node at petal tip
          const tipAlpha = 0.28 + kaleidoscope.lightningShimmer * 0.35 * (0.5 + 0.5 * Math.sin(phase * 1.3 + i));
          ctx.beginPath();
          ctx.arc(outerLen * 0.88, 0, 1.8 + kaleidoscope.warmthRatio * 1.1, 0, Math.PI * 2);
          ctx.fillStyle = hexToRgba(kaleidoscope.palettePrimary, tipAlpha);
          ctx.fill();

          ctx.restore();
        }
      }

      // 5. Concentric Crib / Contenedor Cradle Rings
      for (let rIdx = 0; rIdx < kaleidoscope.innerRingCount; rIdx++) {
        const ringR = maxR * (0.22 + rIdx * 0.14) * (0.97 + breath * 0.04);
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(
          rIdx % 2 === 0 ? kaleidoscope.palettePrimary : kaleidoscope.paletteSecondary,
          dark ? 0.28 - rIdx * 0.03 : 0.24 - rIdx * 0.03,
        );
        ctx.lineWidth = 1;
        ctx.setLineDash(rIdx % 2 === 1 ? [3, 5] : []);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 6. Calm closed-eye center pearl
      const coreR = maxR * (0.095 + breath * 0.025);
      const coreGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreR * 1.8);
      coreGrad.addColorStop(0, hexToRgba('#fff4dc', dark ? 0.85 : 0.92));
      coreGrad.addColorStop(0.55, hexToRgba(kaleidoscope.palettePrimary, dark ? 0.55 : 0.48));
      coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (isAnimating && !reducedMotion) {
        phase += 0.022;
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [audioEngine, bondLens, isAnimating, kaleidoscope, reservoir.reservoirFillPercent, resolvedTheme]);

  return (
    <div className="space-y-1.5">
      <div className="overflow-hidden rounded-xl border border-[var(--nap-line)]">
        <canvas
          ref={canvasRef}
          data-testid="nap-kaleidoscope-canvas"
          aria-label={
            en
              ? 'Sleep reservoir kaleidoscope reflecting ambient, music, atmosphere, and noise shield layers'
              : 'Visualizador caleidoscopio del contenedor de siestas según sonido ambiente, música, atmósfera y escudo'
          }
          className="block h-52 w-full sm:h-56"
        />
      </div>
      <div className="font-ui flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums text-[var(--nap-mute)]">
        <span>
          {en ? 'Harmonic Facets:' : 'Facetas armónicas:'} {kaleidoscope.petalCount} ·{' '}
          {en ? 'Cradle Rings:' : 'Anillos de cuna:'} {kaleidoscope.innerRingCount}
        </span>
        <span>
          {en ? 'Acoustic Harmony:' : 'Armonía del contenedor:'}{' '}
          <strong className="text-[var(--nap-ink)]">{kaleidoscope.harmonyScore}%</strong>
        </span>
      </div>
    </div>
  );
}
