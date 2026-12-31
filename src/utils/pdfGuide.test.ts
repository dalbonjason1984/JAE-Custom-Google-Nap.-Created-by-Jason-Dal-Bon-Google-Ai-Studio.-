import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SOUND_ENHANCER,
  type NapTelemetry,
} from './napLogic';
import {
  DSP_CONCEPT_GLOSSARY,
  FOCUS_MODE_DOCS,
  SIGNAL_CHAIN_STAGES,
  STUDIO_DELIVERY_SPEC_DOCS,
  computePerceptualResponseCurve,
  evaluateStudioThreeModules,
  exportTechnicalAudioPdf,
  generateGoogleNapPdfBytes,
} from './pdfGuide';

function decodePdfAscii(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

const SAMPLE_TELEMETRY: NapTelemetry = {
  totalNaps: 6,
  totalMinutes: 195,
  averageMinutes: 33,
  todayMinutes: 45,
  goalProgressPercent: 75,
  powerNapsCount: 3,
  deepNapsCount: 3,
  averageRating: 4.8,
  ratedCount: 5,
  favoriteAmbient: 'rain',
  geoTaggedCount: 2,
};

describe('pdfGuide documentation & perceptual curve math', () => {
  it('defines the 4 ordered Signal Chain stages from INPUT to OUT / PROTECT', () => {
    assert.deepEqual(
      SIGNAL_CHAIN_STAGES.map((s) => s.id),
      ['input', 'mix', 'enhance', 'output'],
    );
    for (const stage of SIGNAL_CHAIN_STAGES) {
      assert.ok(stage.esMechanism.length > 20);
      assert.ok(stage.enMechanism.length > 20);
      assert.ok(stage.nodes.length >= 4);
    }
  });

  it('documents AV, Audio Focus, and Visual Only modes plus core DSP & GPS concepts', () => {
    assert.deepEqual(
      FOCUS_MODE_DOCS.map((m) => m.id),
      ['av', 'audio', 'visual'],
    );
    const ids = DSP_CONCEPT_GLOSSARY.map((item) => item.id);
    for (const required of [
      'biquad_bandpass',
      'leaky_integrator',
      'lfo',
      'dual_osc',
      'triangle_2f',
      'gps_telemetry',
      'perceptual_coding',
    ]) {
      assert.ok(ids.includes(required), `Missing glossary item ${required}`);
    }
  });

  it('computes perceptual spectral curve showing anti-buzz dip, 225Hz warmth boost, and 2750Hz de-harsh cut', () => {
    const curve = computePerceptualResponseCurve({
      ...DEFAULT_SOUND_ENHANCER,
      antiBuzzPercent: 80,
      warmthPercent: 90,
      antiPointyPercent: 85,
      calmnessPercent: 75,
      highCutHz: 2800,
    });
    assert.ok(curve.length >= 12);
    const p100 = curve.find((p) => p.freqHz === 100);
    const p225 = curve.find((p) => p.freqHz === 225);
    const p2750 = curve.find((p) => p.freqHz === 2750);
    const p13k = curve.find((p) => p.freqHz === 13000);
    assert.ok(p100 && p100.db < -3, '100Hz anti-buzz dip applied');
    assert.ok(p225 && p225.db > 1, '225Hz warmth boost preserved');
    assert.ok(p2750 && p2750.db < -5, '2750Hz de-harsh cut attenuated');
    assert.ok(p13k && p13k.db < -8, 'High-frequency lowpass rolloff protects ears');
  });
});

describe('generateGoogleNapPdfBytes & exportTechnicalAudioPdf', () => {
  it('emits a valid %PDF-1.4 document with signal chain vector map and consistent xref offsets in Spanish', () => {
    const bytes = generateGoogleNapPdfBytes({
      lang: 'es',
      mode: 'audio',
      settings: {
        ...DEFAULT_SETTINGS,
        amb: 'rain',
        atmosphere: 'forest',
        atmosphereVol: 55,
        latencyMin: 5,
      },
      enhancer: {
        ...DEFAULT_SOUND_ENHANCER,
        antiPointyPercent: 72,
        antiBuzzPercent: 60,
        calmnessPercent: 78,
        scenePrompt: 'Lluvia tibia en el bosque con calma',
      },
      telemetry: SAMPLE_TELEMETRY,
      ownerName: 'Jason Dal Bon',
    });

    const text = decodePdfAscii(bytes);
    assert.ok(text.startsWith('%PDF-1.4\n'), 'Must begin with %PDF-1.4 header');
    assert.ok(text.endsWith('%%EOF'), 'Must end with %%EOF marker');
    assert.ok(text.includes('xref\n'), 'Must include xref table');
    assert.ok(text.includes('startxref\n'), 'Must include startxref pointer');

    const startXrefMatch = text.match(/startxref\n(\d+)\n%%EOF$/);
    assert.ok(startXrefMatch, 'startxref numeric offset present');
    const xrefOffset = Number(startXrefMatch[1]);
    assert.equal(text.slice(xrefOffset, xrefOffset + 5), 'xref\n');

    const obj1Match = text.match(/\n(\d{10}) 00000 n \n/);
    assert.ok(obj1Match, 'xref entry for object 1 exists');
    const obj1Offset = Number(obj1Match[1]);
    assert.equal(text.slice(obj1Offset, obj1Offset + 8), '1 0 obj\n');

    assert.ok(text.includes('01. INPUT') && text.includes('03. ENHANCER'));
    assert.ok(text.includes('INPUT -> MIX -> ENHANCER -> OUT'));
    assert.ok(text.includes('Dedicated to Jancy & Matilda'));
    assert.ok(text.includes('App web de archivo unico'));
    assert.ok(!/\bpwa\b/i.test(text), 'PDF must not label architecture as PWA');
    assert.ok(!/biometr/i.test(text), 'PDF must not mention biometric terms');
    assert.ok(text.includes('Anti-Punzudo: 72%'));
    assert.ok(text.includes('Telemetria Local: 6 sesion'));
    assert.ok(/\\[0-3][0-7]{2}/.test(text), 'Spanish Latin-1 characters encoded as WinAnsi octal');
  });

  it('supports English edition & returns deterministic PDF filename from exportTechnicalAudioPdf', () => {
    const filename = exportTechnicalAudioPdf({
      lang: 'en',
      mode: 'av',
      settings: {
        ...DEFAULT_SETTINGS,
        amb: 'ocean',
        mus: 'lull',
        noiseShield: 'heavy',
      },
      telemetry: SAMPLE_TELEMETRY,
    });
    assert.equal(filename, 'google-nap-signal-chain-dsp-guide-en.pdf');

    const bytes = generateGoogleNapPdfBytes({
      lang: 'en',
      mode: 'av',
      settings: {
        ...DEFAULT_SETTINGS,
        amb: 'ocean',
        mus: 'lull',
        noiseShield: 'heavy',
      },
      telemetry: SAMPLE_TELEMETRY,
    });
    const text = decodePdfAscii(bytes);
    assert.ok(text.startsWith('%PDF-1.4\n'));
    assert.ok(text.endsWith('%%EOF'));
    assert.ok(text.includes('Edition: EN'));
    assert.ok(text.includes('Single-file web app'));
    assert.ok(!/\bpwa\b/i.test(text), 'English PDF must not label architecture as PWA');
    assert.ok(!/biometr/i.test(text), 'English PDF must not mention biometric terms');
    assert.ok(text.includes('Base Ambient: Ocean'));
    assert.ok(text.includes('Telemetry Reservoir: 6 session'));
    assert.ok(text.includes('Biquad Bandpass & Lowpass'));
    assert.ok(text.includes('Studio HUD Three Modules, Delivery Specs & Calibration Activation'));
  });
});

describe('Studio 3-module change evaluation, Delivery Specs & Calibration activation', () => {
  it('documents all 6 Delivery Specs with live vs locked mutability', () => {
    assert.deepEqual(
      STUDIO_DELIVERY_SPEC_DOCS.map((s) => s.id),
      ['format', 'loudness', 'peak', 'stereo', 'listener', 'bandpass'],
    );
    const liveCount = STUDIO_DELIVERY_SPEC_DOCS.filter((s) => s.mutability === 'reactive').length;
    const lockedCount = STUDIO_DELIVERY_SPEC_DOCS.filter((s) => s.mutability === 'locked').length;
    assert.equal(liveCount, 4);
    assert.equal(lockedCount, 2);
  });

  it('evaluates live changes, Dual L/R stereo on binaural, and SFX Calibration activation text', () => {
    const standby = evaluateStudioThreeModules({
      settings: { ...DEFAULT_SETTINGS, amb: 'rain', mus: 'lull', noiseShield: 'balanced' },
      enhancer: DEFAULT_SOUND_ENHANCER,
      effectiveLowHz: 47,
      effectiveHighHz: 3000,
      estimatedLufs: -18,
      sampleRateKhz: 48,
      mode: 'av',
      calibrationActive: false,
      activeLayerCount: 3,
    });
    assert.equal(standby.stereoModeLabel, 'Mid/Side');
    assert.equal(standby.modules.length, 3);
    assert.ok(standby.sfxActivationEn.includes('Standby'));

    const calibrated = evaluateStudioThreeModules({
      settings: { ...DEFAULT_SETTINGS, amb: 'binaural', mus: 'lull', noiseShield: 'heavy' },
      enhancer: DEFAULT_SOUND_ENHANCER,
      effectiveLowHz: 52,
      effectiveHighHz: 2600,
      estimatedLufs: -19.4,
      sampleRateKhz: 48,
      mode: 'audio',
      calibrationActive: true,
      activeLayerCount: 4,
    });
    assert.equal(calibrated.stereoModeLabel, 'Dual L/R');
    assert.ok(calibrated.calibrationStatusEn.includes('-19.4 LUFS @ 48kHz'));
    assert.ok(calibrated.sfxActivationEn.includes('Calibration Active under SFX Layers'));
    assert.ok(calibrated.sfxActivationEn.includes('4 active bus(es)'));
    assert.ok(calibrated.modules[1].enStatusLabel.includes('LIVE LOCKED'));
  });
});

