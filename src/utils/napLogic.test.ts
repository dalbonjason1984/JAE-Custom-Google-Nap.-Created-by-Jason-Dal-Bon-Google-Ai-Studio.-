import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BATTERY,
  DEFAULT_DEVICE,
  DEFAULT_GENERAL,
  DEFAULT_PROFILE,
  DEFAULT_PROPOSAL_CONFIG,
  DEFAULT_SETTINGS,
  STORAGE_HISTORY_KEY,
  STORAGE_SETTINGS_KEY,
  addNapRecord,
  appendAccessLog,
  buildNapSessionExportFiles,
  calculateEstimatedWakeTime,
  calculateFadeMultiplier,
  calculateHistorySummary,
  calculateNapTelemetry,
  calculateProgressFraction,
  calculateRemainingSeconds,
  calculateSleptMinutes,
  clampDurationMinutes,
  clampVolume,
  computeDurationFromWakeClock,
  deleteAccessLogEntry,
  deleteNapRecord,
  evaluateDeviceTelemetryFindings,
  exportHistoryToCsv,
  formatCountdown,
  formatShareMessage,
  generateGoogleProposalMarkdown,
  getRecentHistory,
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
  normalizeNapSessionAudit,
  normalizeSmartNapAnalysis,
  rateNapRecord,
  resolveTheme,
  sanitizeEndpointHint,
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

  it('round-trips valid settings and sanitizes invalid option ids', () => {
    const storage = createMemoryStorage({
      [STORAGE_SETTINGS_KEY]: JSON.stringify({
        dur: 45,
        amb: 'invalid',
        mus: 'lull',
        wake: 'bells',
        vol: 80,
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
    assert.equal(loaded.latencyMin, 10);
    assert.equal(loaded.breathingGuide, true);
    assert.equal(loaded.noiseShield, 'heavy');

    saveNapSettings(storage, { ...loaded, amb: 'pink', dur: 60, noiseShield: 'off' });
    assert.equal(loadNapSettings(storage).amb, 'pink');
    assert.equal(loadNapSettings(storage).dur, 60);
    assert.equal(loadNapSettings(storage).noiseShield, 'off');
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

    const mdEn = generateGoogleProposalMarkdown({
      config: loaded,
      telemetry,
      lang: 'en',
      sha256Digest: 'abcd1234',
      sessionEmail: 'dalbonjason@gmail.com',
    });
    assert.ok(mdEn.includes('Native Ecosystem Integration'));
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

