import {
  Activity,
  AudioWaveform,
  Battery,
  BatteryCharging,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Eye,
  FileSpreadsheet,
  Globe,
  History,
  Image,
  LogOut,
  Radio,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  SunMoon,
  Trash2,
  User,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SOUND_ENHANCER,
  DSP_ENGINE_SPECS,
  getAmbientLabel,
  type AccessLogEntry,
  type AppLanguage,
  type AppMode,
  type BatteryAlertConfig,
  type BatterySnapshot,
  type BioAccessSession,
  type Chronotype,
  type DeviceConfig,
  type GeneralConfig,
  type GlowLevel,
  type GoogleProposalConfig,
  type MonitorDevice,
  type NapSettings,
  type NapTelemetry,
  type ProfileConfig,
  type SoundEnhancerConfig,
  type ThemePreference,
} from '../utils/napLogic';
import { GoogleProposalPanel } from './GoogleProposalPanel';
import { MonitorSyncPanel } from './MonitorSyncPanel';
import { PWAInstallButton } from './PWAInstallButton';
import { SignalChainDoc } from './SignalChainDoc';

export type DashboardTab =
  | 'profile'
  | 'device'
  | 'monitors'
  | 'mode'
  | 'theme'
  | 'battery'
  | 'telemetry'
  | 'signal_doc'
  | 'access'
  | 'proposal'
  | 'general';

interface TopDashboardDrawerProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  resolvedTheme: 'light' | 'dark';
  isOnline: boolean;
  profile: ProfileConfig;
  device: DeviceConfig;
  batteryConfig: BatteryAlertConfig;
  batteryState: BatterySnapshot;
  lowBatteryActive: boolean;
  general: GeneralConfig;
  telemetry: NapTelemetry;
  bioSession: BioAccessSession | null;
  accessLog: AccessLogEntry[];
  proposalConfig: GoogleProposalConfig;
  monitorDevices: MonitorDevice[];
  settings?: NapSettings;
  enhancer?: SoundEnhancerConfig;
  sha256Digest: string;
  onUpdateProfile: (partial: Partial<ProfileConfig>) => void;
  onUpdateDevice: (partial: Partial<DeviceConfig>) => void;
  onAddMonitorDevice: (dev: MonitorDevice) => void;
  onUpdateMonitorDevice: (id: string, partial: Partial<MonitorDevice>) => void;
  onRemoveMonitorDevice: (id: string) => void;
  onReplaceMonitorDevices: (devices: MonitorDevice[]) => void;
  onUpdateBattery: (partial: Partial<BatteryAlertConfig>) => void;
  onUpdateGeneral: (partial: Partial<GeneralConfig>) => void;
  onUpdateProposal: (partial: Partial<GoogleProposalConfig>) => void;
  onDeleteAccessLogEntry: (id: string) => void;
  onClearAccessLog: () => void;
  onShowCover: () => void;
  introOpen?: boolean;
  onToggleIntro?: () => void;
  onLogout: () => void;
  onDownloadStandaloneHtml: () => void;
  onExportFullBackup?: () => number;
  historyCount?: number;
  onResetAllPreferences: () => void;
}

const SEL =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

export function TopDashboardDrawer({
  isOpen,
  onToggleOpen,
  resolvedTheme,
  isOnline,
  profile,
  device,
  batteryConfig,
  batteryState,
  lowBatteryActive,
  general,
  telemetry,
  bioSession,
  accessLog,
  proposalConfig,
  monitorDevices,
  settings = DEFAULT_SETTINGS,
  enhancer = DEFAULT_SOUND_ENHANCER,
  sha256Digest,
  onUpdateProfile,
  onUpdateDevice,
  onAddMonitorDevice,
  onUpdateMonitorDevice,
  onRemoveMonitorDevice,
  onReplaceMonitorDevices,
  onUpdateBattery,
  onUpdateGeneral,
  onUpdateProposal,
  onDeleteAccessLogEntry,
  onClearAccessLog,
  onShowCover,
  introOpen = false,
  onToggleIntro,
  onLogout,
  onDownloadStandaloneHtml,
  onExportFullBackup,
  historyCount = 0,
  onResetAllPreferences,
}: TopDashboardDrawerProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('profile');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClearLog, setConfirmClearLog] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const lang = general.language;
  const en = lang === 'en';

  const modeLabel =
    general.mode === 'av'
      ? 'AV'
      : general.mode === 'visual'
        ? 'Visual'
        : 'Audio';

  const tabs: ReadonlyArray<{ id: DashboardTab; label: string; Icon: typeof User }> = [
    { id: 'profile', label: en ? 'Profile' : 'Perfil', Icon: User },
    { id: 'device', label: en ? 'Device' : 'Dispositivo', Icon: Smartphone },
    { id: 'monitors', label: en ? 'Monitors' : 'Monitores', Icon: Radio },
    { id: 'mode', label: en ? 'Mode' : 'Modo', Icon: SlidersHorizontal },
    { id: 'theme', label: en ? 'Day & Night' : 'Día y noche', Icon: SunMoon },
    { id: 'battery', label: en ? 'Battery' : 'Batería', Icon: Battery },
    { id: 'telemetry', label: en ? 'Telemetry & DSP' : 'Telemetría y DSP', Icon: Activity },
    { id: 'signal_doc', label: en ? 'Signal Chain D3' : 'Cadena D3 & PDF', Icon: AudioWaveform },
    { id: 'access', label: en ? 'Access Log' : 'Accesos', Icon: History },
    { id: 'proposal', label: en ? 'Google Proposal' : 'Propuesta Google', Icon: Briefcase },
    { id: 'general', label: en ? 'General' : 'General', Icon: Settings },
  ];

  const handleExportAccessLog = (format: 'json' | 'csv') => {
    const content =
      format === 'json'
        ? JSON.stringify(accessLog, null, 2)
        : [
            'id,action,timestamp_iso,email,name,device',
            ...accessLog.map((e) => {
              const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
              return [
                esc(e.id),
                e.action,
                new Date(e.timestamp).toISOString(),
                esc(e.email),
                esc(e.name),
                esc(e.deviceSummary),
              ].join(',');
            }),
          ].join('\n');

    const blob = new Blob([content], {
      type: format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `google-nap-access-log.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const todaySleptMinutes = telemetry.todayMinutes;
  const goalProgress = telemetry.goalProgressPercent;

  return (
    <div className="mb-4">
      {/* Compact Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-3.5 py-2 shadow-sm backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-ui truncate text-xs font-medium text-[var(--nap-ink)]">
            {profile.name.trim()
              ? en
                ? `Hi, ${profile.name.trim()}`
                : `Hola, ${profile.name.trim()}`
              : 'Google Nap'}
          </span>
          <span className="font-ui hidden text-xs text-[var(--nap-mute)] sm:inline">
            {modeLabel} · {resolvedTheme === 'dark' ? (en ? 'Night' : 'Noche') : en ? 'Day' : 'Día'}
            {batteryState.supported && batteryState.levelPercent !== null
              ? ` · ${batteryState.charging ? '⚡ ' : ''}${batteryState.levelPercent}%`
              : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <PWAInstallButton lang={lang} compact />

          <button
            type="button"
            onClick={onShowCover}
            aria-label={en ? 'View landing cover' : 'Ver portada'}
            className="font-ui inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs font-medium text-[var(--nap-ink)] whitespace-nowrap transition hover:border-[var(--nap-acc)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
          >
            <Image className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
            <span className="hidden sm:inline">{en ? 'Cover' : 'Portada'}</span>
          </button>

          {onToggleIntro && (
            <button
              type="button"
              data-testid="topbar-intro-toggle"
              aria-expanded={introOpen}
              onClick={onToggleIntro}
              aria-label={en ? 'Toggle interactive app guide' : 'Mostrar u ocultar guía interactiva'}
              className={`font-ui inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-2.5 text-xs font-medium whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                introOpen ? SEL : UNSEL
              }`}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{en ? 'Guide' : 'Guía'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onUpdateGeneral({ language: en ? 'es' : ('en' as AppLanguage) })}
            aria-label={en ? 'Cambiar idioma a Español' : 'Switch language to English'}
            className="font-ui inline-flex min-h-[40px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--nap-mute)]" aria-hidden="true" />
            <span>{lang.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateGeneral({
                theme: resolvedTheme === 'dark' ? 'light' : 'dark',
              })
            }
            aria-label={
              resolvedTheme === 'dark'
                ? en
                  ? 'Switch to day mode'
                  : 'Cambiar a visual de día'
                : en
                  ? 'Switch to night mode'
                  : 'Cambiar a visual de noche'
            }
            className="font-ui inline-flex min-h-[40px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
          >
            <SunMoon className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
            <span className="hidden sm:inline">
              {resolvedTheme === 'dark' ? (en ? 'Day' : 'Día') : en ? 'Night' : 'Noche'}
            </span>
          </button>

          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls="top-management-dashboard"
            onClick={onToggleOpen}
            className={`font-ui inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
              isOpen ? SEL : UNSEL
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{en ? 'Dashboard' : 'Panel'}</span>
            {isOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {bioSession && (
            <button
              type="button"
              onClick={onLogout}
              aria-label={en ? 'Sign out BioAccess' : 'Cerrar sesión BioAccess'}
              className="font-ui inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs text-[var(--nap-mute)] transition hover:border-[#b6564c] hover:text-[var(--nap-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">{en ? 'Exit' : 'Salir'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Offline Mode Indicator Banner */}
      {!isOnline && (
        <div
          role="status"
          className="font-ui mt-2 flex items-center gap-2 rounded-2xl border border-[var(--nap-acc)]/50 bg-[var(--nap-acc)]/15 px-4 py-2 text-xs text-[var(--nap-ink)]"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-[var(--nap-acc2)]" aria-hidden="true" />
          <span>
            {en
              ? 'Offline Mode — Procedural Web Audio & local telemetry (gnap) remain active.'
              : 'Modo sin conexión — Audio procedural Web Audio y telemetría local (gnap) operativos.'}
          </span>
        </div>
      )}

      {/* Low Battery Notification Banner */}
      {lowBatteryActive && (
        <div
          role="status"
          className="font-ui mt-2 flex items-center justify-between gap-2 rounded-2xl border border-[#c9a45c]/60 bg-[#c9a45c]/15 px-4 py-2.5 text-xs text-[var(--nap-ink)]"
        >
          <span>
            🔋{' '}
            {en
              ? `Low battery (${batteryState.levelPercent}%). Connect a charger so your wake alarm stays reliable.`
              : `Batería baja (${batteryState.levelPercent}%). Conecta el cargador para asegurar la alarma al despertar.`}
          </span>
        </div>
      )}

      {/* Collapsible Top Management Dashboard */}
      {isOpen && (
        <section
          id="top-management-dashboard"
          aria-label={en ? 'Management Dashboard' : 'Dashboard de gestión'}
          className="mt-2.5 rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-4 sm:p-5 shadow-md backdrop-blur-md"
        >
          {/* Panel Tabs */}
          <div
            role="tablist"
            aria-label={en ? 'Dashboard sections' : 'Secciones del dashboard'}
            className="flex flex-wrap gap-1.5 border-b border-[var(--nap-line)] pb-3"
          >
            {tabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`font-ui inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                    active ? SEL : UNSEL
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* 1. Gestión de perfil */}
          {activeTab === 'profile' && (
            <div role="tabpanel" className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]"
                >
                  {en ? 'Profile Name' : 'Nombre de perfil'}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  maxLength={48}
                  value={profile.name}
                  onChange={(e) => onUpdateProfile({ name: e.target.value })}
                  placeholder={en ? 'Your name...' : 'Tu nombre...'}
                  className="font-ui mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3.5 text-sm text-[var(--nap-ink)] placeholder:text-[var(--nap-mute)] focus:border-[var(--nap-acc)] focus:outline-none"
                />
              </div>

              <div>
                <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                  {en ? 'Daily Rest Goal' : 'Meta diaria de descanso'}
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[20, 30, 45, 60, 90].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      aria-pressed={profile.dailyGoalMin === mins}
                      onClick={() => onUpdateProfile({ dailyGoalMin: mins })}
                      className={`font-ui min-h-[40px] rounded-full border px-3 text-xs transition ${
                        profile.dailyGoalMin === mins ? SEL : UNSEL
                      }`}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                  {en ? 'Rest Chronotype' : 'Cronotipo de descanso'}
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'early', es: 'Matutino', en: 'Morning' },
                      { id: 'balanced', es: 'Equilibrado', en: 'Balanced' },
                      { id: 'night', es: 'Nocturno', en: 'Night Owl' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={profile.chronotype === item.id}
                      onClick={() => onUpdateProfile({ chronotype: item.id as Chronotype })}
                      className={`font-ui min-h-[40px] rounded-full border px-3.5 text-xs transition ${
                        profile.chronotype === item.id ? SEL : UNSEL
                      }`}
                    >
                      {en ? item.en : item.es}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--nap-line)] p-3.5">
                <div className="font-ui flex items-center justify-between text-xs text-[var(--nap-mute)]">
                  <span>{en ? "Today's rest progress" : 'Progreso de descanso hoy'}</span>
                  <span className="tabular-nums font-medium text-[var(--nap-ink)]">
                    {todaySleptMinutes} / {profile.dailyGoalMin} min ({goalProgress}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--nap-line)]">
                  <div
                    className="h-full rounded-full bg-[var(--nap-acc)] transition-all duration-300"
                    style={{ width: `${goalProgress}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. Configuración de dispositivo */}
          {activeTab === 'device' && (
            <div role="tabpanel" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                aria-pressed={device.wakeLockEnabled}
                onClick={() => onUpdateDevice({ wakeLockEnabled: !device.wakeLockEnabled })}
                className="flex min-h-[56px] flex-col items-start justify-between rounded-2xl border border-[var(--nap-line)] p-3.5 text-left transition hover:border-[var(--nap-acc)]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--nap-ink)]">
                    {en ? 'Keep Screen Awake' : 'Mantener pantalla'}
                  </span>
                  <span
                    className={`font-ui rounded-full px-2.5 py-0.5 text-xs ${
                      device.wakeLockEnabled ? SEL : 'border border-[var(--nap-line)] text-[var(--nap-mute)]'
                    }`}
                  >
                    {device.wakeLockEnabled ? (en ? 'On' : 'Activo') : en ? 'Off' : 'Inactivo'}
                  </span>
                </div>
                <span className="font-ui mt-1.5 text-xs text-[var(--nap-mute)]">
                  {en ? 'Uses Screen Wake Lock during naps.' : 'Evita que la pantalla se apague durante la siesta.'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={device.autoGeoEnabled}
                onClick={() => onUpdateDevice({ autoGeoEnabled: !device.autoGeoEnabled })}
                className="flex min-h-[56px] flex-col items-start justify-between rounded-2xl border border-[var(--nap-line)] p-3.5 text-left transition hover:border-[var(--nap-acc)]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--nap-ink)]">
                    {en ? 'Auto GPS Tagging' : 'GPS automático'}
                  </span>
                  <span
                    className={`font-ui rounded-full px-2.5 py-0.5 text-xs ${
                      device.autoGeoEnabled ? SEL : 'border border-[var(--nap-line)] text-[var(--nap-mute)]'
                    }`}
                  >
                    {device.autoGeoEnabled ? (en ? 'On' : 'Activo') : en ? 'Off' : 'Inactivo'}
                  </span>
                </div>
                <span className="font-ui mt-1.5 text-xs text-[var(--nap-mute)]">
                  {en ? 'Records nap location automatically.' : 'Registra coordenadas de la siesta al iniciar.'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={device.vibrateOnWake}
                onClick={() => onUpdateDevice({ vibrateOnWake: !device.vibrateOnWake })}
                className="flex min-h-[56px] flex-col items-start justify-between rounded-2xl border border-[var(--nap-line)] p-3.5 text-left transition hover:border-[var(--nap-acc)]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--nap-ink)]">
                    {en ? 'Wake Vibration' : 'Vibración al despertar'}
                  </span>
                  <span
                    className={`font-ui rounded-full px-2.5 py-0.5 text-xs ${
                      device.vibrateOnWake ? SEL : 'border border-[var(--nap-line)] text-[var(--nap-mute)]'
                    }`}
                  >
                    {device.vibrateOnWake ? (en ? 'On' : 'Activo') : en ? 'Off' : 'Inactivo'}
                  </span>
                </div>
                <span className="font-ui mt-1.5 text-xs text-[var(--nap-mute)]">
                  {en ? 'Gentle vibration pulse when timer ends.' : 'Pulso háptico suave cuando finaliza el conteo.'}
                </span>
              </button>
            </div>
          )}

          {/* 3. Selector de modo */}
          {activeTab === 'mode' && (
            <div role="tabpanel" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  {
                    id: 'av',
                    Icon: SlidersHorizontal,
                    esTitle: 'Audio + Visual (AV)',
                    enTitle: 'Audio + Visual (AV)',
                    esDesc: 'Sonido procedural completo, anillo de progreso y visualizador.',
                    enDesc: 'Full procedural soundscape, progress ring, and visualizer.',
                  },
                  {
                    id: 'visual',
                    Icon: Eye,
                    esTitle: 'Solo Visual',
                    enTitle: 'Visual Only',
                    esDesc: 'Reloj, anillo y ambiente visual sin reproducir audio.',
                    enDesc: 'Timer ring and warm atmosphere with audio muted.',
                  },
                  {
                    id: 'audio',
                    Icon: Volume2,
                    esTitle: 'Solo Audio',
                    enTitle: 'Audio Focus',
                    esDesc: 'Prioriza el audio y atenúa los elementos visuales brillantes.',
                    enDesc: 'Prioritizes soundscape and dims visual brightness.',
                  },
                ] as const
              ).map((item) => {
                const selected = general.mode === item.id;
                const ModeIcon = item.Icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateGeneral({ mode: item.id as AppMode })}
                    className={`flex min-h-[72px] flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-[var(--nap-acc)] bg-[var(--nap-acc)]/15'
                        : 'border-[var(--nap-line)] hover:border-[var(--nap-acc)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--nap-ink)]">
                      <ModeIcon className="h-4 w-4 text-[var(--nap-acc2)]" aria-hidden="true" />
                      <span>{en ? item.enTitle : item.esTitle}</span>
                    </div>
                    <p className="font-ui mt-1 text-xs text-[var(--nap-mute)]">
                      {en ? item.enDesc : item.esDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* 4. Visual de día y noche */}
          {activeTab === 'theme' && (
            <div role="tabpanel" className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                  {en ? 'Day / Night Appearance' : 'Apariencia día y noche'}
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'system', es: 'Automático', en: 'Auto (System)' },
                      { id: 'light', es: '☀️ Día (Claro)', en: '☀️ Day (Light)' },
                      { id: 'dark', es: '🌙 Noche (Oscuro)', en: '🌙 Night (Dark)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={general.theme === opt.id}
                      onClick={() => onUpdateGeneral({ theme: opt.id as ThemePreference })}
                      className={`font-ui min-h-[42px] rounded-full border px-4 text-xs transition ${
                        general.theme === opt.id ? SEL : UNSEL
                      }`}
                    >
                      {en ? opt.en : opt.es}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                  {en ? 'Golden Ambient Glow' : 'Resplandor cálido'}
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'subtle', es: 'Sutil', en: 'Subtle' },
                      { id: 'warm', es: 'Cálido', en: 'Warm' },
                      { id: 'vivid', es: 'Intenso', en: 'Vivid' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={general.glow === opt.id}
                      onClick={() => onUpdateGeneral({ glow: opt.id as GlowLevel })}
                      className={`font-ui min-h-[42px] rounded-full border px-4 text-xs transition ${
                        general.glow === opt.id ? SEL : UNSEL
                      }`}
                    >
                      {en ? opt.en : opt.es}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. Notificación de batería */}
          {activeTab === 'battery' && (
            <div role="tabpanel" className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--nap-line)] p-3.5">
                <div className="flex items-center gap-2.5">
                  {batteryState.charging ? (
                    <BatteryCharging className="h-5 w-5 text-[var(--nap-acc2)]" aria-hidden="true" />
                  ) : (
                    <Battery className="h-5 w-5 text-[var(--nap-acc2)]" aria-hidden="true" />
                  )}
                  <div>
                    <div className="text-sm font-medium text-[var(--nap-ink)]">
                      {batteryState.supported && batteryState.levelPercent !== null
                        ? `${batteryState.levelPercent}% · ${
                            batteryState.charging
                              ? en
                                ? 'Charging'
                                : 'Cargando'
                              : en
                                ? 'On battery'
                                : 'En batería'
                          }`
                        : en
                          ? 'Phone battery status unavailable'
                          : 'Estado de batería no expuesto por este navegador'}
                    </div>
                    <div className="font-ui text-xs text-[var(--nap-mute)]">
                      {batteryState.supported
                        ? en
                          ? 'Live browser Battery Status reading'
                          : 'Lectura real de batería del dispositivo'
                        : en
                          ? 'Your browser restricts the Battery API; threshold preferences remain saved.'
                          : 'Este navegador restringe la API de batería; tus umbrales de aviso siguen guardados.'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-ui text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                    {en ? 'Low Battery Alert' : 'Notificación batería baja'}
                  </span>
                  <button
                    type="button"
                    aria-pressed={batteryConfig.alertEnabled}
                    onClick={() => onUpdateBattery({ alertEnabled: !batteryConfig.alertEnabled })}
                    className={`font-ui min-h-[38px] rounded-full border px-3.5 text-xs transition ${
                      batteryConfig.alertEnabled ? SEL : UNSEL
                    }`}
                  >
                    {batteryConfig.alertEnabled
                      ? en
                        ? 'Alert On'
                        : 'Aviso activo'
                      : en
                        ? 'Alert Off'
                        : 'Desactivado'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-ui text-xs text-[var(--nap-mute)]">
                    {en ? 'Threshold' : 'Umbral'}
                  </span>
                  <div className="flex gap-1.5">
                    {[10, 15, 20, 30].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        aria-pressed={batteryConfig.thresholdPercent === pct}
                        onClick={() => onUpdateBattery({ thresholdPercent: pct })}
                        className={`font-ui min-h-[36px] rounded-full border px-3 text-xs tabular-nums transition ${
                          batteryConfig.thresholdPercent === pct ? SEL : UNSEL
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  aria-pressed={batteryConfig.ecoDimOnLow}
                  onClick={() => onUpdateBattery({ ecoDimOnLow: !batteryConfig.ecoDimOnLow })}
                  className="font-ui flex min-h-[40px] w-full items-center justify-between rounded-xl border border-[var(--nap-line)] px-3 text-xs text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
                >
                  <span>
                    {en
                      ? 'Auto-dim visual & visualizer on low battery'
                      : 'Atenuar visualizador al bajar del umbral'}
                  </span>
                  <span className="text-[var(--nap-mute)]">
                    {batteryConfig.ecoDimOnLow ? (en ? 'On' : 'Sí') : en ? 'Off' : 'No'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* 6. Telemetría y Motor Acústico DSP */}
          {activeTab === 'telemetry' && (
            <div role="tabpanel" className="mt-4 space-y-4">
              {/* Sleep Telemetry Grid */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-[var(--nap-line)] p-3">
                  <div className="font-ui text-[11px] uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                    {en ? 'Sessions' : 'Sesiones'}
                  </div>
                  <div className="mt-1 text-xl font-medium tabular-nums text-[var(--nap-ink)]">
                    {telemetry.totalNaps}
                  </div>
                  <div className="font-ui text-[11px] text-[var(--nap-mute)]">
                    {telemetry.powerNapsCount} Power · {telemetry.deepNapsCount}{' '}
                    {en ? 'Deep' : 'Largas'}
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--nap-line)] p-3">
                  <div className="font-ui text-[11px] uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                    {en ? 'Total Rest' : 'Tiempo total'}
                  </div>
                  <div className="mt-1 text-xl font-medium tabular-nums text-[var(--nap-ink)]">
                    {telemetry.totalMinutes} min
                  </div>
                  <div className="font-ui text-[11px] text-[var(--nap-mute)]">
                    {en ? 'Avg:' : 'Media:'} {telemetry.averageMinutes} min
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--nap-line)] p-3">
                  <div className="font-ui text-[11px] uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                    {en ? 'Quality' : 'Calidad'}
                  </div>
                  <div className="mt-1 text-xl font-medium tabular-nums text-[var(--nap-ink)]">
                    {telemetry.averageRating !== null ? `${telemetry.averageRating} ⭐` : '—'}
                  </div>
                  <div className="font-ui text-[11px] text-[var(--nap-mute)]">
                    {telemetry.ratedCount} {en ? 'rated' : 'evaluadas'}
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--nap-line)] p-3">
                  <div className="font-ui text-[11px] uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                    {en ? 'Top Sound & GPS' : 'Ambiente y GPS'}
                  </div>
                  <div className="mt-1 truncate text-sm font-medium text-[var(--nap-ink)]">
                    {telemetry.favoriteAmbient
                      ? getAmbientLabel(telemetry.favoriteAmbient, lang)
                      : '—'}
                  </div>
                  <div className="font-ui text-[11px] text-[var(--nap-mute)]">
                    {telemetry.geoTaggedCount} {en ? 'with GPS' : 'con GPS'}
                  </div>
                </div>
              </div>

              {/* Web Audio Procedural DSP Architecture */}
              <div className="rounded-2xl border border-[var(--nap-line)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-ui text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                    {en
                      ? 'Procedural Acoustic Engine (Web Audio DSP)'
                      : 'Motor Acústico Procedural (Web Audio DSP)'}
                  </span>
                  <span className="font-ui text-xs text-[var(--nap-mute)]">
                    {en ? 'Single-file web app' : 'App web de archivo único'} · {en ? 'Local storage:' : 'Local:'} gnap (gnaph / gnaps)
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {DSP_ENGINE_SPECS.map((spec) => (
                    <div
                      key={spec.id}
                      className="rounded-xl border border-[var(--nap-line)]/80 px-3 py-2"
                    >
                      <div className="text-xs font-medium text-[var(--nap-ink)]">
                        {en ? spec.enName : spec.esName}
                      </div>
                      <div className="font-ui text-[11px] text-[var(--nap-mute)]">
                        {spec.topology}
                      </div>
                      <div className="font-ui mt-0.5 text-[11px] text-[var(--nap-acc2)] dark:text-[#b9c9a8]">
                        {spec.params}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Single-File Stand-Alone Export & Ecosystem */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--nap-line)] p-3.5">
                <div>
                  <div className="text-sm font-medium text-[var(--nap-ink)]">
                    {en
                      ? 'Single-File HTML5 Stand-Alone Edition'
                      : 'Versión Stand-Alone HTML5 Autocontenida'}
                  </div>
                  <div className="font-ui text-xs text-[var(--nap-mute)]">
                    {en
                      ? 'Zero-dependency offline HTML file with Web Audio DSP and gnap storage.'
                      : 'Archivo HTML único sin dependencias externas con Web Audio DSP y almacenamiento gnap.'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onDownloadStandaloneHtml}
                  className="font-ui inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#5c6b4e] px-4 text-xs font-medium text-white transition hover:opacity-95 dark:bg-[#9fb08e] dark:text-[#1d1c19]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{en ? 'Download HTML' : 'Descargar HTML'}</span>
                </button>
              </div>
            </div>
          )}

          {/* 7b. SignalChainDoc (D3 Visual Pipeline & Technical PDF Export) */}
          {activeTab === 'signal_doc' && (
            <div role="tabpanel" className="mt-4">
              <SignalChainDoc
                lang={lang}
                mode={general.mode}
                settings={settings}
                enhancer={enhancer}
                telemetry={telemetry}
                ownerName={profile.name || bioSession?.name || 'Jason Dal Bon'}
                variant="dashboard"
              />
            </div>
          )}

          {/* 7. Accesos & Log History (BioAccess) */}
          {activeTab === 'access' && (
            <div role="tabpanel" className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--nap-line)] p-3.5">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#6f7f60] dark:text-[#b9c9a8]" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-medium text-[var(--nap-ink)]">
                      {bioSession
                        ? `${bioSession.email}${bioSession.name ? ` · ${bioSession.name}` : ''}`
                        : en
                          ? 'Quick session (BioAccess bypassed)'
                          : 'Sesión rápida sin correo activo'}
                    </div>
                    <div className="font-ui text-xs text-[var(--nap-mute)]">
                      {bioSession
                        ? `${en ? 'Verified on' : 'Verificado el'} ${new Date(bioSession.loggedInAt).toLocaleString(en ? 'en-US' : 'es')} · ${bioSession.deviceSummary}`
                        : en
                          ? 'Open Cover to register an email confirmation in the log.'
                          : 'Abre la Portada para confirmar un correo y registrarlo en el historial.'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={onShowCover}
                    className="font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
                  >
                    <Image className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{en ? 'Open Cover' : 'Ir a Portada'}</span>
                  </button>
                  {accessLog.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleExportAccessLog('csv')}
                        className="font-ui inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportAccessLog('json')}
                        className="font-ui inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>JSON</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--nap-line)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-ui text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
                    {en ? `Access Log History (${accessLog.length})` : `Historial de Accesos (${accessLog.length})`}
                  </span>

                  {accessLog.length > 0 && (
                    !confirmClearLog ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearLog(true)}
                        className="font-ui min-h-[34px] rounded-lg px-2.5 text-xs text-[var(--nap-mute)] hover:text-[var(--nap-ink)]"
                      >
                        {en ? 'Clear Log' : 'Limpiar log'}
                      </button>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onClearAccessLog();
                            setConfirmClearLog(false);
                          }}
                          className="font-ui min-h-[32px] rounded-full bg-[#b6564c] px-2.5 text-xs font-medium text-white"
                        >
                          {en ? 'Confirm' : 'Confirmar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearLog(false)}
                          className="font-ui min-h-[32px] rounded-full border border-[var(--nap-line)] px-2 text-xs text-[var(--nap-mute)]"
                        >
                          {en ? 'No' : 'No'}
                        </button>
                      </div>
                    )
                  )}
                </div>

                {accessLog.length === 0 ? (
                  <p className="font-ui mt-3 text-xs text-[var(--nap-mute)]">
                    {en ? 'No confirmed access records saved yet.' : 'Aún no hay ingresos confirmados guardados.'}
                  </p>
                ) : (
                  <ul className="mt-2.5 divide-y divide-[var(--nap-line)]">
                    {accessLog.map((entry) => (
                      <li key={entry.id} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <div className="font-ui text-xs font-medium text-[var(--nap-ink)]">
                            {entry.action === 'login' ? '🟢 ' : '⚪ '}
                            {entry.email}
                            {entry.name ? ` (${entry.name})` : ''}
                          </div>
                          <div className="font-ui mt-0.5 truncate text-[11px] text-[var(--nap-mute)]">
                            {new Date(entry.timestamp).toLocaleString(en ? 'en-US' : 'es')} ·{' '}
                            {entry.action === 'login'
                              ? en
                                ? 'Confirmed entry'
                                : 'Ingreso confirmado'
                              : en
                                ? 'Session closed'
                                : 'Sesión cerrada'}{' '}
                            · {entry.deviceSummary}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAccessLogEntry(entry.id)}
                          aria-label={en ? `Delete access record for ${entry.email}` : `Borrar registro de ${entry.email}`}
                          className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl text-[var(--nap-mute)] hover:bg-black/5 hover:text-[var(--nap-ink)] dark:hover:bg-white/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* 8. Propuesta Google & Publicación */}
          {activeTab === 'proposal' && (
            <GoogleProposalPanel
              config={proposalConfig}
              lang={lang}
              telemetry={telemetry}
              sha256Digest={sha256Digest}
              sessionEmail={bioSession?.email ?? ''}
              mode={general.mode}
              settings={settings}
              enhancer={enhancer}
              onUpdateConfig={onUpdateProposal}
              onDownloadStandaloneHtml={onDownloadStandaloneHtml}
            />
          )}

          {/* Monitores & Vigilancia Multi-Marca */}
          {activeTab === 'monitors' && (
            <div role="tabpanel" className="mt-4">
              <MonitorSyncPanel
                devices={monitorDevices}
                lang={lang}
                compact
                onAddDevice={onAddMonitorDevice}
                onUpdateDevice={onUpdateMonitorDevice}
                onRemoveDevice={onRemoveMonitorDevice}
                onReplaceDevices={onReplaceMonitorDevices}
              />
            </div>
          )}

          {/* 9. Configuraciones generales */}
          {activeTab === 'general' && (
            <div role="tabpanel" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--nap-line)] p-3.5">
                <span className="text-sm text-[var(--nap-ink)]">
                  {en ? 'Language' : 'Idioma de la app'}
                </span>
                <div className="flex gap-1.5">
                  {(['es', 'en'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      aria-pressed={general.language === code}
                      onClick={() => onUpdateGeneral({ language: code })}
                      className={`font-ui min-h-[38px] rounded-full border px-3.5 text-xs transition ${
                        general.language === code ? SEL : UNSEL
                      }`}
                    >
                      {code === 'es' ? 'Español' : 'English'}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                aria-pressed={general.showVisualizer}
                onClick={() => onUpdateGeneral({ showVisualizer: !general.showVisualizer })}
                className="flex min-h-[52px] items-center justify-between rounded-2xl border border-[var(--nap-line)] p-3.5 text-left hover:border-[var(--nap-acc)]"
              >
                <span className="text-sm text-[var(--nap-ink)]">
                  {en ? 'Audio frequency visualizer' : 'Visualizador de frecuencia'}
                </span>
                <span
                  className={`font-ui rounded-full px-2.5 py-0.5 text-xs ${
                    general.showVisualizer ? SEL : 'border border-[var(--nap-line)] text-[var(--nap-mute)]'
                  }`}
                >
                  {general.showVisualizer ? (en ? 'On' : 'Sí') : en ? 'Off' : 'No'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={general.autoSaveHistory}
                onClick={() => onUpdateGeneral({ autoSaveHistory: !general.autoSaveHistory })}
                className="flex min-h-[52px] items-center justify-between rounded-2xl border border-[var(--nap-line)] p-3.5 text-left hover:border-[var(--nap-acc)]"
              >
                <span className="text-sm text-[var(--nap-ink)]">
                  {en ? 'Auto-save naps to history' : 'Guardar siestas automáticamente'}
                </span>
                <span
                  className={`font-ui rounded-full px-2.5 py-0.5 text-xs ${
                    general.autoSaveHistory ? SEL : 'border border-[var(--nap-line)] text-[var(--nap-mute)]'
                  }`}
                >
                  {general.autoSaveHistory ? (en ? 'On' : 'Sí') : en ? 'Off' : 'No'}
                </span>
              </button>

              {onExportFullBackup && (
                <div
                  data-testid="settings-export-json-card"
                  className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--nap-line)] p-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--nap-ink)]">
                      {en
                        ? 'Export history & telemetry (JSON)'
                        : 'Exportar historial y telemetría (JSON)'}
                    </div>
                    <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">
                      {en
                        ? `Downloads ${historyCount} nap record(s), telemetry metrics, and current preferences in a single JSON backup.`
                        : `Descarga ${historyCount} siesta(s), telemetría y ajustes actuales en un respaldo JSON completo.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {exportFeedback && (
                      <span
                        data-testid="settings-export-json-status"
                        className="font-ui text-xs font-medium text-emerald-700 dark:text-emerald-400"
                      >
                        {exportFeedback}
                      </span>
                    )}
                    <button
                      type="button"
                      data-testid="settings-export-json-btn"
                      onClick={() => {
                        const count = onExportFullBackup();
                        setExportFeedback(
                          en
                            ? `Downloaded (${count} naps)`
                            : `Descargado (${count} siestas)`,
                        );
                        window.setTimeout(() => setExportFeedback(null), 3500);
                      }}
                      className={`font-ui inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 text-xs font-medium transition ${SEL}`}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{en ? 'Export JSON' : 'Exportar JSON'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--nap-line)] p-3.5">
                <span className="text-sm text-[var(--nap-ink)]">
                  {en ? 'Reset preferences' : 'Restablecer ajustes'}
                </span>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="font-ui inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--nap-line)] px-3.5 text-xs text-[var(--nap-mute)] hover:border-[var(--nap-acc)] hover:text-[var(--nap-ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{en ? 'Reset' : 'Restablecer'}</span>
                  </button>
                ) : (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllPreferences();
                        setConfirmReset(false);
                      }}
                      className="font-ui min-h-[38px] rounded-full bg-[#b6564c] px-3 text-xs font-medium text-white"
                    >
                      {en ? 'Confirm' : 'Confirmar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="font-ui min-h-[38px] rounded-full border border-[var(--nap-line)] px-3 text-xs text-[var(--nap-mute)]"
                    >
                      {en ? 'Cancel' : 'No'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
