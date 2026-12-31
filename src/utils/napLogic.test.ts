import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BATTERY,
  DEFAULT_DEVICE,
  DEFAULT_GENERAL,
  DEFAULT_PROFILE,
  DEFAULT_PROPOSAL_CONFIG,
  DEFAULT_SETTINGS,
  DEFAULT_SOUND_ENHANCER,
  FAMILY_BOND_LENSES,
  LATENCY_OPTIONS,
  MONITOR_BRANCH_CATALOG,
  MONITOR_BRAND_CATALOG,
  NAP_MOOD_OPTIONS,
  PERSONA_STUDIO_PRESETS,
  QUICK_MOOD_PRESETS,
  STORAGE_HISTORY_KEY,
  STORAGE_SETTINGS_KEY,
  addNapRecord,
  analyzeNapTimeReservoir,
  analyzePostNapSession,
  analyzeSleepEfficiencyCorrelations,
  appendAccessLog,
  applyQuickMoodPreset,
  applyQuickSoundRefinement,
  buildNapDurationTrend,
  buildNapSessionExportFiles,
  calculateAgeSleepRecommendation,
  calculateEstimatedWakeTime,
  calculateFadeMultiplier,
  calculateHistorySummary,
  calculateNapTelemetry,
  calculatePediatricNapPlan,
  calculateProgressFraction,
  calculateRemainingSeconds,
  calculateSleptMinutes,
  clampAtmosphereVolume,
  clampChildAgeMonths,
  clampDurationMinutes,
  clampVolume,
  computeDurationFromWakeClock,
  deleteAccessLogEntry,
  deleteNapRecord,
  evaluateAmbientNoiseLevel,
  evaluateDeviceTelemetryFindings,
  exportHistoryToCsv,
  findMatchingQuickMoodPreset,
  formatCountdown,
  formatShareMessage,
  generateGoogleProposalMarkdown,
  getAtmosphereLabel,
  getNapMoodLabel,
  getRecentHistory,
  inferMonitorBranch,
  isLowBatteryWarningActive,
  loadAccessLog,
  loadBatteryConfig,
  loadBioAccessSession,
  loadDeviceConfig,
  loadGeneralConfig,
  loadGoogleProposalConfig,
  loadMonitorDevices,
  loadNapHistory,
  loadNapSettings,
  loadProfileConfig,
  loadSmartNapAnalysis,
  loadSoundEnhancerConfig,
  normalizeNapSessionAudit,
  summarizeMonitorBranches,
  syncBranchDevicesHeartbeat,
  normalizeSmartNapAnalysis,
  rateNapRecord,
  resolveTheme,
  sanitizeEndpointHint,
  sanitizeLocalMoodTag,
  saveAccessLog,
  saveBatteryConfig,
  saveBioAccessSession,
  saveDeviceConfig,
  saveGeneralConfig,
  saveGoogleProposalConfig,
  saveMonitorDevices,
  saveNapHistory,
  saveNapSettings,
  saveProfileConfig,
  saveSmartNapAnalysis,
  saveSoundEnhancerConfig,
  updateNapNote,
  validateBioAccessEmails,
  type MonitorDevice,
  type NapRecord,
  type StorageLike,
} from './napLogic.ts';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

describe('napLogic countdown, progress, and duration helpers', () => {
  it('formats seconds into MM:SS and H:MM:SS cleanly', () => {
    assert.equal(formatCountdown(0), '00:00');
    assert.equal(formatCountdown(59), '00:59');
    assert.equal(formatCountdown(900), '15:00');
    assert.equal(formatCountdown(3600), '1:00:00');
    assert.equal(formatCountdown(5405), '1:30:05');
  });

  it('calculates remaining seconds with ceiling and zero floor', () => {
    assert.equal(calculateRemainingSeconds(10000, 9001), 1);
    assert.equal(calculateRemainingSeconds(10000, 10000), 0);
    assert.equal(calculateRemainingSeconds(10000, 15000), 0);
  });

  it('calculates slept minutes from planned total and remaining ms', () => {
    const totalMs = 30 * 60_000;
    assert.equal(calculateSleptMinutes(totalMs, totalMs - 5_000), 1);
    assert.equal(calculateSleptMinutes(totalMs, 15 * 60_000), 15);
    assert.equal(calculateSleptMinutes(totalMs, 0), 30);
  });

  it('calculates normalized progress fraction', () => {
    assert.equal(calculateProgressFraction(0, 0), 0);
    assert.equal(calculateProgressFraction(100, 100), 0);
    assert.equal(calculateProgressFraction(100, 25), 0.75);
    assert.equal(calculateProgressFraction(100, 0), 1);
  });

  it('clamps duration minutes and volume within valid bounds', () => {
    assert.equal(clampDurationMinutes(0), 1);
    assert.equal(clampDurationMinutes(300), 240);
    assert.equal(clampDurationMinutes(Number.NaN), DEFAULT_SETTINGS.dur);
    assert.equal(clampVolume(1), 5);
    assert.equal(clampVolume(150), 100);
    assert.equal(clampVolume(72.6), 73);
  });

  it('computes smooth fade-out multipliers', () => {
    assert.equal(calculateFadeMultiplier(30, 0), 1);
    assert.equal(calculateFadeMultiplier(30, 15), 1);
    assert.equal(calculateFadeMultiplier(15, 15), 1);
    assert.equal(calculateFadeMultiplier(7.5, 15), 0.5);
    assert.equal(calculateFadeMultiplier(0, 15), 0);
  });

  it('calculates estimated wake time and duration from wake clock cleanly', () => {
    const baseMs = new Date(2026, 10, 28, 14, 0, 0).getTime();
    assert.equal(calculateEstimatedWakeTime(20, 5, baseMs), '14:25');
    assert.equal(computeDurationFromWakeClock('14:40', 10, baseMs), 30);
    assert.equal(computeDurationFromWakeClock('invalid', 0, baseMs), null);
  });
});

describe('napLogic storage persistence, notes, and dashboard configs', () => {
  it('loads default settings on empty or corrupted storage', () => {
    const empty = createMemoryStorage();
    assert.deepEqual(loadNapSettings(empty), DEFAULT_SETTINGS);

    const corrupt = createMemoryStorage({
      [STORAGE_SETTINGS_KEY]: '{invalid-json',
    });
    assert.deepEqual(loadNapSettings(corrupt), DEFAULT_SETTINGS);
  });

  it('round-trips valid settings and sanitizes invalid option ids including atmosphere overlay', () => {
    const storage = createMemoryStorage({
      [STORAGE_SETTINGS_KEY]: JSON.stringify({
        dur: 45,
        amb: 'invalid',
        mus: 'lull',
        wake: 'bells',
        vol: 80,
        atmosphere: 'forest',
        atmosphereVol: 160,
        latencyMin: 10,
        breathingGuide: true,
        noiseShield: 'heavy',
      }),
    });
    const loaded = loadNapSettings(storage);
    assert.equal(loaded.dur, 45);
    assert.equal(loaded.amb, DEFAULT_SETTINGS.amb);
    assert.equal(loaded.mus, 'lull');
    assert.equal(loaded.wake, 'bells');
    assert.equal(loaded.vol, 80);
    assert.equal(loaded.atmosphere, 'forest');
    assert.equal(loaded.atmosphereVol, 100);
    assert.equal(loaded.latencyMin, 10);
    assert.equal(loaded.breathingGuide, true);
    assert.equal(loaded.noiseShield, 'heavy');
    assert.equal(clampAtmosphereVolume(1), 5);
    assert.equal(getAtmosphereLabel('forest', 'en'), '🌲 Forest');
    assert.equal(getAtmosphereLabel('rain', 'es'), '🌧 Lluvia');

    saveNapSettings(storage, {
      ...loaded,
      amb: 'pink',
      dur: 60,
      noiseShield: 'off',
      atmosphere: 'ocean',
      atmosphereVol: 42,
    });
    assert.equal(loadNapSettings(storage).amb, 'pink');
    assert.equal(loadNapSettings(storage).dur, 60);
    assert.equal(loadNapSettings(storage).noiseShield, 'off');
    assert.equal(loadNapSettings(storage).atmosphere, 'ocean');
    assert.equal(loadNapSettings(storage).atmosphereVol, 42);
  });

  it('adds, rates, updates note, reverses, exports CSV, and deletes nap records cleanly', () => {
    const storage = createMemoryStorage();
    let history = loadNapHistory(storage);
    assert.deepEqual(history, []);

    const rec1: NapRecord = { s: 1000, min: 15, loc: '37.422, -122.084', q: 0, amb: 'rain' };
    const rec2: NapRecord = { s: 2000, min: 30, loc: '', q: 5, amb: 'ocean' };
    history = addNapRecord(history, rec1);
    history = addNapRecord(history, rec2);
    history = rateNapRecord(history, 1000, 4);
    history = updateNapNote(history, 1000, '  Sofá de la sala  ');
    saveNapHistory(storage, history);

    const reloaded = loadNapHistory(storage);
    assert.equal(reloaded.length, 2);
    assert.equal(reloaded[0].q, 4);
    assert.equal(reloaded[0].note, 'Sofá de la sala');

    const csv = exportHistoryToCsv(reloaded);
    assert.ok(csv.startsWith('timestamp_iso,date_es,minutes,stars'));
    assert.ok(csv.includes('Sofá de la sala'));

    const recent = getRecentHistory(reloaded);
    assert.equal(recent[0].s, 2000);
    assert.equal(recent[1].s, 1000);

    const summary = calculateHistorySummary(reloaded);
    assert.equal(summary.count, 2);
    assert.equal(summary.totalMinutes, 45);
    assert.equal(summary.averageRating, 4.5);

    const afterDelete = deleteNapRecord(reloaded, 1000);
    saveNapHistory(storage, afterDelete);
    assert.equal(loadNapHistory(storage).length, 1);
    assert.equal(loadNapHistory(storage)[0].s, 2000);
  });

  it('persists profile, device, battery, and general configs cleanly', () => {
    const storage = createMemoryStorage();
    assert.deepEqual(loadProfileConfig(storage), DEFAULT_PROFILE);
    assert.deepEqual(loadDeviceConfig(storage), DEFAULT_DEVICE);
    assert.deepEqual(loadBatteryConfig(storage), DEFAULT_BATTERY);
    assert.deepEqual(loadGeneralConfig(storage), DEFAULT_GENERAL);

    saveProfileConfig(storage, { name: 'Jason', dailyGoalMin: 45, chronotype: 'night' });
    saveDeviceConfig(storage, { wakeLockEnabled: false, autoGeoEnabled: true, vibrateOnWake: false });
    saveBatteryConfig(storage, { alertEnabled: true, thresholdPercent: 30, ecoDimOnLow: false });
    saveGeneralConfig(storage, {
      language: 'en',
      mode: 'audio',
      theme: 'dark',
      glow: 'subtle',
      autoSaveHistory: false,
      showVisualizer: false,
    });

    assert.deepEqual(loadProfileConfig(storage), { name: 'Jason', dailyGoalMin: 45, chronotype: 'night' });
    assert.deepEqual(loadDeviceConfig(storage), { wakeLockEnabled: false, autoGeoEnabled: true, vibrateOnWake: false });
    assert.deepEqual(loadBatteryConfig(storage), { alertEnabled: true, thresholdPercent: 30, ecoDimOnLow: false });
    assert.deepEqual(loadGeneralConfig(storage), {
      language: 'en',
      mode: 'audio',
      theme: 'dark',
      glow: 'subtle',
      autoSaveHistory: false,
      showVisualizer: false,
    });
  });

  it('evaluates low battery alert correctly', () => {
    assert.equal(
      isLowBatteryWarningActive({ supported: false, levelPercent: null, charging: null }, DEFAULT_BATTERY),
      false,
    );
    assert.equal(
      isLowBatteryWarningActive({ supported: true, levelPercent: 15, charging: false }, DEFAULT_BATTERY),
      true,
    );
    assert.equal(
      isLowBatteryWarningActive({ supported: true, levelPercent: 15, charging: true }, DEFAULT_BATTERY),
      false,
    );
    assert.equal(
      isLowBatteryWarningActive({ supported: true, levelPercent: 45, charging: false }, DEFAULT_BATTERY),
      false,
    );
  });

  it('ignores malformed history entries in storage', () => {
    const storage = createMemoryStorage({
      [STORAGE_HISTORY_KEY]: JSON.stringify([{ s: 1, min: 20, loc: '', q: 3 }, { bad: true }, null]),
    });
    const history = loadNapHistory(storage);
    assert.equal(history.length, 1);
    assert.equal(history[0].min, 20);
  });

  it('computes detailed nap telemetry analytics cleanly', () => {
    const now = new Date(2026, 10, 28, 15, 0, 0).getTime();
    const todayStart = new Date(2026, 10, 28, 10, 0, 0).getTime();
    const yesterday = new Date(2026, 10, 27, 14, 0, 0).getTime();

    const empty = calculateNapTelemetry([], 30, now);
    assert.equal(empty.totalNaps, 0);
    assert.equal(empty.favoriteAmbient, null);
    assert.equal(empty.goalProgressPercent, 0);

    const records: NapRecord[] = [
      { s: yesterday, min: 15, loc: '37.422, -122.084', q: 5, amb: 'rain' },
      { s: todayStart, min: 45, loc: '', q: 4, amb: 'ocean' },
      { s: now - 1000, min: 15, loc: '37.422, -122.084', q: 0, amb: 'rain' },
    ];
    const telemetry = calculateNapTelemetry(records, 60, now);
    assert.equal(telemetry.totalNaps, 3);
    assert.equal(telemetry.totalMinutes, 75);
    assert.equal(telemetry.averageMinutes, 25);
    assert.equal(telemetry.averageRating, 4.5);
    assert.equal(telemetry.ratedCount, 2);
    assert.equal(telemetry.todayMinutes, 60);
    assert.equal(telemetry.goalProgressPercent, 100);
    assert.equal(telemetry.powerNapsCount, 2);
    assert.equal(telemetry.deepNapsCount, 1);
    assert.equal(telemetry.favoriteAmbient, 'rain');
    assert.equal(telemetry.geoTaggedCount, 2);
  });
});

describe('napLogic BioAccess & Google Proposal workflows', () => {
  it('validates BioAccess email confirmation strictly', () => {
    assert.equal(validateBioAccessEmails('', 'a@b.com').reason, 'empty');
    assert.equal(validateBioAccessEmails('not-an-email', 'not-an-email').reason, 'invalid_email');
    assert.equal(validateBioAccessEmails('user@jae.com', 'other@jae.com').reason, 'mismatch');
    const ok = validateBioAccessEmails('  DalBonJason@Gmail.com ', 'dalbonjason@gmail.com');
    assert.equal(ok.valid, true);
    assert.equal(ok.normalizedEmail, 'dalbonjason@gmail.com');
  });

  it('persists BioAccess session and manages access log entries cleanly', () => {
    const storage = createMemoryStorage();
    assert.equal(loadBioAccessSession(storage), null);

    saveBioAccessSession(storage, {
      email: 'dalbonjason@gmail.com',
      name: 'Jason Dal Bon',
      loggedInAt: 1000,
      deviceSummary: 'Chrome · Linux',
    });
    assert.equal(loadBioAccessSession(storage)?.email, 'dalbonjason@gmail.com');

    let logs = loadAccessLog(storage);
    logs = appendAccessLog(logs, {
      id: 'entry-1',
      email: 'dalbonjason@gmail.com',
      name: 'Jason Dal Bon',
      timestamp: 1000,
      deviceSummary: 'Chrome · Linux',
      action: 'login',
    });
    saveAccessLog(storage, logs);
    assert.equal(loadAccessLog(storage).length, 1);

    const remaining = deleteAccessLogEntry(loadAccessLog(storage), 'entry-1');
    saveAccessLog(storage, remaining);
    assert.equal(loadAccessLog(storage).length, 0);

    saveBioAccessSession(storage, null);
    assert.equal(loadBioAccessSession(storage), null);
  });

  it('persists Google Proposal config and generates ES/EN executive proposal letters', () => {
    const storage = createMemoryStorage();
    assert.deepEqual(loadGoogleProposalConfig(storage), DEFAULT_PROPOSAL_CONFIG);

    const updated = {
      ...DEFAULT_PROPOSAL_CONFIG,
      dealModel: 'native_integration' as const,
      completedPhases: [1, 2],
    };
    saveGoogleProposalConfig(storage, updated);
    const loaded = loadGoogleProposalConfig(storage);
    assert.equal(loaded.dealModel, 'native_integration');
    assert.deepEqual(loaded.completedPhases, [1, 2]);

    const telemetry = calculateNapTelemetry([], 30, 1000);
    const mdEs = generateGoogleProposalMarkdown({
      config: loaded,
      telemetry,
      lang: 'es',
      sha256Digest: 'abcd1234',
      sessionEmail: 'dalbonjason@gmail.com',
    });
    assert.ok(mdEs.includes('Jason Dal Bon'));
    assert.ok(mdEs.includes('corpdev-inquiries@google.com'));
    assert.ok(mdEs.includes('abcd1234'));
    assert.ok(mdEs.includes('2/6 fases completadas'));
    assert.ok(mdEs.includes('app web de archivo único'));
    assert.ok(!/\bpwa\b/i.test(mdEs));
    assert.ok(!/biom[eé]tr/i.test(mdEs));

    const mdEn = generateGoogleProposalMarkdown({
      config: loaded,
      telemetry,
      lang: 'en',
      sha256Digest: 'abcd1234',
      sessionEmail: 'dalbonjason@gmail.com',
    });
    assert.ok(mdEn.includes('Native Ecosystem Integration'));
    assert.ok(mdEn.includes('single-file web app'));
    assert.ok(!/\bpwa\b/i.test(mdEn));
    assert.ok(!/biometr/i.test(mdEn));
  });
});

describe('napLogic share formatting & theme resolution', () => {
  it('formats bilingual share string with and without star ratings', () => {
    assert.equal(
      formatShareMessage({ s: 1, min: 30, loc: '', q: 0 }, 'es'),
      '😴 Dormí 30 min con Google Nap. Rest in peace with Google Nap — by JAE Custom',
    );
    assert.equal(
      formatShareMessage({ s: 1, min: 45, loc: '10, 20', q: 4 }, 'en'),
      '😴 I napped 45 min with Google Nap · ⭐⭐⭐⭐. Rest in peace with Google Nap — by JAE Custom',
    );
  });

  it('resolves explicit and system theme preferences', () => {
    assert.equal(resolveTheme('system', true), 'dark');
    assert.equal(resolveTheme('system', false), 'light');
    assert.equal(resolveTheme('light', true), 'light');
    assert.equal(resolveTheme('dark', false), 'dark');
  });
});

describe('napLogic Smart Nap room vulnerability analysis helpers', () => {
  it('normalizes and clamps AI room vulnerability responses safely', () => {
    assert.equal(normalizeSmartNapAnalysis(null), null);

    const normalized = normalizeSmartNapAnalysis({
      vulnerabilityScore: 140,
      shieldLevel: 'invalid',
      overallVerdict: 'Ventana expuesta a tráfico nocturno.',
      roomVulnerabilities: [
        {
          area: 'Ventana principal',
          riskLevel: 'high',
          finding: 'Aislamiento acústico bajo',
          mitigation: 'Activar escudo pesado y ruido marrón',
        },
      ],
      recommendedProfile: {
        ambient: 'not_valid_sound',
        music: 'lull',
        wake: 'harp',
        noiseShield: 'heavy',
        durationMin: 300,
        latencyMin: 7,
        breathingGuide: true,
        recommendedVolume: 120,
        maskingStrategy: 'Brown noise shield',
      },
      companionNote: 'Descansa tranquilo.',
    });

    assert.ok(normalized);
    assert.equal(normalized.vulnerabilityScore, 100);
    assert.equal(normalized.shieldLevel, 'high');
    assert.equal(normalized.recommendedProfile.ambient, 'brown');
    assert.equal(normalized.recommendedProfile.noiseShield, 'heavy');
    assert.equal(normalized.recommendedProfile.durationMin, 240);
    assert.equal(normalized.recommendedProfile.latencyMin, 5);
    assert.equal(normalized.recommendedProfile.recommendedVolume, 100);
    assert.equal(normalized.roomVulnerabilities.length, 1);

    const storage = createMemoryStorage();
    saveSmartNapAnalysis(storage, normalized);
    const reloaded = loadSmartNapAnalysis(storage);
    assert.equal(reloaded?.recommendedProfile.noiseShield, 'heavy');
    assert.equal(reloaded?.roomVulnerabilities[0].area, 'Ventana principal');
  });
});

describe('napLogic multi-brand monitor sync, care anomalies, and session export', () => {
  it('sanitizes endpoints, persists monitors, and detects hardware/security anomalies', () => {
    assert.equal(sanitizeEndpointHint('javascript:alert(1)'), '');
    assert.equal(sanitizeEndpointHint('nursery-cam-1'), 'nursery-cam-1');

    const storage = createMemoryStorage();
    const devices: MonitorDevice[] = [
      {
        id: 'dev-1',
        brand: 'tapo',
        name: 'Cuna Cam <script>',
        model: 'Tapo C225',
        roomZone: 'Dormitorio',
        protocol: 'onvif_rtsp',
        endpointHint: 'cam-local',
        encryptedStream: false,
        firmwareUpdated: false,
        batteryPercent: 14,
        signalDbm: -80,
        latencyMs: 510,
        status: 'attention',
        capabilities: ['video', 'audio'],
        lastHeartbeatAt: 1000,
      },
    ];
    saveMonitorDevices(storage, devices);
    const loaded = loadMonitorDevices(storage);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].brand, 'tapo');

    const anomalies = evaluateDeviceTelemetryFindings(loaded, 'es');
    assert.ok(anomalies.some((a) => a.category === 'security' && a.severity === 'high'));
    assert.ok(anomalies.some((a) => a.category === 'power'));
    assert.ok(anomalies.some((a) => a.category === 'connectivity'));

    const exported = buildNapSessionExportFiles({
      lang: 'es',
      ownerName: 'Jason',
      snapshot: {
        record: { s: 1000000, min: 25, loc: '', q: 5, amb: 'rain', note: '<b>Test</b>' },
        startedAt: 1000000,
        endedAt: 1000000 + 25 * 60_000,
        plannedMin: 25,
        latencyMin: 5,
        noiseShield: 'heavy',
        mitigatedSpikes: 2,
        syncedDevices: loaded,
        events: [],
        auditReport: normalizeNapSessionAudit({
          careSafetyScore: 64,
          overallStatus: 'attention',
          sessionNarrative: 'Sesión estable con advertencia RTSP.',
          sleepEnvironmentCorrelation: 'Escudo intenso mitigó 2 picos.',
          deviceAnomalies: anomalies,
          nextNapChecklist: ['Activar cifrado'],
        }),
      },
    });

    assert.ok(exported.jsonContent.includes('"mitigatedSpikes": 2'));
    assert.ok(exported.markdownContent.includes('Cuna Cam <script>'));
    assert.ok(!exported.htmlContent.includes('<script>'));
    assert.ok(exported.htmlContent.includes('&lt;script&gt;'));
  });
});

describe('napLogic Sound Enhancer Studio perceptual limits and refinements', () => {
  it('persists perceptual listener ranges, variation patterns, and applies less_pointy/calmer/less_buzz fixes', () => {
    const storage = createMemoryStorage();
    assert.deepEqual(loadSoundEnhancerConfig(storage), DEFAULT_SOUND_ENHANCER);

    const motherPreset = {
      ...DEFAULT_SOUND_ENHANCER,
      listenerPersona: 'mother' as const,
      ...PERSONA_STUDIO_PRESETS.mother.defaults,
      scenePrompt: 'Brisa tibia entre pinos',
      sceneReference: 'Cabaña en Bariloche',
    };
    saveSoundEnhancerConfig(storage, motherPreset);
    const loaded = loadSoundEnhancerConfig(storage);
    assert.equal(loaded.listenerPersona, 'mother');
    assert.equal(loaded.maxLoudnessLufs, -18);
    assert.equal(loaded.sceneReference, 'Cabaña en Bariloche');

    const lessPointy = applyQuickSoundRefinement(loaded, 'less_pointy');
    assert.ok(lessPointy.antiPointyPercent >= loaded.antiPointyPercent);
    assert.ok(lessPointy.highCutHz <= loaded.highCutHz);

    const calmer = applyQuickSoundRefinement(lessPointy, 'calmer');
    assert.ok(calmer.calmnessPercent >= lessPointy.calmnessPercent);
    assert.ok(calmer.variationDepthPercent <= lessPointy.variationDepthPercent);

    const lessBuzz = applyQuickSoundRefinement(calmer, 'less_buzz');
    assert.ok(lessBuzz.antiBuzzPercent >= calmer.antiBuzzPercent);
    assert.ok(lessBuzz.lowCutHz > calmer.lowCutHz);
  });
});

describe('napLogic Quick Mood Presets', () => {
  it('populates ambient, music, atmosphere, and duration combos cleanly while preserving wake alarm', () => {
    assert.ok(QUICK_MOOD_PRESETS.some((p) => p.id === 'deep_rest'));
    assert.ok(QUICK_MOOD_PRESETS.some((p) => p.id === 'light_powernap'));
    assert.ok(QUICK_MOOD_PRESETS.some((p) => p.id === 'focus_restore'));

    const customBase = { ...DEFAULT_SETTINGS, wake: 'harp' as const };
    const deepRest = applyQuickMoodPreset(customBase, 'deep_rest');
    assert.equal(deepRest.amb, 'rain');
    assert.equal(deepRest.mus, 'lull');
    assert.equal(deepRest.atmosphere, 'ocean');
    assert.equal(deepRest.dur, 90);
    assert.equal(deepRest.wake, 'harp');
    assert.equal(findMatchingQuickMoodPreset(deepRest), 'deep_rest');

    const focus = applyQuickMoodPreset(deepRest, 'focus_restore');
    assert.equal(focus.amb, 'alpha10');
    assert.equal(focus.mus, 'none');
    assert.equal(focus.atmosphere, 'rain');
    assert.equal(focus.dur, 25);
    assert.equal(findMatchingQuickMoodPreset(focus), 'focus_restore');

    const modified = { ...focus, amb: 'white' as const };
    assert.equal(findMatchingQuickMoodPreset(modified), null);
  });
});

describe('napLogic ambient noise intrusion evaluation', () => {
  it('classifies calm, elevated, and intrusion levels against shield thresholds', () => {
    const calm = evaluateAmbientNoiseLevel({
      micActive: false,
      micRms: 0,
      noiseShield: 'balanced',
      shieldBoost: 0,
    });
    assert.equal(calm.status, 'calm');
    assert.equal(calm.intrusionDetected, false);
    assert.equal(calm.thresholdDb, 58);

    const elevated = evaluateAmbientNoiseLevel({
      micActive: true,
      micRms: 0.028,
      noiseShield: 'balanced',
      shieldBoost: 0,
    });
    assert.equal(elevated.status, 'elevated');
    assert.equal(elevated.intrusionDetected, false);

    const intrusionByMic = evaluateAmbientNoiseLevel({
      micActive: true,
      micRms: 0.14,
      noiseShield: 'heavy',
      shieldBoost: 0,
    });
    assert.equal(intrusionByMic.status, 'intrusion');
    assert.equal(intrusionByMic.intrusionDetected, true);
    assert.equal(intrusionByMic.thresholdDb, 52);

    const intrusionBySurge = evaluateAmbientNoiseLevel({
      micActive: false,
      micRms: 0,
      noiseShield: 'balanced',
      shieldBoost: 0.22,
    });
    assert.equal(intrusionBySurge.status, 'intrusion');
    assert.equal(intrusionBySurge.intrusionDetected, true);
  });
});

describe('napLogic Smart Nap sleep efficiency correlation dashboard', () => {
  it('returns zeroed summary on empty history and ranks top environmental settings on rated history', () => {
    const empty = analyzeSleepEfficiencyCorrelations([]);
    assert.equal(empty.totalSessions, 0);
    assert.equal(empty.overallEfficiency, 0);
    assert.equal(empty.optimalPreset, null);

    const sampleHistory: NapRecord[] = [
      {
        s: new Date('2026-11-28T13:30:00Z').getTime(),
        min: 25,
        loc: 'Casa',
        q: 5,
        amb: 'rain',
        mus: 'lull',
        atmosphere: 'forest',
        noiseShield: 'heavy',
      },
      {
        s: new Date('2026-11-29T14:00:00Z').getTime(),
        min: 20,
        loc: 'Casa',
        q: 5,
        amb: 'rain',
        mus: 'lull',
        atmosphere: 'forest',
        noiseShield: 'heavy',
      },
      {
        s: new Date('2026-11-29T18:00:00Z').getTime(),
        min: 15,
        loc: 'Oficina',
        q: 2,
        amb: 'white',
        mus: 'none',
        atmosphere: 'none',
        noiseShield: 'off',
      },
    ];

    const result = analyzeSleepEfficiencyCorrelations(sampleHistory);
    assert.equal(result.totalSessions, 3);
    assert.equal(result.ratedSessions, 3);
    assert.equal(result.avgQualityStars, 4);
    assert.equal(result.bestAmbient?.key, 'rain');
    assert.equal(result.bestAtmosphere?.key, 'forest');
    assert.equal(result.bestShield?.key, 'heavy');
    assert.equal(result.bestMusic?.key, 'lull');
    assert.equal(result.timelinePoints.length, 3);
    assert.equal(result.optimalPreset?.amb, 'rain');
    assert.equal(result.optimalPreset?.atmosphere, 'forest');
    assert.equal(result.optimalPreset?.noiseShield, 'heavy');
    assert.ok(result.insightsEs.length >= 2);
    assert.ok(result.insightsEn.length >= 2);
  });
});

describe('napLogic post-nap SmartNap & device log efficiency impact analysis', () => {
  it('keeps realized efficiency high with minimal impact when room & monitors are healthy', () => {
    const cleanAnalysis = analyzePostNapSession({
      lang: 'en',
      smartAnalysis: null,
      snapshot: {
        record: { s: 1000, min: 20, loc: 'Bedroom', q: 5, amb: 'rain', atmosphere: 'forest' },
        startedAt: 1000,
        endedAt: 1000 + 20 * 60_000,
        plannedMin: 20,
        latencyMin: 5,
        noiseShield: 'balanced',
        mitigatedSpikes: 0,
        syncedDevices: [
          {
            id: 'nest-1',
            brand: 'google_nest',
            name: 'Nursery Nest',
            model: 'Nest Cam Indoor',
            roomZone: 'Bedroom',
            protocol: 'webrtc_cloud',
            endpointHint: 'nest-home',
            encryptedStream: true,
            firmwareUpdated: true,
            batteryPercent: null,
            signalDbm: -48,
            latencyMs: 65,
            status: 'synced',
            capabilities: ['video', 'audio', 'motion'],
            lastHeartbeatAt: 1000,
          },
        ],
        events: [],
        auditReport: null,
      },
    });

    assert.equal(cleanAnalysis.impactLevel, 'minimal');
    assert.equal(cleanAnalysis.breakdown.netImpactDelta, 0);
    assert.equal(cleanAnalysis.breakdown.realizedEfficiency, cleanAnalysis.breakdown.baselineEfficiency);
    assert.equal(cleanAnalysis.findings.length, 0);
  });

  it('correlates SmartNap vulnerabilities, loud noise intrusions, and unstable device logs into realized sleep efficiency', () => {
    const smart = normalizeSmartNapAnalysis({
      vulnerabilityScore: 78,
      shieldLevel: 'high',
      overallVerdict: 'High street exposure requires heavy masking.',
      roomVulnerabilities: [
        {
          area: 'Street Window',
          riskLevel: 'high',
          finding: 'Thin glass leaks passing sirens.',
          mitigation: 'Seal sash and run Heavy Shield.',
        },
      ],
      recommendedProfile: {
        ambient: 'brown',
        music: 'lull',
        wake: 'soft',
        noiseShield: 'heavy',
        durationMin: 25,
        latencyMin: 5,
        breathingGuide: true,
        recommendedVolume: 70,
        maskingStrategy: 'Use Heavy Shield with brown noise',
      },
      companionNote: 'Stay safe.',
    });

    const unstableDev: MonitorDevice = {
      id: 'tapo-bad',
      brand: 'tapo',
      name: 'Hallway Cam',
      model: 'Tapo C225',
      roomZone: 'Hallway',
      protocol: 'onvif_rtsp',
      endpointHint: '192.168.1.50',
      encryptedStream: false,
      firmwareUpdated: true,
      batteryPercent: 12,
      signalDbm: -82,
      latencyMs: 560,
      status: 'attention',
      capabilities: ['video', 'audio'],
      lastHeartbeatAt: 2000,
    };

    const impact = analyzePostNapSession({
      lang: 'en',
      smartAnalysis: smart,
      snapshot: {
        record: { s: 1000, min: 25, loc: 'Bedroom', q: 4, amb: 'rain' },
        startedAt: 1000,
        endedAt: 1000 + 25 * 60_000,
        plannedMin: 25,
        latencyMin: 5,
        noiseShield: 'off',
        mitigatedSpikes: 2,
        syncedDevices: [unstableDev],
        events: [
          {
            id: 'ev-1',
            timestamp: 5000,
            kind: 'audio_peak',
            note: 'Siren burst 76 dB detected by Mic Sentinel',
            severity: 'warning',
          },
          {
            id: 'ev-2',
            timestamp: 9000,
            deviceId: unstableDev.id,
            deviceName: unstableDev.name,
            kind: 'device_dropout',
            note: 'RTSP heartbeat missed 14s',
            severity: 'critical',
          },
        ],
        auditReport: null,
      },
    });

    assert.equal(impact.smartNapSynced, true);
    assert.equal(impact.shieldMatchedRecommendation, false);
    assert.equal(impact.impactLevel, 'significant');
    assert.ok(impact.breakdown.roomVulnerabilityDelta < 0);
    assert.ok(impact.breakdown.noiseImpactDelta < 0);
    assert.ok(impact.breakdown.connectivityImpactDelta < 0);
    assert.ok(impact.breakdown.realizedEfficiency < impact.breakdown.baselineEfficiency);
    assert.ok(impact.findings.some((f) => f.source === 'smart_nap'));
    assert.ok(impact.findings.some((f) => f.source === 'noise_event'));
    assert.ok(impact.findings.some((f) => f.source === 'device_log'));

    const exported = buildNapSessionExportFiles({
      snapshot: {
        record: { s: 1000, min: 25, loc: 'Bedroom', q: 4, amb: 'rain' },
        startedAt: 1000,
        endedAt: 1000 + 25 * 60_000,
        plannedMin: 25,
        latencyMin: 5,
        noiseShield: 'off',
        mitigatedSpikes: 2,
        syncedDevices: [unstableDev],
        events: [],
        auditReport: null,
      },
      smartAnalysis: smart,
      lang: 'en',
    });
    assert.ok(exported.jsonContent.includes('"postNapImpact"'));
    assert.ok(exported.markdownContent.includes('Post-Nap Efficiency & Environment Impact'));
    assert.ok(exported.htmlContent.includes('Post-Nap Efficiency &amp; Environment Impact'));
  });
});

describe('napLogic local-only Nap Mood tags & Age Hours Calculator', () => {
  it('sanitizes private client mood hashtags strictly and persists mood tags locally', () => {
    assert.ok(NAP_MOOD_OPTIONS.some((m) => m.value === 'recharge'));
    assert.ok(NAP_MOOD_OPTIONS.some((m) => m.value === 'deep_reset'));
    assert.ok(NAP_MOOD_OPTIONS.some((m) => m.value === 'quick_power'));
    assert.ok(NAP_MOOD_OPTIONS.some((m) => m.value === 'calm_care'));

    assert.equal(sanitizeLocalMoodTag(''), '');
    assert.equal(sanitizeLocalMoodTag('   ###  '), '');
    assert.equal(sanitizeLocalMoodTag('siesta bebé <script>!'), '#siestabebéscript');
    assert.equal(
      sanitizeLocalMoodTag('abcdefghijklmnopqrstuvwxyz12345'),
      '#abcdefghijklmnopqrst',
    );
    assert.equal(getNapMoodLabel('recharge', 'en'), '🔋 Recharge');

    const storage = createMemoryStorage();
    saveNapSettings(storage, {
      ...DEFAULT_SETTINGS,
      mood: 'deep_reset',
      moodTag: '##crib_watch!!',
    });
    const loaded = loadNapSettings(storage);
    assert.equal(loaded.mood, 'deep_reset');
    assert.equal(loaded.moodTag, '#crib_watch');

    const csv = exportHistoryToCsv([
      {
        s: 1700000000000,
        min: 25,
        loc: 'Home',
        q: 5,
        amb: 'rain',
        mood: 'recharge',
        moodTag: '#crib_watch',
      },
    ]);
    assert.ok(csv.includes(',mood,mood_tag,'));
    assert.ok(csv.includes('"recharge","#crib_watch"'));

    const corr = analyzeSleepEfficiencyCorrelations([
      { s: 1700000000000, min: 25, loc: '', q: 5, mood: 'recharge' },
      { s: 1700001000000, min: 15, loc: '', q: 3, mood: 'quick_power' },
    ]);
    assert.equal(corr.bestMood?.key, 'recharge');
    assert.equal(corr.moodCorrelations.length, 2);
  });

  it('computes age-based daily sleep hours and caregiver perception caps cleanly', () => {
    const infantRec = calculateAgeSleepRecommendation({
      ageGroup: 'infant_4_11m',
      role: 'parent_caregiver',
    });
    assert.equal(infantRec.band.totalDailyHoursMin, 12);
    assert.equal(infantRec.band.totalDailyHoursMax, 16);
    assert.equal(infantRec.suggestedMood, 'recharge');
    assert.equal(infantRec.suggestedVolumeCeiling, 45);

    const siblingRec = calculateAgeSleepRecommendation({
      ageGroup: 'teen_14_17y',
      role: 'older_sibling',
    });
    assert.equal(siblingRec.recommendedNapMin, 20);
    assert.equal(siblingRec.suggestedMood, 'calm_care');
    assert.equal(siblingRec.suggestedVolumeCeiling, 40);
  });
});

describe('napLogic Pediatric Age-Based Nap Calculator & 20m Latency Buffer', () => {
  it('supports up to 20-minute sleep latency buffers and clamps months cleanly', () => {
    assert.ok(LATENCY_OPTIONS.includes(5));
    assert.ok(LATENCY_OPTIONS.includes(10));
    assert.ok(LATENCY_OPTIONS.includes(20));

    assert.equal(clampChildAgeMonths(-4), 0);
    assert.equal(clampChildAgeMonths(9.6), 10);
    assert.equal(clampChildAgeMonths(120), 72);
    assert.equal(clampChildAgeMonths(Number.NaN), 6);
  });

  it('suggests optimal pediatric nap durations, fade-out ear protection, and latency buffers across age stages', () => {
    const newborn = calculatePediatricNapPlan(2, 'fussy_rocking');
    assert.equal(newborn.band.id, 'newborn_0_3m');
    assert.equal(newborn.band.optimalNapMin, 45);
    assert.equal(newborn.suggestedLatencyMin, 5);
    assert.equal(newborn.suggestedSettings.fadeSec, 30);
    assert.equal(newborn.suggestedSettings.vol, 40);
    assert.equal(newborn.suggestedSettings.mood, 'calm_care');

    const infant = calculatePediatricNapPlan(7, 'post_feeding');
    assert.equal(infant.band.id, 'infant_6_8m');
    assert.equal(infant.band.optimalNapMin, 60);
    assert.equal(infant.suggestedLatencyMin, 10);
    assert.equal(infant.suggestedSettings.dur, 60);
    assert.equal(infant.suggestedSettings.latencyMin, 10);

    const toddler = calculatePediatricNapPlan(19, 'long_wind_down');
    assert.equal(toddler.band.id, 'toddler_18_23m');
    assert.equal(toddler.band.optimalNapMin, 90);
    assert.equal(toddler.suggestedLatencyMin, 20);

    const preschool = calculatePediatricNapPlan(42, 'calm_ready');
    assert.equal(preschool.band.id, 'preschool_36_59m');
    assert.equal(preschool.band.optimalNapMin, 45);
    assert.equal(preschool.suggestedSettings.mus, 'none');
    assert.equal(preschool.suggestedSettings.fadeSec, 15);
  });
});

describe('napLogic Multi-Brancher & Store-Brand Surveillance Sync', () => {
  it('includes retail store baby-care and surveillance brands plus multi-area branch catalog', () => {
    assert.ok(MONITOR_BRAND_CATALOG.some((b) => b.brand === 'philips_avent'));
    assert.ok(MONITOR_BRAND_CATALOG.some((b) => b.brand === 'motorola_nursery'));
    assert.ok(MONITOR_BRAND_CATALOG.some((b) => b.brand === 'vtech'));
    assert.ok(MONITOR_BRAND_CATALOG.some((b) => b.brand === 'ezviz_reolink'));
    assert.ok(MONITOR_BRANCH_CATALOG.length >= 6);

    assert.equal(inferMonitorBranch('Cuna bebé'), 'nursery');
    assert.equal(inferMonitorBranch('Pasillo entrada'), 'hallway');
    assert.equal(inferMonitorBranch('Tienda / Studio'), 'studio_store');
  });

  it('summarizes active branches and refreshes local heartbeat latencies per branch', () => {
    const storage = createMemoryStorage();
    saveMonitorDevices(storage, [
      {
        id: 'm1',
        brand: 'philips_avent',
        name: 'Avent Cuna',
        model: 'SCD923',
        roomZone: 'Cuna / Bebé',
        branchId: 'nursery',
        syncChannel: 'fhss_direct',
        surveillanceMode: 'baby_care',
        protocol: 'fhss_local',
        endpointHint: 'fhss-ch2',
        encryptedStream: true,
        firmwareUpdated: true,
        batteryPercent: 88,
        signalDbm: -46,
        latencyMs: 90,
        status: 'synced',
        capabilities: ['video', 'audio'],
        lastHeartbeatAt: 1000,
      },
      {
        id: 'm2',
        brand: 'ezviz_reolink',
        name: 'Reolink Pasillo',
        model: 'E1 Pro',
        roomZone: 'Pasillo / Acceso',
        branchId: 'hallway',
        syncChannel: 'local_lan',
        surveillanceMode: 'perimeter_watch',
        protocol: 'onvif_rtsp',
        endpointHint: '192.168.1.45',
        encryptedStream: true,
        firmwareUpdated: true,
        batteryPercent: null,
        signalDbm: -55,
        latencyMs: 120,
        status: 'synced',
        capabilities: ['video', 'motion'],
        lastHeartbeatAt: 1000,
      },
    ]);

    const loaded = loadMonitorDevices(storage);
    assert.equal(loaded.length, 2);
    assert.equal(loaded[0].branchId, 'nursery');
    assert.equal(loaded[1].surveillanceMode, 'perimeter_watch');

    const summaries = summarizeMonitorBranches(loaded);
    assert.equal(summaries.length, 2);
    assert.equal(summaries[0].localChannelCount, 1);

    const syncedNursery = syncBranchDevicesHeartbeat(loaded, 'nursery', 5000);
    assert.equal(syncedNursery[0].latencyMs, 24);
    assert.equal(syncedNursery[0].lastHeartbeatAt, 5000);
    assert.equal(syncedNursery[1].latencyMs, 120);

    const syncedAll = syncBranchDevicesHeartbeat(loaded, 'all', 9000);
    assert.equal(syncedAll[1].latencyMs, 42);
    assert.equal(syncedAll[1].lastHeartbeatAt, 9000);
  });
});

describe('napLogic Nap Time Reservoir (Contenedor) & Kaleidoscope Visualizer', () => {
  it('provides calm first-nap cradle preview geometry even before naps are logged', () => {
    const emptyRes = analyzeNapTimeReservoir({
      history: [],
      dailyGoalMin: 90,
      bondLens: 'mother_cradle',
      scope: 'first_naps',
      currentSettings: {
        amb: 'pink',
        mus: 'lull',
        atmosphere: 'rain',
        noiseShield: 'balanced',
      },
    });

    assert.equal(FAMILY_BOND_LENSES.length, 3);
    assert.equal(emptyRes.totalMinutes, 0);
    assert.equal(emptyRes.totalHours, 0);
    assert.equal(emptyRes.dominantAmbient, 'pink');
    assert.equal(emptyRes.dominantMusic, 'lull');
    assert.equal(emptyRes.dominantAtmosphere, 'rain');
    assert.equal(emptyRes.dominantShield, 'balanced');
    assert.ok(emptyRes.kaleidoscope.petalCount >= 6 && emptyRes.kaleidoscope.petalCount <= 16);
    assert.ok(emptyRes.kaleidoscope.harmonyScore >= 52);
  });

  it('aggregates reservoir hours, first-naps scope, shield coverage, and lens modulation accurately', () => {
    const now = new Date('2026-11-30T15:00:00Z').getTime();
    const history: NapRecord[] = [
      {
        s: now - 3 * 86_400_000,
        min: 45,
        loc: 'Crib',
        q: 5,
        amb: 'pink',
        mus: 'lull',
        atmosphere: 'rain',
        noiseShield: 'heavy',
        mood: 'calm_care',
      },
      {
        s: now - 2 * 86_400_000,
        min: 60,
        loc: 'Crib',
        q: 4,
        amb: 'pink',
        mus: 'lull',
        atmosphere: 'forest',
        noiseShield: 'balanced',
        mood: 'calm_care',
      },
      {
        s: now - 3_600_000,
        min: 30,
        loc: 'Home',
        q: 5,
        amb: 'delta174',
        mus: 'lull',
        atmosphere: 'ocean',
        noiseShield: 'heavy',
        mood: 'recharge',
      },
    ];

    const motherRes = analyzeNapTimeReservoir({
      history,
      dailyGoalMin: 60,
      bondLens: 'mother_cradle',
      scope: 'first_naps',
      nowMs: now,
    });

    assert.equal(motherRes.totalMinutes, 135);
    assert.equal(motherRes.totalHours, 2.3);
    assert.equal(motherRes.todayMinutes, 30);
    assert.equal(motherRes.goalProgressPercent, 50);
    assert.equal(motherRes.firstNapsCount, 3);
    assert.equal(motherRes.babyCribNapsCount, 3);
    assert.equal(motherRes.shieldCoveragePercent, 100);
    assert.equal(motherRes.dominantAmbient, 'pink');
    assert.equal(motherRes.dominantMusic, 'lull');
    assert.equal(motherRes.dominantShield, 'heavy');
    assert.equal(motherRes.kaleidoscope.pulseBpm, 5.5);

    const fatherRes = analyzeNapTimeReservoir({
      history,
      dailyGoalMin: 60,
      bondLens: 'father_watch',
      scope: 'shield_cradle',
      nowMs: now,
    });
    assert.equal(fatherRes.kaleidoscope.pulseBpm, 6.5);
    assert.notEqual(fatherRes.kaleidoscope.palettePrimary, motherRes.kaleidoscope.palettePrimary);
  });
});

describe('buildNapDurationTrend', () => {
  it('handles empty history gracefully with helpful mentor guidance', () => {
    const res = buildNapDurationTrend([]);
    assert.equal(res.points.length, 0);
    assert.equal(res.totalHistoryCount, 0);
    assert.equal(res.avgDurationMin, 0);
    assert.equal(res.latestDurationMin, null);
    assert.ok(res.mentorNoteEn.length > 10);
    assert.ok(res.mentorNoteEs.length > 10);
  });

  it('sorts chronologically, slices window after filtering days & behaviors, and computes day-characteristic contrast', () => {
    // Use local-time dates to ensure weekday/weekend classification is deterministic
    const mon = new Date(2026, 10, 23, 13, 30).getTime(); // Monday
    const tue = new Date(2026, 10, 24, 14, 0).getTime(); // Tuesday
    const wed = new Date(2026, 10, 25, 13, 15).getTime(); // Wednesday
    const sat = new Date(2026, 10, 28, 15, 0).getTime(); // Saturday
    const sun = new Date(2026, 10, 29, 15, 30).getTime(); // Sunday
    const mon2 = new Date(2026, 10, 30, 14, 10).getTime(); // Monday

    // Intentionally pass unsorted history
    const history: NapRecord[] = [
      { s: sat, min: 50, loc: 'Home', q: 5, amb: 'ocean', mood: 'deep_reset', noiseShield: 'heavy' },
      { s: mon, min: 20, loc: 'Office', q: 4, amb: 'rain', mood: 'quick_power', noiseShield: 'balanced' },
      { s: sun, min: 40, loc: 'Home', q: 5, amb: 'ocean', mood: 'deep_reset', noiseShield: 'heavy' },
      { s: wed, min: 24, loc: 'Home', q: 5, amb: 'pink', mood: 'recharge', noiseShield: 'balanced' },
      { s: tue, min: 22, loc: 'Home', q: 4, amb: 'rain', mood: 'quick_power', noiseShield: 'balanced' },
      { s: mon2, min: 30, loc: 'Home', q: 5, amb: 'rain', mood: 'recharge', noiseShield: 'heavy' },
    ];

    const allRes = buildNapDurationTrend(history, {
      sessionWindow: 'all',
      dayFilter: 'all',
      behaviorFilter: 'all',
    });
    assert.equal(allRes.totalHistoryCount, 6);
    assert.equal(allRes.points.length, 6);
    assert.ok(allRes.points[0].timestampMs < allRes.points[5].timestampMs);
    assert.equal(allRes.weekdayCount, 4);
    assert.equal(allRes.weekendCount, 2);
    assert.equal(allRes.weekdayAvgMin, 24);
    assert.equal(allRes.weekendAvgMin, 45);
    assert.equal(allRes.latestDurationMin, 30);
    assert.equal(allRes.shortestDurationMin, 20);
    assert.equal(allRes.longestDurationMin, 50);
    assert.ok(allRes.mentorNoteEn.includes('45 min') && allRes.mentorNoteEn.includes('24 min'));

    // Filter weekdays + Rain ambient + last 2
    const weekdayRain = buildNapDurationTrend(history, {
      sessionWindow: 5,
      dayFilter: 'weekdays',
      behaviorFilter: 'amb:rain',
    });
    assert.equal(weekdayRain.matchingFilteredCount, 3);
    assert.deepEqual(
      weekdayRain.points.map((p) => p.durationMin),
      [20, 22, 30],
    );

    // Filter weekends + deep_reset mood
    const weekendDeep = buildNapDurationTrend(history, {
      sessionWindow: 10,
      dayFilter: 'weekends',
      behaviorFilter: 'mood:deep_reset',
    });
    assert.equal(weekendDeep.points.length, 2);
    assert.equal(weekendDeep.avgDurationMin, 45);

    // Specific day (Monday)
    const mondayOnly = buildNapDurationTrend(history, {
      sessionWindow: 10,
      dayFilter: 'mon',
      behaviorFilter: 'all',
    });
    assert.equal(mondayOnly.points.length, 2);
    assert.equal(mondayOnly.avgDurationMin, 25);

    // Filtered-empty state
    const emptyFilter = buildNapDurationTrend(history, {
      dayFilter: 'weekends',
      behaviorFilter: 'mood:quick_power',
    });
    assert.equal(emptyFilter.points.length, 0);
    assert.equal(emptyFilter.totalHistoryCount, 6);
    assert.equal(emptyFilter.matchingFilteredCount, 0);
  });

  it('disambiguates X-axis labels when multiple naps occur on the same calendar day', () => {
    const morning = new Date(2026, 11, 1, 10, 15).getTime();
    const afternoon = new Date(2026, 11, 1, 14, 45).getTime();
    const res = buildNapDurationTrend([
      { s: morning, min: 20, loc: 'Home', q: 4, amb: 'rain' },
      { s: afternoon, min: 35, loc: 'Home', q: 5, amb: 'rain' },
    ]);
    assert.equal(res.points.length, 2);
    assert.notEqual(res.points[0].shortLabelEn, res.points[1].shortLabelEn);
    assert.ok(res.points[0].shortLabelEn.includes('10:15'));
    assert.ok(res.points[1].shortLabelEn.includes('14:45'));
  });
});

