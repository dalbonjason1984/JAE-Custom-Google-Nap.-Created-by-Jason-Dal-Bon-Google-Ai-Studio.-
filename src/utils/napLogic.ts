import {
  clampBinauralAmDepthPercent,
  clampBinauralAmRateHz,
  clampBinauralBeatHz,
  clampBinauralCarrierHz,
  clampBinauralMixPercent,
  type BinauralBandId,
} from './binauralAudio';
import {
  clampRainCutoffHz,
  clampRainIntensityPercent,
  clampRainStormMixPercent,
  clampStormIntensityPercent,
} from './rainStormAudio';

export type AmbientSoundId =
  | 'none'
  | 'rain'
  | 'storm'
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
export type BackgroundAtmosphereId = 'none' | 'forest' | 'rain' | 'ocean';
export type NapMoodId = 'none' | 'recharge' | 'deep_reset' | 'quick_power' | 'calm_care';

export interface NapSettings {
  dur: number;
  amb: AmbientSoundId;
  mus: SleepMusicId;
  wake: WakeSoundId;
  vol: number;
  atmosphere: BackgroundAtmosphereId;
  atmosphereVol: number;
  fadeSec: number;
  latencyMin: number;
  breathingGuide: boolean;
  noiseShield: NoiseShieldLevel;
  mood: NapMoodId;
  moodTag: string;
  autoDnd: boolean;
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
  atmosphere?: BackgroundAtmosphereId;
  noiseShield?: NoiseShieldLevel;
  vol?: number;
  mood?: NapMoodId;
  moodTag?: string;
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
export const STORAGE_SOUND_STUDIO_KEY = 'gnap_sound_studio';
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
  { value: 'storm', es: 'Tormenta', en: 'Storm', emoji: '⛈' },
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

export const LATENCY_OPTIONS: ReadonlyArray<number> = [0, 5, 10, 15, 20];

export const ATMOSPHERE_OPTIONS: ReadonlyArray<{
  value: BackgroundAtmosphereId;
  es: string;
  en: string;
  emoji: string;
}> = [
  { value: 'none', es: 'Ninguna', en: 'None', emoji: '' },
  { value: 'forest', es: 'Bosque', en: 'Forest', emoji: '🌲' },
  { value: 'rain', es: 'Lluvia', en: 'Rain', emoji: '🌧' },
  { value: 'ocean', es: 'Océano', en: 'Ocean', emoji: '🌊' },
];

export type QuickMoodPresetId =
  | 'deep_rest'
  | 'light_powernap'
  | 'focus_restore'
  | 'calm_sanctuary';

export interface QuickMoodPreset {
  id: QuickMoodPresetId;
  es: string;
  en: string;
  summaryEs: string;
  summaryEn: string;
  emoji: string;
  settings: Pick<
    NapSettings,
    | 'dur'
    | 'amb'
    | 'mus'
    | 'atmosphere'
    | 'atmosphereVol'
    | 'vol'
    | 'noiseShield'
    | 'fadeSec'
    | 'latencyMin'
    | 'breathingGuide'
  >;
}

export const QUICK_MOOD_PRESETS: ReadonlyArray<QuickMoodPreset> = [
  {
    id: 'deep_rest',
    es: 'Descanso profundo',
    en: 'Deep Rest',
    summaryEs: 'Lluvia · Nana · Océano',
    summaryEn: 'Rain · Lullaby · Ocean',
    emoji: '🌙',
    settings: {
      dur: 90,
      amb: 'rain',
      mus: 'lull',
      atmosphere: 'ocean',
      atmosphereVol: 40,
      vol: 48,
      noiseShield: 'heavy',
      fadeSec: 30,
      latencyMin: 10,
      breathingGuide: true,
    },
  },
  {
    id: 'light_powernap',
    es: 'Powernap ligero',
    en: 'Light Powernap',
    summaryEs: 'Ruido rosa · Bosque',
    summaryEn: 'Pink noise · Forest',
    emoji: '⚡',
    settings: {
      dur: 20,
      amb: 'pink',
      mus: 'none',
      atmosphere: 'forest',
      atmosphereVol: 35,
      vol: 52,
      noiseShield: 'balanced',
      fadeSec: 15,
      latencyMin: 0,
      breathingGuide: false,
    },
  },
  {
    id: 'focus_restore',
    es: 'Restaurar foco',
    en: 'Focus Restore',
    summaryEs: 'Alpha 10Hz · Lluvia',
    summaryEn: 'Alpha 10Hz · Rain',
    emoji: '🧠',
    settings: {
      dur: 25,
      amb: 'alpha10',
      mus: 'none',
      atmosphere: 'rain',
      atmosphereVol: 32,
      vol: 55,
      noiseShield: 'balanced',
      fadeSec: 15,
      latencyMin: 0,
      breathingGuide: true,
    },
  },
  {
    id: 'calm_sanctuary',
    es: 'Calma nocturna',
    en: 'Calm Sanctuary',
    summaryEs: 'Marrón · Nana · Bosque',
    summaryEn: 'Brown · Lullaby · Forest',
    emoji: '🍼',
    settings: {
      dur: 45,
      amb: 'brown',
      mus: 'lull',
      atmosphere: 'forest',
      atmosphereVol: 45,
      vol: 42,
      noiseShield: 'heavy',
      fadeSec: 30,
      latencyMin: 5,
      breathingGuide: false,
    },
  },
];

export function applyQuickMoodPreset(
  current: NapSettings,
  presetId: QuickMoodPresetId,
): NapSettings {
  const preset = QUICK_MOOD_PRESETS.find((item) => item.id === presetId);
  if (!preset) return current;
  return {
    ...current,
    ...preset.settings,
  };
}

export function findMatchingQuickMoodPreset(settings: NapSettings): QuickMoodPresetId | null {
  const match = QUICK_MOOD_PRESETS.find(
    (preset) =>
      preset.settings.dur === settings.dur &&
      preset.settings.amb === settings.amb &&
      preset.settings.mus === settings.mus &&
      preset.settings.atmosphere === settings.atmosphere &&
      preset.settings.noiseShield === settings.noiseShield,
  );
  return match ? match.id : null;
}

export interface NapMoodOption {
  value: NapMoodId;
  es: string;
  en: string;
  descEs: string;
  descEn: string;
  exampleEs: string;
  exampleEn: string;
  emoji: string;
}

export const NAP_MOOD_OPTIONS: ReadonlyArray<NapMoodOption> = [
  {
    value: 'recharge',
    es: 'Recarga',
    en: 'Recharge',
    descEs: 'Recuperar energía tranquila junto al descanso del bebé o tras jornada intensa.',
    descEn: 'Steady restorative energy refill alongside family or workday rest.',
    exampleEs: 'Ej: #siestacuna · padre descansando cerca del bebé',
    exampleEn: 'Ex: #cribnap · parent recharging near resting baby',
    emoji: '🔋',
  },
  {
    value: 'deep_reset',
    es: 'Reseteo Profundo',
    en: 'Deep Reset',
    descEs: 'Pausa larga para soltar fatiga acumulada sin estímulos bruscos.',
    descEn: 'Long restorative cycle to clear deep fatigue gently.',
    exampleEs: 'Ej: #reseteotarde · ciclo completo 60–90m',
    exampleEn: 'Ex: #afternoonreset · full 60–90m rest block',
    emoji: '🌊',
  },
  {
    value: 'quick_power',
    es: 'Poder Rápido',
    en: 'Quick Power',
    descEs: 'Siesta breve de 10–25m para volver con lucidez y buen ánimo.',
    descEn: 'Short 10–25m boost to return alert without grogginess.',
    exampleEs: 'Ej: #power20 · pausa rápida antes de seguir',
    exampleEn: 'Ex: #power20 · fast refresh before next task',
    emoji: '⚡',
  },
  {
    value: 'calm_care',
    es: 'Cuidado en Calma',
    en: 'Calm Care',
    descEs: 'Descanso atento para madre, padre o hermano/a mayor cuidando el hogar.',
    descEn: 'Watchful low-volume rest for parents or older siblings on baby watch.',
    exampleEs: 'Ej: #hermanomayor · alerta suave sin aislar del todo',
    exampleEn: 'Ex: #olderwatch · calm presence with clear baby cues',
    emoji: '🤍',
  },
];

export function sanitizeLocalMoodTag(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^#+/, '')
    .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ_-]/g, '')
    .slice(0, 20);
  return cleaned ? `#${cleaned}` : '';
}

export function getNapMoodLabel(mood: NapMoodId | undefined, lang: AppLanguage): string {
  if (!mood || mood === 'none') {
    return lang === 'en' ? 'Untagged' : 'Sin etiqueta';
  }
  const found = NAP_MOOD_OPTIONS.find((item) => item.value === mood);
  if (!found) return lang === 'en' ? 'Untagged' : 'Sin etiqueta';
  return `${found.emoji} ${lang === 'en' ? found.en : found.es}`;
}

export const DEFAULT_SETTINGS: NapSettings = {
  dur: 30,
  amb: 'rain',
  mus: 'lull',
  wake: 'soft',
  vol: 50,
  atmosphere: 'none',
  atmosphereVol: 35,
  fadeSec: 15,
  latencyMin: 0,
  breathingGuide: false,
  noiseShield: 'balanced',
  mood: 'none',
  moodTag: '',
  autoDnd: false,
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

export function clampAtmosphereVolume(vol: number): number {
  if (!Number.isFinite(vol)) return DEFAULT_SETTINGS.atmosphereVol;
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

export function getAtmosphereLabel(
  id: BackgroundAtmosphereId,
  lang: AppLanguage = 'es',
): string {
  const opt = ATMOSPHERE_OPTIONS.find((item) => item.value === id) ?? ATMOSPHERE_OPTIONS[0];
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

  const validAtmosphere = ATMOSPHERE_OPTIONS.some((o) => o.value === parsed.atmosphere)
    ? (parsed.atmosphere as BackgroundAtmosphereId)
    : DEFAULT_SETTINGS.atmosphere;

  const validMood: NapMoodId =
    parsed.mood === 'recharge' ||
    parsed.mood === 'deep_reset' ||
    parsed.mood === 'quick_power' ||
    parsed.mood === 'calm_care'
      ? parsed.mood
      : 'none';

  return {
    dur: typeof parsed.dur === 'number' ? clampDurationMinutes(parsed.dur) : DEFAULT_SETTINGS.dur,
    amb: validAmb === 'custom_amb' ? DEFAULT_SETTINGS.amb : validAmb,
    mus: validMus,
    wake: validWake === 'custom_wake' ? DEFAULT_SETTINGS.wake : validWake,
    vol: typeof parsed.vol === 'number' ? clampVolume(parsed.vol) : DEFAULT_SETTINGS.vol,
    atmosphere: validAtmosphere,
    atmosphereVol:
      typeof parsed.atmosphereVol === 'number'
        ? clampAtmosphereVolume(parsed.atmosphereVol)
        : DEFAULT_SETTINGS.atmosphereVol,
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
    mood: validMood,
    moodTag: typeof parsed.moodTag === 'string' ? sanitizeLocalMoodTag(parsed.moodTag) : '',
    autoDnd: typeof parsed.autoDnd === 'boolean' ? parsed.autoDnd : DEFAULT_SETTINGS.autoDnd,
  };
}

export function saveNapSettings(storage: StorageLike | null | undefined, settings: NapSettings): void {
  const persistable: NapSettings = {
    ...settings,
    amb: settings.amb === 'custom_amb' ? DEFAULT_SETTINGS.amb : settings.amb,
    wake: settings.wake === 'custom_wake' ? DEFAULT_SETTINGS.wake : settings.wake,
    mood:
      settings.mood === 'recharge' ||
      settings.mood === 'deep_reset' ||
      settings.mood === 'quick_power' ||
      settings.mood === 'calm_care'
        ? settings.mood
        : 'none',
    moodTag: sanitizeLocalMoodTag(settings.moodTag || ''),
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
  const header = [
    'timestamp_iso',
    'date_es',
    'minutes',
    'stars',
    'ambient',
    'music',
    'wake',
    'mood',
    'mood_tag',
    'location',
    'note',
  ].join(',');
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
        escapeCsv(n.mood && n.mood !== 'none' ? n.mood : ''),
        escapeCsv(n.moodTag || ''),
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
    esTitle: '2. Publicación HTTPS & Archivo Único',
    enTitle: '2. HTTPS Deployment & Single-File App',
    esDetail: 'Despliegue productivo HTTPS como app web de archivo único offline-first, Manifest y auditoría Lighthouse.',
    enDetail: 'Production HTTPS deploy as an offline-first single-file web app with Manifest and Lighthouse check.',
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
          : lang === 'en'
            ? 'Single-File Web Cloud (Offline-first)'
            : 'Web Cloud Autocontenida (Archivo único)',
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
      `Google Nap by JAE Custom is a zero-dependency single-file web app (HTML5 + local Web Audio DSP) designed for restorative sleep, parasympathetic breathing, and local acoustic telemetry purely in the browser. Soundscapes (Rain, Ocean LFO, Pink 1/f, Brown, White, Theta 6Hz, Alpha 10Hz, Delta 174Hz, C Pentatonic lullabies, and progressive wake chimes) are synthesized in real time via native Web Audio API without external media dependencies.`,
      ``,
      `## Live Telemetry & Readiness`,
      `- Recorded sessions: ${telemetry.totalNaps} (${telemetry.totalMinutes} total min)`,
      `- Daily goal progress: ${telemetry.todayMinutes} min (${telemetry.goalProgressPercent}%)`,
      `- Privacy architecture: 100% client-side localStorage (gnap / gnaph / gnaps / gnap_access_log) · audio stays on-device`,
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
    `Google Nap by JAE Custom es una app web de archivo único autocontenida (HTML5/Web Audio DSP local en navegador, sin dependencias externas) diseñada para descanso corto, inducción respiratoria parasimpática 4-7-8 y telemetría acústica de siestas. Su motor DSP sintetiza en tiempo real Lluvia, Océano LFO, Ruido Rosa 1/f, Ruido Marrón, Ruido Blanco, Binaural Theta 6Hz / Alpha 10Hz, Delta 174Hz, nanas pentatónicas y alarmas progresivas (incluyendo soporte de MP3 locales).`,
    ``,
    `## Telemetría y Preparación Actual`,
    `- Sesiones registradas: ${telemetry.totalNaps} (${telemetry.totalMinutes} min totales)`,
    `- Meta diaria actual: ${telemetry.todayMinutes} min (${telemetry.goalProgressPercent}%)`,
    `- Privacidad local-first: 100% cliente en localStorage (gnap / gnaph / gnaps / gnap_access_log) · audio procesado en dispositivo`,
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
  | 'philips_avent'
  | 'motorola_nursery'
  | 'vtech'
  | 'ezviz_reolink'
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
export type MonitorStoreCategory = 'baby_care' | 'home_surveillance' | 'open_local';
export type MonitorBranchId =
  | 'nursery'
  | 'bedroom'
  | 'hallway'
  | 'living'
  | 'patio'
  | 'studio_store';
export type MonitorSyncChannel = 'local_lan' | 'fhss_direct' | 'mesh_thread' | 'cloud_relay';
export type SurveillanceSyncMode = 'baby_care' | 'perimeter_watch' | 'dual_sync';

export interface MonitorDevice {
  id: string;
  brand: MonitorBrandId;
  name: string;
  model: string;
  roomZone: string;
  branchId?: MonitorBranchId;
  syncChannel?: MonitorSyncChannel;
  surveillanceMode?: SurveillanceSyncMode;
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
  storeCategory: MonitorStoreCategory;
  storeTagEs: string;
  storeTagEn: string;
  defaultModel: string;
  defaultProtocol: MonitorProtocol;
  defaultChannel: MonitorSyncChannel;
  defaultSurveillanceMode: SurveillanceSyncMode;
  defaultEncrypted: boolean;
  hasBattery: boolean;
  capabilities: MonitorCapability[];
  esDesc: string;
  enDesc: string;
}

export interface MonitorBranchSpec {
  id: MonitorBranchId;
  esLabel: string;
  enLabel: string;
  defaultChannel: MonitorSyncChannel;
  defaultSurveillanceMode: SurveillanceSyncMode;
  esPurpose: string;
  enPurpose: string;
}

export const MONITOR_BRANCH_CATALOG: ReadonlyArray<MonitorBranchSpec> = [
  {
    id: 'nursery',
    esLabel: 'Cuna / Bebé',
    enLabel: 'Nursery / Crib',
    defaultChannel: 'fhss_direct',
    defaultSurveillanceMode: 'baby_care',
    esPurpose: 'Audio de llanto, respiración y temperatura junto a la cuna.',
    enPurpose: 'Cry audio, breathing, and room temperature near the crib.',
  },
  {
    id: 'bedroom',
    esLabel: 'Dormitorio',
    enLabel: 'Primary Bedroom',
    defaultChannel: 'local_lan',
    defaultSurveillanceMode: 'dual_sync',
    esPurpose: 'Receptor local para padres o descanso compartido.',
    enPurpose: 'Local parent receiver for shared rest & alerts.',
  },
  {
    id: 'hallway',
    esLabel: 'Pasillo / Acceso',
    enLabel: 'Hallway / Entry',
    defaultChannel: 'local_lan',
    defaultSurveillanceMode: 'perimeter_watch',
    esPurpose: 'Vigilancia de pasos, puerta principal o acceso al cuarto.',
    enPurpose: 'Footsteps, entryway door, and corridor motion watch.',
  },
  {
    id: 'living',
    esLabel: 'Sala / Juegos',
    enLabel: 'Living / Playroom',
    defaultChannel: 'mesh_thread',
    defaultSurveillanceMode: 'dual_sync',
    esPurpose: 'Cobertura diurna de sala común y actividad familiar.',
    enPurpose: 'Daytime common-room coverage and family activity cues.',
  },
  {
    id: 'patio',
    esLabel: 'Patio / Ventana',
    enLabel: 'Patio / Exterior',
    defaultChannel: 'local_lan',
    defaultSurveillanceMode: 'perimeter_watch',
    esPurpose: 'Detección perimetral de ruidos exteriores o acceso por jardín.',
    enPurpose: 'Exterior sound/perimeter detection near windows or patio.',
  },
  {
    id: 'studio_store',
    esLabel: 'Local / Estudio',
    enLabel: 'Studio / Storefront',
    defaultChannel: 'local_lan',
    defaultSurveillanceMode: 'perimeter_watch',
    esPurpose: 'Comunicación local para vigilancia de tienda, taller o estudio.',
    enPurpose: 'Local surveillance link for studio, workshop, or store counter.',
  },
];

export const MONITOR_BRAND_CATALOG: ReadonlyArray<MonitorBrandPreset> = [
  {
    brand: 'google_nest',
    label: 'Google Nest',
    storeCategory: 'home_surveillance',
    storeTagEs: 'Tiendas · Hogar',
    storeTagEn: 'Retail · Smart Home',
    defaultModel: 'Nest Cam Indoor / Hub Sense',
    defaultProtocol: 'webrtc_cloud',
    defaultChannel: 'cloud_relay',
    defaultSurveillanceMode: 'dual_sync',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion', 'breathing'],
    esDesc: 'Cámara Nest y radar Sleep Sensing con cifrado TLS/SRTP.',
    enDesc: 'Nest camera and Sleep Sensing radar over encrypted TLS/SRTP.',
  },
  {
    brand: 'philips_avent',
    label: 'Philips Avent',
    storeCategory: 'baby_care',
    storeTagEs: 'Farmacia / Tienda Bebé',
    storeTagEn: 'Retail Baby Store',
    defaultModel: 'Avent Connected SCD923',
    defaultProtocol: 'fhss_local',
    defaultChannel: 'fhss_direct',
    defaultSurveillanceMode: 'baby_care',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'thermal'],
    esDesc: 'Monitor de tienda con enlace privado seguro FHSS + app dual.',
    enDesc: 'Store-sold baby monitor with private secure FHSS link + dual mode.',
  },
  {
    brand: 'motorola_nursery',
    label: 'Motorola Nursery',
    storeCategory: 'baby_care',
    storeTagEs: 'Tiendas · Bebé',
    storeTagEn: 'Retail Baby Care',
    defaultModel: 'VM855 Connect Dual',
    defaultProtocol: 'fhss_local',
    defaultChannel: 'fhss_direct',
    defaultSurveillanceMode: 'baby_care',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'motion', 'thermal'],
    esDesc: 'Unidad portátil FHSS de alcance local para múltiples habitaciones.',
    enDesc: 'Portable FHSS local-range monitor built for multi-room parent carry.',
  },
  {
    brand: 'vtech',
    label: 'VTech',
    storeCategory: 'baby_care',
    storeTagEs: 'Tiendas · Bebé',
    storeTagEn: 'Retail Baby Care',
    defaultModel: 'RM7764HD Pan & Tilt',
    defaultProtocol: 'fhss_local',
    defaultChannel: 'fhss_direct',
    defaultSurveillanceMode: 'baby_care',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'motion', 'thermal'],
    esDesc: 'Doble modo directo local sin router + alertas de sonido/movimiento.',
    enDesc: 'Direct local parent-unit link with cry and motion alerts.',
  },
  {
    brand: 'nanit',
    label: 'Nanit',
    storeCategory: 'baby_care',
    storeTagEs: 'Tiendas · Bebé',
    storeTagEn: 'Retail Baby Care',
    defaultModel: 'Nanit Pro Smart Monitor',
    defaultProtocol: 'webrtc_cloud',
    defaultChannel: 'cloud_relay',
    defaultSurveillanceMode: 'baby_care',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion', 'breathing', 'thermal'],
    esDesc: 'Monitor de cuna con banda respiratoria, audio y temperatura.',
    enDesc: 'Crib monitor tracking breathing motion, sound, and room temp.',
  },
  {
    brand: 'owlet',
    label: 'Owlet',
    storeCategory: 'baby_care',
    storeTagEs: 'Tiendas · Bebé',
    storeTagEn: 'Retail Baby Care',
    defaultModel: 'Owlet Dream Sock + Cam 2',
    defaultProtocol: 'ble_health',
    defaultChannel: 'fhss_direct',
    defaultSurveillanceMode: 'baby_care',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'breathing', 'thermal'],
    esDesc: 'Sensor ambiental y de presencia por BLE y cámara auxiliar.',
    enDesc: 'BLE crib comfort & presence sensor paired with nursery camera.',
  },
  {
    brand: 'eufy',
    label: 'Eufy Security / Care',
    storeCategory: 'home_surveillance',
    storeTagEs: 'Tiendas · Seguridad',
    storeTagEn: 'Retail Security',
    defaultModel: 'Eufy SpaceView / HomeBase',
    defaultProtocol: 'fhss_local',
    defaultChannel: 'fhss_direct',
    defaultSurveillanceMode: 'dual_sync',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'motion', 'thermal'],
    esDesc: 'Enlace local FHSS/HomeBase sin nube obligatoria y detección de llanto.',
    enDesc: 'Local FHSS / HomeBase link with cry/motion triggers and onboard privacy.',
  },
  {
    brand: 'tapo',
    label: 'TP-Link Tapo',
    storeCategory: 'home_surveillance',
    storeTagEs: 'Tiendas · Electrónica',
    storeTagEn: 'Retail Electronics',
    defaultModel: 'Tapo C225 Pan/Tilt AI',
    defaultProtocol: 'onvif_rtsp',
    defaultChannel: 'local_lan',
    defaultSurveillanceMode: 'perimeter_watch',
    defaultEncrypted: false,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion'],
    esDesc: 'Vigilancia IP compatible con ONVIF/RTSP en red local.',
    enDesc: 'Home IP surveillance camera via local ONVIF/RTSP bridge.',
  },
  {
    brand: 'ezviz_reolink',
    label: 'Ezviz / Reolink',
    storeCategory: 'home_surveillance',
    storeTagEs: 'Tiendas · CCTV / LAN',
    storeTagEn: 'Retail CCTV / LAN',
    defaultModel: 'Reolink E1 Pro / Ezviz C6',
    defaultProtocol: 'onvif_rtsp',
    defaultChannel: 'local_lan',
    defaultSurveillanceMode: 'perimeter_watch',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion'],
    esDesc: 'Vigilancia multi-área por LAN/RTSP para pasillos, entradas o local.',
    enDesc: 'Multi-area LAN/RTSP surveillance for hallways, entries, or storefronts.',
  },
  {
    brand: 'arlo',
    label: 'Arlo',
    storeCategory: 'home_surveillance',
    storeTagEs: 'Tiendas · Seguridad',
    storeTagEn: 'Retail Security',
    defaultModel: 'Arlo Baby / Essential Indoor',
    defaultProtocol: 'webrtc_cloud',
    defaultChannel: 'cloud_relay',
    defaultSurveillanceMode: 'dual_sync',
    defaultEncrypted: true,
    hasBattery: true,
    capabilities: ['video', 'audio', 'motion', 'thermal'],
    esDesc: 'Monitor inalámbrico multipropósito con alertas ambientales.',
    enDesc: 'Wireless indoor care monitor with environmental alerts.',
  },
  {
    brand: 'xiaomi_aqara',
    label: 'Xiaomi / Aqara',
    storeCategory: 'home_surveillance',
    storeTagEs: 'Tiendas · Domótica',
    storeTagEn: 'Retail Smart Hub',
    defaultModel: 'Aqara G3 / Mi Home Hub',
    defaultProtocol: 'matter_thread',
    defaultChannel: 'mesh_thread',
    defaultSurveillanceMode: 'dual_sync',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion', 'thermal'],
    esDesc: 'Ecosistema Matter/Zigbee para puerta, ventana y presencia local.',
    enDesc: 'Matter/Zigbee bridge for local door, window, and room presence.',
  },
  {
    brand: 'ring',
    label: 'Ring / Blink',
    storeCategory: 'home_surveillance',
    storeTagEs: 'Tiendas · Seguridad',
    storeTagEn: 'Retail Security',
    defaultModel: 'Ring Indoor Cam (2nd Gen)',
    defaultProtocol: 'webrtc_cloud',
    defaultChannel: 'cloud_relay',
    defaultSurveillanceMode: 'perimeter_watch',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio', 'motion'],
    esDesc: 'Cámara de interior con detección zonal de acceso.',
    enDesc: 'Indoor security cam with entry-zone motion coverage.',
  },
  {
    brand: 'onvif_matter',
    label: 'ONVIF / Matter / USB',
    storeCategory: 'open_local',
    storeTagEs: 'Estándar Local Abierto',
    storeTagEn: 'Open Local Standard',
    defaultModel: 'Bridge Local / Cámara LAN',
    defaultProtocol: 'local_usb',
    defaultChannel: 'local_lan',
    defaultSurveillanceMode: 'dual_sync',
    defaultEncrypted: true,
    hasBattery: false,
    capabilities: ['video', 'audio'],
    esDesc: 'Cámara local del dispositivo, RTSP estándar o puente Matter sin nube.',
    enDesc: 'Local device camera/mic, standard ONVIF LAN stream, or Matter hub.',
  },
];

export function inferMonitorBranch(roomZone: string): MonitorBranchId {
  const z = roomZone.toLowerCase();
  if (/cuna|crib|nursery|beb[eé]|baby/.test(z)) return 'nursery';
  if (/pasillo|hall|entry|entrada|puerta|corridor/.test(z)) return 'hallway';
  if (/living|sala|play|estar|comedor/.test(z)) return 'living';
  if (/patio|jard[ií]n|exterior|outdoor|ventana|balc[oó]n/.test(z)) return 'patio';
  if (/local|tienda|store|estudio|oficina|shop/.test(z)) return 'studio_store';
  return 'bedroom';
}

export interface BranchSyncSummary {
  branchId: MonitorBranchId;
  totalDevices: number;
  syncedCount: number;
  attentionCount: number;
  standbyCount: number;
  localChannelCount: number;
  unencryptedCount: number;
  avgLatencyMs: number;
  avgSignalDbm: number;
}

export function summarizeMonitorBranches(devices: MonitorDevice[]): BranchSyncSummary[] {
  const grouped = new Map<MonitorBranchId, MonitorDevice[]>();
  for (const dev of devices) {
    const branchId = dev.branchId ?? inferMonitorBranch(dev.roomZone);
    const list = grouped.get(branchId) ?? [];
    list.push(dev);
    grouped.set(branchId, list);
  }

  return MONITOR_BRANCH_CATALOG.filter((b) => grouped.has(b.id)).map((branch) => {
    const list = grouped.get(branch.id)!;
    const syncedCount = list.filter((d) => d.status === 'synced').length;
    const attentionCount = list.filter((d) => d.status === 'attention').length;
    const standbyCount = list.filter((d) => d.status === 'standby').length;
    const localChannelCount = list.filter(
      (d) => (d.syncChannel ?? 'local_lan') !== 'cloud_relay',
    ).length;
    const unencryptedCount = list.filter((d) => !d.encryptedStream).length;
    const avgLatencyMs = Math.round(
      list.reduce((acc, d) => acc + d.latencyMs, 0) / Math.max(1, list.length),
    );
    const avgSignalDbm = Math.round(
      list.reduce((acc, d) => acc + d.signalDbm, 0) / Math.max(1, list.length),
    );

    return {
      branchId: branch.id,
      totalDevices: list.length,
      syncedCount,
      attentionCount,
      standbyCount,
      localChannelCount,
      unencryptedCount,
      avgLatencyMs,
      avgSignalDbm,
    };
  });
}

export function syncBranchDevicesHeartbeat(
  devices: MonitorDevice[],
  targetBranch: MonitorBranchId | 'all' = 'all',
  nowMs: number = Date.now(),
): MonitorDevice[] {
  return devices.map((dev) => {
    const devBranch = dev.branchId ?? inferMonitorBranch(dev.roomZone);
    if (targetBranch !== 'all' && devBranch !== targetBranch) {
      return dev;
    }
    const channel = dev.syncChannel ?? 'local_lan';
    const nextLatency =
      dev.status === 'attention'
        ? Math.max(320, dev.latencyMs)
        : channel === 'fhss_direct' || dev.protocol === 'local_usb'
          ? 24
          : channel === 'local_lan' || channel === 'mesh_thread'
            ? 42
            : 84;
    return {
      ...dev,
      branchId: devBranch,
      lastHeartbeatAt: nowMs,
      latencyMs: nextLatency,
    };
  });
}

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

        const roomZone =
          typeof item.roomZone === 'string' && item.roomZone.trim()
            ? item.roomZone.trim().slice(0, 40)
            : 'Dormitorio';
        const branchId = MONITOR_BRANCH_CATALOG.some((b) => b.id === item.branchId)
          ? (item.branchId as MonitorBranchId)
          : inferMonitorBranch(roomZone);
        const syncChannel: MonitorSyncChannel =
          item.syncChannel === 'local_lan' ||
          item.syncChannel === 'fhss_direct' ||
          item.syncChannel === 'mesh_thread' ||
          item.syncChannel === 'cloud_relay'
            ? item.syncChannel
            : protocol === 'fhss_local' || protocol === 'ble_health'
              ? 'fhss_direct'
              : protocol === 'matter_thread'
                ? 'mesh_thread'
                : protocol === 'webrtc_cloud'
                  ? 'cloud_relay'
                  : 'local_lan';
        const surveillanceMode: SurveillanceSyncMode =
          item.surveillanceMode === 'baby_care' ||
          item.surveillanceMode === 'perimeter_watch' ||
          item.surveillanceMode === 'dual_sync'
            ? item.surveillanceMode
            : 'dual_sync';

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
          roomZone,
          branchId,
          syncChannel,
          surveillanceMode,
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
  smartAnalysis?: SmartNapAnalysis | null;
  lang: AppLanguage;
  ownerName?: string;
}): {
  baseFileName: string;
  jsonContent: string;
  markdownContent: string;
  htmlContent: string;
} {
  const { snapshot, smartAnalysis = null, lang, ownerName } = params;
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
  const postNapImpact = analyzePostNapSession({
    snapshot,
    smartAnalysis,
    lang,
  });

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
      mood: snapshot.record.mood && snapshot.record.mood !== 'none' ? snapshot.record.mood : null,
      moodTag: snapshot.record.moodTag || null,
    },
    synchronizedDevices: snapshot.syncedDevices,
    events: snapshot.events,
    smartNapAssessment: smartAnalysis,
    postNapImpact,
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
    `- **${en ? 'Realized Sleep Efficiency' : 'Eficiencia real de descanso'}:** ${postNapImpact.breakdown.realizedEfficiency}% (${en ? 'Baseline' : 'Base'}: ${postNapImpact.breakdown.baselineEfficiency}%, ${en ? 'Delta' : 'Impacto'}: ${postNapImpact.breakdown.netImpactDelta >= 0 ? `+${postNapImpact.breakdown.netImpactDelta}` : postNapImpact.breakdown.netImpactDelta}%)`,
    `- **${en ? 'Rating & Note' : 'Calificación y nota'}:** ${snapshot.record.q > 0 ? `${snapshot.record.q}/5 ⭐` : en ? 'Unrated' : 'Sin calificar'}${snapshot.record.note ? ` · "${snapshot.record.note}"` : ''}`,
    snapshot.record.loc ? `- **${en ? 'Location' : 'Ubicación'}:** ${snapshot.record.loc}` : '',
    ``,
    `## ${en ? 'Post-Nap Efficiency & Environment Impact' : 'Impacto Post-Siesta en la Eficiencia del Descanso'}`,
    postNapImpact.efficiencySummary,
    ...postNapImpact.findings.map(
      (f) =>
        `- **[${f.severity.toUpperCase()} · ${f.source}] ${f.title} (${f.efficiencyImpactPts}%):** ${f.detail} — *${en ? 'Impact' : 'Efecto'}:* ${f.sleepImpactText} — *${en ? 'Action' : 'Acción'}:* ${f.remediation}`,
    ),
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

  const impactItemsHtml =
    postNapImpact.findings.length > 0
      ? postNapImpact.findings
          .map(
            (f) =>
              `<li><strong>[${escapeHtmlSafe(f.severity.toUpperCase())}] ${escapeHtmlSafe(f.title)} (${f.efficiencyImpactPts}%)</strong>: ${escapeHtmlSafe(f.detail)}<br/><small>${escapeHtmlSafe(f.sleepImpactText)} → ${escapeHtmlSafe(f.remediation)}</small></li>`,
          )
          .join('')
      : `<li>${escapeHtmlSafe(en ? 'No environmental or device penalties detected during rest.' : 'Sin penalizaciones ambientales ni de dispositivos durante el descanso.')}</li>`;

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
  <p><small>${escapeHtmlSafe(startClock)} – ${escapeHtmlSafe(endClock)} · ${snapshot.record.min} min · Shield: ${escapeHtmlSafe(snapshot.noiseShield)} (${snapshot.mitigatedSpikes} ${escapeHtmlSafe(en ? 'spikes mitigated' : 'picos mitigados')}) · ${escapeHtmlSafe(en ? 'Realized Efficiency' : 'Eficiencia Real')}: ${postNapImpact.breakdown.realizedEfficiency}%</small></p>
  <div class="card">
    <h2>${escapeHtmlSafe(en ? 'Post-Nap Efficiency & Environment Impact' : 'Impacto Post-Siesta en Eficiencia de Sueño')}</h2>
    <p>${escapeHtmlSafe(postNapImpact.efficiencySummary)}</p>
    <ul>${impactItemsHtml}</ul>
  </div>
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

export type ListenerPersonaId = 'adult_self' | 'mother' | 'father';
export type VariationPatternId = 'steady' | 'breathing_swell' | 'organic_drift' | 'horizon_tide';
export type QuickSoundRefinement = 'less_pointy' | 'calmer' | 'less_buzz' | 'warmer';

export interface SoundEnhancerConfig {
  listenerPersona: ListenerPersonaId;
  variationPattern: VariationPatternId;
  variationDepthPercent: number;
  variationCycleSec: number;
  lowCutHz: number;
  highCutHz: number;
  antiPointyPercent: number;
  antiBuzzPercent: number;
  calmnessPercent: number;
  warmthPercent: number;
  minLoudnessLufs: number;
  maxLoudnessLufs: number;
  peakCeilingDbtp: number;
  scenePrompt: string;
  sceneReference: string;
  sceneFileName: string | null;
  sceneLayerTitle: string;
  sceneSummary: string;
  customRefMixPercent: number;
  customRefActive: boolean;
  binauralEnabled: boolean;
  binauralBand: BinauralBandId;
  binauralBeatHz: number;
  binauralCarrierHz: number;
  binauralMixPercent: number;
  binauralAmEnabled: boolean;
  binauralAmRateHz: number;
  binauralAmDepthPercent: number;
  rainStormEnabled: boolean;
  rainCutoffHz: number;
  rainIntensityPercent: number;
  stormIntensityPercent: number;
  rainStormMixPercent: number;
}

export const PERSONA_STUDIO_PRESETS: Record<
  ListenerPersonaId,
  {
    esLabel: string;
    enLabel: string;
    esDesc: string;
    enDesc: string;
    defaults: Pick<
      SoundEnhancerConfig,
      | 'variationPattern'
      | 'variationDepthPercent'
      | 'variationCycleSec'
      | 'lowCutHz'
      | 'highCutHz'
      | 'antiPointyPercent'
      | 'antiBuzzPercent'
      | 'calmnessPercent'
      | 'warmthPercent'
      | 'minLoudnessLufs'
      | 'maxLoudnessLufs'
      | 'peakCeilingDbtp'
    >;
  }
> = {
  adult_self: {
    esLabel: 'Usuario adulto',
    enLabel: 'Adult sleeper',
    esDesc: 'Rango amplio envolvente (-26 a -14 LUFS) con caída suave de agudos.',
    enDesc: 'Full enveloping range (-26 to -14 LUFS) with gentle high-end roll-off.',
    defaults: {
      variationPattern: 'organic_drift',
      variationDepthPercent: 22,
      variationCycleSec: 18,
      lowCutHz: 48,
      highCutHz: 2900,
      antiPointyPercent: 68,
      antiBuzzPercent: 72,
      calmnessPercent: 78,
      warmthPercent: 64,
      minLoudnessLufs: -26,
      maxLoudnessLufs: -14,
      peakCeilingDbtp: -1,
    },
  },
  mother: {
    esLabel: 'Madre (alerta suave)',
    enLabel: 'Mother (crib-aware)',
    esDesc: 'Límite máximo -18 LUFS y ventana media transparente para percibir al bebé.',
    enDesc: '-18 LUFS ceiling and clear vocal transparency so baby cues stay audible.',
    defaults: {
      variationPattern: 'breathing_swell',
      variationDepthPercent: 14,
      variationCycleSec: 16,
      lowCutHz: 75,
      highCutHz: 2350,
      antiPointyPercent: 82,
      antiBuzzPercent: 84,
      calmnessPercent: 88,
      warmthPercent: 56,
      minLoudnessLufs: -30,
      maxLoudnessLufs: -18,
      peakCeilingDbtp: -2,
    },
  },
  father: {
    esLabel: 'Padre (escudo grave)',
    enLabel: 'Father (low-shield)',
    esDesc: 'Estabilización grave sin zumbido (-28 a -15 LUFS) ideal contra ruido urbano.',
    enDesc: 'Buzz-free low stabilization (-28 to -15 LUFS) for street noise masking.',
    defaults: {
      variationPattern: 'horizon_tide',
      variationDepthPercent: 18,
      variationCycleSec: 22,
      lowCutHz: 58,
      highCutHz: 2650,
      antiPointyPercent: 74,
      antiBuzzPercent: 78,
      calmnessPercent: 82,
      warmthPercent: 70,
      minLoudnessLufs: -28,
      maxLoudnessLufs: -15,
      peakCeilingDbtp: -1.5,
    },
  },
};

export const DEFAULT_SOUND_ENHANCER: SoundEnhancerConfig = {
  listenerPersona: 'adult_self',
  ...PERSONA_STUDIO_PRESETS.adult_self.defaults,
  scenePrompt: '',
  sceneReference: '',
  sceneFileName: null,
  sceneLayerTitle: 'CALM MASTER BUS',
  sceneSummary: '',
  customRefMixPercent: 45,
  customRefActive: false,
  binauralEnabled: false,
  binauralBand: 'theta',
  binauralBeatHz: 6,
  binauralCarrierHz: 180,
  binauralMixPercent: 24,
  binauralAmEnabled: false,
  binauralAmRateHz: 0.3,
  binauralAmDepthPercent: 32,
  rainStormEnabled: false,
  rainCutoffHz: 1850,
  rainIntensityPercent: 62,
  stormIntensityPercent: 34,
  rainStormMixPercent: 48,
};

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function clampSoundEnhancerConfig(raw: Partial<SoundEnhancerConfig>): SoundEnhancerConfig {
  const persona: ListenerPersonaId =
    raw.listenerPersona === 'mother' || raw.listenerPersona === 'father'
      ? raw.listenerPersona
      : 'adult_self';
  const pattern: VariationPatternId =
    raw.variationPattern === 'steady' ||
    raw.variationPattern === 'breathing_swell' ||
    raw.variationPattern === 'horizon_tide'
      ? raw.variationPattern
      : 'organic_drift';

  const minLufs = Math.round(clampNumber(raw.minLoudnessLufs, -36, -16, DEFAULT_SOUND_ENHANCER.minLoudnessLufs));
  const maxLufsRaw = Math.round(clampNumber(raw.maxLoudnessLufs, -28, -12, DEFAULT_SOUND_ENHANCER.maxLoudnessLufs));
  const maxLoudnessLufs = Math.max(minLufs + 2, maxLufsRaw);

  return {
    listenerPersona: persona,
    variationPattern: pattern,
    variationDepthPercent: Math.round(
      clampNumber(raw.variationDepthPercent, 0, 65, DEFAULT_SOUND_ENHANCER.variationDepthPercent),
    ),
    variationCycleSec: Math.round(
      clampNumber(raw.variationCycleSec, 6, 45, DEFAULT_SOUND_ENHANCER.variationCycleSec),
    ),
    lowCutHz: Math.round(clampNumber(raw.lowCutHz, 20, 240, DEFAULT_SOUND_ENHANCER.lowCutHz)),
    highCutHz: Math.round(clampNumber(raw.highCutHz, 900, 12000, DEFAULT_SOUND_ENHANCER.highCutHz)),
    antiPointyPercent: Math.round(
      clampNumber(raw.antiPointyPercent, 0, 100, DEFAULT_SOUND_ENHANCER.antiPointyPercent),
    ),
    antiBuzzPercent: Math.round(
      clampNumber(raw.antiBuzzPercent, 0, 100, DEFAULT_SOUND_ENHANCER.antiBuzzPercent),
    ),
    calmnessPercent: Math.round(
      clampNumber(raw.calmnessPercent, 0, 100, DEFAULT_SOUND_ENHANCER.calmnessPercent),
    ),
    warmthPercent: Math.round(
      clampNumber(raw.warmthPercent, 0, 100, DEFAULT_SOUND_ENHANCER.warmthPercent),
    ),
    minLoudnessLufs: minLufs,
    maxLoudnessLufs: Math.min(-12, maxLoudnessLufs),
    peakCeilingDbtp: Number(
      clampNumber(raw.peakCeilingDbtp, -6, -0.5, DEFAULT_SOUND_ENHANCER.peakCeilingDbtp).toFixed(1),
    ),
    scenePrompt:
      typeof raw.scenePrompt === 'string' ? raw.scenePrompt.trim().slice(0, 280) : '',
    sceneReference:
      typeof raw.sceneReference === 'string' ? raw.sceneReference.trim().slice(0, 160) : '',
    sceneFileName:
      typeof raw.sceneFileName === 'string' && raw.sceneFileName.trim()
        ? raw.sceneFileName.trim().slice(0, 80)
        : null,
    sceneLayerTitle:
      typeof raw.sceneLayerTitle === 'string' && raw.sceneLayerTitle.trim()
        ? raw.sceneLayerTitle.trim().slice(0, 36).toUpperCase()
        : DEFAULT_SOUND_ENHANCER.sceneLayerTitle,
    sceneSummary:
      typeof raw.sceneSummary === 'string' ? raw.sceneSummary.trim().slice(0, 320) : '',
    customRefMixPercent: Math.round(
      clampNumber(raw.customRefMixPercent, 5, 100, DEFAULT_SOUND_ENHANCER.customRefMixPercent),
    ),
    customRefActive: Boolean(raw.customRefActive),
    binauralEnabled: Boolean(raw.binauralEnabled),
    binauralBand:
      raw.binauralBand === 'delta' || raw.binauralBand === 'alpha'
        ? raw.binauralBand
        : 'theta',
    binauralBeatHz: clampBinauralBeatHz(
      raw.binauralBeatHz ??
        (raw.binauralBand === 'delta'
          ? 2
          : raw.binauralBand === 'alpha'
            ? 10
            : 6),
      raw.binauralBand === 'delta' || raw.binauralBand === 'alpha'
        ? raw.binauralBand
        : 'theta',
    ),
    binauralCarrierHz: clampBinauralCarrierHz(
      raw.binauralCarrierHz ??
        (raw.binauralBand === 'delta'
          ? 144
          : raw.binauralBand === 'alpha'
            ? 200
            : 180),
    ),
    binauralMixPercent: clampBinauralMixPercent(
      raw.binauralMixPercent ?? DEFAULT_SOUND_ENHANCER.binauralMixPercent,
    ),
    binauralAmEnabled: Boolean(raw.binauralAmEnabled),
    binauralAmRateHz: clampBinauralAmRateHz(
      raw.binauralAmRateHz ?? DEFAULT_SOUND_ENHANCER.binauralAmRateHz,
    ),
    binauralAmDepthPercent: clampBinauralAmDepthPercent(
      raw.binauralAmDepthPercent ?? DEFAULT_SOUND_ENHANCER.binauralAmDepthPercent,
    ),
    rainStormEnabled: Boolean(raw.rainStormEnabled),
    rainCutoffHz: clampRainCutoffHz(
      raw.rainCutoffHz ?? DEFAULT_SOUND_ENHANCER.rainCutoffHz,
    ),
    rainIntensityPercent: clampRainIntensityPercent(
      raw.rainIntensityPercent ?? DEFAULT_SOUND_ENHANCER.rainIntensityPercent,
    ),
    stormIntensityPercent: clampStormIntensityPercent(
      raw.stormIntensityPercent ?? DEFAULT_SOUND_ENHANCER.stormIntensityPercent,
    ),
    rainStormMixPercent: clampRainStormMixPercent(
      raw.rainStormMixPercent ?? DEFAULT_SOUND_ENHANCER.rainStormMixPercent,
    ),
  };
}

export function applyQuickSoundRefinement(
  current: SoundEnhancerConfig,
  kind: QuickSoundRefinement,
): SoundEnhancerConfig {
  if (kind === 'less_pointy') {
    return clampSoundEnhancerConfig({
      ...current,
      antiPointyPercent: Math.min(100, current.antiPointyPercent + 18),
      highCutHz: Math.max(1200, Math.round(current.highCutHz * 0.78)),
      calmnessPercent: Math.min(100, current.calmnessPercent + 8),
    });
  }
  if (kind === 'calmer') {
    return clampSoundEnhancerConfig({
      ...current,
      calmnessPercent: Math.min(100, current.calmnessPercent + 18),
      variationDepthPercent: Math.max(4, current.variationDepthPercent - 8),
      variationCycleSec: Math.min(45, current.variationCycleSec + 6),
      highCutHz: Math.max(1300, Math.round(current.highCutHz * 0.88)),
    });
  }
  if (kind === 'less_buzz') {
    return clampSoundEnhancerConfig({
      ...current,
      antiBuzzPercent: Math.min(100, current.antiBuzzPercent + 20),
      lowCutHz: Math.min(220, current.lowCutHz + 32),
    });
  }
  return clampSoundEnhancerConfig({
    ...current,
    warmthPercent: Math.min(100, current.warmthPercent + 16),
    antiPointyPercent: Math.min(100, current.antiPointyPercent + 8),
  });
}

export function loadSoundEnhancerConfig(
  storage: StorageLike | null | undefined,
): SoundEnhancerConfig {
  const parsed = safeParseJson<SoundEnhancerConfig>(storage, STORAGE_SOUND_STUDIO_KEY);
  if (!parsed) return { ...DEFAULT_SOUND_ENHANCER };
  return clampSoundEnhancerConfig(parsed);
}

export function saveSoundEnhancerConfig(
  storage: StorageLike | null | undefined,
  config: SoundEnhancerConfig,
): void {
  safeWriteJson(storage, STORAGE_SOUND_STUDIO_KEY, clampSoundEnhancerConfig(config));
}

export type AmbientNoiseStatusLevel = 'calm' | 'elevated' | 'intrusion';

export interface AmbientNoiseReading {
  dbEstimate: number;
  normalizedLevel: number;
  thresholdDb: number;
  status: AmbientNoiseStatusLevel;
  intrusionDetected: boolean;
}

export function evaluateAmbientNoiseLevel(params: {
  micActive: boolean;
  micRms: number;
  noiseShield: NoiseShieldLevel;
  shieldBoost: number;
}): AmbientNoiseReading {
  const thresholdDb =
    params.noiseShield === 'heavy' ? 52 : params.noiseShield === 'balanced' ? 58 : 64;

  let dbEstimate = 31;
  if (params.micActive) {
    const clampedRms = Math.min(0.8, Math.max(0.001, params.micRms));
    const rawDb = 20 * Math.log10(clampedRms) + 84;
    dbEstimate = Math.round(Math.min(92, Math.max(28, rawDb)));
  } else if (params.shieldBoost > 0.02) {
    dbEstimate = thresholdDb + Math.round(params.shieldBoost * 36);
  }

  const normalizedLevel = Number(Math.min(1, Math.max(0.04, (dbEstimate - 26) / 62)).toFixed(2));
  const spikeActive = params.shieldBoost > 0.02;
  const intrusionDetected = spikeActive || (params.micActive && dbEstimate >= thresholdDb);
  const status: AmbientNoiseStatusLevel = intrusionDetected
    ? 'intrusion'
    : dbEstimate >= thresholdDb - 9
      ? 'elevated'
      : 'calm';

  return {
    dbEstimate,
    normalizedLevel,
    thresholdDb,
    status,
    intrusionDetected,
  };
}

export type CorrelationDimensionId =
  | 'ambient'
  | 'music'
  | 'atmosphere'
  | 'noiseShield'
  | 'mood'
  | 'durationBucket'
  | 'timeOfDay';

export interface EnvironmentCorrelationItem {
  dimension: CorrelationDimensionId;
  key: string;
  labelEs: string;
  labelEn: string;
  sessionCount: number;
  ratedCount: number;
  avgQuality: number | null;
  efficiencyScore: number;
}

export interface EfficiencyTimelinePoint {
  id: number;
  dateLabelEs: string;
  dateLabelEn: string;
  min: number;
  quality: number;
  efficiency: number;
  amb?: AmbientSoundId;
  mus?: SleepMusicId;
  atmosphere?: BackgroundAtmosphereId;
  noiseShield?: NoiseShieldLevel;
  mood?: NapMoodId;
}

export interface SleepEfficiencyDashboardData {
  totalSessions: number;
  ratedSessions: number;
  overallEfficiency: number;
  avgQualityStars: number | null;
  bestAmbient: EnvironmentCorrelationItem | null;
  bestMusic: EnvironmentCorrelationItem | null;
  bestAtmosphere: EnvironmentCorrelationItem | null;
  bestShield: EnvironmentCorrelationItem | null;
  bestMood: EnvironmentCorrelationItem | null;
  bestDurationBucket: EnvironmentCorrelationItem | null;
  bestTimeWindow: EnvironmentCorrelationItem | null;
  ambientCorrelations: EnvironmentCorrelationItem[];
  musicCorrelations: EnvironmentCorrelationItem[];
  atmosphereCorrelations: EnvironmentCorrelationItem[];
  shieldCorrelations: EnvironmentCorrelationItem[];
  moodCorrelations: EnvironmentCorrelationItem[];
  durationCorrelations: EnvironmentCorrelationItem[];
  timeOfDayCorrelations: EnvironmentCorrelationItem[];
  timelinePoints: EfficiencyTimelinePoint[];
  insightsEs: string[];
  insightsEn: string[];
  optimalPreset: Partial<NapSettings> | null;
}

function computeSingleNapEfficiency(record: NapRecord): number {
  const mins = Math.max(0, record.min || 0);
  // Ideal restorative nap bands: 15-30m power nap or 75-100m full REM cycle
  let durationScore = 14;
  if (mins < 5) {
    durationScore = 6;
  } else if (mins >= 15 && mins <= 35) {
    durationScore = 25;
  } else if (mins >= 75 && mins <= 105) {
    durationScore = 25;
  } else if (mins > 35 && mins < 75) {
    durationScore = 20;
  } else {
    durationScore = 18;
  }

  if (record.q > 0) {
    const qualityScore = (Math.min(5, Math.max(1, record.q)) / 5) * 75;
    return Math.round(Math.min(100, qualityScore + durationScore));
  }
  return Math.round(Math.min(82, 46 + durationScore));
}

function getDurationBucketInfo(min: number): { key: string; es: string; en: string } {
  if (min <= 20) return { key: 'power_10_20', es: 'Power Nap (≤20m)', en: 'Power Nap (≤20m)' };
  if (min <= 35) return { key: 'ideal_21_35', es: 'Ideal (21–35m)', en: 'Ideal (21–35m)' };
  if (min <= 60) return { key: 'deep_36_60', es: 'Profunda (36–60m)', en: 'Deep (36–60m)' };
  return { key: 'rem_61_plus', es: 'Ciclo REM (>60m)', en: 'REM Cycle (>60m)' };
}

function getTimeWindowInfo(timestampMs: number): { key: string; es: string; en: string } {
  const hour = new Date(timestampMs).getHours();
  if (hour >= 6 && hour < 12) return { key: 'morning', es: 'Mañana (06–12h)', en: 'Morning (06–12h)' };
  if (hour >= 12 && hour < 17) return { key: 'early_afternoon', es: 'Siesta Tarde (12–17h)', en: 'Afternoon (12–17h)' };
  if (hour >= 17 && hour < 21) return { key: 'evening', es: 'Atardecer (17–21h)', en: 'Evening (17–21h)' };
  return { key: 'night', es: 'Nocturna (21–06h)', en: 'Night (21–06h)' };
}

function getShieldText(shield: NoiseShieldLevel): { es: string; en: string } {
  if (shield === 'heavy') return { es: 'Escudo Intenso', en: 'Heavy Shield' };
  if (shield === 'balanced') return { es: 'Escudo Equilibrado', en: 'Balanced Shield' };
  return { es: 'Sin escudo', en: 'Shield Off' };
}

export function analyzeSleepEfficiencyCorrelations(
  history: NapRecord[],
): SleepEfficiencyDashboardData {
  if (history.length === 0) {
    return {
      totalSessions: 0,
      ratedSessions: 0,
      overallEfficiency: 0,
      avgQualityStars: null,
      bestAmbient: null,
      bestMusic: null,
      bestAtmosphere: null,
      bestShield: null,
      bestMood: null,
      bestDurationBucket: null,
      bestTimeWindow: null,
      ambientCorrelations: [],
      musicCorrelations: [],
      atmosphereCorrelations: [],
      shieldCorrelations: [],
      moodCorrelations: [],
      durationCorrelations: [],
      timeOfDayCorrelations: [],
      timelinePoints: [],
      insightsEs: [],
      insightsEn: [],
      optimalPreset: null,
    };
  }

  type BucketAcc = {
    dimension: CorrelationDimensionId;
    key: string;
    labelEs: string;
    labelEn: string;
    effSum: number;
    sessionCount: number;
    qSum: number;
    ratedCount: number;
  };

  const buckets = new Map<string, BucketAcc>();
  const addSample = (
    dimension: CorrelationDimensionId,
    key: string,
    labelEs: string,
    labelEn: string,
    eff: number,
    q: number,
  ) => {
    const id = `${dimension}:${key}`;
    const existing = buckets.get(id) ?? {
      dimension,
      key,
      labelEs,
      labelEn,
      effSum: 0,
      sessionCount: 0,
      qSum: 0,
      ratedCount: 0,
    };
    existing.effSum += eff;
    existing.sessionCount += 1;
    if (q > 0) {
      existing.qSum += q;
      existing.ratedCount += 1;
    }
    buckets.set(id, existing);
  };

  let totalEff = 0;
  let totalQuality = 0;
  let ratedSessions = 0;
  const timelinePoints: EfficiencyTimelinePoint[] = [];

  for (const rec of history) {
    const eff = computeSingleNapEfficiency(rec);
    totalEff += eff;
    if (rec.q > 0) {
      totalQuality += rec.q;
      ratedSessions += 1;
    }

    const ambKey = rec.amb ?? 'none';
    addSample(
      'ambient',
      ambKey,
      getAmbientLabel(ambKey, 'es'),
      getAmbientLabel(ambKey, 'en'),
      eff,
      rec.q,
    );

    const musKey = rec.mus ?? 'none';
    addSample(
      'music',
      musKey,
      getMusicLabel(musKey, 'es'),
      getMusicLabel(musKey, 'en'),
      eff,
      rec.q,
    );

    const atmoKey = rec.atmosphere ?? 'none';
    addSample(
      'atmosphere',
      atmoKey,
      getAtmosphereLabel(atmoKey, 'es'),
      getAtmosphereLabel(atmoKey, 'en'),
      eff,
      rec.q,
    );

    if (rec.noiseShield) {
      const shLabel = getShieldText(rec.noiseShield);
      addSample('noiseShield', rec.noiseShield, shLabel.es, shLabel.en, eff, rec.q);
    }

    if (rec.mood && rec.mood !== 'none') {
      addSample(
        'mood',
        rec.mood,
        getNapMoodLabel(rec.mood, 'es'),
        getNapMoodLabel(rec.mood, 'en'),
        eff,
        rec.q,
      );
    }

    const durBucket = getDurationBucketInfo(rec.min || 0);
    addSample('durationBucket', durBucket.key, durBucket.es, durBucket.en, eff, rec.q);

    const timeBucket = getTimeWindowInfo(rec.s);
    addSample('timeOfDay', timeBucket.key, timeBucket.es, timeBucket.en, eff, rec.q);

    const d = new Date(rec.s);
    const shortDate = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
    timelinePoints.push({
      id: rec.s,
      dateLabelEs: shortDate,
      dateLabelEn: shortDate,
      min: rec.min || 0,
      quality: rec.q || 0,
      efficiency: eff,
      amb: rec.amb,
      mus: rec.mus,
      atmosphere: rec.atmosphere,
      noiseShield: rec.noiseShield,
      mood: rec.mood,
    });
  }

  const collectDimension = (dimension: CorrelationDimensionId): EnvironmentCorrelationItem[] =>
    Array.from(buckets.values())
      .filter((b) => b.dimension === dimension)
      .map((b) => ({
        dimension: b.dimension,
        key: b.key,
        labelEs: b.labelEs,
        labelEn: b.labelEn,
        sessionCount: b.sessionCount,
        ratedCount: b.ratedCount,
        avgQuality: b.ratedCount > 0 ? Number((b.qSum / b.ratedCount).toFixed(1)) : null,
        efficiencyScore: Math.round(b.effSum / b.sessionCount),
      }))
      .sort((a, b) => b.efficiencyScore - a.efficiencyScore || b.sessionCount - a.sessionCount);

  const ambientCorrelations = collectDimension('ambient');
  const musicCorrelations = collectDimension('music');
  const atmosphereCorrelations = collectDimension('atmosphere');
  const shieldCorrelations = collectDimension('noiseShield');
  const moodCorrelations = collectDimension('mood');
  const durationCorrelations = collectDimension('durationBucket');
  const timeOfDayCorrelations = collectDimension('timeOfDay');

  const bestAmbient = ambientCorrelations[0] ?? null;
  const bestMusic = musicCorrelations[0] ?? null;
  const bestAtmosphere = atmosphereCorrelations[0] ?? null;
  const bestShield = shieldCorrelations[0] ?? null;
  const bestMood = moodCorrelations[0] ?? null;
  const bestDurationBucket = durationCorrelations[0] ?? null;
  const bestTimeWindow = timeOfDayCorrelations[0] ?? null;

  const insightsEs: string[] = [];
  const insightsEn: string[] = [];

  if (bestAmbient) {
    const qText = bestAmbient.avgQuality !== null ? ` (${bestAmbient.avgQuality}★)` : '';
    insightsEs.push(
      `Sonido con mayor eficiencia: ${bestAmbient.labelEs} con ${bestAmbient.efficiencyScore}%${qText}.`,
    );
    insightsEn.push(
      `Highest-efficiency ambient sound: ${bestAmbient.labelEn} at ${bestAmbient.efficiencyScore}%${qText}.`,
    );
  }
  if (bestAtmosphere && bestAtmosphere.key !== 'none') {
    insightsEs.push(
      `La atmósfera superpuesta ${bestAtmosphere.labelEs} correlaciona con ${bestAtmosphere.efficiencyScore}% de eficiencia.`,
    );
    insightsEn.push(
      `${bestAtmosphere.labelEn} atmosphere overlay correlates with ${bestAtmosphere.efficiencyScore}% efficiency.`,
    );
  }
  if (bestShield) {
    insightsEs.push(
      `${bestShield.labelEs} registró mejor rendimiento ambiental (${bestShield.efficiencyScore}%).`,
    );
    insightsEn.push(
      `${bestShield.labelEn} delivered the highest environmental stability (${bestShield.efficiencyScore}%).`,
    );
  }
  if (bestDurationBucket) {
    insightsEs.push(
      `Bloque óptimo de duración: ${bestDurationBucket.labelEs} (${bestDurationBucket.efficiencyScore}%).`,
    );
    insightsEn.push(
      `Optimal nap length band: ${bestDurationBucket.labelEn} (${bestDurationBucket.efficiencyScore}%).`,
    );
  }

  const optimalPreset: Partial<NapSettings> | null =
    history.length > 0
      ? {
          ...(bestAmbient ? { amb: bestAmbient.key as AmbientSoundId } : {}),
          ...(bestMusic ? { mus: bestMusic.key as SleepMusicId } : {}),
          ...(bestAtmosphere ? { atmosphere: bestAtmosphere.key as BackgroundAtmosphereId } : {}),
          ...(bestShield ? { noiseShield: bestShield.key as NoiseShieldLevel } : {}),
        }
      : null;

  return {
    totalSessions: history.length,
    ratedSessions,
    overallEfficiency: Math.round(totalEff / history.length),
    avgQualityStars:
      ratedSessions > 0 ? Number((totalQuality / ratedSessions).toFixed(1)) : null,
    bestAmbient,
    bestMusic,
    bestAtmosphere,
    bestShield,
    bestMood,
    bestDurationBucket,
    bestTimeWindow,
    ambientCorrelations,
    musicCorrelations,
    atmosphereCorrelations,
    shieldCorrelations,
    moodCorrelations,
    durationCorrelations,
    timeOfDayCorrelations,
    timelinePoints: timelinePoints.slice(-14),
    insightsEs,
    insightsEn,
    optimalPreset,
  };
}

export type PostNapFindingSource = 'smart_nap' | 'noise_event' | 'device_log';

export interface PostNapAnomalyItem {
  id: string;
  source: PostNapFindingSource;
  severity: 'low' | 'medium' | 'high';
  title: string;
  detail: string;
  sleepImpactText: string;
  efficiencyImpactPts: number;
  remediation: string;
}

export interface PostNapEfficiencyBreakdown {
  baselineEfficiency: number;
  realizedEfficiency: number;
  netImpactDelta: number;
  noiseImpactDelta: number;
  connectivityImpactDelta: number;
  roomVulnerabilityDelta: number;
  shieldProtectionCredit: number;
}

export interface PostNapImpactAnalysis {
  breakdown: PostNapEfficiencyBreakdown;
  impactLevel: 'minimal' | 'moderate' | 'significant';
  smartNapSynced: boolean;
  smartNapVulnerabilityScore: number | null;
  recommendedShield: NoiseShieldLevel | null;
  shieldMatchedRecommendation: boolean | null;
  noiseIntrusionCount: number;
  unstableDeviceCount: number;
  dropoutOrAlertEventCount: number;
  efficiencySummary: string;
  findings: PostNapAnomalyItem[];
}

function getShieldRank(level: NoiseShieldLevel): number {
  if (level === 'heavy') return 2;
  if (level === 'balanced') return 1;
  return 0;
}

export function analyzePostNapSession(params: {
  snapshot: ExtendedNapSessionSnapshot;
  smartAnalysis: SmartNapAnalysis | null;
  lang: AppLanguage;
}): PostNapImpactAnalysis {
  const { snapshot, smartAnalysis, lang } = params;
  const en = lang === 'en';
  const findings: PostNapAnomalyItem[] = [];

  const plannedMin = Math.max(1, snapshot.plannedMin || snapshot.record.min || 20);
  const completionRatio = Math.min(1, Math.max(0.2, (snapshot.record.min || 0) / plannedMin));
  const baselineEfficiency =
    snapshot.record.q > 0
      ? Math.min(100, Math.max(40, computeSingleNapEfficiency(snapshot.record)))
      : Math.min(
          96,
          Math.max(
            58,
            Math.round(
              62 +
                completionRatio * 24 +
                (snapshot.record.amb && snapshot.record.amb !== 'none' ? 5 : 0) +
                (snapshot.record.atmosphere && snapshot.record.atmosphere !== 'none' ? 3 : 0),
            ),
          ),
        );

  let roomVulnerabilityDelta = 0;
  let noiseImpactDelta = 0;
  let connectivityImpactDelta = 0;
  let shieldProtectionCredit = 0;

  const actualShieldRank = getShieldRank(snapshot.noiseShield);
  const recommendedShield = smartAnalysis?.recommendedProfile.noiseShield ?? null;
  const recommendedRank = recommendedShield ? getShieldRank(recommendedShield) : null;
  const shieldMatchedRecommendation =
    recommendedRank !== null ? actualShieldRank >= recommendedRank : null;

  // 1. Parse SmartNapCard room vulnerabilities & profile alignment
  if (smartAnalysis) {
    if (recommendedRank !== null && actualShieldRank < recommendedRank) {
      const gap = recommendedRank - actualShieldRank;
      const riskPenalty = -Math.min(16, gap * 6 + Math.round(smartAnalysis.vulnerabilityScore / 28));
      roomVulnerabilityDelta += riskPenalty;
      findings.push({
        id: 'smart-shield-mismatch',
        source: 'smart_nap',
        severity: actualShieldRank === 0 && recommendedRank === 2 ? 'high' : 'medium',
        title: en
          ? `Shield under-matched SmartNap recommendation (${snapshot.noiseShield} vs ${recommendedShield})`
          : `Escudo inferior al recomendado por SmartNap (${snapshot.noiseShield} vs ${recommendedShield})`,
        detail: en
          ? `Room vulnerability scored ${smartAnalysis.vulnerabilityScore}/100; SmartNap advised "${recommendedShield}" masking.`
          : `La sala marcó vulnerabilidad ${smartAnalysis.vulnerabilityScore}/100; SmartNap recomendó escudo «${recommendedShield}».`,
        sleepImpactText: en
          ? 'Lower acoustic floor allowed street or household transients to intrude into light sleep stages.'
          : 'El menor enmascaramiento dejó pasar transitorios externos hacia las fases N1/N2 del sueño.',
        efficiencyImpactPts: riskPenalty,
        remediation:
          smartAnalysis.recommendedProfile.maskingStrategy ||
          (en
            ? `Switch Noise Shield to "${recommendedShield}" before starting your next session in this room.`
            : `Activa el Escudo «${recommendedShield}» antes de la próxima siesta en esta sala.`),
      });
    } else if (actualShieldRank >= 1 && smartAnalysis.vulnerabilityScore >= 40) {
      shieldProtectionCredit += actualShieldRank === 2 ? 4 : 2;
    }

    const highOrMediumVulns = smartAnalysis.roomVulnerabilities.filter(
      (v) => v.riskLevel === 'high' || v.riskLevel === 'medium',
    );
    for (const [idx, vuln] of highOrMediumVulns.slice(0, 2).entries()) {
      const unmitigated =
        vuln.riskLevel === 'high' ? actualShieldRank < 2 : actualShieldRank === 0;
      const pts = unmitigated ? (vuln.riskLevel === 'high' ? -6 : -3) : 0;
      roomVulnerabilityDelta += pts;
      findings.push({
        id: `smart-vuln-${idx}`,
        source: 'smart_nap',
        severity: unmitigated ? vuln.riskLevel : 'low',
        title: en
          ? `SmartNap Room Risk · ${vuln.area}`
          : `Riesgo SmartNap · ${vuln.area}`,
        detail:
          vuln.finding ||
          (en
            ? 'Detected environmental exposure from SmartNap room evaluation.'
            : 'Exposición ambiental registrada en el análisis de sala SmartNap.'),
        sleepImpactText: unmitigated
          ? en
            ? 'Increased sensory micro-arousal probability while resting in this zone.'
            : 'Elevó la probabilidad de microdespertares sensoriales en esta zona.'
          : en
            ? 'Active acoustic shield helped contain this room vulnerability.'
            : 'El escudo acústico activo ayudó a contener esta vulnerabilidad de la sala.',
        efficiencyImpactPts: pts,
        remediation:
          vuln.mitigation ||
          (en
            ? 'Seal drafts/openings or pair heavy brown/rain masking before sleep.'
            : 'Sella aberturas o refuerza el enmascaramiento antes de acostarte.'),
      });
    }

    if (smartAnalysis.vulnerabilityScore >= 65 && (!snapshot.record.amb || snapshot.record.amb === 'none')) {
      roomVulnerabilityDelta -= 4;
      findings.push({
        id: 'smart-unmasked-room',
        source: 'smart_nap',
        severity: 'high',
        title: en
          ? 'High-risk room slept without primary ambient bed'
          : 'Sala de alto riesgo sin sonido ambiental continuo',
        detail: en
          ? `SmartNap rated room vulnerability at ${smartAnalysis.vulnerabilityScore}/100, yet ambient audio was "none".`
          : `SmartNap puntuó ${smartAnalysis.vulnerabilityScore}/100 de riesgo, pero se usó sin sonido ambiental base.`,
        sleepImpactText: en
          ? 'Removed steady acoustic floor needed to mask intermittent background bursts.'
          : 'Sin colchón sonoro continuo, los ruidos súbitos rompieron la continuidad del descanso.',
        efficiencyImpactPts: -4,
        remediation: en
          ? `Enable "${smartAnalysis.recommendedProfile.ambient}" ambient layer from SmartNap preset.`
          : `Activa la capa «${smartAnalysis.recommendedProfile.ambient}» recomendada por SmartNap.`,
      });
    }
  }

  // 2. Parse loud external noises & shield surge events
  const audioPeakEvents = snapshot.events.filter((ev) => ev.kind === 'audio_peak');
  const shieldSurgeEvents = snapshot.events.filter((ev) => ev.kind === 'shield_surge');
  const noiseIntrusionCount = Math.max(
    snapshot.mitigatedSpikes || 0,
    audioPeakEvents.length + shieldSurgeEvents.length,
  );

  if (noiseIntrusionCount > 0) {
    const rawNoisePenalty =
      snapshot.noiseShield === 'off'
        ? -Math.min(20, noiseIntrusionCount * 6)
        : snapshot.noiseShield === 'balanced'
          ? -Math.min(14, noiseIntrusionCount * 3)
          : -Math.min(10, noiseIntrusionCount * 2);
    noiseImpactDelta += rawNoisePenalty;

    if (snapshot.noiseShield !== 'off') {
      shieldProtectionCredit += Math.min(
        8,
        noiseIntrusionCount * (snapshot.noiseShield === 'heavy' ? 3 : 2),
      );
    }

    findings.push({
      id: 'noise-intrusions',
      source: 'noise_event',
      severity:
        snapshot.noiseShield === 'off' || noiseIntrusionCount >= 3 ? 'high' : 'medium',
      title: en
        ? `${noiseIntrusionCount} loud external noise intrusion(s) detected`
        : `${noiseIntrusionCount} intrusión(es) de ruido externo detectadas`,
      detail:
        audioPeakEvents.length > 0
          ? audioPeakEvents[0].note
          : shieldSurgeEvents.length > 0
            ? shieldSurgeEvents[0].note
            : en
              ? `Noise shield processed ${noiseIntrusionCount} acoustic spike(s) during the session.`
              : `El escudo procesó ${noiseIntrusionCount} pico(s) de ruido durante la siesta.`,
      sleepImpactText:
        snapshot.noiseShield === 'off'
          ? en
            ? `Unshielded dB spikes fragmented deep rest (${rawNoisePenalty}% sleep efficiency).`
            : `Picos sonoros sin escudo fragmentaron el descanso (${rawNoisePenalty}% de eficiencia).`
          : en
            ? `Caused brief acoustic stress (${rawNoisePenalty}%), partially cushioned by ${snapshot.noiseShield} masking.`
            : `Generó tensión acústica breve (${rawNoisePenalty}%), amortiguada en parte por el escudo ${snapshot.noiseShield}.`,
      efficiencyImpactPts: rawNoisePenalty,
      remediation:
        snapshot.noiseShield === 'heavy'
          ? en
            ? 'Keep Mic Sentinel enabled and verify window sealing against recurring spikes.'
            : 'Mantén el Centinela Mic activo y revisa el aislamiento de ventanas ante picos repetidos.'
          : en
            ? 'Upgrade Noise Shield to "Heavy" in active mode or enable Mic Sentinel auto-cushioning.'
            : 'Sube el Escudo Anti-Ruido a «Intenso» o activa el Centinela Mic automático.',
    });
  }

  // 3. Parse synced device telemetry & session device logs
  const activeDevices = snapshot.syncedDevices.filter((d) => d.status !== 'standby');
  let unstableDeviceCount = 0;

  if (snapshot.syncedDevices.length > 0 && activeDevices.length === 0) {
    connectivityImpactDelta -= 4;
    findings.push({
      id: 'monitors-standby-only',
      source: 'device_log',
      severity: 'medium',
      title: en
        ? 'All paired monitors remained in Standby'
        : 'Todos los monitores permanecieron en espera',
      detail: en
        ? `${snapshot.syncedDevices.length} monitor(s) were saved, but none streamed live telemetry.`
        : `${snapshot.syncedDevices.length} monitor(es) guardados, pero ninguno envió telemetría activa.`,
      sleepImpactText: en
        ? 'Caregiver hypervigilance rises when no automated room/crib alerts are active.'
        : 'Sin alertas activas aumenta la alerta consciente del cuidador y reduce el descanso profundo.',
      efficiencyImpactPts: -4,
      remediation: en
        ? 'Set your primary room monitor to Synced before starting the timer.'
        : 'Marca tu monitor principal como Sincronizado antes de iniciar el temporizador.',
    });
  }

  for (const dev of activeDevices) {
    const brandLabel = MONITOR_BRAND_CATALOG.find((b) => b.brand === dev.brand)?.label ?? dev.brand;
    const unstableLink =
      dev.signalDbm <= -74 || dev.latencyMs >= 450 || dev.status === 'attention';

    if (unstableLink) {
      unstableDeviceCount += 1;
      const connPenalty = dev.status === 'attention' ? -6 : -4;
      connectivityImpactDelta += connPenalty;
      findings.push({
        id: `dev-link-${dev.id}`,
        source: 'device_log',
        severity: dev.status === 'attention' ? 'high' : 'medium',
        title: en
          ? `Unstable monitor connectivity · ${dev.name}`
          : `Conectividad inestable · ${dev.name}`,
        detail: en
          ? `${brandLabel} (${dev.protocol}) reported ${dev.signalDbm} dBm and ${dev.latencyMs} ms latency.`
          : `${brandLabel} (${dev.protocol}) reportó ${dev.signalDbm} dBm y latencia de ${dev.latencyMs} ms.`,
        sleepImpactText: en
          ? 'Link jitter and delayed care alerts disrupt caregiver rest continuity.'
          : 'Los microcortes de enlace y alertas tardías rompen la tranquilidad del descanso.',
        efficiencyImpactPts: connPenalty,
        remediation: en
          ? 'Move Wi-Fi/Thread node closer to the room or pair a local FHSS backup monitor.'
          : 'Acerca el repetidor Wi-Fi/Thread o respalda con un monitor local FHSS.',
      });
    }

    if (!dev.encryptedStream) {
      connectivityImpactDelta -= 3;
      findings.push({
        id: `dev-sec-${dev.id}`,
        source: 'device_log',
        severity: 'high',
        title: en
          ? `Unencrypted monitor stream · ${dev.name}`
          : `Transmisión sin cifrado · ${dev.name}`,
        detail: en
          ? `${brandLabel} streamed via unencrypted ${dev.protocol} during the nap.`
          : `${brandLabel} transmitió por ${dev.protocol} sin cifrado durante la siesta.`,
        sleepImpactText: en
          ? 'Exposed room audio/video weakens home care privacy confidence.'
          : 'La falta de cifrado expone audio o video en red local y compromete la seguridad del cuidado.',
        efficiencyImpactPts: -3,
        remediation: en
          ? 'Enable TLS/SRTP or isolate the camera inside an authenticated local VLAN.'
          : 'Habilita TLS/SRTP o aísla la cámara en una VLAN autenticada.',
      });
    }

    if (dev.batteryPercent !== null && dev.batteryPercent <= 20) {
      connectivityImpactDelta -= 3;
      findings.push({
        id: `dev-bat-${dev.id}`,
        source: 'device_log',
        severity: 'high',
        title: en
          ? `Low monitor battery (${dev.batteryPercent}%) · ${dev.name}`
          : `Batería crítica (${dev.batteryPercent}%) · ${dev.name}`,
        detail: en
          ? `${brandLabel} finished with critical battery, risking mid-nap shutoff.`
          : `${brandLabel} cerró con batería crítica, con riesgo de apagado a mitad del descanso.`,
        sleepImpactText: en
          ? 'Potential blind spot can interrupt nap early for manual battery checks.'
          : 'El riesgo de apagado obliga a revisar manualmente la habitación interrumpiendo la siesta.',
        efficiencyImpactPts: -3,
        remediation: en
          ? 'Plug into AC power or recharge above 60% prior to sleep.'
          : 'Conecta el monitor a corriente o recárgalo sobre 60% antes de dormir.',
      });
    }
  }

  const deviceLogEvents = snapshot.events.filter(
    (ev) =>
      ev.kind === 'device_dropout' ||
      ev.kind === 'battery_drop' ||
      ev.kind === 'motion_alert',
  );
  for (const ev of deviceLogEvents.slice(0, 4)) {
    const pts = ev.kind === 'device_dropout' ? -5 : ev.severity === 'critical' ? -5 : -3;
    connectivityImpactDelta += pts;
    findings.push({
      id: `ev-${ev.id}`,
      source: 'device_log',
      severity: ev.severity === 'critical' ? 'high' : 'medium',
      title:
        ev.deviceName
          ? `${ev.deviceName} · ${ev.kind.replace('_', ' ')}`
          : ev.kind === 'device_dropout'
            ? en
              ? 'Monitor stream dropout logged'
              : 'Corte de señal registrado en monitor'
            : ev.kind === 'battery_drop'
              ? en
                ? 'Monitor battery drop alert'
                : 'Alerta de caída de batería'
              : en
                ? 'Room motion alert logged'
                : 'Alerta de movimiento registrada',
      detail: ev.note,
      sleepImpactText:
        ev.kind === 'motion_alert'
          ? en
            ? 'Caregiver check or restless room movement lowered deep sleep stability.'
            : 'El movimiento detectado redujo la continuidad del descanso profundo.'
          : en
            ? 'Telemetry interruption broke continuous sleep monitoring coverage.'
            : 'La interrupción de telemetría rompió la cobertura continua del sueño.',
      efficiencyImpactPts: pts,
      remediation: en
        ? 'Inspect device heartbeat logs and keep backup audio alerts enabled.'
        : 'Revisa los registros de latencia del dispositivo y mantén un respaldo sonoro activo.',
    });
  }

  // Keep deltas realistic and bounded
  roomVulnerabilityDelta = Math.max(-24, roomVulnerabilityDelta);
  noiseImpactDelta = Math.max(-22, noiseImpactDelta);
  connectivityImpactDelta = Math.max(-22, connectivityImpactDelta);
  shieldProtectionCredit = Math.min(12, shieldProtectionCredit);

  const rawRealized =
    baselineEfficiency +
    roomVulnerabilityDelta +
    noiseImpactDelta +
    connectivityImpactDelta +
    shieldProtectionCredit;
  const realizedEfficiency = Math.min(100, Math.max(15, Math.round(rawRealized)));
  const netImpactDelta = realizedEfficiency - baselineEfficiency;

  const severityOrder: Record<'high' | 'medium' | 'low', number> = {
    high: 0,
    medium: 1,
    low: 2,
  };
  findings.sort(
    (a, b) =>
      severityOrder[a.severity] - severityOrder[b.severity] ||
      a.efficiencyImpactPts - b.efficiencyImpactPts,
  );

  const highCount = findings.filter((f) => f.severity === 'high').length;
  const impactLevel: PostNapImpactAnalysis['impactLevel'] =
    netImpactDelta <= -12 || highCount >= 2
      ? 'significant'
      : netImpactDelta <= -4 || findings.some((f) => f.efficiencyImpactPts < 0)
        ? 'moderate'
        : 'minimal';

  let efficiencySummary = '';
  if (netImpactDelta < 0) {
    const drivers: string[] = [];
    if (noiseImpactDelta < 0) {
      drivers.push(
        en
          ? `external noise spikes (${noiseImpactDelta}%)`
          : `picos de ruido externo (${noiseImpactDelta}%)`,
      );
    }
    if (roomVulnerabilityDelta < 0) {
      drivers.push(
        en
          ? `SmartNap room exposure (${roomVulnerabilityDelta}%)`
          : `vulnerabilidades SmartNap (${roomVulnerabilityDelta}%)`,
      );
    }
    if (connectivityImpactDelta < 0) {
      drivers.push(
        en
          ? `monitor link/device anomalies (${connectivityImpactDelta}%)`
          : `anomalías de conectividad/monitores (${connectivityImpactDelta}%)`,
      );
    }
    efficiencySummary = en
      ? `Realized sleep efficiency settled at ${realizedEfficiency}% (${netImpactDelta}% vs ${baselineEfficiency}% baseline), driven by ${drivers.join(', ')}${shieldProtectionCredit > 0 ? `, with +${shieldProtectionCredit}% cushioned by the active noise shield` : ''}.`
      : `La eficiencia real del descanso quedó en ${realizedEfficiency}% (${netImpactDelta}% frente al ${baselineEfficiency}% base), afectada por ${drivers.join(', ')}${shieldProtectionCredit > 0 ? `, con +${shieldProtectionCredit}% recuperado gracias al escudo acústico` : ''}.`;
  } else {
    efficiencySummary = smartAnalysis || snapshot.syncedDevices.length > 0
      ? en
        ? `Realized sleep efficiency held steady at ${realizedEfficiency}% with active acoustic shielding and stable environmental telemetry.`
        : `La eficiencia real se mantuvo estable en ${realizedEfficiency}% con escudo acústico eficaz y telemetría ambiental controlada.`
      : en
        ? `Realized sleep efficiency reached ${realizedEfficiency}% with no noise intrusions or device anomalies logged.`
        : `La eficiencia real alcanzó ${realizedEfficiency}% sin intrusiones de ruido ni anomalías registradas.`;
  }

  return {
    breakdown: {
      baselineEfficiency,
      realizedEfficiency,
      netImpactDelta,
      noiseImpactDelta,
      connectivityImpactDelta,
      roomVulnerabilityDelta,
      shieldProtectionCredit,
    },
    impactLevel,
    smartNapSynced: Boolean(smartAnalysis),
    smartNapVulnerabilityScore: smartAnalysis?.vulnerabilityScore ?? null,
    recommendedShield,
    shieldMatchedRecommendation,
    noiseIntrusionCount,
    unstableDeviceCount,
    dropoutOrAlertEventCount: deviceLogEvents.length,
    efficiencySummary,
    findings,
  };
}

export type AgeGroupId =
  | 'newborn_0_3m'
  | 'infant_4_11m'
  | 'toddler_1_2y'
  | 'preschool_3_5y'
  | 'school_6_13y'
  | 'teen_14_17y'
  | 'adult_18_64y'
  | 'senior_65_plus';

export type CaregiverRoleId = 'adult_self' | 'parent_caregiver' | 'older_sibling';

export interface AgeSleepBandSpec {
  id: AgeGroupId;
  esLabel: string;
  enLabel: string;
  totalDailyHoursMin: number;
  totalDailyHoursMax: number;
  recommendedNapMin: number;
  napsPerDayEs: string;
  napsPerDayEn: string;
  noteEs: string;
  noteEn: string;
}

export const AGE_SLEEP_GUIDE: ReadonlyArray<AgeSleepBandSpec> = [
  {
    id: 'newborn_0_3m',
    esLabel: 'Recién nacido (0–3 meses)',
    enLabel: 'Newborn (0–3 months)',
    totalDailyHoursMin: 14,
    totalDailyHoursMax: 17,
    recommendedNapMin: 45,
    napsPerDayEs: '4–5 siestas cortas al día',
    napsPerDayEn: '4–5 short naps/day',
    noteEs: 'Bloques cortos de 30–60 min; prioridad absoluta a escucha clara del cuidador.',
    noteEn: 'Short 30–60 min sleep blocks; prioritize clear caregiver hearing cues.',
  },
  {
    id: 'infant_4_11m',
    esLabel: 'Bebé (4–11 meses)',
    enLabel: 'Infant (4–11 months)',
    totalDailyHoursMin: 12,
    totalDailyHoursMax: 16,
    recommendedNapMin: 45,
    napsPerDayEs: '2–3 siestas al día',
    napsPerDayEn: '2–3 naps/day',
    noteEs: 'Ruido rosa/marrón suave sin picos agudos ayuda a sostener siestas de 45–60 min.',
    noteEn: 'Gentle pink/brown noise without sharp highs supports 45–60 min naps.',
  },
  {
    id: 'toddler_1_2y',
    esLabel: 'Primera infancia (1–2 años)',
    enLabel: 'Toddler (1–2 years)',
    totalDailyHoursMin: 11,
    totalDailyHoursMax: 14,
    recommendedNapMin: 60,
    napsPerDayEs: '1–2 siestas al día',
    napsPerDayEn: '1–2 naps/day',
    noteEs: 'Siesta principal tras almuerzo (60–90 min) con volumen bajo y respiración calmada.',
    noteEn: 'Midday anchor nap (60–90 min) with low ambient masking and gentle wake.',
  },
  {
    id: 'preschool_3_5y',
    esLabel: 'Preescolar (3–5 años)',
    enLabel: 'Preschool (3–5 years)',
    totalDailyHoursMin: 10,
    totalDailyHoursMax: 13,
    recommendedNapMin: 45,
    napsPerDayEs: '0–1 siesta o calma tranquila',
    napsPerDayEn: '0–1 nap or quiet rest',
    noteEs: 'Pausa tranquila de 30–45 min con nana suave o bosque sin forzar sueño profundo.',
    noteEn: 'Calm 30–45 min quiet rest with soft lullaby or forest ambience.',
  },
  {
    id: 'school_6_13y',
    esLabel: 'Escolar (6–13 años)',
    enLabel: 'School age (6–13 years)',
    totalDailyHoursMin: 9,
    totalDailyHoursMax: 12,
    recommendedNapMin: 25,
    napsPerDayEs: 'Descanso breve opcional (20–30 min)',
    napsPerDayEn: 'Optional brief rest (20–30 min)',
    noteEs: 'En jóvenes o hermanos mayores conviene power-nap corto para no retrasar la noche.',
    noteEn: 'Short 20–25 min rest avoids delaying nighttime sleep.',
  },
  {
    id: 'teen_14_17y',
    esLabel: 'Adolescente (14–17 años)',
    enLabel: 'Teen (14–17 years)',
    totalDailyHoursMin: 8,
    totalDailyHoursMax: 10,
    recommendedNapMin: 20,
    napsPerDayEs: 'Power nap de 20 min antes de las 16h',
    napsPerDayEn: '20 min power nap before 4 PM',
    noteEs: 'Útil como descanso corto de recarga tras estudio o cuidado familiar.',
    noteEn: 'Effective quick recharge after classes or helping care for younger siblings.',
  },
  {
    id: 'adult_18_64y',
    esLabel: 'Adulto / Padre / Madre (18–64 años)',
    enLabel: 'Adult / Parent (18–64 years)',
    totalDailyHoursMin: 7,
    totalDailyHoursMax: 9,
    recommendedNapMin: 20,
    napsPerDayEs: '20 min (NASA) o 90 min (ciclo completo)',
    napsPerDayEn: '20 min (NASA) or 90 min (full cycle)',
    noteEs: '20 min evita inercia del sueño; 90 min completa un ciclo REM cuando hay déficit.',
    noteEn: '20 min prevents sleep inertia; 90 min restores a full cycle when fatigued.',
  },
  {
    id: 'senior_65_plus',
    esLabel: 'Adulto mayor (65+ años)',
    enLabel: 'Older adult (65+ years)',
    totalDailyHoursMin: 7,
    totalDailyHoursMax: 8,
    recommendedNapMin: 25,
    napsPerDayEs: '20–30 min a primera hora de la tarde',
    napsPerDayEn: '20–30 min early afternoon',
    noteEs: 'Siesta temprana y luminosa para preservar la continuidad del sueño nocturno.',
    noteEn: 'Early afternoon short nap keeps nighttime sleep consolidated.',
  },
];

export interface AgeSleepRecommendation {
  band: AgeSleepBandSpec;
  role: CaregiverRoleId;
  recommendedNapMin: number;
  suggestedMood: NapMoodId;
  suggestedVolumeCeiling: number;
  guidanceEs: string;
  guidanceEn: string;
}

export function calculateAgeSleepRecommendation(params: {
  ageGroup: AgeGroupId;
  role: CaregiverRoleId;
}): AgeSleepRecommendation {
  const band = AGE_SLEEP_GUIDE.find((b) => b.id === params.ageGroup) ?? AGE_SLEEP_GUIDE[6];
  const isWatchingBaby = params.role === 'parent_caregiver' || params.role === 'older_sibling';

  if (params.role === 'older_sibling') {
    const capMin = Math.min(30, band.recommendedNapMin);
    return {
      band,
      role: params.role,
      recommendedNapMin: capMin,
      suggestedMood: 'calm_care',
      suggestedVolumeCeiling: 40,
      guidanceEs: `Como hermano/a mayor o cuidador joven: prioriza ${capMin} min en «Cuidado en Calma» (volumen ≤ 40%) para descansar sin dejar de escuchar si el bebé llama.`,
      guidanceEn: `As an older sibling on baby watch: stick to ${capMin} min in "Calm Care" (volume <= 40%) so you refresh safely while keeping baby cues audible.`,
    };
  }

  if (params.role === 'parent_caregiver') {
    const capMin = band.id === 'adult_18_64y' ? 25 : Math.min(45, band.recommendedNapMin);
    return {
      band,
      role: params.role,
      recommendedNapMin: capMin,
      suggestedMood: isWatchingBaby ? 'recharge' : 'calm_care',
      suggestedVolumeCeiling: 45,
      guidanceEs: `Para madre o padre descansando con bebé: ${band.totalDailyHoursMin}–${band.totalDailyHoursMax} h/día recomendadas; usa pausas de ${capMin} min en «Recarga» con volumen ≤ 45% y monitor sincronizado.`,
      guidanceEn: `For parents resting near a baby: ${band.totalDailyHoursMin}–${band.totalDailyHoursMax} h/day recommended; pair ${capMin} min "Recharge" sessions with volume <= 45% and an active monitor.`,
    };
  }

  return {
    band,
    role: params.role,
    recommendedNapMin: band.recommendedNapMin,
    suggestedMood: band.recommendedNapMin >= 60 ? 'deep_reset' : 'quick_power',
    suggestedVolumeCeiling: 60,
    guidanceEs: `${band.esLabel}: ${band.totalDailyHoursMin}–${band.totalDailyHoursMax} h diarias en total · ${band.napsPerDayEs}. ${band.noteEs}`,
    guidanceEn: `${band.enLabel}: ${band.totalDailyHoursMin}–${band.totalDailyHoursMax} h total daily sleep · ${band.napsPerDayEn}. ${band.noteEn}`,
  };
}

export interface CaregiverConceptCard {
  id: 'webaudio' | 'lfo' | 'breathing_478' | 'local_tags';
  titleEs: string;
  titleEn: string;
  simpleEs: string;
  simpleEn: string;
  exampleEs: string;
  exampleEn: string;
}

export const CAREGIVER_CONCEPT_CARDS: ReadonlyArray<CaregiverConceptCard> = [
  {
    id: 'webaudio',
    titleEs: 'Motor Web Audio (Audio local en vivo)',
    titleEn: 'Web Audio Engine (Live local sound)',
    simpleEs:
      'Crea lluvia, viento u olas en tiempo real dentro de tu dispositivo, sin bajar canciones pesadas ni enviar audio a internet.',
    simpleEn:
      'Synthesizes rain, wind, or ocean waves live inside your device with zero downloads or cloud audio streaming.',
    exampleEs: 'Ejemplo: Si sube un ruido en la calle, el motor suaviza los agudos punzudos al instante.',
    exampleEn: 'Example: When street noise rises, the engine softens sharp highs immediately.',
  },
  {
    id: 'lfo',
    titleEs: 'LFO (Oleaje lento automático)',
    titleEn: 'LFO (Slow automatic wave swell)',
    simpleEs:
      'Es simplemente un ritmo muy lento (cada 10 a 25 segundos) que hace subir y bajar el volumen como olas suaves para que no suene plano ni robótico.',
    simpleEn:
      'Just a very slow breathing rhythm (every 10–25 seconds) that gently swells volume up and down like calm waves so audio never feels flat.',
    exampleEs: 'Ejemplo: Un «zumbido» constante cansa; con LFO suave parece brisa real entrando por la ventana.',
    exampleEn: 'Example: A static hum gets tiring; gentle LFO motion feels like natural breeze.',
  },
  {
    id: 'breathing_478',
    titleEs: 'Guía Respiratoria 4-7-8',
    titleEn: '4-7-8 Breathing Guide',
    simpleEs:
      'Inhala calma 4 seg · sostén suave 7 seg · exhala lento 8 seg. Baja pulsaciones para madre, padre o hermano mayor en 3–4 ciclos.',
    simpleEn:
      'Inhale 4s · hold gently 7s · exhale slowly 8s. Lowers heart rate for parents or adults within 3–4 cycles.',
    exampleEs: 'Ejemplo real: Antes de dormir al bebé o tras acostarlo, haz 3 rondas con ojos cerrados.',
    exampleEn: 'Real example: After settling the baby, follow 3 calm rounds with lights dim.',
  },
  {
    id: 'local_tags',
    titleEs: 'Etiquetas Nap Mood & #Hashtags privados',
    titleEn: 'Nap Mood & Private #Hashtags',
    simpleEs:
      'Son notas mínimas (máximo 20 caracteres, validadas aquí mismo) para recordar qué funcionó. Nunca salen de tu navegador ni se ven por otros usuarios.',
    simpleEn:
      'Tiny local labels (max 20 chars, validated right on your device) to track what helped you rest. Never sent to servers or shared publicly.',
    exampleEs: 'Ejemplo real: Hermano mayor cuidando al bebé → elige «Cuidado en Calma» + #siestabebe.',
    exampleEn: 'Real example: Older sibling on watch → pick "Calm Care" + #babynap.',
  },
];

export type PediatricSettlingState =
  | 'calm_ready'
  | 'fussy_rocking'
  | 'post_feeding'
  | 'long_wind_down';

export interface PediatricBandSpec {
  id:
    | 'newborn_0_3m'
    | 'infant_4_5m'
    | 'infant_6_8m'
    | 'infant_9_11m'
    | 'toddler_12_17m'
    | 'toddler_18_23m'
    | 'toddler_24_35m'
    | 'preschool_36_59m'
    | 'child_60_plus';
  minMonths: number;
  maxMonths: number;
  stageEs: string;
  stageEn: string;
  totalDailyHoursMin: number;
  totalDailyHoursMax: number;
  napsPerDayEs: string;
  napsPerDayEn: string;
  optimalNapMin: number;
  napRangeMin: number;
  napRangeMax: number;
  wakeWindowEs: string;
  wakeWindowEn: string;
  safeVolumeMax: number;
  recommendedFadeSec: 15 | 30;
  recommendedAmbient: Exclude<AmbientSoundId, 'none' | 'custom_amb'>;
  recommendedAtmosphere: BackgroundAtmosphereId;
  recommendedAtmosphereVol: number;
  recommendedShield: NoiseShieldLevel;
  guidelineNoteEs: string;
  guidelineNoteEn: string;
}

export const PEDIATRIC_SLEEP_BANDS: ReadonlyArray<PediatricBandSpec> = [
  {
    id: 'newborn_0_3m',
    minMonths: 0,
    maxMonths: 3,
    stageEs: 'Recién nacido (0–3 meses)',
    stageEn: 'Newborn (0–3 months)',
    totalDailyHoursMin: 14,
    totalDailyHoursMax: 17,
    napsPerDayEs: '4–5 siestas al día',
    napsPerDayEn: '4–5 naps / day',
    optimalNapMin: 45,
    napRangeMin: 30,
    napRangeMax: 60,
    wakeWindowEs: '45–90 min despierto',
    wakeWindowEn: '45–90 min awake',
    safeVolumeMax: 40,
    recommendedFadeSec: 30,
    recommendedAmbient: 'pink',
    recommendedAtmosphere: 'ocean',
    recommendedAtmosphereVol: 32,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'Bloques breves de 30–60 min según demanda. Mantén el volumen suave (≤ 40%) y fade-out lento de 30 s para proteger su oído.',
    guidelineNoteEn:
      'Short 30–60 min on-demand blocks. Keep volume soft (<= 40%) with a 30s fade-out to protect delicate newborn hearing.',
  },
  {
    id: 'infant_4_5m',
    minMonths: 4,
    maxMonths: 5,
    stageEs: 'Bebé temprano (4–5 meses)',
    stageEn: 'Young Infant (4–5 months)',
    totalDailyHoursMin: 12,
    totalDailyHoursMax: 16,
    napsPerDayEs: '3–4 siestas al día',
    napsPerDayEn: '3–4 naps / day',
    optimalNapMin: 60,
    napRangeMin: 45,
    napRangeMax: 90,
    wakeWindowEs: '1.5–2.5 h despierto',
    wakeWindowEn: '1.5–2.5 hr awake',
    safeVolumeMax: 40,
    recommendedFadeSec: 30,
    recommendedAmbient: 'pink',
    recommendedAtmosphere: 'rain',
    recommendedAtmosphereVol: 34,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'Empieza a consolidar ciclos de ~45–60 min. El ruido rosa + lluvia filtra golpes del hogar sin saturar agudos.',
    guidelineNoteEn:
      'Cycles start consolidating around 45–60 min. Gentle pink noise + rain masks household spikes softly.',
  },
  {
    id: 'infant_6_8m',
    minMonths: 6,
    maxMonths: 8,
    stageEs: 'Bebé (6–8 meses)',
    stageEn: 'Infant (6–8 months)',
    totalDailyHoursMin: 12,
    totalDailyHoursMax: 15,
    napsPerDayEs: '2–3 siestas al día',
    napsPerDayEn: '2–3 naps / day',
    optimalNapMin: 60,
    napRangeMin: 45,
    napRangeMax: 90,
    wakeWindowEs: '2–3 h despierto',
    wakeWindowEn: '2–3 hr awake',
    safeVolumeMax: 42,
    recommendedFadeSec: 30,
    recommendedAmbient: 'rain',
    recommendedAtmosphere: 'forest',
    recommendedAtmosphereVol: 35,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'Suele pasar a 2–3 siestas más estables (mañana y tarde). Un buffer de +5 a +10 min cubre arrullo o toma previa.',
    guidelineNoteEn:
      'Typically settles into 2–3 predictable naps. A +5 to +10 min latency buffer covers rocking or post-feeding wind-down.',
  },
  {
    id: 'infant_9_11m',
    minMonths: 9,
    maxMonths: 11,
    stageEs: 'Bebé mayor (9–11 meses)',
    stageEn: 'Older Infant (9–11 months)',
    totalDailyHoursMin: 12,
    totalDailyHoursMax: 15,
    napsPerDayEs: '2 siestas al día',
    napsPerDayEn: '2 naps / day',
    optimalNapMin: 75,
    napRangeMin: 60,
    napRangeMax: 90,
    wakeWindowEs: '3–4 h despierto',
    wakeWindowEn: '3–4 hr awake',
    safeVolumeMax: 42,
    recommendedFadeSec: 30,
    recommendedAmbient: 'brown',
    recommendedAtmosphere: 'rain',
    recommendedAtmosphereVol: 35,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'Rutina estable de 2 siestas (media mañana y tarde). El ruido marrón grave enmascara voces y tráfico sin picos.',
    guidelineNoteEn:
      'Steady 2-nap rhythm (mid-morning & afternoon). Warm brown noise cushions voices and street spikes gently.',
  },
  {
    id: 'toddler_12_17m',
    minMonths: 12,
    maxMonths: 17,
    stageEs: 'Transición 1–2 siestas (12–17 meses)',
    stageEn: 'Toddler Transition (12–17 months)',
    totalDailyHoursMin: 11,
    totalDailyHoursMax: 14,
    napsPerDayEs: '1–2 siestas al día',
    napsPerDayEn: '1–2 naps / day',
    optimalNapMin: 75,
    napRangeMin: 60,
    napRangeMax: 90,
    wakeWindowEs: '3.5–5 h despierto',
    wakeWindowEn: '3.5–5 hr awake',
    safeVolumeMax: 45,
    recommendedFadeSec: 30,
    recommendedAmbient: 'rain',
    recommendedAtmosphere: 'forest',
    recommendedAtmosphereVol: 36,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'Etapa de paso gradual a 1 siesta tras el almuerzo. Mantén un cierre suave de 30 s para despertar sin sobresaltos.',
    guidelineNoteEn:
      'Gradual transition toward a single midday nap. Use a 30s ending fade-out so waking stays calm.',
  },
  {
    id: 'toddler_18_23m',
    minMonths: 18,
    maxMonths: 23,
    stageEs: 'Niño/a pequeño/a (18–23 meses)',
    stageEn: 'Toddler (18–23 months)',
    totalDailyHoursMin: 11,
    totalDailyHoursMax: 14,
    napsPerDayEs: '1 siesta al mediodía',
    napsPerDayEn: '1 midday nap / day',
    optimalNapMin: 90,
    napRangeMin: 60,
    napRangeMax: 120,
    wakeWindowEs: '4.5–5.5 h despierto',
    wakeWindowEn: '4.5–5.5 hr awake',
    safeVolumeMax: 45,
    recommendedFadeSec: 30,
    recommendedAmbient: 'brown',
    recommendedAtmosphere: 'forest',
    recommendedAtmosphereVol: 36,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'Siesta única principal después del almuerzo (75–90 min). Finalizar antes de las 15:30 h cuida el sueño nocturno.',
    guidelineNoteEn:
      'Single anchor midday nap (75–90 min). Wrapping up by mid-afternoon protects nighttime sleep pressure.',
  },
  {
    id: 'toddler_24_35m',
    minMonths: 24,
    maxMonths: 35,
    stageEs: '2 años (24–35 meses)',
    stageEn: '2-Year Toddler (24–35 months)',
    totalDailyHoursMin: 11,
    totalDailyHoursMax: 14,
    napsPerDayEs: '1 siesta temprana',
    napsPerDayEn: '1 early afternoon nap',
    optimalNapMin: 60,
    napRangeMin: 45,
    napRangeMax: 90,
    wakeWindowEs: '5–6 h despierto',
    wakeWindowEn: '5–6 hr awake',
    safeVolumeMax: 48,
    recommendedFadeSec: 15,
    recommendedAmbient: 'pink',
    recommendedAtmosphere: 'forest',
    recommendedAtmosphereVol: 36,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'Una siesta de 60 min (hasta 90 min si hubo mucha actividad) con transición gradual de 15–30 s al despertar.',
    guidelineNoteEn:
      'One 60 min nap (up to 90 min on active days) with a smooth 15–30s fade-out before waking.',
  },
  {
    id: 'preschool_36_59m',
    minMonths: 36,
    maxMonths: 59,
    stageEs: 'Preescolar (3–4 años)',
    stageEn: 'Preschooler (3–4 years)',
    totalDailyHoursMin: 10,
    totalDailyHoursMax: 13,
    napsPerDayEs: '0–1 siesta o calma',
    napsPerDayEn: '0–1 nap or quiet time',
    optimalNapMin: 45,
    napRangeMin: 30,
    napRangeMax: 60,
    wakeWindowEs: '6+ h despierto',
    wakeWindowEn: '6+ hr awake',
    safeVolumeMax: 50,
    recommendedFadeSec: 15,
    recommendedAmbient: 'rain',
    recommendedAtmosphere: 'forest',
    recommendedAtmosphereVol: 35,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'Muchos niños dejan la siesta entre los 3 y 4 años; 30–45 min de reposo tranquilo restauran energía sin retrasar la noche.',
    guidelineNoteEn:
      'Many children drop naps between ages 3 and 4; 30–45 min of calm rest restores energy without delaying bedtime.',
  },
  {
    id: 'child_60_plus',
    minMonths: 60,
    maxMonths: 72,
    stageEs: 'Escolar temprano (5+ años)',
    stageEn: 'Early School Age (5+ years)',
    totalDailyHoursMin: 9,
    totalDailyHoursMax: 12,
    napsPerDayEs: 'Reposo breve opcional',
    napsPerDayEn: 'Optional brief rest',
    optimalNapMin: 20,
    napRangeMin: 15,
    napRangeMax: 30,
    wakeWindowEs: 'Jornada diurna completa',
    wakeWindowEn: 'Full daytime wakefulness',
    safeVolumeMax: 52,
    recommendedFadeSec: 15,
    recommendedAmbient: 'pink',
    recommendedAtmosphere: 'forest',
    recommendedAtmosphereVol: 32,
    recommendedShield: 'balanced',
    guidelineNoteEs:
      'A partir de los 5 años solo se sugiere pausa breve de 20 min en días muy exigentes para no alterar el descanso nocturno.',
    guidelineNoteEn:
      'At 5+ years, keep daytime rests brief (20 min) only when needed so overnight sleep stays solid.',
  },
];

export interface PediatricNapPlan {
  ageMonths: number;
  settling: PediatricSettlingState;
  band: PediatricBandSpec;
  suggestedLatencyMin: number;
  suggestedSettings: Partial<NapSettings>;
  maskingSafetyEs: string;
  maskingSafetyEn: string;
}

export function clampChildAgeMonths(months: number): number {
  if (!Number.isFinite(months)) return 6;
  return Math.min(72, Math.max(0, Math.round(months)));
}

export function calculatePediatricNapPlan(
  rawMonths: number,
  settling: PediatricSettlingState = 'calm_ready',
): PediatricNapPlan {
  const ageMonths = clampChildAgeMonths(rawMonths);
  const band =
    PEDIATRIC_SLEEP_BANDS.find(
      (item) => ageMonths >= item.minMonths && ageMonths <= item.maxMonths,
    ) ?? PEDIATRIC_SLEEP_BANDS[PEDIATRIC_SLEEP_BANDS.length - 1];

  const latencyMap: Record<PediatricSettlingState, number> = {
    calm_ready: 0,
    fussy_rocking: 5,
    post_feeding: 10,
    long_wind_down: 20,
  };
  const suggestedLatencyMin = latencyMap[settling];

  const suggestedSettings: Partial<NapSettings> = {
    dur: band.optimalNapMin,
    latencyMin: suggestedLatencyMin,
    amb: band.recommendedAmbient,
    mus: ageMonths < 36 ? 'lull' : 'none',
    atmosphere: band.recommendedAtmosphere,
    atmosphereVol: band.recommendedAtmosphereVol,
    vol: band.safeVolumeMax,
    fadeSec: band.recommendedFadeSec,
    noiseShield: band.recommendedShield,
    breathingGuide: false,
    mood: 'calm_care',
  };

  const maskingSafetyEs = `Enmascaramiento suave (${band.safeVolumeMax}% máx.) + mezcla de atmósfera (${band.recommendedAtmosphereVol}%) y fade-out de ${band.recommendedFadeSec} s para evitar cortes bruscos o bucles en el oído.`;
  const maskingSafetyEn = `Gentle acoustic masking (${band.safeVolumeMax}% max) + atmosphere blend (${band.recommendedAtmosphereVol}%) and a ${band.recommendedFadeSec}s fade-out to avoid harsh stops or loops.`;

  return {
    ageMonths,
    settling,
    band,
    suggestedLatencyMin,
    suggestedSettings,
    maskingSafetyEs,
    maskingSafetyEn,
  };
}

export type FamilyBondLensId = 'mother_cradle' | 'father_watch' | 'sibling_family';
export type KaleidoscopeScopeId = 'first_naps' | 'full_reservoir' | 'shield_cradle';

export interface FamilyBondLensSpec {
  id: FamilyBondLensId;
  esLabel: string;
  enLabel: string;
  esDesc: string;
  enDesc: string;
}

export const FAMILY_BOND_LENSES: ReadonlyArray<FamilyBondLensSpec> = [
  {
    id: 'mother_cradle',
    esLabel: 'Madre · Ojos cerrados',
    enLabel: 'Mother · Closed-Eye Cradle',
    esDesc:
      'Sincronía serena madre-bebé: escucha interior con ojos cerrados mientras el entorno se despliega protegido.',
    enDesc:
      'Mother-baby acoustic sync: calm closed-eye listening as the surrounding world unfolds gently.',
  },
  {
    id: 'father_watch',
    esLabel: 'Padre · Resguardo',
    enLabel: 'Father · Steady Watch',
    esDesc:
      'Contenedor firme contra ruidos externos: prioriza escudo acústico grave y estabilidad de cuna o cama.',
    enDesc:
      'Steady perimeter shield: emphasizes warm low-frequency cushioning around the crib or bed.',
  },
  {
    id: 'sibling_family',
    esLabel: 'Hermanos · Mesa común',
    enLabel: 'Siblings · Shared Bench',
    esDesc:
      'Armonía compartida en familia: equilibra el descanso del bebé con calma suave para padres y hermanos.',
    enDesc:
      'Shared family care bench: balances infant crib rest with gentle calm for parents and siblings.',
  },
];

export interface NapKaleidoscopeSeed {
  petalCount: number;
  innerRingCount: number;
  pulseBpm: number;
  shieldThickness: number;
  warmthRatio: number;
  lightningShimmer: number;
  harmonyScore: number;
  palettePrimary: string;
  paletteSecondary: string;
  paletteAccent: string;
}

export interface NapReservoirSummary {
  totalMinutes: number;
  totalHours: number;
  todayMinutes: number;
  dailyGoalMin: number;
  goalProgressPercent: number;
  reservoirCapacityHours: number;
  reservoirFillPercent: number;
  totalSessions: number;
  analyzedSessionsCount: number;
  firstNapsCount: number;
  babyCribNapsCount: number;
  shieldedSessionsCount: number;
  shieldCoveragePercent: number;
  dominantAmbient: AmbientSoundId;
  dominantMusic: SleepMusicId;
  dominantAtmosphere: BackgroundAtmosphereId;
  dominantShield: NoiseShieldLevel;
  dominantAmbientEs: string;
  dominantAmbientEn: string;
  dominantMusicEs: string;
  dominantMusicEn: string;
  dominantAtmosphereEs: string;
  dominantAtmosphereEn: string;
  dominantShieldEs: string;
  dominantShieldEn: string;
  acousticCradleNoteEs: string;
  acousticCradleNoteEn: string;
  kaleidoscope: NapKaleidoscopeSeed;
}

function pickTopKey<T extends string>(counts: Map<T, number>, fallback: T): T {
  let winner = fallback;
  let best = -1;
  for (const [k, v] of counts.entries()) {
    if (v > best) {
      best = v;
      winner = k;
    }
  }
  return winner;
}

export function analyzeNapTimeReservoir(params: {
  history: NapRecord[];
  dailyGoalMin?: number;
  bondLens?: FamilyBondLensId;
  scope?: KaleidoscopeScopeId;
  currentSettings?: Partial<NapSettings>;
  nowMs?: number;
}): NapReservoirSummary {
  const {
    history,
    dailyGoalMin = DEFAULT_PROFILE.dailyGoalMin,
    bondLens = 'mother_cradle',
    scope = 'first_naps',
    currentSettings,
    nowMs = Date.now(),
  } = params;

  const safeGoalMin = Math.max(15, Math.round(dailyGoalMin || DEFAULT_PROFILE.dailyGoalMin));
  const totalMinutes = history.reduce((sum, rec) => sum + Math.max(0, rec.min || 0), 0);
  const totalHours = Number((totalMinutes / 60).toFixed(1));

  const startOfDay = new Date(nowMs);
  startOfDay.setHours(0, 0, 0, 0);
  const todayCutoff = startOfDay.getTime();
  const todayMinutes = history.reduce(
    (sum, rec) => (rec.s >= todayCutoff ? sum + Math.max(0, rec.min || 0) : sum),
    0,
  );
  const goalProgressPercent = Math.min(100, Math.round((todayMinutes / safeGoalMin) * 100));

  const capacityStepHours =
    totalHours < 4 ? 4 : totalHours < 10 ? 10 : totalHours < 24 ? 24 : Math.ceil(totalHours / 12) * 12;
  const reservoirFillPercent = Math.min(
    100,
    Math.max(history.length > 0 ? 6 : 0, Math.round((totalHours / capacityStepHours) * 100)),
  );

  // Ordered chronologically (oldest -> newest) so "first_naps" captures the baby's first recorded naps
  const chronological = history.slice().sort((a, b) => a.s - b.s);
  const firstNaps = chronological.slice(0, 5);
  const shieldedNaps = chronological.filter(
    (rec) => rec.noiseShield === 'balanced' || rec.noiseShield === 'heavy',
  );

  const scopedRecords =
    scope === 'first_naps'
      ? firstNaps
      : scope === 'shield_cradle' && shieldedNaps.length > 0
        ? shieldedNaps
        : chronological;

  const ambCounts = new Map<AmbientSoundId, number>();
  const musCounts = new Map<SleepMusicId, number>();
  const atmoCounts = new Map<BackgroundAtmosphereId, number>();
  const shieldCounts = new Map<NoiseShieldLevel, number>();

  let ratedSum = 0;
  let ratedCount = 0;
  let babyCribNapsCount = 0;
  let shieldedSessionsCount = 0;

  for (const rec of history) {
    if (
      rec.mood === 'calm_care' ||
      rec.mus === 'lull' ||
      (rec.moodTag && /bebe|baby|cuna|crib/i.test(rec.moodTag)) ||
      (rec.min > 0 && rec.min <= 50)
    ) {
      babyCribNapsCount += 1;
    }
    if (rec.noiseShield === 'balanced' || rec.noiseShield === 'heavy') {
      shieldedSessionsCount += 1;
    }
  }

  for (const rec of scopedRecords) {
    const amb = rec.amb ?? 'none';
    const mus = rec.mus ?? 'none';
    const atmo = rec.atmosphere ?? 'none';
    const sh = rec.noiseShield ?? 'balanced';
    ambCounts.set(amb, (ambCounts.get(amb) ?? 0) + 1);
    musCounts.set(mus, (musCounts.get(mus) ?? 0) + 1);
    atmoCounts.set(atmo, (atmoCounts.get(atmo) ?? 0) + 1);
    shieldCounts.set(sh, (shieldCounts.get(sh) ?? 0) + 1);
    if (rec.q > 0) {
      ratedSum += rec.q;
      ratedCount += 1;
    }
  }

  const fallbackAmb: AmbientSoundId = currentSettings?.amb ?? 'pink';
  const fallbackMus: SleepMusicId = currentSettings?.mus ?? 'lull';
  const fallbackAtmo: BackgroundAtmosphereId = currentSettings?.atmosphere ?? 'rain';
  const fallbackShield: NoiseShieldLevel = currentSettings?.noiseShield ?? 'balanced';

  const dominantAmbient =
    scopedRecords.length > 0 ? pickTopKey(ambCounts, fallbackAmb) : fallbackAmb;
  const dominantMusic =
    scopedRecords.length > 0 ? pickTopKey(musCounts, fallbackMus) : fallbackMus;
  const dominantAtmosphere =
    scopedRecords.length > 0 ? pickTopKey(atmoCounts, fallbackAtmo) : fallbackAtmo;
  const dominantShield =
    scopedRecords.length > 0 ? pickTopKey(shieldCounts, fallbackShield) : fallbackShield;

  const shieldCoveragePercent =
    history.length > 0
      ? Math.round((shieldedSessionsCount / history.length) * 100)
      : fallbackShield === 'off'
        ? 0
        : 100;

  const dominantShieldText = getShieldText(dominantShield);
  const dominantAmbientEs = getAmbientLabel(dominantAmbient, 'es');
  const dominantAmbientEn = getAmbientLabel(dominantAmbient, 'en');
  const dominantMusicEs = getMusicLabel(dominantMusic, 'es');
  const dominantMusicEn = getMusicLabel(dominantMusic, 'en');
  const dominantAtmosphereEs = getAtmosphereLabel(dominantAtmosphere, 'es');
  const dominantAtmosphereEn = getAtmosphereLabel(dominantAtmosphere, 'en');

  // Derive Kaleidoscope geometry from the recorded naps + active family bond lens
  const ambPetalOffset: Record<AmbientSoundId, number> = {
    none: 6,
    rain: 8,
    storm: 10,
    ocean: 10,
    pink: 8,
    brown: 6,
    white: 12,
    binaural: 12,
    alpha10: 10,
    delta174: 10,
    custom_amb: 10,
  };
  const musPetalBoost = dominantMusic === 'lull' ? 2 : 0;
  const bondPetalAdjust = bondLens === 'sibling_family' ? 2 : bondLens === 'mother_cradle' ? 0 : -2;
  const petalCount = Math.min(
    16,
    Math.max(6, ambPetalOffset[dominantAmbient] + musPetalBoost + bondPetalAdjust),
  );

  const innerRingCount = Math.min(5, Math.max(2, 2 + Math.floor(scopedRecords.length / 2)));
  const pulseBpm = bondLens === 'mother_cradle' ? 5.5 : bondLens === 'father_watch' ? 6.5 : 7.5;
  const shieldThickness =
    dominantShield === 'heavy' ? 0.95 : dominantShield === 'balanced' ? 0.65 : 0.35;

  const avgStars = ratedCount > 0 ? ratedSum / ratedCount : 4.2;
  const warmthRatio = Number(
    Math.min(1, Math.max(0.32, avgStars / 5 * 0.85 + (dominantMusic === 'lull' ? 0.12 : 0))).toFixed(2),
  );
  const lightningShimmer = Number(
    Math.min(
      0.92,
      Math.max(
        0.18,
        (dominantAtmosphere !== 'none' ? 0.45 : 0.2) +
          (dominantMusic !== 'none' ? 0.22 : 0.08) +
          Math.min(0.25, history.length * 0.04),
      ),
    ).toFixed(2),
  );
  const harmonyScore = Math.min(
    99,
    Math.max(
      52,
      Math.round(
        56 +
          warmthRatio * 24 +
          (shieldCoveragePercent / 100) * 14 +
          Math.min(6, history.length),
      ),
    ),
  );

  const palette =
    bondLens === 'mother_cradle'
      ? {
          palettePrimary: '#c9a45c',
          paletteSecondary: '#5c6b4e',
          paletteAccent: '#8e84a3',
        }
      : bondLens === 'father_watch'
        ? {
            palettePrimary: '#5c6b4e',
            paletteSecondary: '#c9a45c',
            paletteAccent: '#688296',
          }
        : {
            palettePrimary: '#7d8e6b',
            paletteSecondary: '#d1a85e',
            paletteAccent: '#9c7e6e',
          };

  const acousticCradleNoteEs =
    dominantShield === 'off'
      ? 'Activa el escudo equilibrado para que el contenedor suavice picos externos en un manto acústico amable.'
      : `Contenedor protegido (${dominantShieldText.es}): amortigua sobresaltos usando ${dominantAmbientEs} + ${dominantMusicEs}${dominantAtmosphere !== 'none' ? ` y atmósfera ${dominantAtmosphereEs}` : ''}.`;

  const acousticCradleNoteEn =
    dominantShield === 'off'
      ? 'Enable Balanced Shield so your reservoir cushions external noise spikes into a gentle acoustic bed.'
      : `Shielded reservoir (${dominantShieldText.en}): softens sudden room noises through ${dominantAmbientEn} + ${dominantMusicEn}${dominantAtmosphere !== 'none' ? ` & ${dominantAtmosphereEn}` : ''}.`;

  return {
    totalMinutes,
    totalHours,
    todayMinutes,
    dailyGoalMin: safeGoalMin,
    goalProgressPercent,
    reservoirCapacityHours: capacityStepHours,
    reservoirFillPercent,
    totalSessions: history.length,
    analyzedSessionsCount: scopedRecords.length,
    firstNapsCount: firstNaps.length,
    babyCribNapsCount,
    shieldedSessionsCount,
    shieldCoveragePercent,
    dominantAmbient,
    dominantMusic,
    dominantAtmosphere,
    dominantShield,
    dominantAmbientEs,
    dominantAmbientEn,
    dominantMusicEs,
    dominantMusicEn,
    dominantAtmosphereEs,
    dominantAtmosphereEn,
    dominantShieldEs: dominantShieldText.es,
    dominantShieldEn: dominantShieldText.en,
    acousticCradleNoteEs,
    acousticCradleNoteEn,
    kaleidoscope: {
      petalCount,
      innerRingCount,
      pulseBpm,
      shieldThickness,
      warmthRatio,
      lightningShimmer,
      harmonyScore,
      ...palette,
    },
  };
}

export type NapSessionWindowFilter = 5 | 10 | 20 | 'all';

export type NapDayCharacteristicFilter =
  | 'all'
  | 'weekdays'
  | 'weekends'
  | 'mon'
  | 'tue'
  | 'wed'
  | 'thu'
  | 'fri'
  | 'sat'
  | 'sun';

export type NapDayOfWeekKey = Exclude<NapDayCharacteristicFilter, 'all' | 'weekdays' | 'weekends'>;

export type NapBehaviorFilter =
  | 'all'
  | `mood:${NapMoodId}`
  | `amb:${AmbientSoundId}`
  | `shield:${NoiseShieldLevel}`
  | 'quality:high'
  | 'quality:needs_tune';

export interface NapDurationTrendFilter {
  sessionWindow?: NapSessionWindowFilter;
  dayFilter?: NapDayCharacteristicFilter;
  behaviorFilter?: NapBehaviorFilter;
}

export interface NapDurationTrendPoint {
  id: string;
  sessionIndex: number;
  timestampMs: number;
  shortLabelEs: string;
  shortLabelEn: string;
  fullDateLabelEs: string;
  fullDateLabelEn: string;
  dayKey: NapDayOfWeekKey;
  dayLabelEs: string;
  dayLabelEn: string;
  isWeekend: boolean;
  durationMin: number;
  rollingAvgMin: number;
  quality: number;
  ambient: AmbientSoundId;
  ambientLabelEs: string;
  ambientLabelEn: string;
  mood: NapMoodId;
  moodLabelEs: string;
  moodLabelEn: string;
  noiseShield: NoiseShieldLevel;
  shieldLabelEs: string;
  shieldLabelEn: string;
  location: string;
}

export interface NapBehaviorFilterOption {
  value: NapBehaviorFilter;
  labelEs: string;
  labelEn: string;
  group: 'all' | 'mood' | 'ambient' | 'shield' | 'quality';
  count: number;
}

export interface NapDayFilterOption {
  value: NapDayCharacteristicFilter;
  labelEs: string;
  labelEn: string;
  count: number;
}

export interface NapDurationTrendSummary {
  points: NapDurationTrendPoint[];
  totalHistoryCount: number;
  matchingFilteredCount: number;
  avgDurationMin: number;
  latestDurationMin: number | null;
  shortestDurationMin: number | null;
  longestDurationMin: number | null;
  trendDeltaMin: number;
  weekdayCount: number;
  weekendCount: number;
  weekdayAvgMin: number | null;
  weekendAvgMin: number | null;
  dayCharacteristicTitleEs: string;
  dayCharacteristicTitleEn: string;
  mentorNoteEs: string;
  mentorNoteEn: string;
  behaviorOptions: NapBehaviorFilterOption[];
  dayOptions: NapDayFilterOption[];
}

const DAY_META: ReadonlyArray<{
  dow: number;
  key: NapDayOfWeekKey;
  shortEs: string;
  shortEn: string;
  fullEs: string;
  fullEn: string;
}> = [
  { dow: 0, key: 'sun', shortEs: 'Dom', shortEn: 'Sun', fullEs: 'Domingos', fullEn: 'Sundays' },
  { dow: 1, key: 'mon', shortEs: 'Lun', shortEn: 'Mon', fullEs: 'Lunes', fullEn: 'Mondays' },
  { dow: 2, key: 'tue', shortEs: 'Mar', shortEn: 'Tue', fullEs: 'Martes', fullEn: 'Tuesdays' },
  { dow: 3, key: 'wed', shortEs: 'Mié', shortEn: 'Wed', fullEs: 'Miércoles', fullEn: 'Wednesdays' },
  { dow: 4, key: 'thu', shortEs: 'Jue', shortEn: 'Thu', fullEs: 'Jueves', fullEn: 'Thursdays' },
  { dow: 5, key: 'fri', shortEs: 'Vie', shortEn: 'Fri', fullEs: 'Viernes', fullEn: 'Fridays' },
  { dow: 6, key: 'sat', shortEs: 'Sáb', shortEn: 'Sat', fullEs: 'Sábados', fullEn: 'Saturdays' },
];

function getDayMeta(timestampMs: number) {
  const dow = new Date(timestampMs).getDay();
  return DAY_META.find((d) => d.dow === dow) ?? DAY_META[0];
}

function matchesDayCharacteristicFilter(
  timestampMs: number,
  dayFilter: NapDayCharacteristicFilter,
): boolean {
  if (dayFilter === 'all') return true;
  const meta = getDayMeta(timestampMs);
  const isWeekend = meta.key === 'sat' || meta.key === 'sun';
  if (dayFilter === 'weekdays') return !isWeekend;
  if (dayFilter === 'weekends') return isWeekend;
  return meta.key === dayFilter;
}

function matchesBehaviorFilter(record: NapRecord, behaviorFilter: NapBehaviorFilter): boolean {
  if (behaviorFilter === 'all') return true;
  if (behaviorFilter === 'quality:high') return record.q >= 4;
  if (behaviorFilter === 'quality:needs_tune') return record.q > 0 && record.q <= 2;
  if (behaviorFilter.startsWith('mood:')) {
    const target = behaviorFilter.slice(5) as NapMoodId;
    return (record.mood ?? 'none') === target;
  }
  if (behaviorFilter.startsWith('amb:')) {
    const target = behaviorFilter.slice(4) as AmbientSoundId;
    return (record.amb ?? 'none') === target;
  }
  if (behaviorFilter.startsWith('shield:')) {
    const target = behaviorFilter.slice(7) as NoiseShieldLevel;
    return (record.noiseShield ?? 'balanced') === target;
  }
  return true;
}

export function buildNapDurationTrend(
  history: NapRecord[],
  filter: NapDurationTrendFilter = {},
): NapDurationTrendSummary {
  const sessionWindow: NapSessionWindowFilter = filter.sessionWindow ?? 10;
  const dayFilter: NapDayCharacteristicFilter = filter.dayFilter ?? 'all';
  const behaviorFilter: NapBehaviorFilter = filter.behaviorFilter ?? 'all';

  const chronological = [...history]
    .filter((rec) => Number.isFinite(rec.s) && rec.s > 0 && Number.isFinite(rec.min) && rec.min > 0)
    .sort((a, b) => a.s - b.s);

  const dayCounts = new Map<NapDayCharacteristicFilter, number>();
  const bumpDay = (key: NapDayCharacteristicFilter) => {
    dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
  };

  for (const rec of chronological) {
    const meta = getDayMeta(rec.s);
    const isWeekend = meta.key === 'sat' || meta.key === 'sun';
    bumpDay('all');
    bumpDay(isWeekend ? 'weekends' : 'weekdays');
    bumpDay(meta.key);
  }

  const dayOptions: NapDayFilterOption[] = [
    { value: 'all', labelEs: 'Todos los días', labelEn: 'All days', count: dayCounts.get('all') ?? 0 },
    { value: 'weekdays', labelEs: 'Días laborales (L–V)', labelEn: 'Weekdays (Mon–Fri)', count: dayCounts.get('weekdays') ?? 0 },
    { value: 'weekends', labelEs: 'Fines de semana (S–D)', labelEn: 'Weekends (Sat–Sun)', count: dayCounts.get('weekends') ?? 0 },
    { value: 'mon', labelEs: 'Lunes', labelEn: 'Monday', count: dayCounts.get('mon') ?? 0 },
    { value: 'tue', labelEs: 'Martes', labelEn: 'Tuesday', count: dayCounts.get('tue') ?? 0 },
    { value: 'wed', labelEs: 'Miércoles', labelEn: 'Wednesday', count: dayCounts.get('wed') ?? 0 },
    { value: 'thu', labelEs: 'Jueves', labelEn: 'Thursday', count: dayCounts.get('thu') ?? 0 },
    { value: 'fri', labelEs: 'Viernes', labelEn: 'Friday', count: dayCounts.get('fri') ?? 0 },
    { value: 'sat', labelEs: 'Sábado', labelEn: 'Saturday', count: dayCounts.get('sat') ?? 0 },
    { value: 'sun', labelEs: 'Domingo', labelEn: 'Sunday', count: dayCounts.get('sun') ?? 0 },
  ];

  // Build available behavior options grounded in history + core categories
  const countMatchingBehavior = (bf: NapBehaviorFilter) =>
    chronological.filter((r) => matchesBehaviorFilter(r, bf)).length;

  const behaviorOptions: NapBehaviorFilterOption[] = [
    {
      value: 'all',
      labelEs: 'Todos los comportamientos',
      labelEn: 'All behaviors',
      group: 'all',
      count: chronological.length,
    },
  ];

  for (const moodOpt of NAP_MOOD_OPTIONS) {
    if (moodOpt.value === 'none') continue;
    const val: NapBehaviorFilter = `mood:${moodOpt.value}`;
    const c = countMatchingBehavior(val);
    if (c > 0 || behaviorFilter === val) {
      behaviorOptions.push({
        value: val,
        labelEs: `Estado: ${moodOpt.es}`,
        labelEn: `Mood: ${moodOpt.en}`,
        group: 'mood',
        count: c,
      });
    }
  }

  for (const ambOpt of AMBIENT_OPTIONS) {
    if (ambOpt.value === 'none') continue;
    const val: NapBehaviorFilter = `amb:${ambOpt.value}`;
    const c = countMatchingBehavior(val);
    if (c > 0 || behaviorFilter === val) {
      behaviorOptions.push({
        value: val,
        labelEs: `Sonido: ${ambOpt.es}`,
        labelEn: `Sound: ${ambOpt.en}`,
        group: 'ambient',
        count: c,
      });
    }
  }

  const shieldChoices: Array<{ value: NoiseShieldLevel; es: string; en: string }> = [
    { value: 'heavy', es: 'Escudo: Intenso', en: 'Shield: Heavy' },
    { value: 'balanced', es: 'Escudo: Equilibrado', en: 'Shield: Balanced' },
    { value: 'off', es: 'Escudo: Desactivado', en: 'Shield: Off' },
  ];
  for (const sh of shieldChoices) {
    const val: NapBehaviorFilter = `shield:${sh.value}`;
    const c = countMatchingBehavior(val);
    if (c > 0 || behaviorFilter === val) {
      behaviorOptions.push({
        value: val,
        labelEs: sh.es,
        labelEn: sh.en,
        group: 'shield',
        count: c,
      });
    }
  }

  const highQCount = countMatchingBehavior('quality:high');
  if (highQCount > 0 || behaviorFilter === 'quality:high') {
    behaviorOptions.push({
      value: 'quality:high',
      labelEs: 'Calidad alta (4–5★)',
      labelEn: 'High quality (4–5★)',
      group: 'quality',
      count: highQCount,
    });
  }
  const lowQCount = countMatchingBehavior('quality:needs_tune');
  if (lowQCount > 0 || behaviorFilter === 'quality:needs_tune') {
    behaviorOptions.push({
      value: 'quality:needs_tune',
      labelEs: 'Sesiones ajustables (1–2★)',
      labelEn: 'Needs tune (1–2★)',
      group: 'quality',
      count: lowQCount,
    });
  }

  const filtered = chronological.filter(
    (rec) =>
      matchesDayCharacteristicFilter(rec.s, dayFilter) &&
      matchesBehaviorFilter(rec, behaviorFilter),
  );

  const sliced =
    sessionWindow === 'all' ? filtered : filtered.slice(-Math.max(1, sessionWindow));

  // Detect duplicate calendar days so same-day sessions keep distinct X-axis labels
  const dayKeyOccurrences = new Map<string, number>();
  for (const rec of sliced) {
    const d = new Date(rec.s);
    const calKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    dayKeyOccurrences.set(calKey, (dayKeyOccurrences.get(calKey) ?? 0) + 1);
  }

  const points: NapDurationTrendPoint[] = sliced.map((rec, idx) => {
    const d = new Date(rec.s);
    const meta = getDayMeta(rec.s);
    const isWeekend = meta.key === 'sat' || meta.key === 'sun';
    const dayNum = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const calKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const hasSameDaySiblings = (dayKeyOccurrences.get(calKey) ?? 0) > 1;

    const shortLabelEs = hasSameDaySiblings
      ? `${meta.shortEs} ${dayNum} ${hh}:${mm}`
      : `${meta.shortEs} ${dayNum}`;
    const shortLabelEn = hasSameDaySiblings
      ? `${meta.shortEn} ${dayNum} ${hh}:${mm}`
      : `${meta.shortEn} ${dayNum}`;

    const fullDateLabelEs = `${meta.shortEs} ${d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
    })} · ${hh}:${mm}`;
    const fullDateLabelEn = `${meta.shortEn} ${d.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
    })} · ${hh}:${mm}`;

    const windowSlice = sliced.slice(Math.max(0, idx - 2), idx + 1);
    const rollingAvgMin = Math.round(
      windowSlice.reduce((sum, item) => sum + item.min, 0) / windowSlice.length,
    );

    const amb = rec.amb ?? 'none';
    const mood = rec.mood ?? 'none';
    const shield = rec.noiseShield ?? 'balanced';
    const shieldText = getShieldText(shield);

    return {
      id: `${rec.s}-${idx}`,
      sessionIndex: idx + 1,
      timestampMs: rec.s,
      shortLabelEs,
      shortLabelEn,
      fullDateLabelEs,
      fullDateLabelEn,
      dayKey: meta.key,
      dayLabelEs: meta.shortEs,
      dayLabelEn: meta.shortEn,
      isWeekend,
      durationMin: Math.round(rec.min),
      rollingAvgMin,
      quality: rec.q,
      ambient: amb,
      ambientLabelEs: getAmbientLabel(amb, 'es'),
      ambientLabelEn: getAmbientLabel(amb, 'en'),
      mood,
      moodLabelEs: getNapMoodLabel(mood, 'es'),
      moodLabelEn: getNapMoodLabel(mood, 'en'),
      noiseShield: shield,
      shieldLabelEs: shieldText.es,
      shieldLabelEn: shieldText.en,
      location: rec.loc || '—',
    };
  });

  if (points.length === 0) {
    const emptyTitleEs =
      chronological.length === 0
        ? 'Sin historial de sesiones todavía'
        : 'Sin coincidencias para esta combinación de día y comportamiento';
    const emptyTitleEn =
      chronological.length === 0
        ? 'No recorded sessions yet'
        : 'No matching naps for this day & behavior selection';
    const emptyMentorEs =
      chronological.length === 0
        ? 'Registra tu primera siesta para comparar la duración entre días laborales, fines de semana y tu comportamiento sonoro.'
        : 'Prueba ampliar los días seleccionados o cambiar el filtro de comportamiento para ver cómo varía la duración en esos días.';
    const emptyMentorEn =
      chronological.length === 0
        ? 'Complete your first nap to compare duration patterns across weekdays, weekends, and sound behaviors.'
        : 'Widen the selected days or adjust the behavior filter to inspect how nap durations respond on those days.';

    return {
      points: [],
      totalHistoryCount: chronological.length,
      matchingFilteredCount: 0,
      avgDurationMin: 0,
      latestDurationMin: null,
      shortestDurationMin: null,
      longestDurationMin: null,
      trendDeltaMin: 0,
      weekdayCount: 0,
      weekendCount: 0,
      weekdayAvgMin: null,
      weekendAvgMin: null,
      dayCharacteristicTitleEs: emptyTitleEs,
      dayCharacteristicTitleEn: emptyTitleEn,
      mentorNoteEs: emptyMentorEs,
      mentorNoteEn: emptyMentorEn,
      behaviorOptions,
      dayOptions,
    };
  }

  const totalMin = points.reduce((sum, p) => sum + p.durationMin, 0);
  const avgDurationMin = Math.round(totalMin / points.length);
  const latestDurationMin = points[points.length - 1].durationMin;
  const shortestDurationMin = Math.min(...points.map((p) => p.durationMin));
  const longestDurationMin = Math.max(...points.map((p) => p.durationMin));

  // Compare average of second half vs first half when >= 2 points
  let trendDeltaMin = 0;
  if (points.length >= 2) {
    const mid = Math.floor(points.length / 2);
    const firstHalf = points.slice(0, mid);
    const secondHalf = points.slice(mid);
    const firstAvg = firstHalf.reduce((s, p) => s + p.durationMin, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((s, p) => s + p.durationMin, 0) / secondHalf.length;
    trendDeltaMin = Math.round(secondAvg - firstAvg);
  }

  const weekdayPts = points.filter((p) => !p.isWeekend);
  const weekendPts = points.filter((p) => p.isWeekend);
  const weekdayAvgMin =
    weekdayPts.length > 0
      ? Math.round(weekdayPts.reduce((s, p) => s + p.durationMin, 0) / weekdayPts.length)
      : null;
  const weekendAvgMin =
    weekendPts.length > 0
      ? Math.round(weekendPts.reduce((s, p) => s + p.durationMin, 0) / weekendPts.length)
      : null;

  const selectedDayOpt = dayOptions.find((d) => d.value === dayFilter) ?? dayOptions[0];
  const selectedBehaviorOpt =
    behaviorOptions.find((b) => b.value === behaviorFilter) ?? behaviorOptions[0];

  const dayCharacteristicTitleEs = `${selectedDayOpt.labelEs} · ${selectedBehaviorOpt.labelEs}`;
  const dayCharacteristicTitleEn = `${selectedDayOpt.labelEn} · ${selectedBehaviorOpt.labelEn}`;

  let mentorNoteEs = '';
  let mentorNoteEn = '';

  if (dayFilter === 'weekdays') {
    mentorNoteEs = `En días laborales promedias ${avgDurationMin} min por siesta (${points.length} sesiones). Estos días suelen pedir pausas más compactas y predecibles para no restar presión de sueño nocturno.`;
    mentorNoteEn = `On weekdays you average ${avgDurationMin} min per nap (${points.length} sessions). Workday schedules typically reward crisp, consistent rests that protect nighttime sleep drive.`;
  } else if (dayFilter === 'weekends') {
    mentorNoteEs = `En fines de semana promedias ${avgDurationMin} min (${points.length} sesiones). Al bajar la prisa diaria, el cuerpo tolera bloques más largos de recuperación profunda.`;
    mentorNoteEn = `On weekends you average ${avgDurationMin} min (${points.length} sessions). With lower daytime urgency, your rhythm leaves room for fuller restorative recovery cycles.`;
  } else if (dayFilter !== 'all') {
    const exactMeta = DAY_META.find((d) => d.key === dayFilter);
    const dayEs = exactMeta?.fullEs ?? selectedDayOpt.labelEs;
    const dayEn = exactMeta?.fullEn ?? selectedDayOpt.labelEn;
    mentorNoteEs = `Los ${dayEs.toLowerCase()} muestran un promedio de ${avgDurationMin} min (rango ${shortestDurationMin}–${longestDurationMin} min). Observar un día fijo revela si tu carga de la jornada exige recarga breve o descanso extendido.`;
    mentorNoteEn = `${dayEn} average ${avgDurationMin} min (range ${shortestDurationMin}–${longestDurationMin} min). Isolating a single day shows whether that day's routine calls for a brief reset or deeper recovery.`;
  } else if (weekdayAvgMin !== null && weekendAvgMin !== null) {
    const diff = weekendAvgMin - weekdayAvgMin;
    if (Math.abs(diff) >= 6) {
      mentorNoteEs = `Contraste entre días: en fines de semana descansas ${weekendAvgMin} min frente a ${weekdayAvgMin} min en días laborales (${diff > 0 ? `+${diff}` : diff} min). Ajusta el comportamiento acústico según la exigencia del día.`;
      mentorNoteEn = `Day-characteristic contrast: weekends average ${weekendAvgMin} min vs ${weekdayAvgMin} min on weekdays (${diff > 0 ? `+${diff}` : diff} min). Tailor your sound behavior to match each day's demand.`;
    } else {
      mentorNoteEs = `Ritmo muy estable entre días laborales (${weekdayAvgMin} min) y fines de semana (${weekendAvgMin} min). Mantener una ventana similar consolida tu reloj circadiano.`;
      mentorNoteEn = `Steady rhythm across weekdays (${weekdayAvgMin} min) and weekends (${weekendAvgMin} min). Holding a consistent duration across day types anchors your circadian timing.`;
    }
  } else {
    const dirEs =
      trendDeltaMin > 2
        ? `en ascenso (+${trendDeltaMin} min)`
        : trendDeltaMin < -2
          ? `más breves (${trendDeltaMin} min)`
          : 'estables';
    const dirEn =
      trendDeltaMin > 2
        ? `trending longer (+${trendDeltaMin} min)`
        : trendDeltaMin < -2
          ? `trending shorter (${trendDeltaMin} min)`
          : 'holding steady';
    mentorNoteEs = `Tus últimas ${points.length} sesiones muestran duraciones ${dirEs}, con promedio de ${avgDurationMin} min bajo este comportamiento.`;
    mentorNoteEn = `Your recent ${points.length} sessions are ${dirEn}, averaging ${avgDurationMin} min under this behavior profile.`;
  }

  return {
    points,
    totalHistoryCount: chronological.length,
    matchingFilteredCount: filtered.length,
    avgDurationMin,
    latestDurationMin,
    shortestDurationMin,
    longestDurationMin,
    trendDeltaMin,
    weekdayCount: weekdayPts.length,
    weekendCount: weekendPts.length,
    weekdayAvgMin,
    weekendAvgMin,
    dayCharacteristicTitleEs,
    dayCharacteristicTitleEn,
    mentorNoteEs,
    mentorNoteEn,
    behaviorOptions,
    dayOptions,
  };
}

