import type {
  DeviceConfig,
  GeneralConfig,
  MonitorDevice,
  NapRecord,
  NapSettings,
  NapTelemetry,
  ProfileConfig,
  SmartNapAnalysis,
  SoundEnhancerConfig,
} from './napLogic';

export interface FullNapBackupSummary {
  totalNaps: number;
  ratedNaps: number;
  totalMinutes: number;
  averageMinutes: number;
  averageRating: number;
  hasSmartAnalysis: boolean;
  monitorDeviceCount: number;
  ambientSound: string;
  autoDndEnabled: boolean;
}

export interface FullNapBackupPayload {
  schemaVersion: 'google-nap-backup/v1';
  exportedAt: string;
  summary: FullNapBackupSummary;
  history: NapRecord[];
  telemetry: NapTelemetry;
  settings: NapSettings;
  enhancer: SoundEnhancerConfig;
  general: GeneralConfig;
  profile: ProfileConfig;
  device: DeviceConfig;
  monitorDevices: MonitorDevice[];
  smartAnalysis: SmartNapAnalysis | null;
}

export interface BuildFullBackupInput {
  history: NapRecord[];
  telemetry: NapTelemetry;
  settings: NapSettings;
  enhancer: SoundEnhancerConfig;
  general: GeneralConfig;
  profile: ProfileConfig;
  device: DeviceConfig;
  monitorDevices: MonitorDevice[];
  smartAnalysis?: SmartNapAnalysis | null;
  exportedAtMs?: number;
}

export function buildFullBackupPayload(input: BuildFullBackupInput): FullNapBackupPayload {
  const safeHistory = Array.isArray(input.history) ? input.history : [];
  const totalNaps = safeHistory.length;
  const totalMinutes = safeHistory.reduce(
    (sum, item) => sum + (Number.isFinite(item.min) ? item.min : 0),
    0,
  );
  const rated = safeHistory.filter((item) => typeof item.q === 'number' && item.q > 0);
  const ratedSum = rated.reduce((sum, item) => sum + item.q, 0);

  const exportedAt = new Date(input.exportedAtMs ?? Date.now()).toISOString();

  return {
    schemaVersion: 'google-nap-backup/v1',
    exportedAt,
    summary: {
      totalNaps,
      ratedNaps: rated.length,
      totalMinutes: Math.round(totalMinutes),
      averageMinutes: totalNaps > 0 ? Number((totalMinutes / totalNaps).toFixed(1)) : 0,
      averageRating: rated.length > 0 ? Number((ratedSum / rated.length).toFixed(2)) : 0,
      hasSmartAnalysis: Boolean(input.smartAnalysis),
      monitorDeviceCount: Array.isArray(input.monitorDevices) ? input.monitorDevices.length : 0,
      ambientSound: input.settings.amb,
      autoDndEnabled: Boolean(input.settings.autoDnd),
    },
    history: safeHistory,
    telemetry: input.telemetry,
    settings: input.settings,
    enhancer: input.enhancer,
    general: input.general,
    profile: input.profile,
    device: input.device,
    monitorDevices: Array.isArray(input.monitorDevices) ? input.monitorDevices : [],
    smartAnalysis: input.smartAnalysis ?? null,
  };
}

export function getFullBackupFilename(dateMs: number = Date.now()): string {
  const date = new Date(dateMs);
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `google-nap-history-telemetry-${yyyy}-${mm}-${dd}.json`;
}

export function downloadJsonFile(payload: unknown, filename: string): boolean {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return false;
  }
  const serialized = JSON.stringify(payload, null, 2);
  const blob = new Blob([serialized], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
