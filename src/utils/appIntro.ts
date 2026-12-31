import type { AppLanguage } from './napLogic';

export type MainWorkspaceTab = 'manual' | 'studio' | 'smart' | 'monitors' | 'miniapp';

export const UPLOADED_MINI_APP_ASSET_PATH =
  '/assets/aistudio/google-nap-final-integrado_428a36e5.html';
export const UPLOADED_MINI_APP_DOWNLOAD_NAME = 'google-nap-final-integrado.html';

const INTRO_DISMISSED_KEY = 'gnap_intro_dismissed_v1';

export interface IntroWalkthroughStep {
  id: MainWorkspaceTab;
  order: string;
  targetTab: MainWorkspaceTab;
  enTabLabel: string;
  esTabLabel: string;
  enTitle: string;
  esTitle: string;
  enSubtitle: string;
  esSubtitle: string;
  enHowToInteract: string;
  esHowToInteract: string;
  enActionLabel: string;
  esActionLabel: string;
}

export const APP_INTRO_STEPS: ReadonlyArray<IntroWalkthroughStep> = [
  {
    id: 'manual',
    order: '01',
    targetTab: 'manual',
    enTabLabel: 'Setup',
    esTabLabel: 'Manual',
    enTitle: 'Setup & Sleep Presets',
    esTitle: 'Configuración y Presets',
    enSubtitle: 'Start a customized nap in under 15 seconds',
    esSubtitle: 'Inicia una siesta personalizada en segundos',
    enHowToInteract:
      'Pick a Quick Preset (like Deep Rest or Calm Sanctuary) or choose Duration + Latency Buffer (0–20m), Ambient sound, Atmosphere overlay, Lullaby, and Heavy Noise Shield. Tap "Test sleep sound" to audition before pressing "Start Nap".',
    esHowToInteract:
      'Elige un Preset rápido o ajusta Duración + Latencia (0–20m), Sonido ambiente, Atmósfera, Nana y Escudo de ruido. Toca "Probar sonido" para escuchar antes de pulsar "Empezar siesta".',
    enActionLabel: 'Open Setup',
    esActionLabel: 'Ir a Manual',
  },
  {
    id: 'studio',
    order: '02',
    targetTab: 'studio',
    enTabLabel: 'Studio HUD',
    esTabLabel: 'Estudio HUD',
    enTitle: 'Studio HUD & Calibration',
    esTitle: 'Estudio HUD y Calibración',
    enSubtitle: 'Real-time Web Audio DSP, Delivery Specs & SFX buses',
    esSubtitle: 'DSP Web Audio en vivo, Delivery Specs y buses SFX',
    enHowToInteract:
      'Click any Delivery Spec tile (LOUDNESS, BANDPASS, PEAK) to inspect safety limits vs live changes. Press "ACTIVATE CALIBRATION" to stream the 20Hz–20kHz FFT meter, tune Mother/Father/Adult ceilings, or switch to Signal Chain D3 & Glossary.',
    esHowToInteract:
      'Toca cualquier tarjeta de Delivery Specs para ver límites fijos vs cambios en vivo. Pulsa "ACTIVAR CALIBRACIÓN" para encender el medidor 20Hz–20kHz, ajustar límites Mamá/Papá/Adulto o explorar Cadena D3 y Glosario.',
    enActionLabel: 'Open Studio HUD',
    esActionLabel: 'Ir a Estudio HUD',
  },
  {
    id: 'smart',
    order: '03',
    targetTab: 'smart',
    enTabLabel: 'Smart Nap',
    esTabLabel: 'Smart Nap',
    enTitle: 'Smart Nap AI & Reservoir',
    esTitle: 'Smart Nap IA y Contenedor',
    enSubtitle: 'Room optimization, Duration Trends & Kaleidoscope',
    esSubtitle: 'Optimización de sala, Tendencia y Caleidoscopio',
    enHowToInteract:
      'Describe your room noise or fatigue to get a tailored nap recipe, then explore your Contenedor (Reservoir) of nap hours, the Kaleidoscope visual companion, and the Recharts Duration Trend filtered by day behavior.',
    esHowToInteract:
      'Describe el ruido de tu sala o cansancio para recibir una configuración ideal, y explora el Contenedor de horas, el visualizador Caleidoscopio y la Tendencia de Duración filtrada por comportamiento del día.',
    enActionLabel: 'Open Smart Nap AI',
    esActionLabel: 'Ir a Smart Nap IA',
  },
  {
    id: 'monitors',
    order: '04',
    targetTab: 'monitors',
    enTabLabel: 'Monitors',
    esTabLabel: 'Monitores',
    enTitle: 'Multi-Brancher & Dashboard',
    esTitle: 'Multi-Brancher y Panel',
    enSubtitle: 'Local baby-care monitor sync, Modes & PDF exports',
    esSubtitle: 'Sincronización de monitores, Modos y PDFs',
    enHowToInteract:
      'Pair room monitors or local cameras by area and store brand inside Monitors. Use the top bar Dashboard to switch between AV, Audio Focus, and Visual Only modes, toggle Day/Night themes, or download the Technical PDF & Google Proposal.',
    esHowToInteract:
      'Vincula monitores o cámaras locales por área y marca en Monitores. Usa el Panel superior para alternar entre modo AV, Audio Focus o Solo Visual, tema Día/Noche, o descargar el PDF Técnico y Propuesta Google.',
    enActionLabel: 'Open Monitors',
    esActionLabel: 'Ir a Monitores',
  },
  {
    id: 'miniapp',
    order: '05',
    targetTab: 'miniapp',
    enTabLabel: 'Mini-App',
    esTabLabel: 'Mini-App',
    enTitle: 'Classic Mini-App (HTML)',
    esTitle: 'Mini-App Clásica (HTML)',
    enSubtitle: 'Your uploaded self-contained single-file demo',
    esSubtitle: 'Tu app web de archivo único integrada',
    enHowToInteract:
      'Use the embedded single-file Google Nap mini-app directly inside the workspace: tap duration, ambient noise, and wake chips, start a timer, rate your nap with stars, download its two PDFs, or save the standalone .html file.',
    esHowToInteract:
      'Usa directamente tu mini-app integrada de Google Nap: elige duración, lluvia/océano/ruido blanco y despertar, inicia el temporizador, califica con estrellas, descarga sus 2 PDFs o guarda el archivo .html.',
    enActionLabel: 'Launch Mini-App',
    esActionLabel: 'Abrir Mini-App',
  },
];

export function getIntroStep(stepId: MainWorkspaceTab): IntroWalkthroughStep {
  return APP_INTRO_STEPS.find((s) => s.id === stepId) ?? APP_INTRO_STEPS[0];
}

export function getNextIntroStepId(
  current: MainWorkspaceTab,
  direction: 'next' | 'prev',
): MainWorkspaceTab {
  const index = APP_INTRO_STEPS.findIndex((s) => s.id === current);
  const safeIndex = index >= 0 ? index : 0;
  const nextIndex =
    direction === 'next'
      ? (safeIndex + 1) % APP_INTRO_STEPS.length
      : (safeIndex - 1 + APP_INTRO_STEPS.length) % APP_INTRO_STEPS.length;
  return APP_INTRO_STEPS[nextIndex].id;
}

export function loadIntroDismissed(storage: Storage | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(INTRO_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveIntroDismissed(storage: Storage | null, dismissed: boolean): void {
  if (!storage) return;
  try {
    storage.setItem(INTRO_DISMISSED_KEY, dismissed ? '1' : '0');
  } catch {
    // Ignore storage quota errors
  }
}

export function buildIntroOverviewText(lang: AppLanguage): {
  heading: string;
  subheading: string;
} {
  if (lang === 'en') {
    return {
      heading: 'How to Use Google Nap',
      subheading:
        'An end-to-end procedural sleep sanctuary combining Web Audio DSP, smart room tracking, and your standalone HTML mini-app.',
    };
  }
  return {
    heading: 'Cómo interactuar con Google Nap',
    subheading:
      'Un santuario de descanso procedural que integra síntesis Web Audio DSP, seguimiento inteligente y tu mini-app HTML autocontenida.',
  };
}
