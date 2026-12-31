import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BINAURAL_BANDS,
  BINAURAL_PRESETS,
  clampBinauralAmDepthPercent,
  clampBinauralAmRateHz,
  clampBinauralBeatHz,
  clampBinauralCarrierHz,
  clampBinauralMixPercent,
  classifyBinauralBand,
  computeAmGainBounds,
  computeBinauralPair,
} from './binauralAudio';
import {
  DEFAULT_SOUND_ENHANCER,
  clampSoundEnhancerConfig,
  type NapRecord,
} from './napLogic';
import {
  buildWeeklyNapTrends,
  formatWeekKey,
  getLocalWeekStartMs,
} from './weeklyTrends';

function makeNap(dateIso: string, min: number, q: number): NapRecord {
  const s = new Date(dateIso).getTime();
  return {
    s,
    min,
    q,
    loc: 'Casa',
    amb: 'rain',
    mus: 'lull',
    noiseShield: 'balanced',
    mood: 'calm_care',
  };
}

describe('weeklyTrends', () => {
  it('aligns local week start to Monday midnight', () => {
    // Sunday Dec 27, 2026 -> Monday Dec 21, 2026
    const sunday = new Date(2026, 11, 27, 15, 30, 0).getTime();
    const mondayStart = getLocalWeekStartMs(sunday);
    assert.equal(formatWeekKey(mondayStart), '2026-12-21');
    const d = new Date(mondayStart);
    assert.equal(d.getDay(), 1);
    assert.equal(d.getHours(), 0);
    assert.equal(d.getMinutes(), 0);
  });

  it('handles empty history gracefully with consecutive zeroed buckets', () => {
    const now = new Date(2026, 11, 28, 10, 0, 0).getTime();
    const summary = buildWeeklyNapTrends([], 4, now);
    assert.equal(summary.buckets.length, 4);
    assert.equal(summary.napsInRange, 0);
    assert.equal(summary.activeWeeksCount, 0);
    assert.equal(summary.avgQualityInRange, null);
    assert.equal(summary.bestWeek, null);
    assert.equal(summary.durationDeltaPercent, null);
  });

  it('aggregates duration, rated quality, best week, and out-of-range counts accurately', () => {
    // Current week starts Monday 2026-12-28
    const now = new Date(2026, 11, 28, 12, 0, 0).getTime();
    const history: NapRecord[] = [
      // Current week (2026-12-28): 2 naps, 1 unrated
      makeNap('2026-12-28T13:00:00', 40, 5),
      makeNap('2026-12-28T16:00:00', 20, 0),
      // 1 week ago (2026-12-21): 2 naps, avg 4.5★
      makeNap('2026-12-22T14:00:00', 30, 4),
      makeNap('2026-12-26T15:00:00', 50, 5),
      // 3 weeks ago (2026-12-07): 1 nap, avg 3.0★
      makeNap('2026-12-09T14:00:00', 40, 3),
      // Outside 4-week window (2026-11-01)
      makeNap('2026-11-01T14:00:00', 25, 4),
    ];

    const summary = buildWeeklyNapTrends(history, 4, now);
    assert.equal(summary.buckets.length, 4);
    assert.equal(summary.napsInRange, 5);
    assert.equal(summary.outsideRangeCount, 1);
    assert.equal(summary.totalMinutesInRange, 180);
    assert.equal(summary.activeWeeksCount, 3);
    assert.equal(summary.avgWeeklyMinutes, 60);
    assert.equal(summary.avgNapMinutesInRange, 36);
    // Rated naps: 5, 4, 5, 3 -> avg 17/4 = 4.25 -> rounded 4.3
    assert.equal(summary.avgQualityInRange, 4.3);

    // Current week has avgQuality 5.0 (unrated nap excluded!) so it's the best week
    assert.equal(summary.bestWeek?.weekKey, '2026-12-28');
    assert.equal(summary.bestWeek?.avgQuality, 5);
    assert.equal(summary.bestWeek?.totalMinutes, 60);
    assert.equal(summary.bestWeek?.avgMinutes, 30);

    // First half (wk 2026-12-07: 40 + wk 2026-12-14: 0) = 40
    // Second half (wk 2026-12-21: 80 + wk 2026-12-28: 60) = 140 -> +250%
    assert.equal(summary.durationDeltaPercent, 250);
  });
});

describe('binauralAudio', () => {
  it('keeps all presets strictly within their Theta or Alpha band bounds', () => {
    for (const preset of BINAURAL_PRESETS) {
      const spec = BINAURAL_BANDS[preset.band];
      assert.ok(preset.beatHz >= spec.minHz && preset.beatHz <= spec.maxHz);
      assert.equal(clampBinauralCarrierHz(preset.carrierHz), preset.carrierHz);
      assert.equal(clampBinauralMixPercent(preset.mixPercent), preset.mixPercent);
    }
  });

  it('computes centered stereo L/R oscillator pair for Delta, Theta, and Alpha', () => {
    const delta = computeBinauralPair(144, 2);
    assert.deepEqual(delta, { leftHz: 143, rightHz: 145, beatHz: 2 });

    const theta = computeBinauralPair(180, 6);
    assert.deepEqual(theta, { leftHz: 177, rightHz: 183, beatHz: 6 });

    const alpha = computeBinauralPair(200, 10);
    assert.deepEqual(alpha, { leftHz: 195, rightHz: 205, beatHz: 10 });
  });

  it('clamps out-of-range beat, carrier, mix, and AM values safely', () => {
    assert.equal(clampBinauralBeatHz(0.1, 'delta'), 0.5);
    assert.equal(clampBinauralBeatHz(7, 'delta'), 4);
    assert.equal(clampBinauralBeatHz(2, 'theta'), 4);
    assert.equal(clampBinauralBeatHz(14, 'theta'), 8);
    assert.equal(clampBinauralBeatHz(5, 'alpha'), 8);
    assert.equal(clampBinauralBeatHz(18, 'alpha'), 12);
    assert.equal(clampBinauralCarrierHz(60), 120);
    assert.equal(clampBinauralCarrierHz(500), 320);
    assert.equal(clampBinauralMixPercent(1), 5);
    assert.equal(clampBinauralMixPercent(99), 60);
    assert.equal(clampBinauralAmRateHz(0.01), 0.1);
    assert.equal(clampBinauralAmRateHz(12), 8);
    assert.equal(clampBinauralAmDepthPercent(-5), 0);
    assert.equal(clampBinauralAmDepthPercent(95), 80);
    assert.equal(classifyBinauralBand(1.5), 'delta');
    assert.equal(classifyBinauralBand(6), 'theta');
    assert.equal(classifyBinauralBand(8), 'alpha');
  });

  it('computes non-clipping real-time AM gain bounds', () => {
    const off = computeAmGainBounds(false, 60);
    assert.deepEqual(off, { centerGain: 1, lfoGain: 0, minGain: 1, maxGain: 1 });

    const on = computeAmGainBounds(true, 40);
    assert.equal(on.centerGain, 0.8);
    assert.equal(on.lfoGain, 0.2);
    assert.equal(on.minGain, 0.6);
    assert.equal(on.maxGain, 1);
  });

  it('clamps and persists Delta and AM binaural fields cleanly in SoundEnhancerConfig', () => {
    const cfg = clampSoundEnhancerConfig({
      ...DEFAULT_SOUND_ENHANCER,
      binauralEnabled: true,
      binauralBand: 'delta',
      binauralBeatHz: 1.5,
      binauralCarrierHz: 136,
      binauralMixPercent: 28,
      binauralAmEnabled: true,
      binauralAmRateHz: 1.5,
      binauralAmDepthPercent: 44,
    });
    assert.equal(cfg.binauralEnabled, true);
    assert.equal(cfg.binauralBand, 'delta');
    assert.equal(cfg.binauralBeatHz, 1.5);
    assert.equal(cfg.binauralCarrierHz, 136);
    assert.equal(cfg.binauralMixPercent, 28);
    assert.equal(cfg.binauralAmEnabled, true);
    assert.equal(cfg.binauralAmRateHz, 1.5);
    assert.equal(cfg.binauralAmDepthPercent, 44);

    const defaults = clampSoundEnhancerConfig({});
    assert.equal(defaults.binauralEnabled, false);
    assert.equal(defaults.binauralBand, 'theta');
    assert.equal(defaults.binauralBeatHz, 6);
    assert.equal(defaults.binauralAmEnabled, false);
    assert.equal(defaults.binauralAmRateHz, 0.3);
    assert.equal(defaults.binauralAmDepthPercent, 32);
  });
});

import {
  RAIN_CUTOFF_MAX_HZ,
  RAIN_CUTOFF_MIN_HZ,
  RAIN_STORM_PRESETS,
  clampRainCutoffHz,
  clampRainIntensityPercent,
  clampRainStormMixPercent,
  clampStormIntensityPercent,
  computeRainDropletFreqHz,
  computeThunderIntervalRangeMs,
  describeRainCutoffTone,
} from './rainStormAudio';

describe('rainStormAudio', () => {
  it('keeps all rain and storm presets inside valid acoustic cutoff and intensity ranges', () => {
    for (const p of RAIN_STORM_PRESETS) {
      assert.ok(p.cutoffHz >= RAIN_CUTOFF_MIN_HZ && p.cutoffHz <= RAIN_CUTOFF_MAX_HZ);
      assert.equal(clampRainCutoffHz(p.cutoffHz), p.cutoffHz);
      assert.equal(clampRainIntensityPercent(p.rainIntensityPercent), p.rainIntensityPercent);
      assert.equal(clampStormIntensityPercent(p.stormIntensityPercent), p.stormIntensityPercent);
      assert.equal(clampRainStormMixPercent(p.mixPercent), p.mixPercent);
    }
  });

  it('clamps out-of-range cutoff, intensity, storm, and mix controls safely', () => {
    assert.equal(clampRainCutoffHz(100), RAIN_CUTOFF_MIN_HZ);
    assert.equal(clampRainCutoffHz(15000), RAIN_CUTOFF_MAX_HZ);
    assert.equal(clampRainIntensityPercent(0), 10);
    assert.equal(clampRainIntensityPercent(150), 100);
    assert.equal(clampStormIntensityPercent(-20), 0);
    assert.equal(clampStormIntensityPercent(120), 100);
    assert.equal(clampRainStormMixPercent(1), 5);
    assert.equal(clampRainStormMixPercent(99), 80);
  });

  it('couples droplet bandpass frequency safely below the independent rain cutoff', () => {
    for (const hz of [400, 900, 1850, 3200, 6000]) {
      const droplet = computeRainDropletFreqHz(hz);
      assert.ok(droplet <= hz, `droplet ${droplet}Hz must stay <= cutoff ${hz}Hz`);
      assert.ok(droplet > 0);
    }
    assert.equal(describeRainCutoffTone(600, 'es'), 'Profunda y velada');
    assert.equal(describeRainCutoffTone(1500, 'en'), 'Warm & sheltered');
    assert.equal(describeRainCutoffTone(4500, 'en'), 'Crisp open rainfall');
  });

  it('calibrates thunder interval spacing gently and persists rain/storm config', () => {
    const gentle = computeThunderIntervalRangeMs(10);
    const strong = computeThunderIntervalRangeMs(90);
    assert.ok(strong.minMs < gentle.minMs);
    assert.ok(strong.minMs >= 9000);

    const cfg = clampSoundEnhancerConfig({
      ...DEFAULT_SOUND_ENHANCER,
      rainStormEnabled: true,
      rainCutoffHz: 1450,
      rainIntensityPercent: 72,
      stormIntensityPercent: 60,
      rainStormMixPercent: 54,
    });
    assert.equal(cfg.rainStormEnabled, true);
    assert.equal(cfg.rainCutoffHz, 1450);
    assert.equal(cfg.rainIntensityPercent, 72);
    assert.equal(cfg.stormIntensityPercent, 60);
    assert.equal(cfg.rainStormMixPercent, 54);
  });
});

