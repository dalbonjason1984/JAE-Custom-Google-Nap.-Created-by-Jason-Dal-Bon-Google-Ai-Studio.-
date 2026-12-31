import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { detectDndSupport, isBrowserDndActive, releaseBrowserDnd } from './dndMode';
import {
  AMBIENT_OPTIONS,
  DEFAULT_DEVICE,
  DEFAULT_GENERAL,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  DEFAULT_SOUND_ENHANCER,
  calculateNapTelemetry,
  loadNapSettings,
  saveNapSettings,
  type NapRecord,
} from './napLogic';
import {
  computeWindGustFreqHz,
  formatThunderSummary,
  generateThunderEventParams,
} from './rainStormAudio';
import { buildFullBackupPayload, getFullBackupFilename } from './telemetryExport';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

function makeSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Advanced Storm Synthesis & Dynamic Thunder', () => {
  it('includes storm in AMBIENT_OPTIONS with bilingual labels', () => {
    const storm = AMBIENT_OPTIONS.find((opt) => opt.value === 'storm');
    assert.ok(storm);
    assert.equal(storm.es, 'Tormenta');
    assert.equal(storm.en, 'Storm');
  });

  it('generates bounded stereo-panned randomized thunder events', () => {
    const rng = makeSeededRandom(42);
    const events = Array.from({ length: 20 }, (_, i) =>
      generateThunderEventParams(72, 1600, rng, 1_700_000_000_000 + i * 1000),
    );

    const uniqueDurations = new Set(events.map((e) => e.durationSec));
    const uniquePans = new Set(events.map((e) => e.panStart));
    assert.ok(uniqueDurations.size > 5, 'thunder durations should vary dynamically');
    assert.ok(uniquePans.size > 5, 'thunder stereo pan positions should vary dynamically');

    for (const ev of events) {
      assert.ok(ev.distance >= 0.12 && ev.distance <= 1);
      assert.ok(ev.panStart >= -0.88 && ev.panStart <= 0.88);
      assert.ok(ev.panEnd >= -0.88 && ev.panEnd <= 0.88);
      assert.ok(ev.durationSec >= 4.4 && ev.durationSec <= 10.5);
      assert.ok(ev.peakGain >= 0.14 && ev.peakGain <= 0.56);
      assert.ok(ev.cutoffPeakHz >= 110 && ev.cutoffPeakHz <= 420);
      if (ev.hasEchoTail) {
        assert.ok(ev.echoDelaySec > 1);
        assert.ok(ev.echoGain > 0 && ev.echoGain <= 0.28);
      }
      const esSummary = formatThunderSummary(ev, 'es');
      const enSummary = formatThunderSummary(ev, 'en');
      assert.ok(esSummary.includes('s'));
      assert.ok(enSummary.includes('s'));
    }
  });

  it('computes safe wind-gust bandpass frequency from cutoff', () => {
    assert.equal(computeWindGustFreqHz(400), 198);
    assert.ok(computeWindGustFreqHz(6000) <= 580);
  });
});

describe('Auto DND (No Molestias) support & settings persistence', () => {
  it('detects capabilities gracefully in non-browser environment', () => {
    const info = detectDndSupport();
    assert.equal(info.hasDocument, false);
    assert.equal(info.supported, false);
    assert.equal(info.summaryEs, 'No soportado en este navegador');
    releaseBrowserDnd();
    assert.equal(isBrowserDndActive(), false);
  });

  it('defaults autoDnd to false and persists toggled value cleanly', () => {
    const storage = makeMemoryStorage();
    assert.equal(DEFAULT_SETTINGS.autoDnd, false);
    assert.equal(loadNapSettings(storage).autoDnd, false);

    saveNapSettings(storage, { ...DEFAULT_SETTINGS, amb: 'storm', autoDnd: true });
    const loaded = loadNapSettings(storage);
    assert.equal(loaded.amb, 'storm');
    assert.equal(loaded.autoDnd, true);
  });
});

describe('Full History & Telemetry JSON Export', () => {
  it('builds a structured backup payload with summary metrics', () => {
    const history: NapRecord[] = [
      {
        s: 1_760_000_000_000,
        min: 30,
        loc: '',
        q: 5,
        amb: 'storm',
        mus: 'lull',
        wake: 'soft',
      },
      {
        s: 1_760_086_400_000,
        min: 45,
        loc: '',
        q: 4,
        amb: 'rain',
        mus: 'none',
        wake: 'bells',
      },
    ];
    const telemetry = calculateNapTelemetry(history, 30, 1_760_086_400_000);

    const payload = buildFullBackupPayload({
      history,
      telemetry,
      settings: { ...DEFAULT_SETTINGS, amb: 'storm', autoDnd: true },
      enhancer: DEFAULT_SOUND_ENHANCER,
      general: DEFAULT_GENERAL,
      profile: DEFAULT_PROFILE,
      device: DEFAULT_DEVICE,
      monitorDevices: [],
      smartAnalysis: null,
      exportedAtMs: Date.UTC(2026, 11, 29, 12, 0, 0),
    });

    assert.equal(payload.schemaVersion, 'google-nap-backup/v1');
    assert.equal(payload.exportedAt, '2026-12-29T12:00:00.000Z');
    assert.equal(payload.summary.totalNaps, 2);
    assert.equal(payload.summary.ratedNaps, 2);
    assert.equal(payload.summary.totalMinutes, 75);
    assert.equal(payload.summary.averageMinutes, 37.5);
    assert.equal(payload.summary.averageRating, 4.5);
    assert.equal(payload.summary.ambientSound, 'storm');
    assert.equal(payload.summary.autoDndEnabled, true);
    assert.equal(payload.history.length, 2);
    assert.equal(payload.telemetry.totalNaps, 2);
    assert.equal(
      getFullBackupFilename(Date.UTC(2026, 11, 29, 12, 0, 0)),
      'google-nap-history-telemetry-2026-12-29.json',
    );
  });
});
