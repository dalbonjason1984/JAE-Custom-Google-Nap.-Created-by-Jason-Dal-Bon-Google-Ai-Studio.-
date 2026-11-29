export type AmbientSoundId =
  | 'none'
  | 'rain'
  | 'ocean'
  | 'pink'
  | 'brown'
  | 'white'
  | 'binaural'
  | 'alpha10'
  | 'delta174'
  | 'custom_amb';
export type SleepMusicId = 'none' | 'lull';
export type WakeSoundId = 'soft' | 'bells' | 'harp' | 'prog528' | 'alarm' | 'custom_wake';
export type NapPhase = 'setup' | 'run' | 'done';
export type ThemePreference = 'system' | 'light' | 'dark';
export type AppLanguage = 'es' | 'en';
export type AppMode = 'av' | 'visual' | 'audio';
export type Chronotype = 'early' | 'balanced' | 'night';
export type GlowLevel = 'subtle' | 'warm' | 'vivid';
export type NoiseShieldLevel = 'off' | 'balanced' | 'heavy';

export interface NapSettings {
  dur: number;
  amb: AmbientSoundId;
  mus: SleepMusicId;
  wake: WakeSoundId;
  vol: number;
  fadeSec: number;
  latencyMin: number;
  breathingGuide: boolean;
  noiseShield: NoiseShieldLevel;
}

export interface BioAccessSession {
  email: string;
  name: string;
  loggedInAt: number;
  deviceSummary: string;
}

export interface AccessLogEntry {
  id: string;
  email: string;
  name: string;
  timestamp: number;
  deviceSummary: string;
  action: 'login' | 'logout';
  location?: string;
}

export type GoogleDealModel = 'acquisition_ip' | 'native_integration' | 'b2b_licensing';
export type GoogleCommercialScheme = 'zero_royalty_direct' | 'strategic_licensing';
export type GoogleDeployChannel = 'play_store_twa' | 'chrome_web_store' | 'pwa_cloud';

export interface GoogleProposalConfig {
  ownerName: string;
  ownerEmail: string;
  altEmail: string;
  dealModel: GoogleDealModel;
  commercialScheme: GoogleCommercialScheme;
  channels: GoogleDeployChannel[];
  completedPhases: number[];
}

export interface ProfileConfig {
  name: string;
  dailyGoalMin: number;
  chronotype: Chronotype;
}

export interface DeviceConfig {
  wakeLockEnabled: boolean;
  autoGeoEnabled: boolean;
  vibrateOnWake: boolean;
}

export interface BatteryAlertConfig {
  alertEnabled: boolean;
  thresholdPercent: number;
  ecoDimOnLow: boolean;
}

export interface GeneralConfig {
  language: AppLanguage;
  mode: AppMode;
  theme: ThemePreference;
  glow: GlowLevel;
  autoSaveHistory: boolean;
  showVisualizer: boolean;
}

export interface BatterySnapshot {
  supported: boolean;
  levelPercent: number | null;
  charging: boolean | null;
}

export interface NapRecord {
  s: number;
  min: number;
  loc: string;
  q: number;
  amb?: AmbientSoundId;
  mus?: SleepMusicId;
  wake?: WakeSoundId;
  note?: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export const STORAGE_HISTORY_KEY = 'gnaph';
export const STORAGE_SETTINGS_KEY = 'gnaps';
export const STORAGE_THEME_KEY = 'gnap_theme';
export const STORAGE_PROFILE_KEY = 'gnap_profile';
export const STORAGE_DEVICE_KEY = 'gnap_device';
export const STORAGE_BATTERY_KEY = 'gnap_battery';
export const STORAGE_GENERAL_KEY = 'gnap_general';
export const STORAGE_BIOACCESS_SESSION_KEY = 'gnap_bioaccess_session';
export const STORAGE_ACCESS_LOG_KEY = 'gnap_access_log';
export const STORAGE_PROPOSAL_KEY = 'gnap_google_proposal';
export const STORAGE_SMART_NAP_KEY = 'gnap_smart_nap';
export const STORAGE_MONITORS_KEY = 'gnap_monitor_devices';
export const MAX_HISTORY_RENDER = 30;
export const MAX_ACCESS_LOG = 100;

export const DURATION_OPTIONS: ReadonlyArray<{ value: number; es: string; en: string; tag?: string }> = [
  { value: 10, es: '10 min', en: '10 min', tag: 'Micro-Reset' },
  { value: 15, es: '15 min', en: '15 min', tag: 'Power Nap' },
  { value: 20, es: '20 min', en: '20 min', tag: 'NASA Power Nap' },
  { value: 25, es: '25 min', en: '25 min', tag: 'Ideal Nap' },
  { value: 30, es: '30 min', en: '30 min' },
  { value: 45, es: '45 min', en: '45 min' },
  { value: 60, es: '1 h', en: '1 hr' },
  { value: 90, es: '1 h 30', en: '1h 30m', tag: 'REM' },
];

export const AMBIENT_OPTIONS: ReadonlyArray<{
  value: AmbientSoundId;
  es: string;
  en: string;
  emoji: string;
}> = [
  { value: 'none', es: 'Ninguno', en: 'None', emoji: '' },
  { value: 'rain', es: 'Lluvia', en: 'Rain', emoji: '🌧' },
  { value: 'ocean', es: 'Océano', en: 'Ocean', emoji: '🌊' },
  { value: 'pink', es: 'Ruido rosa', en: 'Pink noise', emoji: '🌸' },
  { value: 'brown', es: 'Ruido marrón', en: 'Brown noise', emoji: '🍂' },
  { value: 'white', es: 'Ruido blanco', en: 'White noise', emoji: '☁️' },
  { value: 'binaural', es: 'Theta 6Hz', en: 'Theta 6Hz', emoji: '🎧' },
  { value: 'alpha10', es: 'Alpha 10Hz', en: 'Alpha 10Hz', emoji: '🧠' },
  { value: 'delta174', es: 'Delta 174Hz', en: 'Delta 174Hz', emoji: '🌌' },
  { value: 'custom_amb', es: 'MP3/WAV propio', en: 'Custom MP3', emoji: '📁' },
];

export const MUSIC_OPTIONS: ReadonlyArray<{
  value: SleepMusicId;
  es: string;
  en: string;
  emoji: string;
}> = [
  { value: 'none', es: 'Ninguna', en: 'None', emoji: '' },
  { value: 'lull', es: 'Nana suave', en: 'Soft lullaby', emoji: '🎵' },
];

export const WAKE_OPTIONS: ReadonlyArray<{
  value: WakeSoundId;
  es: string;
  en: string;
  emoji: string;
}> = [
  { value: 'soft', es: 'Melodía suave', en: 'Soft melody', emoji: '🌅' },
  { value: 'bells', es: 'Campanas', en: 'Bells', emoji: '🔔' },
  { value: 'harp', es: 'Arpa amanecer', en: 'Dawn harp', emoji: '🪉' },
  { value: 'prog528', es: '528Hz suave', en: '528Hz gentle', emoji: '✨' },
  { value: 'alarm', es: 'Alarma', en: 'Alarm', emoji: '⏰' },
  { value: 'custom_wake', es: 'MP3 propio', en: 'Custom MP3', emoji: '📁' },
];

export const FADE_OPTIONS: ReadonlyArray<{ value: number; es: string; en: string }> = [
  { value: 0, es: 'Sin fade', en: 'No fade' },
  { value: 15, es: '15 s', en: '15 s' },
  { value: 30, es: '30 s', en: '30 s' },
];

export const LATENCY_OPTIONS: ReadonlyArray<number> = [0, 5, 10, 15];

export const DEFAULT_SETTINGS: NapSettings = {
  dur: 30,
  amb: 'rain',
  mus: 'lull',
  wake: 'soft',
  vol: 50,
  fadeSec: 15,
  latencyMin: 0,
  breathingGuide: false,
  noiseShield: 'balanced',
};

export const DEFAULT_PROFILE: ProfileConfig = {
  name: '',
  dailyGoalMin: 30,
  chronotype: 'balanced',
};

export const DEFAULT_DEVICE: DeviceConfig = {
  wakeLockEnabled: true,
  autoGeoEnabled: true,
  vibrateOnWake: true,
};

export const DEFAULT_BATTERY: BatteryAlertConfig = {
  alertEnabled: true,
  thresholdPercent: 20,
  ecoDimOnLow: true,
};

export const DEFAULT_GENERAL: GeneralConfig = {
  language: 'es',
  mode: 'av',
  theme: 'system',
  glow: 'warm',
  autoSaveHistory: true,
  showVisualizer: true,
};

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function clampDurationMinutes(mins: number): number {
  if (!Number.isFinite(mins)) return DEFAULT_SETTINGS.dur;
  return Math.min(240, Math.max(1, Math.round(mins)));
}

export function clampVolume(vol: number): number {
  if (!Number.isFinite(vol)) return DEFAULT_SETTINGS.vol;
  return Math.min(100, Math.max(5, Math.round(vol)));
}

export function calculateRemainingSeconds(endMs: number, nowMs: number): number {
  const leftMs = Math.max(0, endMs - nowMs);
  return Math.ceil(leftMs / 1000);
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return hours > 0 ? `${hours}:${pad2(mins)}:${pad2(secs)}` : `${pad2(mins)}:${pad2(secs)}`;
}

export function calculateSleptMinutes(
  plannedTotalMs: number,
  remainingMs: number,
): number {
  const elapsedMs = Math.max(0, plannedTotalMs - Math.max(0, remainingMs));
  return Math.max(1, Math.round(elapsedMs / 60000));
}

export function calculateProgressFraction(totalSeconds: number, remainingSeconds: number): number {
  if (totalSeconds <= 0) return 0;
  return Math.min(1, Math.max(0, (totalSeconds - remainingSeconds) / totalSeconds));
}

export function calculateFadeMultiplier(remainingSeconds: number, fadeSeconds: number): number {
  if (fadeSeconds <= 0 || remainingSeconds >= fadeSeconds) return 1;
  if (remainingSeconds <= 0) return 0;
  return Math.max(0.02, Math.min(1, remainingSeconds / fadeSeconds));
}

export function isLowBatteryWarningActive(
  battery: BatterySnapshot,
  config: BatteryAlertConfig,
): boolean {
  if (!config.alertEnabled || !battery.supported || battery.levelPercent === null) return false;
  if (battery.charging === true) return false;
  return battery.levelPercent <= config.thresholdPercent;
}

export function getAmbientLabel(id: AmbientSoundId, lang: AppLanguage = 'es'): string {
  const opt = AMBIENT_OPTIONS.find((item) => item.value === id) ?? AMBIENT_OPTIONS[0];
  const text = lang === 'en' ? opt.en : opt.es;
  return opt.emoji ? `${opt.emoji} ${text}` : text;
}

export function getMusicLabel(id: SleepMusicId, lang: AppLanguage = 'es'): string {
  const opt = MUSIC_OPTIONS.find((item) => item.value === id) ?? MUSIC_OPTIONS[0];
  const text = lang === 'en' ? opt.en : opt.es;
  return opt.emoji ? `${opt.emoji} ${text}` : text;
}

export function getWakeLabel(id: WakeSoundId, lang: AppLanguage = 'es'): string {
  const opt = WAKE_OPTIONS.find((item) => item.value === id) ?? WAKE_OPTIONS[0];
  const text = lang === 'en' ? opt.en : opt.es;
  return opt.emoji ? `${opt.emoji} ${text}` : text;
}

export function formatNapDate(timestampMs: number, lang: AppLanguage = 'es'): string {
  return new Date(timestampMs).toLocaleDateString(lang === 'en' ? 'en-US' : 'es', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatShareMessage(record: NapRecord, lang: AppLanguage = 'es'): string {
  const stars = record.q > 0 ? ` · ${'⭐'.repeat(record.q)}` : '';
  if (lang === 'en') {
    return `😴 I napped ${record.min} min with Google Nap${stars}. Rest in peace with Google Nap — by JAE Custom`;
  }
  return `😴 Dormí ${record.min} min con Google Nap${stars}. Rest in peace with Google Nap — by JAE Custom`;
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): 'light' | 'dark' {
  if (preference === 'light') return 'light';
  if (preference === 'dark') return 'dark';
  return systemPrefersDark ? 'dark' : 'light';
}

function safeParseJson<T>(storage: StorageLike | null | undefined, key: string): Partial<T> | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Partial<T>) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(storage: StorageLike | null | undefined, key: string, value: unknown): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadNapSettings(storage: StorageLike | null | undefined): NapSettings {
  const parsed = safeParseJson<NapSettings>(storage, STORAGE_SETTINGS_KEY);
  if (!parsed) return { ...DEFAULT_SETTINGS };

  const validAmb = AMBIENT_OPTIONS.some((o) => o.value === parsed.amb)
    ? (parsed.amb as AmbientSoundId)
    : DEFAULT_SETTINGS.amb;
  const validMus = MUSIC_OPTIONS.some((o) => o.value === parsed.mus)
    ? (parsed.mus as SleepMusicId)
    : DEFAULT_SETTINGS.mus;
  const validWake = WAKE_OPTIONS.some((o) => o.value === parsed.wake)
    ? (parsed.wake as WakeSoundId)
    : DEFAULT_SETTINGS.wake;
  const validFade = FADE_OPTIONS.some((o) => o.value === parsed.fadeSec)
    ? (parsed.fadeSec as number)
    : DEFAULT_SETTINGS.fadeSec;
  const validLatency =
    typeof parsed.latencyMin === 'number' && LATENCY_OPTIONS.includes(parsed.latencyMin)
      ? parsed.latencyMin
      : DEFAULT_SETTINGS.latencyMin;

  return {
    dur: typeof parsed.dur === 'number' ? clampDurationMinutes(parsed.dur) : DEFAULT_SETTINGS.dur,
    amb: validAmb === 'custom_amb' ? DEFAULT_SETTINGS.amb : validAmb,
    mus: validMus,
    wake: validWake === 'custom_wake' ? DEFAULT_SETTINGS.wake : validWake,
    vol: typeof parsed.vol === 'number' ? clampVolume(parsed.vol) : DEFAULT_SETTINGS.vol,
    fadeSec: validFade,
    latencyMin: validLatency,
    breathingGuide:
      typeof parsed.breathingGuide === 'boolean'
        ? parsed.breathingGuide
        : DEFAULT_SETTINGS.breathingGuide,
    noiseShield:
      parsed.noiseShield === 'off' ||
      parsed.noiseShield === 'balanced' ||
      parsed.noiseShield === 'heavy'
        ? parsed.noiseShield
        : DEFAULT_SETTINGS.noiseShield,
  };
}

export function saveNapSettings(storage: StorageLike | null | undefined, settings: NapSettings): void {
  const persistable: NapSettings = {
    ...settings,
    amb: settings.amb === 'custom_amb' ? DEFAULT_SETTINGS.amb : settings.amb,
    wake: settings.wake === 'custom_wake' ? DEFAULT_SETTINGS.wake : settings.wake,
  };
  safeWriteJson(storage, STORAGE_SETTINGS_KEY, persistable);
}

export function loadProfileConfig(storage: StorageLike | null | undefined): ProfileConfig {
  const parsed = safeParseJson<ProfileConfig>(storage, STORAGE_PROFILE_KEY);
  if (!parsed) return { ...DEFAULT_PROFILE };
  const chronotype: Chronotype =
    parsed.chronotype === 'early' || parsed.chronotype === 'night' || parsed.chronotype === 'balanced'
      ? parsed.chronotype
      : DEFAULT_PROFILE.chronotype;
  const dailyGoalMin =
    typeof parsed.dailyGoalMin === 'number' && Number.isFinite(parsed.dailyGoalMin)
      ? Math.min(180, Math.max(10, Math.round(parsed.dailyGoalMin)))
      : DEFAULT_PROFILE.dailyGoalMin;
  return {
    name: typeof parsed.name === 'string' ? parsed.name.slice(0, 48) : '',
    dailyGoalMin,
    chronotype,
  };
}

export function saveProfileConfig(storage: StorageLike | null | undefined, config: ProfileConfig): void {
  safeWriteJson(storage, STORAGE_PROFILE_KEY, config);
}

export function loadDeviceConfig(storage: StorageLike | null | undefined): DeviceConfig {
  const parsed = safeParseJson<DeviceConfig>(storage, STORAGE_DEVICE_KEY);
  if (!parsed) return { ...DEFAULT_DEVICE };
  return {
    wakeLockEnabled:
      typeof parsed.wakeLockEnabled === 'boolean' ? parsed.wakeLockEnabled : DEFAULT_DEVICE.wakeLockEnabled,
    autoGeoEnabled:
      typeof parsed.autoGeoEnabled === 'boolean' ? parsed.autoGeoEnabled : DEFAULT_DEVICE.autoGeoEnabled,
    vibrateOnWake:
      typeof parsed.vibrateOnWake === 'boolean' ? parsed.vibrateOnWake : DEFAULT_DEVICE.vibrateOnWake,
  };
}

export function saveDeviceConfig(storage: StorageLike | null | undefined, config: DeviceConfig): void {
  safeWriteJson(storage, STORAGE_DEVICE_KEY, config);
}

export function loadBatteryConfig(storage: StorageLike | null | undefined): BatteryAlertConfig {
  const parsed = safeParseJson<BatteryAlertConfig>(storage, STORAGE_BATTERY_KEY);
  if (!parsed) return { ...DEFAULT_BATTERY };
  const threshold =
    typeof parsed.thresholdPercent === 'number' && [10, 15, 20, 30].includes(parsed.thresholdPercent)
      ? parsed.thresholdPercent
      : DEFAULT_BATTERY.thresholdPercent;
  return {
    alertEnabled:
      typeof parsed.alertEnabled === 'boolean' ? parsed.alertEnabled : DEFAULT_BATTERY.alertEnabled,
    thresholdPercent: threshold,
    ecoDimOnLow:
      typeof parsed.ecoDimOnLow === 'boolean' ? parsed.ecoDimOnLow : DEFAULT_BATTERY.ecoDimOnLow,
  };
}

export function saveBatteryConfig(storage: StorageLike | null | undefined, config: BatteryAlertConfig): void {
  safeWriteJson(storage, STORAGE_BATTERY_KEY, config);
}

export function loadGeneralConfig(storage: StorageLike | null | undefined): GeneralConfig {
  const parsed = safeParseJson<GeneralConfig>(storage, STORAGE_GENERAL_KEY);
  const legacyTheme = storage?.getItem(STORAGE_THEME_KEY);
  const fallbackTheme: ThemePreference =
    legacyTheme === 'light' || legacyTheme === 'dark' || legacyTheme === 'system'
      ? legacyTheme
      : DEFAULT_GENERAL.theme;

  if (!parsed) {
    return { ...DEFAULT_GENERAL, theme: fallbackTheme };
  }

  return {
    language: parsed.language === 'en' ? 'en' : 'es',
    mode: parsed.mode === 'visual' || parsed.mode === 'audio' ? parsed.mode : 'av',
    theme:
      parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
        ? parsed.theme
        : fallbackTheme,
    glow: parsed.glow === 'subtle' || parsed.glow === 'vivid' ? parsed.glow : 'warm',
    autoSaveHistory:
      typeof parsed.autoSaveHistory === 'boolean'
        ? parsed.autoSaveHistory
        : DEFAULT_GENERAL.autoSaveHistory,
    showVisualizer:
      typeof parsed.showVisualizer === 'boolean' ? parsed.showVisualizer : DEFAULT_GENERAL.showVisualizer,
  };
}

export function saveGeneralConfig(storage: StorageLike | null | undefined, config: GeneralConfig): void {
  safeWriteJson(storage, STORAGE_GENERAL_KEY, config);
  if (storage) {
    try {
      storage.setItem(STORAGE_THEME_KEY, config.theme);
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function loadNapHistory(storage: StorageLike | null | undefined): NapRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NapRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.s === 'number' &&
        typeof item.min === 'number' &&
        typeof item.q === 'number',
    );
  } catch {
    return [];
  }
}

export function saveNapHistory(storage: StorageLike | null | undefined, history: NapRecord[]): void {
  safeWriteJson(storage, STORAGE_HISTORY_KEY, history);
}

export function addNapRecord(history: NapRecord[], record: NapRecord): NapRecord[] {
  return [...history, record];
}

export function rateNapRecord(history: NapRecord[], id: number, rating: number): NapRecord[] {
  const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
  return history.map((item) => (item.s === id ? { ...item, q: safeRating } : item));
}

export function updateNapNote(history: NapRecord[], id: number, note: string): NapRecord[] {
  const cleanNote = note.trim().slice(0, 120);
  return history.map((item) => (item.s === id ? { ...item, note: cleanNote } : item));
}

export function deleteNapRecord(history: NapRecord[], id: number): NapRecord[] {
  return history.filter((item) => item.s !== id);
}

export function getRecentHistory(history: NapRecord[]): NapRecord[] {
  return history.slice().reverse().slice(0, MAX_HISTORY_RENDER);
}

export function calculateHistorySummary(history: NapRecord[]): {
  count: number;
  totalMinutes: number;
  averageRating: number | null;
} {
  const count = history.length;
  const totalMinutes = history.reduce((sum, item) => sum + (item.min || 0), 0);
  const rated = history.filter((item) => item.q > 0);
  const averageRating =
    rated.length > 0
      ? Number((rated.reduce((sum, item) => sum + item.q, 0) / rated.length).toFixed(1))
      : null;
  return { count, totalMinutes, averageRating };
}

export interface NapTelemetry {
  totalNaps: number;
  totalMinutes: number;
  averageMinutes: number;
  averageRating: number | null;
  ratedCount: number;
  todayMinutes: number;
  goalProgressPercent: number;
  powerNapsCount: number;
  deepNapsCount: number;
  favoriteAmbient: AmbientSoundId | null;
  geoTaggedCount: number;
}

export function calculateNapTelemetry(
  history: NapRecord[],
  dailyGoalMin: number,
  nowMs: number = Date.now(),
): NapTelemetry {
  const summary = calculateHistorySummary(history);
  const startOfDay = new Date(nowMs);
  startOfDay.setHours(0, 0, 0, 0);
  const todayCutoff = startOfDay.getTime();

  let todayMinutes = 0;
  let powerNapsCount = 0;
  let deepNapsCount = 0;
  let geoTaggedCount = 0;
  const ambCounts = new Map<AmbientSoundId, number>();

  for (const item of history) {
    const mins = item.min || 0;
    if (item.s >= todayCutoff) {
      todayMinutes += mins;
    }
    if (mins <= 20) {
      powerNapsCount += 1;
    } else {
      deepNapsCount += 1;
    }
    if (item.loc && item.loc.trim().length > 0) {
      geoTaggedCount += 1;
    }
    if (item.amb && item.amb !== 'none') {
      ambCounts.set(item.amb, (ambCounts.get(item.amb) ?? 0) + 1);
    }
  }

  let favoriteAmbient: AmbientSoundId | null = null;
  let maxAmbCount = 0;
  for (const [amb, count] of ambCounts.entries()) {
    if (count > maxAmbCount) {
      maxAmbCount = count;
      favoriteAmbient = amb;
    }
  }

  const ratedCount = history.filter((item) => item.q > 0).length;
  const averageMinutes =
    summary.count > 0 ? Math.round(summary.totalMinutes / summary.count) : 0;
  const goalProgressPercent =
    dailyGoalMin > 0 ? Math.min(100, Math.round((todayMinutes / dailyGoalMin) * 100)) : 0;

  return {
    totalNaps: summary.count,
    totalMinutes: summary.totalMinutes,
    averageMinutes,
    averageRating: summary.averageRating,
    ratedCount,
    todayMinutes,
    goalProgressPercent,
    powerNapsCount,
    deepNapsCount,
    favoriteAmbient,
    geoTaggedCount,
  };
}

export const DSP_ENGINE_SPECS: ReadonlyArray<{
  id: string;
  esName: string;
  enName: string;
  topology: string;
  params: string;
}> = [
  {
    id: 'rain',
    esName: 'Lluvia (rain)',
    enName: 'Rain (rain)',
    topology: 'Biquad bandpass',
    params: 'fc = 1800 Hz, Q = 0.4, G = 0.5',
  },
  {
    id: 'ocean',
    esName: 'Océano (ocean)',
    enName: 'Ocean (ocean)',
    topology: 'Brown + lowpass + LFO',
    params: 'fc = 700 Hz, LFO 0.1 Hz (G = 0.35)',
  },
  {
    id: 'pink',
    esName: 'Ruido rosa (1/f)',
    enName: 'Pink noise (1/f)',
    topology: 'Paul Kellet 7-pole IIR',
    params: 'Espectro -3 dB/oct natural, G = 0.28',
  },
  {
    id: 'brown',
    esName: 'Ruido marrón (brown)',
    enName: 'Brown noise (brown)',
    topology: 'Leaky integrator + LP',
    params: 'li = (li-1 + 0.02w)/1.02, fc = 650 Hz',
  },
  {
    id: 'white',
    esName: 'Ruido blanco (white)',
    enName: 'White noise (white)',
    topology: 'Biquad lowpass',
    params: 'fc = 6000 Hz, G = 0.25',
  },
  {
    id: 'binaural',
    esName: 'Theta 6Hz & Alpha 10Hz',
    enName: 'Theta 6Hz & Alpha 10Hz',
    topology: 'Stereo L/R dual osc',
    params: '180/186 Hz (Δ 6Hz) · 200/210 Hz (Δ 10Hz)',
  },
  {
    id: 'delta174',
    esName: 'Delta 174Hz',
    enName: 'Delta 174Hz',
    topology: 'Sine drone + sub',
    params: '174 Hz Solfeggio, G = 0.16',
  },
  {
    id: 'lull',
    esName: 'Nana suave (lull)',
    enName: 'Soft lullaby (lull)',
    topology: 'C Pentatonic sine',
    params: '261.6–523.3 Hz, 40% octava baja, c/2.2s',
  },
  {
    id: 'wake',
    esName: 'Despertar gradual',
    enName: 'Gradual Wake',
    topology: 'Soft / Bells / Harp / 528Hz / Alarm',
    params: 'Pentatónica · Triangle+2f · Cmaj7 Arpa · 528Hz · 880Hz',
  },
];

export function calculateEstimatedWakeTime(
  durMin: number,
  latencyMin: number,
  nowMs: number = Date.now(),
): string {
  const totalMin = Math.max(1, durMin) + Math.max(0, latencyMin);
  const target = new Date(nowMs + totalMin * 60_000);
  return `${pad2(target.getHours())}:${pad2(target.getMinutes())}`;
}

export function computeDurationFromWakeClock(
  targetHHMM: string,
  latencyMin: number,
  nowMs: number = Date.now(),
): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(targetHHMM.trim());
  if (!match) return null;
  const hours = Number.parseInt(match[1], 10);
  const mins = Number.parseInt(match[2], 10);
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;

  const target = new Date(nowMs);
  target.setHours(hours, mins, 0, 0);
  if (target.getTime() <= nowMs) {
    target.setDate(target.getDate() + 1);
  }
  const totalMinutes = Math.round((target.getTime() - nowMs) / 60_000) - Math.max(0, latencyMin);
  return clampDurationMinutes(totalMinutes);
}

export function exportHistoryToCsv(history: NapRecord[]): string {
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['timestamp_iso', 'date_es', 'minutes', 'stars', 'ambient', 'music', 'wake', 'location', 'note'].join(',');
  const rows = history
    .slice()
    .reverse()
    .map((n) =>
      [
        new Date(n.s).toISOString(),
        escapeCsv(formatNapDate(n.s, 'es')),
        String(n.min),
        String(n.q || 0),
        escapeCsv(n.amb || ''),
        escapeCsv(n.mus || ''),
        escapeCsv(n.wake || ''),
        escapeCsv(n.loc || ''),
        escapeCsv(n.note || ''),
      ].join(','),
    );
  return [header, ...rows].join('\n');
}

export function validateBioAccessEmails(
  email: string,
  confirmEmail: string,
): { valid: boolean; normalizedEmail: string; reason?: 'empty' | 'invalid_email' | 'mismatch' } {
  const a = email.trim().toLowerCase();
  const b = confirmEmail.trim().toLowerCase();
  if (!a || !b) {
    return { valid: false, normalizedEmail: a, reason: 'empty' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a)) {
    return { valid: false, normalizedEmail: a, reason: 'invalid_email' };
  }
  if (a !== b) {
    return { valid: false, normalizedEmail: a, reason: 'mismatch' };
  }
  return { valid: true, normalizedEmail: a };
}

export function loadBioAccessSession(storage: StorageLike | null | undefined): BioAccessSession | null {
  const parsed = safeParseJson<BioAccessSession>(storage, STORAGE_BIOACCESS_SESSION_KEY);
  if (!parsed || typeof parsed.email !== 'string' || !parsed.email.includes('@')) {
    return null;
  }
  return {
    email: parsed.email.trim().toLowerCase(),
    name: typeof parsed.name === 'string' ? parsed.name.trim().slice(0, 48) : '',
    loggedInAt: typeof parsed.loggedInAt === 'number' ? parsed.loggedInAt : Date.now(),
    deviceSummary: typeof parsed.deviceSummary === 'string' ? parsed.deviceSummary.slice(0, 120) : '',
  };
}

export function saveBioAccessSession(
  storage: StorageLike | null | undefined,
  session: BioAccessSession | null,
): void {
  if (!storage) return;
  if (!session) {
    try {
      storage.removeItem?.(STORAGE_BIOACCESS_SESSION_KEY);
      if (!storage.removeItem) storage.setItem(STORAGE_BIOACCESS_SESSION_KEY, '');
    } catch {
      // Ignore storage errors
    }
    return;
  }
  safeWriteJson(storage, STORAGE_BIOACCESS_SESSION_KEY, session);
}

export function loadAccessLog(storage: StorageLike | null | undefined): AccessLogEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_ACCESS_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AccessLogEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.email === 'string' &&
        typeof item.timestamp === 'number',
    );
  } catch {
    return [];
  }
}

export function saveAccessLog(storage: StorageLike | null | undefined, logs: AccessLogEntry[]): void {
  safeWriteJson(storage, STORAGE_ACCESS_LOG_KEY, logs.slice(0, MAX_ACCESS_LOG));
}

export function appendAccessLog(logs: AccessLogEntry[], entry: AccessLogEntry): AccessLogEntry[] {
  return [entry, ...logs].slice(0, MAX_ACCESS_LOG);
}

export function deleteAccessLogEntry(logs: AccessLogEntry[], id: string): AccessLogEntry[] {
  return logs.filter((entry) => entry.id !== id);
}

export const DEFAULT_PROPOSAL_CONFIG: GoogleProposalConfig = {
  ownerName: 'Jason Dal Bon',
  ownerEmail: 'dalbonjason@gmail.com',
  altEmail: 'jaedbc@gmail.com',
  dealModel: 'acquisition_ip',
  commercialScheme: 'zero_royalty_direct',
  channels: ['play_store_twa', 'chrome_web_store', 'pwa_cloud'],
  completedPhases: [],
};

export const GOOGLE_PROPOSAL_PHASES: ReadonlyArray<{
  id: number;
  esTitle: string;
  enTitle: string;
  esDetail: string;
  enDetail: string;
}> = [
  {
    id: 1,
    esTitle: '1. Depósito de Autoría & Huella SHA-256',
    enTitle: '1. Authorship Deposit & SHA-256 Digest',
    esDetail: 'Registro de obra (DNDA Argentina) y firma SHA-256 del código fuente en repositorio privado.',
    enDetail: 'Authorship filing (DNDA Argentina) and private repo SHA-256 fingerprint.',
  },
  {
    id: 2,
    esTitle: '2. Publicación HTTPS & Validación PWA',
    enTitle: '2. HTTPS Deployment & PWA Audit',
    esDetail: 'Despliegue productivo HTTPS con Service Worker offline-first, Manifest y auditoría Lighthouse.',
    enDetail: 'Production HTTPS deploy with offline-first Service Worker, Manifest, and Lighthouse check.',
  },
  {
    id: 3,
    esTitle: '3. Empaquetado TWA / Chrome Web Store',
    enTitle: '3. TWA / Chrome Web Store Packaging',
    esDetail: 'Generación de paquete AAB/TWA en Google Play Console y publicación en Chrome Web Store.',
    enDetail: 'AAB/TWA bundle generation in Google Play Console and Chrome Web Store listing.',
  },
  {
    id: 4,
    esTitle: '4. Presentación Formal a Google CorpDev',
    enTitle: '4. Formal Outreach to Google CorpDev',
    esDetail: 'Envío de ficha técnica, demo en vivo y manifiesto a corpdev-inquiries@google.com y Partnerships.',
    enDetail: 'Send technical sheet, live demo, and manifest to corpdev-inquiries@google.com & Partnerships.',
  },
  {
    id: 5,
    esTitle: '5. Firma de NDA & Due Diligence Técnico',
    enTitle: '5. NDA Execution & Technical Due Diligence',
    esDetail: 'Revisión de motor Web Audio DSP autónomo, cero dependencias externas y privacidad localStorage.',
    enDetail: 'Review autonomous Web Audio DSP engine, zero third-party deps, and localStorage privacy.',
  },
  {
    id: 6,
    esTitle: '6. Cierre de Cesión / Licenciamiento Directo',
    enTitle: '6. IP Assignment / Direct Licensing Close',
    esDetail: 'Formalización de venta total de IP, integración en Google Clock / Fit / Pixel o licencia directa.',
    enDetail: 'Finalize full IP sale, Google Clock / Fit / Pixel integration, or direct B2B licensing.',
  },
];

export const GOOGLE_DIRECTORY_CONTACTS: ReadonlyArray<{
  id: string;
  esLabel: string;
  enLabel: string;
  value: string;
  href?: string;
}> = [
  {
    id: 'corpdev',
    esLabel: 'Google Corporate Development (M&A / Adquisiciones)',
    enLabel: 'Google Corporate Development (M&A / Acquisitions)',
    value: 'corpdev-inquiries@google.com',
  },
  {
    id: 'partnerships',
    esLabel: 'Google Business Development & Strategic Partnerships',
    enLabel: 'Google Business Development & Strategic Partnerships',
    value: 'partnerships.google.com',
    href: 'https://partnerships.google.com',
  },
  {
    id: 'play',
    esLabel: 'Google Play Console (Publicación AAB / TWA)',
    enLabel: 'Google Play Console (AAB / TWA Publishing)',
    value: 'play.google.com/console',
    href: 'https://play.google.com/console',
  },
  {
    id: 'cws',
    esLabel: 'Chrome Web Store Developer Dashboard',
    enLabel: 'Chrome Web Store Developer Dashboard',
    value: 'chrome.google.com/webstore/devconsole',
    href: 'https://chrome.google.com/webstore/devconsole',
  },
];

export function loadGoogleProposalConfig(
  storage: StorageLike | null | undefined,
): GoogleProposalConfig {
  const parsed = safeParseJson<GoogleProposalConfig>(storage, STORAGE_PROPOSAL_KEY);
  if (!parsed) return { ...DEFAULT_PROPOSAL_CONFIG };
  const dealModel: GoogleDealModel =
    parsed.dealModel === 'native_integration' || parsed.dealModel === 'b2b_licensing'
      ? parsed.dealModel
      : 'acquisition_ip';
  const commercialScheme: GoogleCommercialScheme =
    parsed.commercialScheme === 'strategic_licensing'
      ? 'strategic_licensing'
      : 'zero_royalty_direct';
  const channels: GoogleDeployChannel[] = Array.isArray(parsed.channels)
    ? parsed.channels.filter(
        (c): c is GoogleDeployChannel =>
          c === 'play_store_twa' || c === 'chrome_web_store' || c === 'pwa_cloud',
      )
    : [...DEFAULT_PROPOSAL_CONFIG.channels];
  const completedPhases: number[] = Array.isArray(parsed.completedPhases)
    ? parsed.completedPhases.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 6)
    : [];

  return {
    ownerName:
      typeof parsed.ownerName === 'string' && parsed.ownerName.trim()
        ? parsed.ownerName.trim().slice(0, 64)
        : DEFAULT_PROPOSAL_CONFIG.ownerName,
    ownerEmail:
      typeof parsed.ownerEmail === 'string' && parsed.ownerEmail.trim()
        ? parsed.ownerEmail.trim().slice(0, 80)
        : DEFAULT_PROPOSAL_CONFIG.ownerEmail,
    altEmail:
      typeof parsed.altEmail === 'string' && parsed.altEmail.trim()
        ? parsed.altEmail.trim().slice(0, 80)
        : DEFAULT_PROPOSAL_CONFIG.altEmail,
    dealModel,
    commercialScheme,
    channels: channels.length > 0 ? channels : [...DEFAULT_PROPOSAL_CONFIG.channels],
    completedPhases,
  };
}

export function saveGoogleProposalConfig(
  storage: StorageLike | null | undefined,
  config: GoogleProposalConfig,
): void {
  safeWriteJson(storage, STORAGE_PROPOSAL_KEY, config);
}

export function generateGoogleProposalMarkdown(params: {
  config: GoogleProposalConfig;
  telemetry: NapTelemetry;
  lang: AppLanguage;
  sha256Digest: string;
  sessionEmail: string;
}): string {
  const { config, telemetry, lang, sha256Digest, sessionEmail } = params;
  const dealMap: Record<GoogleDealModel, { es: string; en: string }> = {
    acquisition_ip: {
      es: 'Venta Total y Cesión Definitiva de Propiedad Intelectual (IP + Código Fuente) a Google LLC',
      en: 'Full IP Sale & Definitive Assignment (IP + Source Code) to Google LLC',
    },
    native_integration: {
      es: 'Integración Nativa en Ecosistema Google (Google Clock / Google Fit / Pixel)',
      en: 'Native Ecosystem Integration (Google Clock / Google Fit / Pixel)',
    },
    b2b_licensing: {
      es: 'Licenciamiento Corporativo Directo B2B (JAE Custom -> Google LLC)',
      en: 'Direct B2B Corporate Licensing (JAE Custom -> Google LLC)',
    },
  };
  const schemeLabel =
    config.commercialScheme === 'zero_royalty_direct'
      ? lang === 'en'
        ? 'Zero Royalty / Zero Cannon Fee (Direct One-Time Transfer)'
        : 'Zero Royalty / Zero Cannon Fee (Cesión directa sin regalías)'
      : lang === 'en'
        ? 'Strategic Milestone Licensing'
        : 'Licenciamiento Estratégico por Hitos';

  const channelsText = config.channels
    .map((c) =>
      c === 'play_store_twa'
        ? 'Google Play Store (TWA/AAB)'
        : c === 'chrome_web_store'
          ? 'Chrome Web Store'
          : 'PWA Cloud (Offline-first)',
    )
    .join(', ');

  if (lang === 'en') {
    return [
      `# Executive Proposal: Google Nap by JAE Custom`,
      ``,
      `**Author & IP Owner:** ${config.ownerName} (JAE Custom)`,
      `**Primary Contact:** ${config.ownerEmail} · **Alt:** ${config.altEmail}`,
      `**Verified Session:** ${sessionEmail || config.ownerEmail}`,
      `**Proposed Agreement:** ${dealMap[config.dealModel].en}`,
      `**Commercial Scheme:** ${schemeLabel}`,
      `**Target Channels:** ${channelsText}`,
      `**Build SHA-256 Fingerprint:** ${sha256Digest || 'Pending verification'}`,
      ``,
      `## Executive Summary`,
      `Google Nap by JAE Custom is a zero-dependency 4th-Gen Progressive Web App (PWA) and self-contained single-file HTML5 sleep & acoustic telemetry system. Audio soundscapes (Rain, Ocean LFO, Pink 1/f, Brown, White, Theta 6Hz, Alpha 10Hz, Delta 174Hz, C Pentatonic lullabies, and progressive wake chimes) are synthesized in real time via native Web Audio API without external media dependencies.`,
      ``,
      `## Live Telemetry & Readiness`,
      `- Recorded sessions: ${telemetry.totalNaps} (${telemetry.totalMinutes} total min)`,
      `- Daily goal progress: ${telemetry.todayMinutes} min (${telemetry.goalProgressPercent}%)`,
      `- Privacy architecture: 100% client-side localStorage (gnap / gnaph / gnaps / gnap_access_log)`,
      `- Deployment progress: ${config.completedPhases.length}/6 phases completed`,
      ``,
      `## Official Google Contacts`,
      `- Corporate Development (M&A): corpdev-inquiries@google.com`,
      `- Strategic Partnerships: https://partnerships.google.com`,
      `- Google Play Console: https://play.google.com/console`,
      `- Chrome Web Store: https://chrome.google.com/webstore/devconsole`,
      ``,
      `---`,
      `Created by ${config.ownerName}. All rights reserved · JAE Custom.`,
    ].join('\n');
  }

  return [
    `# Propuesta Ejecutiva y Cesión de IP: Google Nap by JAE Custom`,
    ``,
    `**Autor y Titular de Derechos:** ${config.ownerName} (JAE Custom)`,
    `**Contacto Principal:** ${config.ownerEmail} · **Alternativo:** ${config.altEmail}`,
    `**Sesión BioAccess Verificada:** ${sessionEmail || config.ownerEmail}`,
    `**Modalidad de Acuerdo:** ${dealMap[config.dealModel].es}`,
    `**Esquema Comercial:** ${schemeLabel}`,
    `**Canales de Despliegue:** ${channelsText}`,
    `**Huella SHA-256 del Paquete:** ${sha256Digest || 'Pendiente de cálculo'}`,
    ``,
    `## Resumen Técnico y Propuesta de Valor`,
    `Google Nap by JAE Custom es una Aplicación Web Progresiva (4th Gen PWA) offline-first y solución autocontenida HTML5/Web Audio diseñada para descanso corto, inducción respiratoria parasimpática 4-7-8 y telemetría de siestas. Su motor DSP sintetiza en tiempo real Lluvia, Océano LFO, Ruido Rosa 1/f, Ruido Marrón, Ruido Blanco, Binaural Theta 6Hz / Alpha 10Hz, Delta 174Hz, nanas pentatónicas y alarmas progresivas (incluyendo soporte de MP3 locales) sin dependencias externas.`,
    ``,
    `## Telemetría y Preparación Actual`,
    `- Sesiones registradas: ${telemetry.totalNaps} (${telemetry.totalMinutes} min totales)`,
    `- Meta diaria actual: ${telemetry.todayMinutes} min (${telemetry.goalProgressPercent}%)`,
    `- Privacidad local-first: 100% cliente en localStorage (gnap / gnaph / gnaps / gnap_access_log)`,
    `- Avance de despliegue: ${config.completedPhases.length}/6 fases completadas`,
    ``,
    `## Directorio de Contactos y Portales Google LLC`,
    `- Corporate Development (M&A / Adquisiciones): corpdev-inquiries@google.com`,
    `- Business Development & Strategic Partnerships: https://partnerships.google.com`,
    `- Google Play Console (AAB/TWA): https://play.google.com/console`,
    `- Chrome Web Store Developer Dashboard: https://chrome.google.com/webstore/devconsole`,
    ``,
    `---`,
    `Created by ${config.ownerName}. All rights reserved · JAE Custom.`,
  ].join('\n');
}

export type RoomConformationType = 'bedroom' | 'living_room' | 'office' | 'transit';
export type NoiseSourceTag = 'traffic' | 'voices' | 'construction' | 'appliances' | 'quiet';
export type RoomOpeningType = 'unsealed_window' | 'thin_door' | 'blackout_sealed' | 'open_plan';
export type LightLevelType = 'bright_sunlight' | 'dim' | 'dark';
export type ThermalStateType = 'drafty_cold' | 'warm_humid' | 'temperate';

export interface SmartNapRoomInput {
  roomType: RoomConformationType;
  noiseSources: NoiseSourceTag[];
  openings: RoomOpeningType;
  lighting: LightLevelType;
  thermal: ThermalStateType;
  durationMin: number;
  ambientDbEstimate: number | null;
  customNotes: string;
}

export interface SmartNapVulnerability {
  area: string;
  riskLevel: 'low' | 'medium' | 'high';
  finding: string;
  mitigation: string;
}

export interface SmartNapRecommendedProfile {
  ambient: Exclude<AmbientSoundId, 'custom_amb'>;
  music: SleepMusicId;
  wake: Exclude<WakeSoundId, 'custom_wake'>;
  noiseShield: NoiseShieldLevel;
  durationMin: number;
  latencyMin: number;
  breathingGuide: boolean;
  recommendedVolume: number;
  maskingStrategy: string;
}

export interface SmartNapAnalysis {
  vulnerabilityScore: number;
  shieldLevel: 'low' | 'moderate' | 'high';
  overallVerdict: string;
  roomVulnerabilities: SmartNapVulnerability[];
  recommendedProfile: SmartNapRecommendedProfile;
  companionNote: string;
  analyzedAt: number;
  model?: string;
}

export const DEFAULT_SMART_NAP_INPUT: SmartNapRoomInput = {
  roomType: 'bedroom',
  noiseSources: ['traffic'],
  openings: 'unsealed_window',
  lighting: 'dim',
  thermal: 'temperate',
  durationMin: 20,
  ambientDbEstimate: null,
  customNotes: '',
};

export function normalizeSmartNapAnalysis(raw: unknown): SmartNapAnalysis | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rec = (obj.recommendedProfile && typeof obj.recommendedProfile === 'object'
    ? obj.recommendedProfile
    : {}) as Record<string, unknown>;

  const validAmb = AMBIENT_OPTIONS.some(
    (o) => o.value !== 'custom_amb' && o.value === rec.ambient,
  )
    ? (rec.ambient as Exclude<AmbientSoundId, 'custom_amb'>)
    : 'brown';

  const validMus = MUSIC_OPTIONS.some((o) => o.value === rec.music)
    ? (rec.music as SleepMusicId)
    : 'lull';

  const validWake = WAKE_OPTIONS.some((o) => o.value !== 'custom_wake' && o.value === rec.wake)
    ? (rec.wake as Exclude<WakeSoundId, 'custom_wake'>)
    : 'soft';

  const noiseShield: NoiseShieldLevel =
    rec.noiseShield === 'off' || rec.noiseShield === 'balanced' || rec.noiseShield === 'heavy'
      ? rec.noiseShield
      : 'balanced';

  const rawLatency = typeof rec.latencyMin === 'number' ? rec.latencyMin : 5;
  const latencyMin = LATENCY_OPTIONS.reduce((closest, curr) =>
    Math.abs(curr - rawLatency) < Math.abs(closest - rawLatency) ? curr : closest,
  );

  const vulns: SmartNapVulnerability[] = Array.isArray(obj.roomVulnerabilities)
    ? obj.roomVulnerabilities
        .filter((v): v is Record<string, unknown> => Boolean(v) && typeof v === 'object')
        .slice(0, 5)
        .map((v) => ({
          area: typeof v.area === 'string' ? v.area.slice(0, 80) : 'Room acoustics',
          riskLevel:
            v.riskLevel === 'high' || v.riskLevel === 'medium' || v.riskLevel === 'low'
              ? v.riskLevel
              : 'medium',
          finding: typeof v.finding === 'string' ? v.finding.slice(0, 220) : '',
          mitigation: typeof v.mitigation === 'string' ? v.mitigation.slice(0, 220) : '',
        }))
    : [];

  const scoreRaw = typeof obj.vulnerabilityScore === 'number' ? obj.vulnerabilityScore : 45;
  const vulnerabilityScore = Math.min(100, Math.max(0, Math.round(scoreRaw)));

  return {
    vulnerabilityScore,
    shieldLevel:
      obj.shieldLevel === 'low' || obj.shieldLevel === 'moderate' || obj.shieldLevel === 'high'
        ? obj.shieldLevel
        : vulnerabilityScore >= 65
          ? 'high'
          : vulnerabilityScore >= 35
            ? 'moderate'
            : 'low',
    overallVerdict:
      typeof obj.overallVerdict === 'string' ? obj.overallVerdict.slice(0, 320) : '',
    roomVulnerabilities: vulns,
    recommendedProfile: {
      ambient: validAmb,
      music: validMus,
      wake: validWake,
      noiseShield,
      durationMin:
        typeof rec.durationMin === 'number'
          ? clampDurationMinutes(rec.durationMin)
          : DEFAULT_SETTINGS.dur,
      latencyMin,
      breathingGuide:
        typeof rec.breathingGuide === 'boolean' ? rec.breathingGuide : true,
      recommendedVolume:
        typeof rec.recommendedVolume === 'number'
          ? clampVolume(rec.recommendedVolume)
          : 60,
      maskingStrategy:
        typeof rec.maskingStrategy === 'string' ? rec.maskingStrategy.slice(0, 200) : '',
    },
    companionNote:
      typeof obj.companionNote === 'string' ? obj.companionNote.slice(0, 320) : '',
    analyzedAt: typeof obj.analyzedAt === 'number' ? obj.analyzedAt : Date.now(),
    model: typeof obj.model === 'string' ? obj.model : undefined,
  };
}

export function loadSmartNapAnalysis(
  storage: StorageLike | null | undefined,
): SmartNapAnalysis | null {
  const parsed = safeParseJson<SmartNapAnalysis>(storage, STORAGE_SMART_NAP_KEY);
  return normalizeSmartNapAnalysis(parsed);
}

export function saveSmartNapAnalysis(
  storage: StorageLike | null | undefined,
  analysis: SmartNapAnalysis | null,
): void {
  if (!storage) return;
  if (!analysis) {
    try {
      storage.removeItem?.(STORAGE_SMART_NAP_KEY);
    } catch {
      // Ignore storage errors
    }
    return;
  }
  safeWriteJson(storage, STORAGE_SMART_NAP_KEY, analysis);
}

export type MonitorBrandId =
  | 'google_nest'
  | 'nanit'
  | 'owlet'
  | 'eufy'
  | 'tapo'
  | 'arlo'
  | 'xiaomi_aqara'
  | 'ring'
  | 'onvif_matter';

export type MonitorProtocol =
  | 'webrtc_cloud'
  | 'onvif_rtsp'
  | 'matter_thread'
  | 'fhss_local'
  | 'ble_health'
  | 'local_usb';

export type MonitorStatus = 'synced' | 'standby' | 'attention';
export type MonitorCapability = 'video' | 'audio' | 'motion' | 'breathing' | 'thermal';

export interface MonitorDevice {
  id: string;
  brand: MonitorBrandId;
  name: string;
  model: string;
  roomZone: string;
  protocol: MonitorProtocol;
  endpointHint: string;
  encryptedStream: boolean;
  firmwareUpdated: boolean;
  batteryPercent: number | null;
  signalDbm: number;
  latencyMs: number;
  status: MonitorStatus;
  capabilities: MonitorCapability[];
  lastHeartbeatAt: number;
}

export interface MonitorBrandPreset {
  brand: MonitorBrandId;
  label: string;
  defaultModel: string;
  defaultProtocol: MonitorProtocol;
  defaultEncrypted: boolean;
  hasBattery: boolean;
  capabilities: MonitorCapability[];
  esDesc: string;
  enDesc: string;
}

export const MONITOR_BRAND_CATALOG: ReadonlyArray<MonitorBrandPreset> = [
  {
    brand: 'google_nest',
    label: 'Google Nest',
    defaultModel: 'Nest Cam Indoor / Hub Sense',
    defaultProtocol: 'webrtc_cloud',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion', 'breathing'],
    esDesc: 'Cámara Nest y radar Sleep Sensing con cifrado TLS/SRTP.',
    enDesc: 'Nest camera and Sleep Sensing radar over encrypted TLS/SRTP.',
  },
  {
    brand: 'nanit',
    label: 'Nanit',
    defaultModel: 'Nanit Pro Smart Monitor',
    defaultProtocol: 'webrtc_cloud',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion', 'breathing', 'thermal'],
    esDesc: 'Monitor de cuna con banda respiratoria, audio y temperatura.',
    enDesc: 'Crib monitor tracking breathing motion, sound, and room temp.',
  },
  {
    brand: 'owlet',
    label: 'Owlet',
    defaultModel: 'Owlet Dream Sock + Cam 2',
    defaultProtocol: 'ble_health',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'breathing', 'thermal'],
    esDesc: 'Sensor biométrico de bienestar por BLE y cámara auxiliar.',
    enDesc: 'BLE biometric wellness sensor paired with nursery camera.',
  },
  {
    brand: 'eufy',
    label: 'Eufy Security / Care',
    defaultModel: 'Eufy SpaceView / E21',
    defaultProtocol: 'fhss_local',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'motion', 'thermal'],
    esDesc: 'Enlace local FHSS sin nube obligatoria y detección de llanto.',
    enDesc: 'Local FHSS link with cry/motion triggers and onboard privacy.',
  },
  {
    brand: 'tapo',
    label: 'TP-Link Tapo',
    defaultModel: 'Tapo C225 Pan/Tilt AI',
    defaultProtocol: 'onvif_rtsp',
    defaultEncrypted: false,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion'],
    esDesc: 'Vigilancia IP compatible con ONVIF/RTSP en red doméstica.',
    enDesc: 'Home IP surveillance camera via local ONVIF/RTSP bridge.',
  },
  {
    brand: 'arlo',
    label: 'Arlo',
    defaultModel: 'Arlo Baby / Essential Indoor',
    defaultProtocol: 'webrtc_cloud',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'motion', 'thermal'],
    esDesc: 'Monitor inalámbrico multipropósito con alertas ambientales.',
    enDesc: 'Wireless indoor care monitor with environmental alerts.',
  },
  {
    brand: 'xiaomi_aqara',
    label: 'Xiaomi / Aqara',
    defaultModel: 'Aqara G3 / Mi Home Hub',
    defaultProtocol: 'matter_thread',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion', 'thermal'],
    esDesc: 'Ecosistema Matter/Zigbee para puerta, ventana y presencia.',
    enDesc: 'Matter/Zigbee bridge for door, window, and room presence.',
  },
  {
    brand: 'ring',
    label: 'Ring / Blink',
    defaultModel: 'Ring Indoor Cam (2nd Gen)',
    defaultProtocol: 'webrtc_cloud',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion'],
    esDesc: 'Cámara de interior con detección zonal de acceso.',
    enDesc: 'Indoor security cam with entry-zone motion coverage.',
  },
  {
    brand: 'onvif_matter',
    label: 'ONVIF / Matter / USB',
    defaultModel: 'Bridge Genérico / Cámara Local',
    defaultProtocol: 'local_usb',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio'],
    esDesc: 'Cámara local del dispositivo, RTSP estándar o puente Matter.',
    enDesc: 'Local device camera/mic, standard ONVIF stream, or Matter hub.',
  },
];

export function sanitizeEndpointHint(raw: string): string {
  const trimmed = raw.trim().slice(0, 140);
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  return trimmed;
}

export function loadMonitorDevices(storage: StorageLike | null | undefined): MonitorDevice[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_MONITORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .slice(0, 20)
      .map((item) => {
        const brand = MONITOR_BRAND_CATALOG.some((b) => b.brand === item.brand)
          ? (item.brand as MonitorBrandId)
          : 'onvif_matter';
        const protocol: MonitorProtocol =
          item.protocol === 'webrtc_cloud' ||
          item.protocol === 'onvif_rtsp' ||
          item.protocol === 'matter_thread' ||
          item.protocol === 'fhss_local' ||
          item.protocol === 'ble_health' ||
          item.protocol === 'local_usb'
            ? item.protocol
            : 'webrtc_cloud';
        const status: MonitorStatus =
          item.status === 'synced' || item.status === 'standby' || item.status === 'attention'
            ? item.status
            : 'synced';
        const caps = Array.isArray(item.capabilities)
          ? item.capabilities.filter(
              (c): c is MonitorCapability =>
                c === 'video' ||
                c === 'audio' ||
                c === 'motion' ||
                c === 'breathing' ||
                c === 'thermal',
            )
          : (['video', 'audio'] as MonitorCapability[]);

        return {
          id: typeof item.id === 'string' && item.id ? item.id.slice(0, 48) : `dev-${Date.now()}`,
          brand,
          name:
            typeof item.name === 'string' && item.name.trim()
              ? item.name.trim().slice(0, 60)
              : 'Monitor',
          model:
            typeof item.model === 'string' && item.model.trim()
              ? item.model.trim().slice(0, 60)
              : 'Smart Monitor',
          roomZone:
            typeof item.roomZone === 'string' && item.roomZone.trim()
              ? item.roomZone.trim().slice(0, 40)
              : 'Dormitorio',
          protocol,
          endpointHint:
            typeof item.endpointHint === 'string' ? sanitizeEndpointHint(item.endpointHint) : '',
          encryptedStream: typeof item.encryptedStream === 'boolean' ? item.encryptedStream : true,
          firmwareUpdated: typeof item.firmwareUpdated === 'boolean' ? item.firmwareUpdated : true,
          batteryPercent:
            typeof item.batteryPercent === 'number' && Number.isFinite(item.batteryPercent)
              ? Math.min(100, Math.max(0, Math.round(item.batteryPercent)))
              : null,
          signalDbm:
            typeof item.signalDbm === 'number' && Number.isFinite(item.signalDbm)
              ? Math.min(-25, Math.max(-98, Math.round(item.signalDbm)))
              : -52,
          latencyMs:
            typeof item.latencyMs === 'number' && Number.isFinite(item.latencyMs)
              ? Math.min(5000, Math.max(5, Math.round(item.latencyMs)))
              : 85,
          status,
          capabilities: caps.length > 0 ? caps : ['audio'],
          lastHeartbeatAt:
            typeof item.lastHeartbeatAt === 'number' && Number.isFinite(item.lastHeartbeatAt)
              ? item.lastHeartbeatAt
              : Date.now(),
        };
      });
  } catch {
    return [];
  }
}

export function saveMonitorDevices(
  storage: StorageLike | null | undefined,
  devices: MonitorDevice[],
): void {
  safeWriteJson(storage, STORAGE_MONITORS_KEY, devices.slice(0, 20));
}

export interface NapSessionEvent {
  id: string;
  timestamp: number;
  deviceId?: string;
  deviceName?: string;
  kind:
    | 'shield_surge'
    | 'device_dropout'
    | 'motion_alert'
    | 'audio_peak'
    | 'battery_drop'
    | 'sync_ok';
  note: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface NapSessionDeviceAnomaly {
  deviceName: string;
  brand: string;
  severity: 'low' | 'medium' | 'high';
  category: 'connectivity' | 'security' | 'power' | 'care_coverage';
  anomaly: string;
  vulnerability: string;
  remediation: string;
}

export interface NapSessionAuditReport {
  careSafetyScore: number;
  overallStatus: 'optimal' | 'attention' | 'critical';
  sessionNarrative: string;
  sleepEnvironmentCorrelation: string;
  deviceAnomalies: NapSessionDeviceAnomaly[];
  nextNapChecklist: string[];
  analyzedAt: number;
  model?: string;
}

export interface ExtendedNapSessionSnapshot {
  record: NapRecord;
  startedAt: number;
  endedAt: number;
  plannedMin: number;
  latencyMin: number;
  noiseShield: NoiseShieldLevel;
  mitigatedSpikes: number;
  syncedDevices: MonitorDevice[];
  events: NapSessionEvent[];
  auditReport: NapSessionAuditReport | null;
}

export function evaluateDeviceTelemetryFindings(
  devices: MonitorDevice[],
  lang: AppLanguage = 'es',
): NapSessionDeviceAnomaly[] {
  const en = lang === 'en';
  const findings: NapSessionDeviceAnomaly[] = [];
  const activeDevices = devices.filter((d) => d.status !== 'standby');

  if (devices.length === 0) {
    findings.push({
      deviceName: en ? 'Monitoring Network' : 'Red de monitorización',
      brand: 'Google Nap',
      severity: 'medium',
      category: 'care_coverage',
      anomaly: en
        ? 'No external care or surveillance monitor synchronized for this session.'
        : 'No hay monitores ni cámaras externas sincronizadas durante la siesta.',
      vulnerability: en
        ? 'Room care relies solely on local audio masking without secondary visual/breathing check.'
        : 'El cuidado depende solo del audio local sin respaldo visual, de movimiento o respiración.',
      remediation: en
        ? 'Pair at least one camera or local USB/audio baby monitor in the Monitors tab.'
        : 'Sincroniza al menos un monitor o cámara en la pestaña Monitores.',
    });
    return findings;
  }

  if (activeDevices.length === 0) {
    findings.push({
      deviceName: en ? 'All Paired Devices' : 'Dispositivos en espera',
      brand: 'Multi-Brand',
      severity: 'medium',
      category: 'care_coverage',
      anomaly: en
        ? 'All paired monitors remained in Standby mode during the nap.'
        : 'Todos los monitores sincronizados permanecieron en espera durante la siesta.',
      vulnerability: en
        ? 'No active supervision alerts could fire while monitors stayed paused.'
        : 'Las alertas de cuidado quedaron deshabilitadas mientras los dispositivos estaban en espera.',
      remediation: en
        ? 'Switch primary room monitor to Synced before starting the nap.'
        : 'Cambia el monitor principal a Sincronizado antes de iniciar la siesta.',
    });
  }

  for (const dev of activeDevices) {
    const brandLabel = MONITOR_BRAND_CATALOG.find((b) => b.brand === dev.brand)?.label ?? dev.brand;

    if (!dev.encryptedStream) {
      findings.push({
        deviceName: dev.name,
        brand: brandLabel,
        severity: 'high',
        category: 'security',
        anomaly: en
          ? `Unencrypted transport (${dev.protocol}) detected on active stream.`
          : `Flujo sin cifrado (${dev.protocol}) detectado durante la sesión.`,
        vulnerability: en
          ? 'Local LAN sniffing or unauthorized RTSP access could expose room audio/video.'
          : 'Exposición potencial del audio o video en red local ante accesos RTSP no autenticados.',
        remediation: en
          ? 'Enable TLS/SRTP or WPA3-protected VLAN and require stream credentials.'
          : 'Activa cifrado TLS/SRTP o aísla la cámara en VLAN segura con credenciales robustas.',
      });
    }

    if (!dev.firmwareUpdated) {
      findings.push({
        deviceName: dev.name,
        brand: brandLabel,
        severity: 'medium',
        category: 'security',
        anomaly: en
          ? 'Monitor firmware flagged as pending security update.'
          : 'Firmware del dispositivo marcado como desactualizado.',
        vulnerability: en
          ? 'Known IoT vulnerabilities or unstable keep-alive drops during long sleep cycles.'
          : 'Riesgo de vulnerabilidades conocidas de IoT o caídas de conexión en siestas largas.',
        remediation: en
          ? 'Apply vendor firmware patch before next overnight or daytime sleep.'
          : 'Actualiza el firmware oficial del fabricante antes de la próxima siesta.',
      });
    }

    if (dev.batteryPercent !== null && dev.batteryPercent <= 20) {
      findings.push({
        deviceName: dev.name,
        brand: brandLabel,
        severity: 'high',
        category: 'power',
        anomaly: en
          ? `Critical monitor battery (${dev.batteryPercent}%) at session end.`
          : `Batería crítica del monitor (${dev.batteryPercent}%) al cierre de la siesta.`,
        vulnerability: en
          ? 'Sensor or monitor could power off mid-sleep, creating a blind spot.'
          : 'Riesgo de apagado repentino durante el descanso dejando un punto ciego de cuidado.',
        remediation: en
          ? 'Connect USB power dock or recharge monitor above 60% prior to sleep.'
          : 'Conecta el monitor a corriente o recárgalo sobre 60% antes de dormir.',
      });
    }

    if (dev.signalDbm <= -74 || dev.latencyMs >= 450 || dev.status === 'attention') {
      findings.push({
        deviceName: dev.name,
        brand: brandLabel,
        severity: dev.status === 'attention' ? 'high' : 'medium',
        category: 'connectivity',
        anomaly: en
          ? `Weak link telemetry (${dev.signalDbm} dBm, ${dev.latencyMs} ms latency).`
          : `Enlace inestable (${dev.signalDbm} dBm, latencia de ${dev.latencyMs} ms).`,
        vulnerability: en
          ? 'Delayed cry/movement alerts or silent stream freeze while caregiver rests.'
          : 'Retraso en alertas de movimiento/sonido o congelamiento silencioso de la señal.',
        remediation: en
          ? 'Relocate Wi-Fi/Thread repeater closer to room or pair a local FHSS backup monitor.'
          : 'Acerca el repetidor Wi-Fi/Thread o añade un monitor local FHSS de respaldo.',
      });
    }
  }

  return findings;
}

export function normalizeNapSessionAudit(raw: unknown): NapSessionAuditReport | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawScore = typeof obj.careSafetyScore === 'number' ? obj.careSafetyScore : 72;
  const careSafetyScore = Math.min(100, Math.max(0, Math.round(rawScore)));

  const overallStatus: NapSessionAuditReport['overallStatus'] =
    obj.overallStatus === 'optimal' ||
    obj.overallStatus === 'attention' ||
    obj.overallStatus === 'critical'
      ? obj.overallStatus
      : careSafetyScore >= 80
        ? 'optimal'
        : careSafetyScore >= 50
          ? 'attention'
          : 'critical';

  const deviceAnomalies: NapSessionDeviceAnomaly[] = Array.isArray(obj.deviceAnomalies)
    ? obj.deviceAnomalies
        .filter((a): a is Record<string, unknown> => Boolean(a) && typeof a === 'object')
        .slice(0, 8)
        .map((a) => ({
          deviceName: typeof a.deviceName === 'string' ? a.deviceName.slice(0, 80) : 'Monitor',
          brand: typeof a.brand === 'string' ? a.brand.slice(0, 50) : 'Device',
          severity:
            a.severity === 'high' || a.severity === 'medium' || a.severity === 'low'
              ? a.severity
              : 'medium',
          category:
            a.category === 'connectivity' ||
            a.category === 'security' ||
            a.category === 'power' ||
            a.category === 'care_coverage'
              ? a.category
              : 'care_coverage',
          anomaly: typeof a.anomaly === 'string' ? a.anomaly.slice(0, 240) : '',
          vulnerability: typeof a.vulnerability === 'string' ? a.vulnerability.slice(0, 240) : '',
          remediation: typeof a.remediation === 'string' ? a.remediation.slice(0, 240) : '',
        }))
    : [];

  const nextNapChecklist: string[] = Array.isArray(obj.nextNapChecklist)
    ? obj.nextNapChecklist
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, 6)
        .map((item) => item.trim().slice(0, 180))
    : [];

  return {
    careSafetyScore,
    overallStatus,
    sessionNarrative:
      typeof obj.sessionNarrative === 'string' ? obj.sessionNarrative.slice(0, 420) : '',
    sleepEnvironmentCorrelation:
      typeof obj.sleepEnvironmentCorrelation === 'string'
        ? obj.sleepEnvironmentCorrelation.slice(0, 320)
        : '',
    deviceAnomalies,
    nextNapChecklist,
    analyzedAt: typeof obj.analyzedAt === 'number' ? obj.analyzedAt : Date.now(),
    model: typeof obj.model === 'string' ? obj.model : undefined,
  };
}

function escapeHtmlSafe(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildNapSessionExportFiles(params: {
  snapshot: ExtendedNapSessionSnapshot;
  lang: AppLanguage;
  ownerName?: string;
}): {
  baseFileName: string;
  jsonContent: string;
  markdownContent: string;
  htmlContent: string;
} {
  const { snapshot, lang, ownerName } = params;
  const en = lang === 'en';
  const dt = new Date(snapshot.startedAt);
  const stamp = `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}-${pad2(dt.getHours())}${pad2(dt.getMinutes())}`;
  const baseFileName = `google-nap-session-${stamp}`;

  const startClock = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  const endDt = new Date(snapshot.endedAt);
  const endClock = `${pad2(endDt.getHours())}:${pad2(endDt.getMinutes())}`;
  const baselineFindings = evaluateDeviceTelemetryFindings(snapshot.syncedDevices, lang);
  const anomalies =
    snapshot.auditReport && snapshot.auditReport.deviceAnomalies.length > 0
      ? snapshot.auditReport.deviceAnomalies
      : baselineFindings;

  const jsonPayload = {
    app: 'Google Nap by JAE Custom',
    exportedAt: new Date().toISOString(),
    caregiver: ownerName || 'JAE Custom User',
    session: {
      startedAtIso: dt.toISOString(),
      endedAtIso: endDt.toISOString(),
      sleptMinutes: snapshot.record.min,
      plannedMinutes: snapshot.plannedMin,
      latencyMinutes: snapshot.latencyMin,
      qualityStars: snapshot.record.q,
      location: snapshot.record.loc,
      note: snapshot.record.note || '',
      ambient: snapshot.record.amb || 'none',
      music: snapshot.record.mus || 'none',
      wakeSound: snapshot.record.wake || 'soft',
      noiseShield: snapshot.noiseShield,
      mitigatedSpikes: snapshot.mitigatedSpikes,
    },
    synchronizedDevices: snapshot.syncedDevices,
    events: snapshot.events,
    careAudit: snapshot.auditReport ?? {
      careSafetyScore: Math.max(35, 100 - anomalies.length * 14),
      overallStatus: anomalies.some((a) => a.severity === 'high')
        ? 'attention'
        : anomalies.length > 0
          ? 'attention'
          : 'optimal',
      deviceAnomalies: anomalies,
    },
  };

  const jsonContent = JSON.stringify(jsonPayload, null, 2);

  const mdLines: string[] = [
    `# ${en ? 'Google Nap · Complete Session & Care Device Report' : 'Google Nap · Informe Completo de Sesión y Cuidado'}`,
    ``,
    `- **${en ? 'Session Window' : 'Ventana de siesta'}:** ${startClock} – ${endClock} (${snapshot.record.min} min)`,
    `- **${en ? 'Soundscape & Shield' : 'Paisaje sonoro y escudo'}:** ${getAmbientLabel(snapshot.record.amb || 'none', lang)} · ${getMusicLabel(snapshot.record.mus || 'none', lang)} · ${snapshot.noiseShield} (${snapshot.mitigatedSpikes} ${en ? 'mitigated spikes' : 'picos mitigados'})`,
    `- **${en ? 'Rating & Note' : 'Calificación y nota'}:** ${snapshot.record.q > 0 ? `${snapshot.record.q}/5 ⭐` : en ? 'Unrated' : 'Sin calificar'}${snapshot.record.note ? ` · "${snapshot.record.note}"` : ''}`,
    snapshot.record.loc ? `- **${en ? 'Location' : 'Ubicación'}:** ${snapshot.record.loc}` : '',
    ``,
    `## ${en ? 'Synchronized Monitoring & Surveillance Devices' : 'Dispositivos de Monitorización y Vigilancia'} (${snapshot.syncedDevices.length})`,
    ...snapshot.syncedDevices.map(
      (d) =>
        `- **${d.name}** (${d.brand} · ${d.model} · ${d.protocol}) — ${d.status} · ${d.signalDbm} dBm · ${d.encryptedStream ? (en ? 'Encrypted' : 'Cifrado') : en ? 'Unencrypted' : 'Sin cifrado'}${d.batteryPercent !== null ? ` · ${d.batteryPercent}%` : ''}`,
    ),
    snapshot.syncedDevices.length === 0
      ? `- ${en ? 'No external monitors linked.' : 'Sin monitores externos vinculados.'}`
      : '',
    ``,
    `## ${en ? 'Session Care Anomalies & Vulnerabilities' : 'Anomalías y Vulnerabilidades Detectadas'}`,
    snapshot.auditReport?.sessionNarrative ? snapshot.auditReport.sessionNarrative : '',
    ...anomalies.map(
      (a) =>
        `- **[${a.severity.toUpperCase()}] ${a.deviceName} (${a.category}):** ${a.anomaly} — *${en ? 'Vulnerability' : 'Vulnerabilidad'}:* ${a.vulnerability} — *${en ? 'Action' : 'Acción'}:* ${a.remediation}`,
    ),
    ``,
    `---`,
    `Google Nap by JAE Custom · Created by Jason Dal Bon`,
  ].filter(Boolean);

  const markdownContent = mdLines.join('\n');

  const deviceRowsHtml =
    snapshot.syncedDevices.length > 0
      ? snapshot.syncedDevices
          .map(
            (d) =>
              `<tr><td>${escapeHtmlSafe(d.name)}</td><td>${escapeHtmlSafe(d.brand)} · ${escapeHtmlSafe(d.model)}</td><td>${escapeHtmlSafe(d.protocol)}</td><td>${escapeHtmlSafe(d.status)} (${d.signalDbm} dBm)</td><td>${d.encryptedStream ? 'TLS/SRTP' : 'Unencrypted'}</td></tr>`,
          )
          .join('')
      : `<tr><td colspan="5">${escapeHtmlSafe(en ? 'No external monitors linked during this session.' : 'Sin monitores externos vinculados en esta sesión.')}</td></tr>`;

  const anomalyItemsHtml =
    anomalies.length > 0
      ? anomalies
          .map(
            (a) =>
              `<li><strong>[${escapeHtmlSafe(a.severity.toUpperCase())}] ${escapeHtmlSafe(a.deviceName)}</strong>: ${escapeHtmlSafe(a.anomaly)}<br/><small>${escapeHtmlSafe(a.vulnerability)} → ${escapeHtmlSafe(a.remediation)}</small></li>`,
          )
          .join('')
      : `<li>${escapeHtmlSafe(en ? 'No anomalies or vulnerabilities detected across synced monitors.' : 'No se detectaron anomalías ni vulnerabilidades en los monitores sincronizados.')}</li>`;

  const htmlContent = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtmlSafe(baseFileName)} · Google Nap by JAE Custom</title>
<style>
  body { font-family: Georgia, serif; background:#f4efe6; color:#3b3a36; max-width:780px; margin:32px auto; padding:24px; line-height:1.55; }
  h1,h2 { margin-top:24px; }
  .card { background:#fffaf2; border:1px solid #e4dccd; border-radius:16px; padding:20px; margin-top:16px; }
  table { width:100%; border-collapse:collapse; margin-top:10px; font-family:system-ui,sans-serif; font-size:13px; }
  th,td { border-bottom:1px solid #e4dccd; padding:8px 6px; text-align:left; }
  small { color:#6f6a5e; font-family:system-ui,sans-serif; }
</style>
</head>
<body>
  <h1>Google Nap · ${escapeHtmlSafe(en ? 'Complete Nap Session Report' : 'Informe Total de Sesión de Siesta')}</h1>
  <p><small>${escapeHtmlSafe(startClock)} – ${escapeHtmlSafe(endClock)} · ${snapshot.record.min} min · Shield: ${escapeHtmlSafe(snapshot.noiseShield)} (${snapshot.mitigatedSpikes} ${escapeHtmlSafe(en ? 'spikes mitigated' : 'picos mitigados')})</small></p>
  <div class="card">
    <h2>${escapeHtmlSafe(en ? 'Care & Device Anomaly Analysis' : 'Análisis de Cuidado, Anomalías y Vulnerabilidades')}</h2>
    ${snapshot.auditReport?.sessionNarrative ? `<p>${escapeHtmlSafe(snapshot.auditReport.sessionNarrative)}</p>` : ''}
    <ul>${anomalyItemsHtml}</ul>
  </div>
  <div class="card">
    <h2>${escapeHtmlSafe(en ? 'Synchronized Monitoring Devices' : 'Dispositivos Sincronizados')}</h2>
    <table>
      <thead><tr><th>Device</th><th>Model</th><th>Protocol</th><th>Telemetry</th><th>Security</th></tr></thead>
      <tbody>${deviceRowsHtml}</tbody>
    </table>
  </div>
  <p><small>Google Nap by JAE Custom · Created by Jason Dal Bon</small></p>
</body>
</html>`;

  return { baseFileName, jsonContent, markdownContent, htmlContent };
}



