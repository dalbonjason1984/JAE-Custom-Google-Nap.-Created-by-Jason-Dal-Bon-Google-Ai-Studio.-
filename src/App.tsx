import { AudioWaveform, FileCode2, Radio, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedPanel } from './components/AnimatedPanel';
import { AppIntroGuide } from './components/AppIntroGuide';
import { HeroBanner } from './components/HeroBanner';
import { HtmlMiniAppFrame } from './components/HtmlMiniAppFrame';
import { LandingBioAccess } from './components/LandingBioAccess';
import { MonitorSyncPanel } from './components/MonitorSyncPanel';
import { NapActiveCard } from './components/NapActiveCard';
import { NapDoneCard } from './components/NapDoneCard';
import { NapHistoryCard } from './components/NapHistoryCard';
import { NapSetupCard, type AudioPreviewKind } from './components/NapSetupCard';
import { SmartNapCard } from './components/SmartNapCard';
import { SoundStudioHudCard } from './components/SoundStudioHudCard';
import { TopDashboardDrawer } from './components/TopDashboardDrawer';
import {
  loadIntroDismissed,
  saveIntroDismissed,
  type MainWorkspaceTab,
} from './utils/appIntro';
import { engageBrowserDnd, releaseBrowserDnd } from './utils/dndMode';
import { NapAudioEngine } from './utils/napAudio';
import {
  buildFullBackupPayload,
  downloadJsonFile,
  getFullBackupFilename,
} from './utils/telemetryExport';
import {
  DEFAULT_BATTERY,
  DEFAULT_DEVICE,
  DEFAULT_GENERAL,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  addNapRecord,
  appendAccessLog,
  calculateNapTelemetry,
  calculateRemainingSeconds,
  calculateSleptMinutes,
  clampAtmosphereVolume,
  clampVolume,
  deleteAccessLogEntry,
  deleteNapRecord,
  formatCountdown,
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
  rateNapRecord,
  resolveTheme,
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
  sanitizeLocalMoodTag,
  updateNapNote,
  type AccessLogEntry,
  type BatteryAlertConfig,
  type BatterySnapshot,
  type BioAccessSession,
  type DeviceConfig,
  type ExtendedNapSessionSnapshot,
  type GeneralConfig,
  type GoogleProposalConfig,
  type MonitorDevice,
  type NapPhase,
  type NapRecord,
  type NapSessionAuditReport,
  type NapSessionEvent,
  type NapSettings,
  type NoiseShieldLevel,
  type ProfileConfig,
  type SmartNapAnalysis,
  type SoundEnhancerConfig,
} from './utils/napLogic';
import { buildStandaloneNapHtml, downloadStandaloneNapHtml } from './utils/standaloneExport';
import { useOnlineStatus } from './utils/usePWA';

interface ActiveSession {
  startMs: number;
  endMs: number;
  totalMs: number;
  totalSeconds: number;
  remainingMs: number;
  loc: string;
}

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

function getSafeStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function getDeviceSummary(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || 'Web';
  if (/iPhone|iPad|iPod/i.test(ua)) return `iOS · ${platform}`;
  if (/Android/i.test(ua)) return `Android · ${platform}`;
  if (/Edg\//i.test(ua)) return `Edge · ${platform}`;
  if (/Chrome\//i.test(ua)) return `Chrome · ${platform}`;
  if (/Firefox\//i.test(ua)) return `Firefox · ${platform}`;
  if (/Safari\//i.test(ua)) return `Safari · ${platform}`;
  return platform;
}

function shouldAutostartBypass(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [settings, setSettings] = useState<NapSettings>(() => loadNapSettings(getSafeStorage()));
  const [profile, setProfile] = useState<ProfileConfig>(() => loadProfileConfig(getSafeStorage()));
  const [device, setDevice] = useState<DeviceConfig>(() => loadDeviceConfig(getSafeStorage()));
  const [batteryConfig, setBatteryConfig] = useState<BatteryAlertConfig>(() =>
    loadBatteryConfig(getSafeStorage()),
  );
  const [general, setGeneral] = useState<GeneralConfig>(() => loadGeneralConfig(getSafeStorage()));
  const [history, setHistory] = useState<NapRecord[]>(() => loadNapHistory(getSafeStorage()));
  const [bioSession, setBioSession] = useState<BioAccessSession | null>(() =>
    loadBioAccessSession(getSafeStorage()),
  );
  const [accessLog, setAccessLog] = useState<AccessLogEntry[]>(() => loadAccessLog(getSafeStorage()));
  const [proposalConfig, setProposalConfig] = useState<GoogleProposalConfig>(() =>
    loadGoogleProposalConfig(getSafeStorage()),
  );
  const [showCover, setShowCover] = useState<boolean>(
    () => !loadBioAccessSession(getSafeStorage()) && !shouldAutostartBypass(),
  );
  const [sha256Digest, setSha256Digest] = useState<string>('');
  const [customAmbFileName, setCustomAmbFileName] = useState<string | null>(null);
  const [customWakeFileName, setCustomWakeFileName] = useState<string | null>(null);

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );
  const [batteryState, setBatteryState] = useState<BatterySnapshot>({
    supported: false,
    levelPercent: null,
    charging: null,
  });

  const isOnline = useOnlineStatus();
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState<boolean>(() => !loadIntroDismissed(getSafeStorage()));
  const [setupTab, setSetupTab] = useState<MainWorkspaceTab>('manual');
  const [enhancer, setEnhancer] = useState<SoundEnhancerConfig>(() =>
    loadSoundEnhancerConfig(getSafeStorage()),
  );
  const [smartAnalysis, setSmartAnalysis] = useState<SmartNapAnalysis | null>(() =>
    loadSmartNapAnalysis(getSafeStorage()),
  );
  const [monitorDevices, setMonitorDevices] = useState<MonitorDevice[]>(() =>
    loadMonitorDevices(getSafeStorage()),
  );
  const [phase, setPhase] = useState<NapPhase>('setup');
  const [previewMode, setPreviewMode] = useState<AudioPreviewKind>('none');
  const [isPaused, setIsPaused] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    (settings.dur + settings.latencyMin) * 60,
  );
  const [locationLabel, setLocationLabel] = useState<string>('📍 Buscando ubicación…');
  const [lastRecord, setLastRecord] = useState<NapRecord | null>(null);
  const [lastSessionSnapshot, setLastSessionSnapshot] =
    useState<ExtendedNapSessionSnapshot | null>(null);

  const audioRef = useRef<NapAudioEngine | null>(null);
  const settingsRef = useRef<NapSettings>(settings);
  const enhancerRef = useRef<SoundEnhancerConfig>(enhancer);
  const deviceRef = useRef<DeviceConfig>(device);
  const generalRef = useRef<GeneralConfig>(general);
  const monitorsRef = useRef<MonitorDevice[]>(monitorDevices);
  const previewRef = useRef<AudioPreviewKind>(previewMode);
  const sessionRef = useRef<ActiveSession | null>(null);
  const sessionEventsRef = useRef<NapSessionEvent[]>([]);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  settingsRef.current = settings;
  enhancerRef.current = enhancer;
  deviceRef.current = device;
  generalRef.current = general;
  monitorsRef.current = monitorDevices;
  previewRef.current = previewMode;

  const resolvedTheme = resolveTheme(general.theme, systemDark);
  const lowBatteryActive = isLowBatteryWarningActive(batteryState, batteryConfig);
  const ecoDimmed = lowBatteryActive && batteryConfig.ecoDimOnLow;

  const telemetry = useMemo(
    () => calculateNapTelemetry(history, profile.dailyGoalMin),
    [history, profile.dailyGoalMin],
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedTheme);
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.lang = general.language;
  }, [resolvedTheme, general.language]);

  useEffect(() => {
    const navWithBattery = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (typeof navWithBattery.getBattery !== 'function') return;

    let mounted = true;
    let manager: BatteryManagerLike | null = null;
    const syncBattery = () => {
      if (!mounted || !manager) return;
      setBatteryState({
        supported: true,
        levelPercent: Math.round(manager.level * 100),
        charging: Boolean(manager.charging),
      });
    };

    void navWithBattery
      .getBattery()
      .then((bat) => {
        if (!mounted) return;
        manager = bat;
        syncBattery();
        bat.addEventListener('levelchange', syncBattery);
        bat.addEventListener('chargingchange', syncBattery);
      })
      .catch(() => {});

    return () => {
      mounted = false;
      if (manager) {
        manager.removeEventListener('levelchange', syncBattery);
        manager.removeEventListener('chargingchange', syncBattery);
      }
    };
  }, []);

  useEffect(() => {
    const engine = new NapAudioEngine();
    engine.setEnhancerConfig(enhancerRef.current);
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
      releaseBrowserDnd();
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (phase === 'run') {
      document.title = `${formatCountdown(remainingSeconds)} · Google Nap`;
    } else {
      document.title = 'Google Nap by JAE Custom';
    }
  }, [phase, remainingSeconds]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.crypto?.subtle) return;
    let active = true;
    const html = buildStandaloneNapHtml();
    const encoded = new TextEncoder().encode(html);
    void window.crypto.subtle
      .digest('SHA-256', encoded)
      .then((buf) => {
        if (!active) return;
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        setSha256Digest(hex);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      void wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }, []);

  const requestWakeLockIfAllowed = useCallback((startMs: number) => {
    if (!deviceRef.current.wakeLockEnabled) return;
    try {
      const navWithWake = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (navWithWake.wakeLock) {
        void navWithWake.wakeLock
          .request('screen')
          .then((lock) => {
            if (sessionRef.current?.startMs === startMs) {
              wakeLockRef.current = lock;
            } else {
              void lock.release().catch(() => {});
            }
          })
          .catch(() => {});
      }
    } catch {
      // Ignore unsupported Wake Lock
    }
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<NapSettings>) => {
    const prev = settingsRef.current;
    const next: NapSettings = {
      ...prev,
      ...partial,
      vol: partial.vol !== undefined ? clampVolume(partial.vol) : prev.vol,
      atmosphereVol:
        partial.atmosphereVol !== undefined
          ? clampAtmosphereVolume(partial.atmosphereVol)
          : prev.atmosphereVol,
    };
    settingsRef.current = next;
    saveNapSettings(getSafeStorage(), next);
    if (partial.vol !== undefined) {
      audioRef.current?.setVolume(next.vol);
    }
    if (partial.noiseShield !== undefined) {
      audioRef.current?.setNoiseShield(next.noiseShield);
    }
    if (partial.atmosphere !== undefined) {
      audioRef.current?.setAtmosphere(next.atmosphere);
    }
    if (partial.atmosphereVol !== undefined) {
      audioRef.current?.setAtmosphereVolume(next.atmosphereVol);
    }
    if (
      !sessionRef.current &&
      previewRef.current === 'nap' &&
      (partial.amb !== undefined ||
        partial.mus !== undefined ||
        partial.noiseShield !== undefined ||
        partial.atmosphere !== undefined)
    ) {
      if (
        next.amb === 'none' &&
        next.mus === 'none' &&
        next.noiseShield === 'off' &&
        next.atmosphere === 'none'
      ) {
        audioRef.current?.stopAll();
        setPreviewMode('none');
      } else if (generalRef.current.mode !== 'visual') {
        audioRef.current?.startNapAudio(
          next.amb,
          next.mus,
          next.vol,
          next.noiseShield,
          next.atmosphere,
          next.atmosphereVol,
          enhancerRef.current,
        );
      }
    }
    if (!sessionRef.current && previewRef.current === 'wake' && partial.wake !== undefined) {
      if (generalRef.current.mode !== 'visual') {
        audioRef.current?.startWakeAlarm(next.wake, next.vol);
      }
    }
    setSettings(next);
  }, []);

  const handleUpdateEnhancer = useCallback((next: SoundEnhancerConfig) => {
    enhancerRef.current = next;
    saveSoundEnhancerConfig(getSafeStorage(), next);
    audioRef.current?.setEnhancerConfig(next);
    setEnhancer(next);
  }, []);

  const handleUpdateProfile = useCallback((partial: Partial<ProfileConfig>) => {
    setProfile((prev) => {
      const next = { ...prev, ...partial };
      saveProfileConfig(getSafeStorage(), next);
      return next;
    });
  }, []);

  const handleUpdateDevice = useCallback(
    (partial: Partial<DeviceConfig>) => {
      setDevice((prev) => {
        const next = { ...prev, ...partial };
        deviceRef.current = next;
        saveDeviceConfig(getSafeStorage(), next);
        if (partial.wakeLockEnabled === false) {
          releaseWakeLock();
        } else if (partial.wakeLockEnabled === true && sessionRef.current) {
          requestWakeLockIfAllowed(sessionRef.current.startMs);
        }
        return next;
      });
    },
    [releaseWakeLock, requestWakeLockIfAllowed],
  );

  const handleUpdateBattery = useCallback((partial: Partial<BatteryAlertConfig>) => {
    setBatteryConfig((prev) => {
      const next = { ...prev, ...partial };
      saveBatteryConfig(getSafeStorage(), next);
      return next;
    });
  }, []);

  const handleUpdateGeneral = useCallback((partial: Partial<GeneralConfig>) => {
    setGeneral((prev) => {
      const next = { ...prev, ...partial };
      generalRef.current = next;
      saveGeneralConfig(getSafeStorage(), next);

      if (partial.mode !== undefined) {
        if (sessionRef.current) {
          if (next.mode === 'visual') {
            audioRef.current?.stopAll();
          } else if (prev.mode === 'visual') {
            const s = settingsRef.current;
            audioRef.current?.startNapAudio(
              s.amb,
              s.mus,
              s.vol,
              s.noiseShield,
              s.atmosphere,
              s.atmosphereVol,
            );
          }
        } else if (next.mode === 'visual' && previewRef.current !== 'none') {
          audioRef.current?.stopAll();
          setPreviewMode('none');
        }
      }
      return next;
    });
  }, []);

  const handleResetAllPreferences = useCallback(() => {
    const storage = getSafeStorage();
    settingsRef.current = { ...DEFAULT_SETTINGS };
    deviceRef.current = { ...DEFAULT_DEVICE };
    generalRef.current = { ...DEFAULT_GENERAL };
    saveNapSettings(storage, DEFAULT_SETTINGS);
    saveProfileConfig(storage, DEFAULT_PROFILE);
    saveDeviceConfig(storage, DEFAULT_DEVICE);
    saveBatteryConfig(storage, DEFAULT_BATTERY);
    saveGeneralConfig(storage, DEFAULT_GENERAL);
    setSettings({ ...DEFAULT_SETTINGS });
    setProfile({ ...DEFAULT_PROFILE });
    setDevice({ ...DEFAULT_DEVICE });
    setBatteryConfig({ ...DEFAULT_BATTERY });
    setGeneral({ ...DEFAULT_GENERAL });
  }, []);

  const finishNap = useCallback(
    (ringAlarm: boolean) => {
      const active = sessionRef.current;
      if (!active) return;
      sessionRef.current = null;
      setIsPaused(false);

      const mitigatedSpikes = audioRef.current?.getSpectrumSnapshot().mitigatedCount ?? 0;
      audioRef.current?.stopAll();
      releaseWakeLock();
      releaseBrowserDnd();

      const latest = settingsRef.current;
      const now = Date.now();
      const remainingMs = active.endMs > 0 ? Math.max(0, active.endMs - now) : active.remainingMs;
      const minutes = calculateSleptMinutes(active.totalMs, remainingMs);

      if (ringAlarm && generalRef.current.mode !== 'visual') {
        audioRef.current?.startWakeAlarm(latest.wake, latest.vol);
      }

      if (ringAlarm && deviceRef.current.vibrateOnWake && typeof navigator !== 'undefined') {
        try {
          navigator.vibrate?.([200, 120, 200]);
        } catch {
          // Ignore unsupported vibrate
        }
      }

      const cleanMoodTag = sanitizeLocalMoodTag(latest.moodTag || '');
      const record: NapRecord = {
        s: active.startMs,
        min: minutes,
        loc: active.loc,
        q: 0,
        amb: latest.amb,
        mus: latest.mus,
        wake: latest.wake,
        atmosphere: latest.atmosphere,
        noiseShield: latest.noiseShield,
        vol: latest.vol,
        ...(latest.mood && latest.mood !== 'none' ? { mood: latest.mood } : {}),
        ...(cleanMoodTag ? { moodTag: cleanMoodTag } : {}),
      };

      const snapshot: ExtendedNapSessionSnapshot = {
        record,
        startedAt: active.startMs,
        endedAt: now,
        plannedMin: latest.dur,
        latencyMin: latest.latencyMin,
        noiseShield: latest.noiseShield,
        mitigatedSpikes,
        syncedDevices: monitorsRef.current.map((d) => ({ ...d })),
        events: [...sessionEventsRef.current],
        auditReport: null,
      };

      setLastRecord(record);
      setLastSessionSnapshot(snapshot);
      if (generalRef.current.autoSaveHistory) {
        setHistory((prev) => {
          const next = addNapRecord(prev, record);
          saveNapHistory(getSafeStorage(), next);
          return next;
        });
      }
      setPhase('done');
    },
    [releaseWakeLock],
  );

  useEffect(() => {
    if (phase !== 'run' || isPaused) return;

    const tick = () => {
      const active = sessionRef.current;
      if (!active) return;
      const left = calculateRemainingSeconds(active.endMs, Date.now());
      if (left <= 0) {
        finishNap(true);
        return;
      }
      setRemainingSeconds(left);
      audioRef.current?.updateFade(left, settingsRef.current.fadeSec);
    };

    tick();
    const timerId = window.setInterval(tick, 500);
    return () => window.clearInterval(timerId);
  }, [phase, isPaused, finishNap]);

  const handleTogglePreview = useCallback((kind: 'nap' | 'wake') => {
    if (sessionRef.current || generalRef.current.mode === 'visual') return;
    if (previewRef.current === kind) {
      audioRef.current?.stopAll();
      setPreviewMode('none');
      return;
    }
    const latest = settingsRef.current;
    if (kind === 'nap') {
      if (
        latest.amb === 'none' &&
        latest.mus === 'none' &&
        latest.noiseShield === 'off' &&
        latest.atmosphere === 'none' &&
        !enhancerRef.current.customRefActive &&
        !enhancerRef.current.binauralEnabled &&
        !enhancerRef.current.rainStormEnabled
      )
        return;
      audioRef.current?.startNapAudio(
        latest.amb,
        latest.mus,
        latest.vol,
        latest.noiseShield,
        latest.atmosphere,
        latest.atmosphereVol,
        enhancerRef.current,
      );
      setPreviewMode('nap');
    } else {
      audioRef.current?.startWakeAlarm(latest.wake, latest.vol);
      setPreviewMode('wake');
    }
  }, []);

  const handleUpdateProposal = useCallback((partial: Partial<GoogleProposalConfig>) => {
    setProposalConfig((prev) => {
      const next = { ...prev, ...partial };
      saveGoogleProposalConfig(getSafeStorage(), next);
      return next;
    });
  }, []);

  const handleConfirmBioAccess = useCallback(
    ({ email, name }: { email: string; name: string }) => {
      const now = Date.now();
      const deviceSummary = getDeviceSummary();
      const session: BioAccessSession = {
        email,
        name,
        loggedInAt: now,
        deviceSummary,
      };
      const entry: AccessLogEntry = {
        id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
        email,
        name,
        timestamp: now,
        deviceSummary,
        action: 'login',
      };
      const storage = getSafeStorage();
      saveBioAccessSession(storage, session);
      setBioSession(session);
      setAccessLog((prev) => {
        const next = appendAccessLog(prev, entry);
        saveAccessLog(storage, next);
        return next;
      });
      if (name && !profile.name.trim()) {
        handleUpdateProfile({ name });
      }
      setShowCover(false);
    },
    [handleUpdateProfile, profile.name],
  );

  const handleLogoutBioAccess = useCallback(() => {
    const storage = getSafeStorage();
    if (bioSession) {
      const now = Date.now();
      const entry: AccessLogEntry = {
        id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
        email: bioSession.email,
        name: bioSession.name,
        timestamp: now,
        deviceSummary: getDeviceSummary(),
        action: 'logout',
      };
      setAccessLog((prev) => {
        const next = appendAccessLog(prev, entry);
        saveAccessLog(storage, next);
        return next;
      });
    }
    audioRef.current?.stopAll();
    sessionRef.current = null;
    setPhase('setup');
    setDashboardOpen(false);
    saveBioAccessSession(storage, null);
    setBioSession(null);
    setShowCover(true);
  }, [bioSession]);

  const handleDeleteAccessLog = useCallback((id: string) => {
    setAccessLog((prev) => {
      const next = deleteAccessLogEntry(prev, id);
      saveAccessLog(getSafeStorage(), next);
      return next;
    });
  }, []);

  const handleClearAccessLog = useCallback(() => {
    setAccessLog([]);
    saveAccessLog(getSafeStorage(), []);
  }, []);

  const handleSelectCustomAudio = useCallback(
    (kind: 'amb' | 'wake', file: File) => {
      const objectUrl = URL.createObjectURL(file);
      audioRef.current?.setCustomAudioUrl(kind, objectUrl);
      if (kind === 'amb') {
        setCustomAmbFileName(file.name);
        handleUpdateSettings({ amb: 'custom_amb' });
      } else {
        setCustomWakeFileName(file.name);
        handleUpdateSettings({ wake: 'custom_wake' });
      }
    },
    [handleUpdateSettings],
  );

  const handleStartNap = useCallback(() => {
    const latest = settingsRef.current;
    const latestGen = generalRef.current;
    const latestDevice = deviceRef.current;
    const startMs = Date.now();
    const totalSeconds = (latest.dur + latest.latencyMin) * 60;
    const totalMs = totalSeconds * 1000;
    const endMs = startMs + totalMs;

    setPreviewMode('none');
    audioRef.current?.resetMitigatedCount();
    sessionEventsRef.current = [];
    sessionRef.current = {
      startMs,
      endMs,
      totalMs,
      totalSeconds,
      remainingMs: totalMs,
      loc: '',
    };

    if (latestGen.mode !== 'visual') {
      audioRef.current?.startNapAudio(
        latest.amb,
        latest.mus,
        latest.vol,
        latest.noiseShield,
        latest.atmosphere,
        latest.atmosphereVol,
        enhancerRef.current,
      );
    } else {
      audioRef.current?.stopAll();
    }

    setIsPaused(false);
    setRemainingSeconds(totalSeconds);
    setPhase('run');
    requestWakeLockIfAllowed(startMs);
    if (latest.autoDnd) {
      engageBrowserDnd(latestGen.language);
    }

    const en = latestGen.language === 'en';
    if (!latestDevice.autoGeoEnabled) {
      setLocationLabel(en ? '📍 Location tagging disabled' : '📍 GPS desactivado');
      return;
    }

    setLocationLabel(en ? '📍 Searching location…' : '📍 Buscando ubicación…');
    try {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const coords = `${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`;
            if (sessionRef.current?.startMs === startMs) {
              sessionRef.current.loc = coords;
              setLocationLabel(`📍 ${coords}`);
            }
          },
          () => {
            if (sessionRef.current?.startMs === startMs) {
              setLocationLabel(en ? '📍 Location unavailable' : '📍 Ubicación no disponible');
            }
          },
          { timeout: 8000 },
        );
      } else {
        setLocationLabel(en ? '📍 Location unavailable' : '📍 Ubicación no disponible');
      }
    } catch {
      setLocationLabel(en ? '📍 Location unavailable' : '📍 Ubicación no disponible');
    }
  }, [requestWakeLockIfAllowed]);

  const handleSaveSmartAnalysis = useCallback((analysis: SmartNapAnalysis) => {
    setSmartAnalysis(analysis);
    saveSmartNapAnalysis(getSafeStorage(), analysis);
  }, []);

  const handleApplySmartNap = useCallback(
    (partial: Partial<NapSettings>, startImmediately: boolean) => {
      handleUpdateSettings(partial);
      if (startImmediately) {
        handleStartNap();
      } else {
        setSetupTab('manual');
      }
    },
    [handleStartNap, handleUpdateSettings],
  );

  const handleNoiseShieldChange = useCallback(
    (level: NoiseShieldLevel) => {
      handleUpdateSettings({ noiseShield: level });
    },
    [handleUpdateSettings],
  );

  const handleAddMonitorDevice = useCallback((dev: MonitorDevice) => {
    setMonitorDevices((prev) => {
      const next = [dev, ...prev].slice(0, 20);
      saveMonitorDevices(getSafeStorage(), next);
      return next;
    });
  }, []);

  const handleUpdateMonitorDevice = useCallback(
    (id: string, partial: Partial<MonitorDevice>) => {
      setMonitorDevices((prev) => {
        const next = prev.map((d) => (d.id === id ? { ...d, ...partial } : d));
        saveMonitorDevices(getSafeStorage(), next);
        return next;
      });
    },
    [],
  );

  const handleRemoveMonitorDevice = useCallback((id: string) => {
    setMonitorDevices((prev) => {
      const next = prev.filter((d) => d.id !== id);
      saveMonitorDevices(getSafeStorage(), next);
      return next;
    });
  }, []);

  const handleReplaceMonitorDevices = useCallback((nextDevices: MonitorDevice[]) => {
    const sliced = nextDevices.slice(0, 20);
    saveMonitorDevices(getSafeStorage(), sliced);
    setMonitorDevices(sliced);
  }, []);

  const handleLogSessionEvent = useCallback(
    (event: Omit<NapSessionEvent, 'id' | 'timestamp'>) => {
      sessionEventsRef.current = [
        ...sessionEventsRef.current.slice(-19),
        {
          ...event,
          id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
        },
      ];
    },
    [],
  );

  const handleSaveAuditReport = useCallback((report: NapSessionAuditReport) => {
    setLastSessionSnapshot((prev) => (prev ? { ...prev, auditReport: report } : prev));
  }, []);

  const handleTogglePause = () => {
    const active = sessionRef.current;
    if (!active) return;

    if (!isPaused) {
      const remMs = Math.max(1000, active.endMs - Date.now());
      active.remainingMs = remMs;
      active.endMs = 0;
      setRemainingSeconds(Math.ceil(remMs / 1000));
      setIsPaused(true);
      audioRef.current?.stopAll();
      releaseWakeLock();
    } else {
      active.endMs = Date.now() + active.remainingMs;
      setIsPaused(false);
      requestWakeLockIfAllowed(active.startMs);
      if (generalRef.current.mode !== 'visual') {
        const s = settingsRef.current;
        audioRef.current?.startNapAudio(
          s.amb,
          s.mus,
          s.vol,
          s.noiseShield,
          s.atmosphere,
          s.atmosphereVol,
          enhancerRef.current,
        );
      }
    }
  };

  const handleResetNap = () => {
    sessionRef.current = null;
    setIsPaused(false);
    audioRef.current?.stopAll();
    releaseWakeLock();
    releaseBrowserDnd();
    setRemainingSeconds(settingsRef.current.dur * 60);
    setPhase('setup');
  };

  const handleRateNap = (rating: number) => {
    if (!lastRecord) return;
    const targetId = lastRecord.s;
    setLastRecord((prev) => (prev ? { ...prev, q: rating } : prev));
    setHistory((prev) => {
      const exists = prev.some((item) => item.s === targetId);
      const next = exists ? rateNapRecord(prev, targetId, rating) : prev;
      saveNapHistory(getSafeStorage(), next);
      return next;
    });
  };

  const handleUpdateNote = (note: string) => {
    if (!lastRecord) return;
    const targetId = lastRecord.s;
    setLastRecord((prev) => (prev ? { ...prev, note } : prev));
    setHistory((prev) => {
      const next = updateNapNote(prev, targetId, note);
      saveNapHistory(getSafeStorage(), next);
      return next;
    });
  };

  const handleDeleteRecord = (id: number) => {
    setHistory((prev) => {
      const next = deleteNapRecord(prev, id);
      saveNapHistory(getSafeStorage(), next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveNapHistory(getSafeStorage(), []);
  };

  const handleNewNap = () => {
    audioRef.current?.stopAll();
    setPhase('setup');
  };

  const glowOpacityClass =
    general.glow === 'subtle'
      ? 'opacity-40'
      : general.glow === 'vivid'
        ? 'opacity-100'
        : 'opacity-75';

  const handleToggleIntro = useCallback(() => {
    setIntroOpen((prev) => {
      const next = !prev;
      saveIntroDismissed(getSafeStorage(), !next);
      return next;
    });
  }, []);

  const handleDismissIntro = useCallback(() => {
    setIntroOpen(false);
    saveIntroDismissed(getSafeStorage(), true);
  }, []);

  const handleJumpToTab = useCallback((tab: MainWorkspaceTab) => {
    setSetupTab(tab);
    setPhase('setup');
    window.setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }, []);

  if (showCover) {
    return (
      <LandingBioAccess
        lang={general.language}
        existingSession={bioSession}
        accessLogCount={accessLog.length}
        onToggleLanguage={() =>
          handleUpdateGeneral({ language: general.language === 'en' ? 'es' : 'en' })
        }
        onConfirmAccess={handleConfirmBioAccess}
        onContinueExisting={() => setShowCover(false)}
        onOpenMiniApp={() => {
          setShowCover(false);
          setSetupTab('miniapp');
          setPhase('setup');
        }}
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[var(--nap-bg)] text-[var(--nap-ink)] transition-colors duration-300">
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 -z-0 bg-[radial-gradient(circle_at_50%_20%,var(--nap-glow),transparent_65%)] transition-opacity duration-500 ${
          ecoDimmed ? 'opacity-25' : glowOpacityClass
        }`}
      />

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-3.5 sm:px-6 sm:py-5">
        <TopDashboardDrawer
          isOpen={dashboardOpen}
          onToggleOpen={() => setDashboardOpen((prev) => !prev)}
          resolvedTheme={resolvedTheme}
          isOnline={isOnline}
          profile={profile}
          device={device}
          batteryConfig={batteryConfig}
          batteryState={batteryState}
          lowBatteryActive={lowBatteryActive}
          general={general}
          telemetry={telemetry}
          bioSession={bioSession}
          accessLog={accessLog}
          proposalConfig={proposalConfig}
          monitorDevices={monitorDevices}
          settings={settings}
          enhancer={enhancer}
          sha256Digest={sha256Digest}
          onUpdateProfile={handleUpdateProfile}
          onUpdateDevice={handleUpdateDevice}
          onAddMonitorDevice={handleAddMonitorDevice}
          onUpdateMonitorDevice={handleUpdateMonitorDevice}
          onRemoveMonitorDevice={handleRemoveMonitorDevice}
          onReplaceMonitorDevices={handleReplaceMonitorDevices}
          onUpdateBattery={handleUpdateBattery}
          onUpdateGeneral={handleUpdateGeneral}
          onUpdateProposal={handleUpdateProposal}
          onDeleteAccessLogEntry={handleDeleteAccessLog}
          onClearAccessLog={handleClearAccessLog}
          onShowCover={() => {
            setDashboardOpen(false);
            setShowCover(true);
          }}
          introOpen={introOpen}
          onToggleIntro={handleToggleIntro}
          onLogout={handleLogoutBioAccess}
          onDownloadStandaloneHtml={downloadStandaloneNapHtml}
          historyCount={history.length}
          onExportFullBackup={() => {
            const payload = buildFullBackupPayload({
              history,
              telemetry,
              settings,
              enhancer,
              general,
              profile,
              device,
              monitorDevices,
              smartAnalysis,
            });
            downloadJsonFile(payload, getFullBackupFilename());
            return payload.summary.totalNaps;
          }}
          onResetAllPreferences={handleResetAllPreferences}
        />

        <HeroBanner mode={general.mode} dimmedByBattery={ecoDimmed} />

        {introOpen && phase === 'setup' && (
          <AppIntroGuide
            lang={general.language}
            activeTab={setupTab}
            onJumpToTab={handleJumpToTab}
            onOpenDashboard={() => setDashboardOpen(true)}
            onDismiss={handleDismissIntro}
          />
        )}

        <div
          ref={workspaceRef}
          className="mt-4 grid grid-cols-1 gap-4 lg:mt-5 lg:grid-cols-12 lg:items-start lg:gap-5"
        >
          <div className="lg:col-span-7">
            {phase === 'setup' && (
              <div className="space-y-3">
                <div
                  role="tablist"
                  aria-label={general.language === 'en' ? 'Nap configuration mode' : 'Modo de configuración'}
                  className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-1.5 backdrop-blur-md"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={setupTab === 'manual'}
                    onClick={() => setSetupTab('manual')}
                    className={`font-ui flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap transition ${
                      setupTab === 'manual'
                        ? 'bg-[#5c6b4e] text-white shadow-sm dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                        : 'text-[var(--nap-ink)] hover:bg-[var(--nap-bg)]/50'
                    }`}
                  >
                    <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {general.language === 'en' ? 'Setup' : 'Manual'}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={setupTab === 'studio'}
                    onClick={() => setSetupTab('studio')}
                    className={`font-ui flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap transition ${
                      setupTab === 'studio'
                        ? 'bg-[#100f18] text-cyan-300 border border-cyan-500/40 shadow-sm'
                        : 'text-[var(--nap-ink)] hover:bg-[var(--nap-bg)]/50'
                    }`}
                  >
                    <AudioWaveform className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {general.language === 'en' ? 'Studio HUD' : 'Estudio HUD'}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={setupTab === 'smart'}
                    onClick={() => setSetupTab('smart')}
                    className={`font-ui flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap transition ${
                      setupTab === 'smart'
                        ? 'bg-[#c9a45c] text-[#151419] font-semibold shadow-sm'
                        : 'text-[var(--nap-ink)] hover:bg-[var(--nap-bg)]/50'
                    }`}
                  >
                    <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {general.language === 'en' ? 'Smart Nap AI' : 'Smart Nap IA'}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={setupTab === 'monitors'}
                    onClick={() => setSetupTab('monitors')}
                    className={`font-ui flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap transition ${
                      setupTab === 'monitors'
                        ? 'bg-[#5c6b4e] text-white shadow-sm dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                        : 'text-[var(--nap-ink)] hover:bg-[var(--nap-bg)]/50'
                    }`}
                  >
                    <Radio className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {general.language === 'en'
                        ? `Monitors (${monitorDevices.length})`
                        : `Monitores (${monitorDevices.length})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    data-testid="tab-miniapp"
                    aria-selected={setupTab === 'miniapp'}
                    onClick={() => setSetupTab('miniapp')}
                    className={`font-ui flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap transition ${
                      setupTab === 'miniapp'
                        ? 'bg-[#c9a45c] text-[#151419] font-semibold shadow-sm'
                        : 'text-[var(--nap-ink)] hover:bg-[var(--nap-bg)]/50'
                    }`}
                  >
                    <FileCode2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {general.language === 'en' ? 'Mini-App' : 'Mini-App'}
                    </span>
                  </button>
                </div>

                <AnimatedPanel
                  activeKey={setupTab}
                  exitMs={175}
                  render={(displayedTab) => (
                    <>
                      {displayedTab === 'manual' && (
                        <NapSetupCard
                          settings={settings}
                          lang={general.language}
                          mode={general.mode}
                          previewMode={previewMode}
                          customAmbFileName={customAmbFileName}
                          customWakeFileName={customWakeFileName}
                          onSelectCustomAudio={handleSelectCustomAudio}
                          onUpdateSettings={handleUpdateSettings}
                          onTogglePreview={handleTogglePreview}
                          onOpenSoundStudio={() => setSetupTab('studio')}
                          onStart={handleStartNap}
                        />
                      )}

                      {displayedTab === 'studio' && (
                        <SoundStudioHudCard
                          settings={settings}
                          enhancer={enhancer}
                          lang={general.language}
                          mode={general.mode}
                          previewMode={previewMode}
                          audioEngine={audioRef.current}
                          telemetry={telemetry}
                          ownerName={profile.name || bioSession?.name || 'Jason Dal Bon'}
                          onUpdateSettings={handleUpdateSettings}
                          onUpdateEnhancer={handleUpdateEnhancer}
                          onTogglePreview={handleTogglePreview}
                          onStartNap={handleStartNap}
                        />
                      )}

                      {displayedTab === 'smart' && (
                        <SmartNapCard
                          lang={general.language}
                          chronotype={profile.chronotype}
                          currentDuration={settings.dur}
                          dailyGoalMin={profile.dailyGoalMin}
                          currentSettings={settings}
                          resolvedTheme={resolvedTheme}
                          mode={general.mode}
                          audioEngine={audioRef.current}
                          history={history}
                          lastAnalysis={smartAnalysis}
                          onSaveAnalysis={handleSaveSmartAnalysis}
                          onApplyRecommendation={handleApplySmartNap}
                        />
                      )}

                      {displayedTab === 'monitors' && (
                        <MonitorSyncPanel
                          devices={monitorDevices}
                          lang={general.language}
                          onAddDevice={handleAddMonitorDevice}
                          onUpdateDevice={handleUpdateMonitorDevice}
                          onRemoveDevice={handleRemoveMonitorDevice}
                          onReplaceDevices={handleReplaceMonitorDevices}
                        />
                      )}

                      {displayedTab === 'miniapp' && <HtmlMiniAppFrame lang={general.language} />}
                    </>
                  )}
                />
              </div>
            )}

            {phase === 'run' && (
              <NapActiveCard
                remainingSeconds={remainingSeconds}
                totalSeconds={
                  sessionRef.current?.totalSeconds ?? (settings.dur + settings.latencyMin) * 60
                }
                isPaused={isPaused}
                locationLabel={locationLabel}
                settings={settings}
                customAmbFileName={customAmbFileName}
                lang={general.language}
                mode={general.mode}
                resolvedTheme={resolvedTheme}
                showVisualizer={general.showVisualizer && !ecoDimmed}
                syncedMonitorsCount={
                  monitorDevices.filter((d) => d.status !== 'standby').length
                }
                audioEngine={audioRef.current}
                onVolumeChange={(vol) => handleUpdateSettings({ vol })}
                onNoiseShieldChange={handleNoiseShieldChange}
                onLogSessionEvent={handleLogSessionEvent}
                onTogglePause={handleTogglePause}
                onReset={handleResetNap}
                onStopEarly={() => finishNap(false)}
              />
            )}

            {phase === 'done' && lastRecord && (
              <NapDoneCard
                record={lastRecord}
                sessionSnapshot={lastSessionSnapshot}
                smartAnalysis={smartAnalysis}
                lang={general.language}
                ownerName={profile.name || bioSession?.name || 'Jason Dal Bon'}
                onRate={handleRateNap}
                onUpdateNote={handleUpdateNote}
                onSaveAuditReport={handleSaveAuditReport}
                onNewNap={handleNewNap}
              />
            )}
          </div>

          <div className="lg:col-span-5">
            <NapHistoryCard
              history={history}
              lang={general.language}
              resolvedTheme={resolvedTheme}
              onDelete={handleDeleteRecord}
              onClearAll={handleClearHistory}
            />
          </div>
        </div>

        <footer className="mt-7 pb-4 text-center text-xs leading-relaxed text-[var(--nap-mute)]">
          Created by Jason Dal Bon
          <br />
          All rights reserved · JAE Custom
        </footer>
      </main>
    </div>
  );
}
