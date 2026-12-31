export type BinauralBandId = 'delta' | 'theta' | 'alpha';

export interface BinauralBandSpec {
  id: BinauralBandId;
  labelEs: string;
  labelEn: string;
  minHz: number;
  maxHz: number;
  defaultBeatHz: number;
  defaultCarrierHz: number;
  descEs: string;
  descEn: string;
}

export interface BinauralPreset {
  id: string;
  band: BinauralBandId;
  labelEs: string;
  labelEn: string;
  beatHz: number;
  carrierHz: number;
  mixPercent: number;
  benefitEs: string;
  benefitEn: string;
}

export const BINAURAL_AM_MIN_HZ = 0.1;
export const BINAURAL_AM_MAX_HZ = 8;
export const BINAURAL_AM_MAX_DEPTH = 80;

export const BINAURAL_BANDS: Record<BinauralBandId, BinauralBandSpec> = {
  delta: {
    id: 'delta',
    labelEs: 'Delta (0.5–4 Hz)',
    labelEn: 'Delta (0.5–4 Hz)',
    minHz: 0.5,
    maxHz: 4,
    defaultBeatHz: 2,
    defaultCarrierHz: 144,
    descEs: 'Sueño profundo reparador, recuperación física y reposo de ondas lentas.',
    descEn: 'Deep restorative sleep, physical recovery, and slow-wave rest.',
  },
  theta: {
    id: 'theta',
    labelEs: 'Theta (4–8 Hz)',
    labelEn: 'Theta (4–8 Hz)',
    minHz: 4,
    maxHz: 8,
    defaultBeatHz: 6,
    defaultCarrierHz: 180,
    descEs: 'Transición profunda hacia el descanso, ensoñación tranquila y calma meditativa.',
    descEn: 'Deep transition into rest, serene daydreaming, and meditative calm.',
  },
  alpha: {
    id: 'alpha',
    labelEs: 'Alfa (8–12 Hz)',
    labelEn: 'Alpha (8–12 Hz)',
    minHz: 8,
    maxHz: 12,
    defaultBeatHz: 10,
    defaultCarrierHz: 200,
    descEs: 'Relajación lúcida y sin tensión, ideal para desconectar antes de dormir.',
    descEn: 'Awake, effortless relaxation ideal for unwinding before sleep.',
  },
};

export const BINAURAL_PRESETS: ReadonlyArray<BinauralPreset> = [
  {
    id: 'delta_deep',
    band: 'delta',
    labelEs: 'Delta 1.5 Hz',
    labelEn: 'Delta 1.5 Hz',
    beatHz: 1.5,
    carrierHz: 136,
    mixPercent: 26,
    benefitEs: 'Sueño profundo',
    benefitEn: 'Deep sleep',
  },
  {
    id: 'delta_restore',
    band: 'delta',
    labelEs: 'Delta 2.5 Hz',
    labelEn: 'Delta 2.5 Hz',
    beatHz: 2.5,
    carrierHz: 148,
    mixPercent: 25,
    benefitEs: 'Recuperación lenta',
    benefitEn: 'Slow recovery',
  },
  {
    id: 'theta_deep',
    band: 'theta',
    labelEs: 'Theta 4.5 Hz',
    labelEn: 'Theta 4.5 Hz',
    beatHz: 4.5,
    carrierHz: 164,
    mixPercent: 26,
    benefitEs: 'Descenso profundo',
    benefitEn: 'Deep drift',
  },
  {
    id: 'theta_calm',
    band: 'theta',
    labelEs: 'Theta 6.0 Hz',
    labelEn: 'Theta 6.0 Hz',
    beatHz: 6,
    carrierHz: 180,
    mixPercent: 24,
    benefitEs: 'Calma interior',
    benefitEn: 'Meditative calm',
  },
  {
    id: 'alpha_unwind',
    band: 'alpha',
    labelEs: 'Alfa 8.5 Hz',
    labelEn: 'Alpha 8.5 Hz',
    beatHz: 8.5,
    carrierHz: 196,
    mixPercent: 22,
    benefitEs: 'Suelta tensión',
    benefitEn: 'Gentle unwind',
  },
  {
    id: 'alpha_balance',
    band: 'alpha',
    labelEs: 'Alfa 10.0 Hz',
    labelEn: 'Alpha 10.0 Hz',
    beatHz: 10,
    carrierHz: 210,
    mixPercent: 20,
    benefitEs: 'Equilibrio sereno',
    benefitEn: 'Balanced calm',
  },
];

export function clampBinauralBeatHz(beatHz: number, band: BinauralBandId): number {
  const spec = BINAURAL_BANDS[band];
  if (!Number.isFinite(beatHz)) return spec.defaultBeatHz;
  const clamped = Math.min(spec.maxHz, Math.max(spec.minHz, beatHz));
  return Math.round(clamped * 2) / 2;
}

export function clampBinauralCarrierHz(carrierHz: number): number {
  if (!Number.isFinite(carrierHz)) return 180;
  return Math.round(Math.min(320, Math.max(120, carrierHz)));
}

export function clampBinauralMixPercent(mixPercent: number): number {
  if (!Number.isFinite(mixPercent)) return 24;
  return Math.round(Math.min(60, Math.max(5, mixPercent)));
}

export function clampBinauralAmRateHz(rateHz: number): number {
  if (!Number.isFinite(rateHz)) return 0.25;
  const clamped = Math.min(BINAURAL_AM_MAX_HZ, Math.max(BINAURAL_AM_MIN_HZ, rateHz));
  return Math.round(clamped * 10) / 10;
}

export function clampBinauralAmDepthPercent(depthPercent: number): number {
  if (!Number.isFinite(depthPercent)) return 32;
  return Math.round(Math.min(BINAURAL_AM_MAX_DEPTH, Math.max(0, depthPercent)));
}

/**
 * Computes safe non-clipping center gain and LFO amplitude for multiplicative
 * real-time amplitude modulation (oscillates smoothly between [1 - depth, 1.0]).
 */
export function computeAmGainBounds(
  enabled: boolean,
  depthPercent: number,
): { centerGain: number; lfoGain: number; minGain: number; maxGain: number } {
  if (!enabled) {
    return { centerGain: 1, lfoGain: 0, minGain: 1, maxGain: 1 };
  }
  const safeDepth = clampBinauralAmDepthPercent(depthPercent) / 100;
  const lfoGain = Number((safeDepth / 2).toFixed(4));
  const centerGain = Number((1 - lfoGain).toFixed(4));
  return {
    centerGain,
    lfoGain,
    minGain: Number((1 - safeDepth).toFixed(4)),
    maxGain: 1,
  };
}

export function computeBinauralPair(
  carrierHz: number,
  beatHz: number,
): { leftHz: number; rightHz: number; beatHz: number } {
  const safeCarrier = clampBinauralCarrierHz(carrierHz);
  const safeBeat = Math.min(12, Math.max(0.5, Number.isFinite(beatHz) ? beatHz : 6));
  const half = safeBeat / 2;
  return {
    leftHz: Number((safeCarrier - half).toFixed(2)),
    rightHz: Number((safeCarrier + half).toFixed(2)),
    beatHz: Number(safeBeat.toFixed(1)),
  };
}

export function classifyBinauralBand(beatHz: number): BinauralBandId {
  if (beatHz < 4) return 'delta';
  if (beatHz < 8) return 'theta';
  return 'alpha';
}
