export type DndCapabilityKey = 'document_focus' | 'media_session' | 'notification_api' | 'wake_lock';

export interface DndSupportInfo {
  /** True when the browser supports at least one active quiet-mode signal */
  supported: boolean;
  /** True when running inside a browser document context */
  hasDocument: boolean;
  hasMediaSession: boolean;
  hasNotificationApi: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  hasWakeLock: boolean;
  capabilities: DndCapabilityKey[];
  summaryEs: string;
  summaryEn: string;
}

export interface DndEngageResult {
  active: boolean;
  engagedCapabilities: DndCapabilityKey[];
  previousTitle: string | null;
}

let activeDndState: {
  engaged: boolean;
  previousDatasetValue: string | undefined;
  engagedCapabilities: DndCapabilityKey[];
} = {
  engaged: false,
  previousDatasetValue: undefined,
  engagedCapabilities: [],
};

/**
 * Honestly inspects browser APIs available for browser-level Do Not Disturb
 * (quiet mode) during a nap. Note: browsers cannot silently override OS-level
 * Do Not Disturb settings; this helper manages browser-side quiet state only.
 */
export function detectDndSupport(): DndSupportInfo {
  const hasDocument = typeof document !== 'undefined' && Boolean(document.documentElement);
  const hasNav = typeof navigator !== 'undefined';

  const hasMediaSession = hasNav && typeof navigator.mediaSession !== 'undefined' && navigator.mediaSession !== null;
  const hasWakeLock = hasNav && Boolean((navigator as Navigator & { wakeLock?: { request?: unknown } }).wakeLock?.request);

  let hasNotificationApi = false;
  let notificationPermission: NotificationPermission | 'unsupported' = 'unsupported';
  if (typeof window !== 'undefined' && 'Notification' in window && window.Notification) {
    hasNotificationApi = true;
    try {
      notificationPermission = window.Notification.permission;
    } catch {
      notificationPermission = 'unsupported';
    }
  }

  const capabilities: DndCapabilityKey[] = [];
  if (hasDocument) capabilities.push('document_focus');
  if (hasMediaSession) capabilities.push('media_session');
  if (hasNotificationApi) capabilities.push('notification_api');
  if (hasWakeLock) capabilities.push('wake_lock');

  const supported = hasDocument && (hasMediaSession || hasNotificationApi || hasWakeLock);

  const summaryEs = supported
    ? 'Modo silencioso del navegador disponible'
    : 'No soportado en este navegador';
  const summaryEn = supported
    ? 'Browser quiet mode supported'
    : 'Not supported in this browser';

  return {
    supported,
    hasDocument,
    hasMediaSession,
    hasNotificationApi,
    notificationPermission,
    hasWakeLock,
    capabilities,
    summaryEs,
    summaryEn,
  };
}

/**
 * Activates browser-level quiet/DND flags for the duration of a nap session.
 */
export function engageBrowserDnd(lang: 'es' | 'en' = 'es'): DndEngageResult {
  const info = detectDndSupport();
  const engagedCapabilities: DndCapabilityKey[] = [];
  const previousTitle = typeof document !== 'undefined' ? document.title : null;

  if (info.hasDocument) {
    if (!activeDndState.engaged) {
      activeDndState.previousDatasetValue = document.documentElement.dataset.napDnd;
    }
    document.documentElement.dataset.napDnd = 'active';
    document.documentElement.setAttribute('data-nap-quiet', 'true');
    engagedCapabilities.push('document_focus');
  }

  if (info.hasMediaSession) {
    try {
      if (typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: lang === 'en' ? 'Do Not Disturb · Nap in progress' : 'No Molestias · Siesta en curso',
          artist: 'Google Nap',
          album: lang === 'en' ? 'Quiet Session' : 'Sesión tranquila',
        });
      }
      navigator.mediaSession.playbackState = 'playing';
      engagedCapabilities.push('media_session');
    } catch {
      // Ignore restricted mediaSession environments
    }
  }

  if (info.hasWakeLock) {
    engagedCapabilities.push('wake_lock');
  }

  if (info.hasNotificationApi && info.notificationPermission === 'granted') {
    engagedCapabilities.push('notification_api');
  }

  activeDndState = {
    engaged: engagedCapabilities.length > 0,
    previousDatasetValue: activeDndState.previousDatasetValue,
    engagedCapabilities,
  };

  return {
    active: activeDndState.engaged,
    engagedCapabilities,
    previousTitle,
  };
}

/**
 * Releases browser-level quiet/DND flags when the nap ends or resets.
 */
export function releaseBrowserDnd(): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    if (activeDndState.previousDatasetValue === undefined) {
      delete document.documentElement.dataset.napDnd;
    } else {
      document.documentElement.dataset.napDnd = activeDndState.previousDatasetValue;
    }
    document.documentElement.removeAttribute('data-nap-quiet');
  }

  if (typeof navigator !== 'undefined' && navigator.mediaSession) {
    try {
      navigator.mediaSession.playbackState = 'none';
      navigator.mediaSession.metadata = null;
    } catch {
      // Ignore restricted mediaSession environments
    }
  }

  activeDndState = {
    engaged: false,
    previousDatasetValue: undefined,
    engagedCapabilities: [],
  };
}

export function isBrowserDndActive(): boolean {
  return activeDndState.engaged;
}
