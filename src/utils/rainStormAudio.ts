export interface RainStormPreset {
  id: string;
  labelEs: string;
  labelEn: string;
  descEs: string;
  descEn: string;
  cutoffHz: number;
  rainIntensityPercent: number;
  stormIntensityPercent: number;
  mixPercent: number;
}

export const RAIN_CUTOFF_MIN_HZ = 400;
export const RAIN_CUTOFF_MAX_HZ = 6000;

export const RAIN_STORM_PRESETS: ReadonlyArray<RainStormPreset> = [
  {
    id: 'warm_drizzle',
    labelEs: 'Llovizna tibia',
    labelEn: 'Warm Drizzle',
    descEs: 'Suave y velada',
    descEn: 'Soft & muffled',
    cutoffHz: 1150,
    rainIntensityPercent: 42,
    stormIntensityPercent: 0,
    mixPercent: 40,
  },
  {
    id: 'window_rain',
    labelEs: 'Lluvia en ventana',
    labelEn: 'Window Rain',
    descEs: 'Cálida y constante',
    descEn: 'Steady & warm',
    cutoffHz: 1850,
    rainIntensityPercent: 62,
    stormIntensityPercent: 18,
    mixPercent: 48,
  },
  {
    id: 'distant_storm',
    labelEs: 'Tormenta lejana',
    labelEn: 'Distant Storm',
    descEs: 'Truenos muy suaves',
    descEn: 'Soft rolling thunder',
    cutoffHz: 1450,
    rainIntensityPercent: 68,
    stormIntensityPercent: 62,
    mixPercent: 56,
  },
  {
    id: 'deep_downpour',
    labelEs: 'Aguacero profundo',
    labelEn: 'Deep Downpour',
    descEs: 'Cobertura envolvente',
    descEn: 'Lush masking bed',
    cutoffHz: 2650,
    rainIntensityPercent: 86,
    stormIntensityPercent: 44,
    mixPercent: 62,
  },
];

export function clampRainCutoffHz(hz: number): number {
  if (!Number.isFinite(hz)) return 1850;
  return Math.round(Math.min(RAIN_CUTOFF_MAX_HZ, Math.max(RAIN_CUTOFF_MIN_HZ, hz)));
}

export function clampRainIntensityPercent(pct: number): number {
  if (!Number.isFinite(pct)) return 62;
  return Math.round(Math.min(100, Math.max(10, pct)));
}

export function clampStormIntensityPercent(pct: number): number {
  if (!Number.isFinite(pct)) return 34;
  return Math.round(Math.min(100, Math.max(0, pct)));
}

export function clampRainStormMixPercent(pct: number): number {
  if (!Number.isFinite(pct)) return 48;
  return Math.round(Math.min(80, Math.max(5, pct)));
}

export function describeRainCutoffTone(
  cutoffHz: number,
  lang: 'es' | 'en',
): string {
  const safe = clampRainCutoffHz(cutoffHz);
  if (safe <= 950) {
    return lang === 'en' ? 'Deep & muffled' : 'Profunda y velada';
  }
  if (safe <= 1850) {
    return lang === 'en' ? 'Warm & sheltered' : 'Cálida y resguardada';
  }
  if (safe <= 3200) {
    return lang === 'en' ? 'Balanced natural rain' : 'Lluvia natural equilibrada';
  }
  return lang === 'en' ? 'Crisp open rainfall' : 'Lluvia abierta y nítida';
}

export function computeRainDropletFreqHz(cutoffHz: number): number {
  const safe = clampRainCutoffHz(cutoffHz);
  // Keep droplet sparkle safely below the user's independent cutoff frequency
  return Math.round(Math.min(safe * 0.82, Math.max(320, 480 + safe * 0.34)));
}

export function computeThunderIntervalRangeMs(stormIntensityPercent: number): {
  minMs: number;
  maxMs: number;
} {
  const safe = clampStormIntensityPercent(stormIntensityPercent);
  const ratio = safe / 100;
  // Higher storm intensity -> somewhat closer rolls, always calm (never chaotic)
  const minMs = Math.round(22000 - ratio * 12000);
  const maxMs = Math.round(38000 - ratio * 18000);
  return { minMs: Math.max(9000, minMs), maxMs: Math.max(16000, maxMs) };
}

export interface ThunderEventParams {
  /** Normalized distance: 0 = near rolling thunder, 1 = very distant horizon rumble */
  distance: number;
  durationSec: number;
  peakGain: number;
  /** Stereo pan sweep start and end in [-1, 1] */
  panStart: number;
  panEnd: number;
  /** Peak lowpass frequency for the rolling rumble */
  cutoffPeakHz: number;
  /** Soft muffled transient crack/pressure swell before main rumble */
  hasDistantCrack: boolean;
  crackGain: number;
  crackDelaySec: number;
  /** Secondary reverberant horizon echo */
  hasEchoTail: boolean;
  echoDelaySec: number;
  echoGain: number;
  /** Organic secondary swell factor inside the rumble envelope */
  secondaryPeakRatio: number;
  secondaryPeakAtRatio: number;
  attackSec: number;
  distanceLabelEs: string;
  distanceLabelEn: string;
  directionLabelEs: string;
  directionLabelEn: string;
  timestampMs: number;
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(1, Math.max(0, value));
}

function clampPan(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(Math.min(0.88, Math.max(-0.88, value)).toFixed(2));
}

/**
 * Generates organic, randomized, sleep-safe thunder event parameters so every
 * rumble feels spatially distinct without harsh startling spikes.
 */
export function generateThunderEventParams(
  stormIntensityPercent: number,
  rainCutoffHz: number,
  randomFn: () => number = Math.random,
  timestampMs: number = Date.now(),
): ThunderEventParams {
  const safeIntensity = clampStormIntensityPercent(stormIntensityPercent);
  const intensity = Math.min(1, Math.max(0.18, safeIntensity / 100));
  const safeCutoff = clampRainCutoffHz(rainCutoffHz);

  const r1 = clampUnit(randomFn());
  const r2 = clampUnit(randomFn());
  const r3 = clampUnit(randomFn());
  const r4 = clampUnit(randomFn());
  const r5 = clampUnit(randomFn());
  const r6 = clampUnit(randomFn());

  // Higher intensity brings occasional mid-distance rolls, keeping them soothing
  const distance = Number(
    Math.min(1, Math.max(0.12, 0.25 + (1 - intensity) * 0.4 + r1 * 0.42)).toFixed(2),
  );
  const closeness = 1 - distance;

  const durationSec = Number((4.4 + distance * 3.1 + r2 * 2.2).toFixed(2));
  const peakGain = Number(
    Math.min(0.56, Math.max(0.14, (0.16 + intensity * 0.24) * (0.58 + closeness * 0.52))).toFixed(3),
  );

  // Stereo drift across the soundstage (left→right, right→left, or gentle centered swell)
  const rawPanStart = (r3 * 2 - 1) * 0.78;
  const driftDirection = r4 > 0.5 ? 1 : -1;
  const driftAmount = 0.22 + r5 * 0.48;
  const panStart = clampPan(rawPanStart);
  const panEnd = clampPan(rawPanStart + driftDirection * driftAmount);

  const baseCeiling = Math.min(390, Math.max(125, safeCutoff * 0.25));
  const cutoffPeakHz = Math.round(
    Math.min(420, Math.max(110, baseCeiling * (0.72 + closeness * 0.42))),
  );

  // Soft low-passed crack appears occasionally on closer, stronger rolls
  const hasDistantCrack = closeness > 0.38 && r6 > 0.35;
  const crackGain = hasDistantCrack
    ? Number(Math.min(0.26, peakGain * (0.34 + closeness * 0.24)).toFixed(3))
    : 0;
  const crackDelaySec = hasDistantCrack ? Number((0.04 + r2 * 0.14).toFixed(2)) : 0;

  // Echo tail adds realistic horizon reflection
  const hasEchoTail = r5 > 0.24;
  const echoDelaySec = hasEchoTail ? Number((1.4 + distance * 1.6 + r3 * 0.85).toFixed(2)) : 0;
  const echoGain = hasEchoTail
    ? Number(Math.min(0.28, peakGain * (0.28 + distance * 0.26)).toFixed(3))
    : 0;

  const attackSec = Number((0.45 + distance * 0.72 + r4 * 0.38).toFixed(2));
  const secondaryPeakRatio = Number((0.46 + r6 * 0.34).toFixed(2));
  const secondaryPeakAtRatio = Number((0.36 + r1 * 0.22).toFixed(2));

  let distanceLabelEs = 'Lejano';
  let distanceLabelEn = 'Distant';
  if (distance < 0.38) {
    distanceLabelEs = 'Cercano suave';
    distanceLabelEn = 'Soft nearby';
  } else if (distance < 0.68) {
    distanceLabelEs = 'Medio';
    distanceLabelEn = 'Mid-range';
  }

  let directionLabelEs = 'Centro';
  let directionLabelEn = 'Center';
  const panDelta = panEnd - panStart;
  if (panDelta > 0.16) {
    directionLabelEs = 'Izq → Der';
    directionLabelEn = 'Left → Right';
  } else if (panDelta < -0.16) {
    directionLabelEs = 'Der → Izq';
    directionLabelEn = 'Right → Left';
  } else if (panStart < -0.25) {
    directionLabelEs = 'Izquierda';
    directionLabelEn = 'Left';
  } else if (panStart > 0.25) {
    directionLabelEs = 'Derecha';
    directionLabelEn = 'Right';
  }

  return {
    distance,
    durationSec,
    peakGain,
    panStart,
    panEnd,
    cutoffPeakHz,
    hasDistantCrack,
    crackGain,
    crackDelaySec,
    hasEchoTail,
    echoDelaySec,
    echoGain,
    secondaryPeakRatio,
    secondaryPeakAtRatio,
    attackSec,
    distanceLabelEs,
    distanceLabelEn,
    directionLabelEs,
    directionLabelEn,
    timestampMs,
  };
}

export function formatThunderSummary(params: ThunderEventParams, lang: 'es' | 'en'): string {
  const dist = lang === 'en' ? params.distanceLabelEn : params.distanceLabelEs;
  const dir = lang === 'en' ? params.directionLabelEn : params.directionLabelEs;
  const echo = params.hasEchoTail ? (lang === 'en' ? ' · Echo' : ' · Eco') : '';
  return `${dist} · ${dir} · ${params.durationSec.toFixed(1)}s${echo}`;
}

export function computeWindGustFreqHz(cutoffHz: number): number {
  const safe = clampRainCutoffHz(cutoffHz);
  return Math.round(Math.min(580, Math.max(190, 150 + safe * 0.12)));
}

