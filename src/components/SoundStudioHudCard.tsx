import {
  AlertTriangle,
  AudioWaveform,
  BookOpen,
  FileDown,
  Film,
  GitBranch,
  Play,
  Sliders,
  Sparkles,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  AMBIENT_OPTIONS,
  ATMOSPHERE_OPTIONS,
  PERSONA_STUDIO_PRESETS,
  applyQuickSoundRefinement,
  clampAtmosphereVolume,
  clampSoundEnhancerConfig,
  getAmbientLabel,
  getAtmosphereLabel,
  type AmbientSoundId,
  type AppLanguage,
  type AppMode,
  type BackgroundAtmosphereId,
  type ListenerPersonaId,
  type NapSettings,
  type NapTelemetry,
  type QuickSoundRefinement,
  type SoundEnhancerConfig,
  type VariationPatternId,
} from '../utils/napLogic';
import {
  DSP_CONCEPT_GLOSSARY,
  FOCUS_MODE_DOCS,
  STUDIO_DELIVERY_SPEC_DOCS,
  evaluateStudioThreeModules,
  exportTechnicalAudioPdf,
  type DeliverySpecKey,
} from '../utils/pdfGuide';
import { AnimatedPanel } from './AnimatedPanel';
import { BinauralGeneratorPanel } from './BinauralGeneratorPanel';
import { type AudioPreviewKind } from './NapSetupCard';
import { RainStormGeneratorPanel } from './RainStormGeneratorPanel';
import { SignalChainDoc } from './SignalChainDoc';

interface SoundStudioHudCardProps {
  settings: NapSettings;
  enhancer: SoundEnhancerConfig;
  lang: AppLanguage;
  mode: AppMode;
  previewMode: AudioPreviewKind;
  audioEngine: NapAudioEngine | null;
  telemetry?: NapTelemetry;
  ownerName?: string;
  onUpdateSettings: (partial: Partial<NapSettings>) => void;
  onUpdateEnhancer: (next: SoundEnhancerConfig) => void;
  onTogglePreview: (kind: 'nap' | 'wake') => void;
  onStartNap: () => void;
}

const STUDIO_INSPIRATIONS: ReadonlyArray<{
  id: string;
  esTitle: string;
  enTitle: string;
  promptEs: string;
  promptEn: string;
  refEs: string;
  refEn: string;
}> = [
  {
    id: 'totoro_forest',
    esTitle: 'Bosque lluvioso suave',
    enTitle: 'Soft Rainy Woodland',
    promptEs: 'Lluvia tibia cayendo entre hojas anchas sin agudos punzantes y brisa muy calma.',
    promptEn: 'Warm soft rain tapping wide woodland leaves with zero sharp hiss and calm breeze.',
    refEs: 'Escena de lluvia en la parada del bosque (Mi vecino Totoro)',
    refEn: 'Forest bus stop rain scene (My Neighbor Totoro)',
  },
  {
    id: 'patagonia_cabin',
    esTitle: 'Cabaña en viento calmo',
    enTitle: 'Calm Cabin Wind',
    promptEs: 'Viento aterciopelado lejano rodeando madera sin zumbido ni silbidos agudos.',
    promptEn: 'Velvety distant wind wrapping a wooden cabin without sub-rumble or whistling peaks.',
    refEs: 'Refugio nocturno en bosque de pinos (Bariloche / Patagonia)',
    refEn: 'Night pine-forest cabin shelter (Patagonia)',
  },
  {
    id: 'quiet_cove',
    esTitle: 'Oleaje nocturno sereno',
    enTitle: 'Serene Night Cove',
    promptEs: 'Olas muy lentas y profundas en bahía cerrada, sin espuma chillona.',
    promptEn: 'Slow, rounded deep bay swells with muted foam and relaxed horizon cadence.',
    refEs: 'Bahía tranquila al anochecer (El Pianista / Costa serena)',
    refEn: 'Quiet twilight coastal cove',
  },
];

const BAR_COLORS = [
  '#06b6d4',
  '#d97706',
  '#10b981',
  '#06b6d4',
  '#d97706',
  '#10b981',
];

export function SoundStudioHudCard({
  settings,
  enhancer,
  lang,
  mode,
  previewMode,
  audioEngine,
  telemetry,
  ownerName = 'Jason Dal Bon',
  onUpdateSettings,
  onUpdateEnhancer,
  onTogglePreview,
  onStartNap,
}: SoundStudioHudCardProps) {
  const en = lang === 'en';
  const [bars, setBars] = useState<number[]>(() =>
    Array.from({ length: 32 }, (_, idx) => 0.22 + ((idx * 19) % 7) * 0.08),
  );
  const [refinementInput, setRefinementInput] = useState('');
  const [customAudioInfo, setCustomAudioInfo] = useState<string | null>(null);
  const [isDesigning, setIsDesigning] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [studioNote, setStudioNote] = useState<string | null>(enhancer.sceneSummary || null);
  const [hudTab, setHudTab] = useState<'studio' | 'chain' | 'glossary'>('studio');
  const [glossaryPdfStatus, setGlossaryPdfStatus] = useState<string | null>(null);
  const [selectedDeliverySpec, setSelectedDeliverySpec] = useState<DeliverySpecKey>('loudness');
  const [calibrationVisualLock, setCalibrationVisualLock] = useState<boolean>(false);
  const [showModulesGuide, setShowModulesGuide] = useState<boolean>(true);
  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (!audioEngine) return;
      const bins = audioEngine.getBinCount();
      if (!freqBufRef.current || freqBufRef.current.length !== bins) {
        freqBufRef.current = new Uint8Array(bins);
      }
      const ok = audioEngine.getFrequencyData(freqBufRef.current);
      if (ok) {
        const data = freqBufRef.current;
        const nextBars: number[] = [];
        for (let i = 0; i < 32; i++) {
          const binIdx = Math.min(bins - 1, Math.floor((i / 32) * Math.max(16, bins * 0.78)));
          const normalized = data[binIdx] / 255;
          nextBars.push(Math.max(0.12, Math.min(1, normalized)));
        }
        setBars(nextBars);
      } else {
        const lowRatio = Math.max(0.25, 1 - enhancer.antiBuzzPercent / 180);
        const highRatio = Math.max(0.18, 1 - enhancer.antiPointyPercent / 135);
        setBars(
          Array.from({ length: 32 }, (_, i) => {
            const slope = i < 8 ? lowRatio : i > 21 ? highRatio : 0.65;
            const wave = 0.28 + Math.sin(i * 0.55) * 0.16 + Math.cos(i * 0.9) * 0.1;
            return Math.max(0.14, Math.min(0.92, wave * slope + 0.12));
          }),
        );
      }
    }, 110);

    return () => window.clearInterval(intervalId);
  }, [audioEngine, enhancer.antiBuzzPercent, enhancer.antiPointyPercent]);

  const metrics = audioEngine?.getStudioMetrics() ?? {
    active: false,
    estimatedLufs: enhancer.maxLoudnessLufs,
    peakDbtp: enhancer.peakCeilingDbtp,
    effectiveLowHz: Math.round(enhancer.lowCutHz + enhancer.antiBuzzPercent * 0.42),
    effectiveHighHz: Math.max(
      900,
      Math.round(enhancer.highCutHz * (1 - (enhancer.calmnessPercent / 100) * 0.42)),
    ),
    sampleRateKhz: 48,
    customRefDurationSec: null,
    customRefSummary: null,
  };

  const calibrationActive =
    mode === 'visual' ? calibrationVisualLock : previewMode === 'nap' || metrics.active;

  const personaMeta = PERSONA_STUDIO_PRESETS[enhancer.listenerPersona];

  const handleSelectPersona = (persona: ListenerPersonaId) => {
    const preset = PERSONA_STUDIO_PRESETS[persona].defaults;
    onUpdateEnhancer(
      clampSoundEnhancerConfig({
        ...enhancer,
        listenerPersona: persona,
        ...preset,
      }),
    );
  };

  const handleQuickRefinement = (kind: QuickSoundRefinement) => {
    const next = applyQuickSoundRefinement(enhancer, kind);
    onUpdateEnhancer(next);
    const messages: Record<QuickSoundRefinement, { es: string; en: string }> = {
      less_pointy: {
        es: `Suavizado anti-punzudo aplicado (${next.antiPointyPercent}%, corte en ${next.highCutHz} Hz).`,
        en: `Softened harsh edges (${next.antiPointyPercent}%, ceiling ${next.highCutHz} Hz).`,
      },
      calmer: {
        es: `Modo más calmo (${next.calmnessPercent}% calma, variación ${next.variationDepthPercent}%).`,
        en: `Calmer contour (${next.calmnessPercent}% calm, ${next.variationDepthPercent}% drift).`,
      },
      less_buzz: {
        es: `Zumbido grave reducido (anti-zumbido ${next.antiBuzzPercent}%, corte ${next.lowCutHz} Hz).`,
        en: `Low buzz reduced (${next.antiBuzzPercent}%, sub-cut ${next.lowCutHz} Hz).`,
      },
      warmer: {
        es: `Calidez envolvente aumentada (${next.warmthPercent}%).`,
        en: `Enveloping warmth boosted (${next.warmthPercent}%).`,
      },
    };
    setStudioNote(en ? messages[kind].en : messages[kind].es);
  };

  const handleUploadReferenceAudio = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !audioEngine) return;
    setStudioError(null);
    const res = await audioEngine.loadCustomReferenceFile(file);
    if (!res.ok) {
      setStudioError(res.error ?? (en ? 'Failed to decode audio file.' : 'No se pudo leer el archivo.'));
      return;
    }
    setCustomAudioInfo(res.summary ?? null);
    onUpdateEnhancer(
      clampSoundEnhancerConfig({
        ...enhancer,
        sceneFileName: file.name,
        customRefActive: true,
        sceneLayerTitle: file.name.replace(/\.[^/.]+$/, '').slice(0, 22).toUpperCase(),
      }),
    );
    setStudioNote(
      en
        ? `Reference audio "${file.name}" loaded through your anti-buzz & anti-harsh enhancer.`
        : `Audio "${file.name}" integrado directamente en la cadena anti-zumbido y calma.`,
    );
  };

  const handleClearReferenceAudio = () => {
    audioEngine?.clearCustomReferenceFile();
    setCustomAudioInfo(null);
    onUpdateEnhancer(
      clampSoundEnhancerConfig({
        ...enhancer,
        sceneFileName: null,
        customRefActive: false,
        sceneLayerTitle: 'CALM MASTER BUS',
      }),
    );
  };

  const handleAiStudioAction = async (actionMode: 'create' | 'refine', customCorrection?: string) => {
    setIsDesigning(true);
    setStudioError(null);
    const noteToSend = (customCorrection ?? refinementInput).trim();
    try {
      const response = await fetch('/api/sound-studio/design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: actionMode,
          lang,
          listenerPersona: enhancer.listenerPersona,
          scenePrompt: enhancer.scenePrompt,
          sceneReference: enhancer.sceneReference,
          refinementNote: noteToSend,
          hasUploadedAudio: Boolean(enhancer.sceneFileName),
          audioAnalysisHint: customAudioInfo ?? '',
          currentConfig: enhancer,
        }),
      });
      const payload = (await response.json()) as Record<string, unknown>;
      if (!response.ok) {
        setStudioError(
          typeof payload.error === 'string'
            ? payload.error
            : en
              ? 'Could not design sound profile right now.'
              : 'No se pudo calibrar el sonido con IA en este momento.',
        );
        return;
      }

      const validAmb = AMBIENT_OPTIONS.some(
        (o) => o.value !== 'custom_amb' && o.value === payload.recommendedAmbient,
      )
        ? (payload.recommendedAmbient as AmbientSoundId)
        : settings.amb;
      const validAtm = ATMOSPHERE_OPTIONS.some((o) => o.value === payload.recommendedAtmosphere)
        ? (payload.recommendedAtmosphere as BackgroundAtmosphereId)
        : settings.atmosphere;
      const validAtmVol =
        typeof payload.atmosphereVol === 'number'
          ? clampAtmosphereVolume(payload.atmosphereVol)
          : settings.atmosphereVol;

      const nextEnhancer = clampSoundEnhancerConfig({
        ...enhancer,
        variationPattern:
          payload.variationPattern === 'steady' ||
          payload.variationPattern === 'breathing_swell' ||
          payload.variationPattern === 'horizon_tide'
            ? payload.variationPattern
            : 'organic_drift',
        variationDepthPercent:
          typeof payload.variationDepthPercent === 'number'
            ? payload.variationDepthPercent
            : enhancer.variationDepthPercent,
        variationCycleSec:
          typeof payload.variationCycleSec === 'number'
            ? payload.variationCycleSec
            : enhancer.variationCycleSec,
        lowCutHz: typeof payload.lowCutHz === 'number' ? payload.lowCutHz : enhancer.lowCutHz,
        highCutHz: typeof payload.highCutHz === 'number' ? payload.highCutHz : enhancer.highCutHz,
        antiPointyPercent:
          typeof payload.antiPointyPercent === 'number'
            ? payload.antiPointyPercent
            : enhancer.antiPointyPercent,
        antiBuzzPercent:
          typeof payload.antiBuzzPercent === 'number'
            ? payload.antiBuzzPercent
            : enhancer.antiBuzzPercent,
        calmnessPercent:
          typeof payload.calmnessPercent === 'number'
            ? payload.calmnessPercent
            : enhancer.calmnessPercent,
        warmthPercent:
          typeof payload.warmthPercent === 'number' ? payload.warmthPercent : enhancer.warmthPercent,
        maxLoudnessLufs:
          typeof payload.maxLoudnessLufs === 'number'
            ? payload.maxLoudnessLufs
            : enhancer.maxLoudnessLufs,
        sceneLayerTitle:
          typeof payload.sceneLayerTitle === 'string' && payload.sceneLayerTitle.trim()
            ? payload.sceneLayerTitle.trim()
            : enhancer.sceneLayerTitle,
        sceneSummary:
          typeof payload.designerNote === 'string' ? payload.designerNote : enhancer.sceneSummary,
      });

      onUpdateEnhancer(nextEnhancer);
      onUpdateSettings({
        amb: validAmb,
        atmosphere: validAtm,
        atmosphereVol: validAtmVol,
      });
      if (typeof payload.designerNote === 'string' && payload.designerNote.trim()) {
        setStudioNote(payload.designerNote);
      }
      if (actionMode === 'refine') {
        setRefinementInput('');
      }
      if (mode !== 'visual' && previewMode !== 'nap') {
        onTogglePreview('nap');
      }
    } catch {
      setStudioError(
        en
          ? 'Network error contacting the JAE Custom Sound Studio AI.'
          : 'Error de red al conectar con el Estudio Sonoro IA.',
      );
    } finally {
      setIsDesigning(false);
    }
  };

  const activeLayers = [
    settings.amb !== 'none' && {
      id: 'amb',
      name: `BASE · ${getAmbientLabel(settings.amb, lang).toUpperCase()}`,
      lufs: `${(enhancer.maxLoudnessLufs - 3.2).toFixed(1)} LUFS`,
      band: `${metrics.effectiveLowHz}Hz–${(metrics.effectiveHighHz / 1000).toFixed(1)}kHz`,
    },
    settings.atmosphere !== 'none' && {
      id: 'atm',
      name: `ATMOSPHERE · ${getAtmosphereLabel(settings.atmosphere, lang).toUpperCase()}`,
      lufs: `${(enhancer.maxLoudnessLufs - 5.5).toFixed(1)} LUFS`,
      band: `${Math.max(80, metrics.effectiveLowHz)}Hz–${Math.min(2.2, metrics.effectiveHighHz / 1000).toFixed(1)}kHz`,
    },
    settings.mus !== 'none' && {
      id: 'mus',
      name: 'PENTATONIC LULLABY',
      lufs: `${(enhancer.maxLoudnessLufs - 7.8).toFixed(1)} LUFS`,
      band: '130Hz–1.2kHz',
    },
    settings.noiseShield !== 'off' && {
      id: 'shield',
      name: `NOISE SHIELD (${settings.noiseShield.toUpperCase()})`,
      lufs: `${(enhancer.maxLoudnessLufs - 6.0).toFixed(1)} LUFS`,
      band: `${metrics.effectiveLowHz}–420Hz`,
    },
    enhancer.customRefActive &&
      enhancer.sceneFileName && {
        id: 'ref',
        name: `REF AUDIO · ${enhancer.sceneLayerTitle}`,
        lufs: `${(enhancer.maxLoudnessLufs - 4.0).toFixed(1)} LUFS`,
        band: `${metrics.effectiveLowHz}Hz–${(metrics.effectiveHighHz / 1000).toFixed(1)}kHz`,
      },
  ].filter(Boolean) as Array<{ id: string; name: string; lufs: string; band: string }>;

  const studioModulesSummary = useMemo(
    () =>
      evaluateStudioThreeModules({
        settings,
        enhancer,
        effectiveLowHz: metrics.effectiveLowHz,
        effectiveHighHz: metrics.effectiveHighHz,
        estimatedLufs: metrics.estimatedLufs,
        sampleRateKhz: metrics.sampleRateKhz,
        mode,
        calibrationActive,
        activeLayerCount: activeLayers.length,
      }),
    [
      activeLayers.length,
      calibrationActive,
      enhancer,
      metrics.effectiveHighHz,
      metrics.effectiveLowHz,
      metrics.estimatedLufs,
      metrics.sampleRateKhz,
      mode,
      settings,
    ],
  );

  const activeSpecDoc =
    STUDIO_DELIVERY_SPEC_DOCS.find((s) => s.id === selectedDeliverySpec) ??
    STUDIO_DELIVERY_SPEC_DOCS[1];

  const handleActivateCalibration = () => {
    if (mode === 'visual') {
      const next = !calibrationVisualLock;
      setCalibrationVisualLock(next);
      setStudioNote(
        next
          ? en
            ? 'Calibration staged silently in Visual Only mode: all 3 Studio modules locked to current bandpass & LUFS targets.'
            : 'Calibración lista en modo Solo Visual: los 3 módulos fijan tu ventana pasa-banda y LUFS en silencio.'
          : en
            ? 'Silent Calibration returned to standby.'
            : 'Calibración silenciosa regresada a espera.',
      );
      return;
    }
    const willActivate = previewMode !== 'nap';
    onTogglePreview('nap');
    setStudioNote(
      willActivate
        ? en
          ? `Calibration activated across all 3 modules: live FFT metering locked below ${enhancer.maxLoudnessLufs} LUFS (${metrics.effectiveLowHz}Hz–${(metrics.effectiveHighHz / 1000).toFixed(1)}kHz).`
          : `Calibración activada en los 3 módulos: espectro FFT en vivo bajo ${enhancer.maxLoudnessLufs} LUFS (${metrics.effectiveLowHz}Hz–${(metrics.effectiveHighHz / 1000).toFixed(1)}kHz).`
        : en
          ? 'Calibration returned to standby target mode.'
          : 'Calibración pausada en modo objetivo de espera.',
    );
  };

  return (
    <section
      data-testid="sound-studio-hud"
      aria-labelledby="sound-studio-heading"
      className="rounded-3xl border border-[#262536] bg-[#100f18] p-4 sm:p-5 text-[#eceaf4] shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#232232]">
        <div className="flex items-center gap-2">
          <AudioWaveform className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h2 id="sound-studio-heading" className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#eceaf4]">
            {en ? 'JAE Custom · Sound Enhancer & Studio HUD' : 'JAE Custom · Mejorador & Estudio HUD'}
          </h2>
        </div>

        <button
          type="button"
          disabled={mode === 'visual'}
          onClick={() => onTogglePreview('nap')}
          className={`font-mono inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-[11px] font-semibold uppercase tracking-[0.08em] transition disabled:opacity-45 ${
            previewMode === 'nap'
              ? 'border-[#10b981] bg-[#10b981]/20 text-[#34d399]'
              : 'border-[#2f2e42] bg-[#171624] text-[#eceaf4] hover:border-cyan-400/60'
          }`}
        >
          {previewMode === 'nap' ? (
            <>
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>{en ? 'STOP MONITOR' : 'DETENER MONITOR'}</span>
            </>
          ) : (
            <>
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>{en ? 'AUDITION CHAIN' : 'ESCUCHAR CADENA'}</span>
            </>
          )}
        </button>
      </div>

      {/* Studio HUD Sub-Navigation: Studio DSP · D3 Signal Chain · Audio Glossary */}
      <div
        role="tablist"
        aria-label={en ? 'Studio HUD sections' : 'Secciones de Estudio HUD'}
        className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-[#232234] bg-[#13121c] p-1"
      >
        {(
          [
            {
              id: 'studio',
              testId: 'studio-tab-dsp',
              es: 'Estudio DSP',
              en: 'Studio DSP',
              Icon: Sliders,
            },
            {
              id: 'chain',
              testId: 'studio-tab-chain',
              es: 'Cadena D3',
              en: 'Signal Chain',
              Icon: GitBranch,
            },
            {
              id: 'glossary',
              testId: 'studio-tab-glossary',
              es: 'Glosario',
              en: 'Glossary',
              Icon: BookOpen,
            },
          ] as const
        ).map((tab) => {
          const active = hudTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={tab.testId}
              onClick={() => setHudTab(tab.id)}
              className={`font-ui flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition ${
                active
                  ? 'border border-cyan-500/45 bg-cyan-500/18 text-cyan-200'
                  : 'text-[#9b99b2] hover:text-[#eceaf4]'
              }`}
            >
              <tab.Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{en ? tab.en : tab.es}</span>
            </button>
          );
        })}
      </div>

      <AnimatedPanel
        activeKey={hudTab}
        exitMs={160}
        render={(activeHudTab) => (
          <>
      {activeHudTab === 'studio' && (
        <div role="tabpanel">
      {/* MODULE 1: DELIVERY SPECS */}
      <div
        data-testid="studio-module-delivery-specs"
        className="mt-4 rounded-2xl border border-[#232234] bg-[#13121c] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f43f5e]">
              DELIVERY SPECS
            </span>
            <span className="font-mono text-[10px] text-[#9b99b2]">
              {studioModulesSummary.reactiveSpecCount}/6 {en ? 'live' : 'en vivo'} ·{' '}
              {studioModulesSummary.lockedSpecCount} {en ? 'locked' : 'fijos'}
            </span>
          </div>
          <span className="font-mono rounded-md bg-[#f5f3ff] px-2 py-0.5 text-[11px] font-bold text-[#100f18]">
            {calibrationActive ? 'AAA · CALIBRATED' : 'AAA'}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(
            [
              { key: 'format', label: 'FORMAT', value: 'WebAudio 32f', reactive: false },
              {
                key: 'loudness',
                label: 'LOUDNESS',
                value: calibrationActive
                  ? `${metrics.estimatedLufs} LUFS`
                  : `${enhancer.maxLoudnessLufs} LUFS`,
                reactive: true,
              },
              { key: 'peak', label: 'PEAK', value: `${enhancer.peakCeilingDbtp} dBTP`, reactive: false },
              {
                key: 'stereo',
                label: 'STEREO',
                value: studioModulesSummary.stereoModeLabel,
                reactive: true,
              },
              {
                key: 'listener',
                label: en ? 'LISTENER' : 'PERFIL',
                value: en ? personaMeta.enLabel.split(' ')[0] : personaMeta.esLabel.split(' ')[0],
                reactive: true,
              },
              {
                key: 'bandpass',
                label: 'BANDPASS',
                value: `${metrics.effectiveLowHz}–${(metrics.effectiveHighHz / 1000).toFixed(1)}k`,
                reactive: true,
              },
            ] as const
          ).map((item) => {
            const selected = selectedDeliverySpec === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-testid={`delivery-spec-${item.key}`}
                aria-pressed={selected}
                onClick={() => setSelectedDeliverySpec(item.key)}
                className={`rounded-xl border px-3 py-2.5 text-center transition ${
                  selected
                    ? 'border-[#f43f5e]/60 bg-[#1d1828]'
                    : 'border-[#252436] bg-[#171624] hover:border-[#3c3a56]'
                }`}
              >
                <span className="font-mono block text-[10px] tracking-[0.14em] text-[#8d8ba3]">
                  {item.label}
                </span>
                <span className="font-mono mt-0.5 block text-xs sm:text-sm font-semibold text-[#f3f2fa] tabular-nums">
                  {item.value}
                </span>
                <span
                  className={`font-mono mt-0.5 block text-[9px] uppercase tracking-wider ${
                    item.reactive ? 'text-cyan-300/90' : 'text-amber-300/85'
                  }`}
                >
                  {item.reactive ? (en ? 'LIVE' : 'VIVO') : en ? 'LOCKED' : 'FIJO'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Delivery Spec Explanation */}
        <div
          data-testid="delivery-spec-explainer"
          className="mt-2.5 rounded-xl border border-[#252436] bg-[#100f18] px-3 py-2.5 text-xs"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-ui font-semibold text-[#f3f2fa]">
              {activeSpecDoc.code} · {en ? activeSpecDoc.enTitle : activeSpecDoc.esTitle}
            </span>
            <span
              className={`font-mono text-[10px] uppercase tracking-wider ${
                activeSpecDoc.mutability === 'reactive' ? 'text-cyan-300' : 'text-amber-300'
              }`}
            >
              {activeSpecDoc.mutability === 'reactive'
                ? en
                  ? 'Tracks live changes'
                  : 'Cambia en vivo'
                : en
                  ? 'Safety-locked guard'
                  : 'Resguardo fijo'}
            </span>
          </div>
          <p className="font-ui mt-1 leading-relaxed text-[#c7c5da]">
            {en ? activeSpecDoc.enRole : activeSpecDoc.esRole}
          </p>
          <p className="font-ui mt-1 leading-relaxed text-[#9b99b2]">
            <strong className="text-[#eceaf4]">
              {en ? 'Change response:' : 'Respuesta al cambio:'}
            </strong>{' '}
            {en ? activeSpecDoc.enReactsTo : activeSpecDoc.esReactsTo}
          </p>
          <p className="font-mono mt-1 text-[10px] text-[#8d8ba3]">
            {en ? activeSpecDoc.enEngineeringNote : activeSpecDoc.esEngineeringNote}
          </p>
        </div>
      </div>

      {/* MODULE 2: SIGNAL CHAIN HUD + ACTIVATABLE CALIBRATION SPECTRUM */}
      <div
        data-testid="studio-module-signal-chain"
        className="mt-3 rounded-2xl border border-[#232234] bg-[#13121c] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#eab308]">
            SIGNAL CHAIN HUD
          </span>
          <span className="font-mono text-[10px] text-[#9b99b2]">
            {en ? '4 live stages · updates instantaneously' : '4 etapas en vivo · cambio inmediato'}
          </span>
        </div>

        <div className="mt-2.5 space-y-1.5 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#252436] bg-[#161522] px-3 py-2">
            <span className="font-semibold text-cyan-400">INPUT</span>
            <span className="truncate text-[#d5d3e5]">
              {getAmbientLabel(settings.amb, lang)} → {getAtmosphereLabel(settings.atmosphere, lang)}
              {enhancer.sceneFileName ? ` + ${enhancer.sceneFileName}` : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#252436] bg-[#161522] px-3 py-2">
            <span className="font-semibold text-amber-400">MIX</span>
            <span className="text-right text-[11px] sm:text-xs text-[#d5d3e5]">
              {en
                ? `Anti-Sharp ${enhancer.antiPointyPercent}% · Anti-Buzz ${enhancer.antiBuzzPercent}% · Calm ${enhancer.calmnessPercent}%`
                : `Anti-Punzudo ${enhancer.antiPointyPercent}% · Anti-Zumbido ${enhancer.antiBuzzPercent}% · Calma ${enhancer.calmnessPercent}%`}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#252436] bg-[#161522] px-3 py-2">
            <span className="font-semibold text-emerald-400">SUM</span>
            <span className="truncate text-[#d5d3e5]">
              {enhancer.variationPattern} ({enhancer.variationDepthPercent}%) · {enhancer.minLoudnessLufs}..{enhancer.maxLoudnessLufs} LUFS
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#252436] bg-[#161522] px-3 py-2">
            <span className="font-semibold text-pink-400">OUT</span>
            <span className="truncate text-[#d5d3e5]">
              {metrics.effectiveLowHz}Hz–{metrics.effectiveHighHz}Hz · Limiter {enhancer.peakCeilingDbtp} dBTP
            </span>
          </div>
        </div>

        {/* CALIBRATION SPECTRUM BAR STRIP + ACTIVATION CONTROL */}
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9f9db5]">
                CALIBRATION · 20Hz–20kHz
              </span>
              <span className="font-ui text-[11px] text-[#8d8ba3]">
                {en
                  ? studioModulesSummary.calibrationStatusEn
                  : studioModulesSummary.calibrationStatusEs}
              </span>
            </div>

            <button
              type="button"
              data-testid="activate-calibration-btn"
              aria-pressed={calibrationActive}
              onClick={handleActivateCalibration}
              className={`font-mono inline-flex min-h-[32px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition ${
                calibrationActive
                  ? 'bg-[#10b981] text-[#051a11]'
                  : 'border border-[#10b981]/60 bg-[#10b981]/15 text-[#34d399] hover:bg-[#10b981]/25'
              }`}
            >
              <span>
                {calibrationActive
                  ? mode === 'visual'
                    ? en
                      ? 'CALIBRATION STAGED'
                      : 'CALIBRACIÓN LISTA'
                    : 'LIVE LOCKED'
                  : en
                    ? 'ACTIVATE CALIBRATION'
                    : 'ACTIVAR CALIBRACIÓN'}
              </span>
            </button>
          </div>

          <div
            className="mt-2.5 flex h-12 items-end gap-1"
            aria-label={en ? '20Hz to 20kHz studio calibration spectrum' : 'Espectro de calibración 20Hz a 20kHz'}
          >
            {bars.map((val, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-full transition-all duration-100"
                style={{
                  height: `${Math.round(val * 100)}%`,
                  backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                  opacity: calibrationActive ? 0.96 : 0.65,
                }}
              />
            ))}
          </div>

          <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#7c7a94]">
            <span>20Hz</span>
            <span>1kHz</span>
            <span>20kHz</span>
          </div>

          <div className="mt-2.5 flex justify-end">
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#262536] bg-[#14131e] px-3 py-1 font-mono text-[10px] tracking-[0.08em] text-[#b3b1c7] tabular-nums">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  calibrationActive ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                aria-hidden="true"
              />
              <span>
                SYSTEM NOMINAL · {metrics.estimatedLufs} LUFS · {metrics.sampleRateKhz}k ·{' '}
                <strong className={calibrationActive ? 'text-emerald-400' : 'text-cyan-400'}>
                  {calibrationActive ? 'CALIBRATED' : 'STANDBY'}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* MODULE 3: SFX LAYERS - HUD VIEW */}
      <div
        data-testid="studio-module-sfx-layers"
        className="mt-3 rounded-2xl border border-[#232234] bg-[#13121c] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#10b981]">
            SFX LAYERS - HUD VIEW
          </span>
          <span className="font-mono text-[10px] tabular-nums text-[#9b99b2]">
            {activeLayers.length} {en ? 'active bus(es)' : 'capa(s) activas'}
          </span>
        </div>

        <div className="mt-2.5 space-y-1.5 font-mono text-xs">
          {activeLayers.length === 0 ? (
            <div className="rounded-xl border border-[#252436] bg-[#161522] px-3 py-2 text-[#8d8ba3]">
              {en ? 'NO ACTIVE AUDIO LAYERS SELECTED' : 'SIN CAPAS DE AUDIO ACTIVAS'}
            </div>
          ) : (
            activeLayers.map((layer) => (
              <div
                key={layer.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#252436] bg-[#161522] px-3 py-2"
              >
                <span className="flex items-center gap-2 font-medium text-[#eceaf4]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      calibrationActive ? 'bg-emerald-400' : 'bg-cyan-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{layer.name}</span>
                </span>
                <span className="tabular-nums text-[11px] text-[#9b99b2]">
                  {layer.lufs} · {layer.band}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Calibration Activation Explanation under SFX Layers */}
        <div
          data-testid="sfx-calibration-explanation"
          className="mt-2.5 rounded-xl border border-[#252436] bg-[#100f18] px-3 py-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              {calibrationActive
                ? en
                  ? 'Calibration Active Under SFX Layers'
                  : 'Calibración Activa en Capas SFX'
                : en
                  ? 'What Calibration Activation Does Under SFX'
                  : 'Qué hace activar Calibración en Capas SFX'}
            </span>
            {!calibrationActive && (
              <button
                type="button"
                onClick={handleActivateCalibration}
                className="font-mono text-[10px] font-semibold text-cyan-300 underline-offset-2 hover:underline"
              >
                {en ? 'Activate now' : 'Activar ahora'}
              </button>
            )}
          </div>
          <p className="font-ui mt-1 leading-relaxed text-[#b9b7cc]">
            {en ? studioModulesSummary.sfxActivationEn : studioModulesSummary.sfxActivationEs}
          </p>
        </div>

        {/* Three Modules Change-Tracking Comparison */}
        <div className="mt-2.5 border-t border-[#252436] pt-2.5">
          <button
            type="button"
            data-testid="toggle-modules-explainer"
            aria-expanded={showModulesGuide}
            onClick={() => setShowModulesGuide((v) => !v)}
            className="font-ui flex w-full items-center justify-between text-left text-xs font-medium text-[#d5d3e5] hover:text-white"
          >
            <span>
              {en
                ? 'Do the 3 Studio HUD modules reflect live change?'
                : '¿Reflejan cambio en vivo los 3 módulos del Estudio HUD?'}
            </span>
            <span className="font-mono text-[10px] text-cyan-300">
              {showModulesGuide ? (en ? 'Hide' : 'Ocultar') : en ? 'Show' : 'Ver'}
            </span>
          </button>

          {showModulesGuide && (
            <div data-testid="studio-modules-change-guide" className="mt-2 space-y-2">
              {studioModulesSummary.modules.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-xl border border-[#252436] bg-[#100f18] px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#eceaf4]">
                      {en ? mod.enTitle : mod.esTitle}
                    </span>
                    <span className="font-mono text-[10px] text-cyan-300">
                      {en ? mod.enStatusLabel : mod.esStatusLabel}
                    </span>
                  </div>
                  <p className="font-ui mt-1 leading-relaxed text-[#b9b7cc]">
                    {en ? mod.enResemblesChange : mod.esResemblesChange}
                  </p>
                  <p className="font-ui mt-0.5 text-[11px] text-[#8d8ba3]">
                    {en ? mod.enCalibrationEffect : mod.esCalibrationEffect}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PROCEDURAL ALPHA & THETA BINAURAL BEAT GENERATOR */}
      <BinauralGeneratorPanel
        enhancer={enhancer}
        lang={lang}
        mode={mode}
        volumePercent={settings.vol}
        audioEngine={audioEngine}
        onUpdateEnhancer={onUpdateEnhancer}
      />

      {/* SYNTHETIC RAIN & DISTANT STORM GENERATOR */}
      <RainStormGeneratorPanel
        enhancer={enhancer}
        lang={lang}
        mode={mode}
        volumePercent={settings.vol}
        audioEngine={audioEngine}
        onUpdateEnhancer={onUpdateEnhancer}
      />

      {/* PERCEPTUAL ROLE, VARIATION PATTERNS & RANGE LIMITS */}
      <div className="mt-4 rounded-2xl border border-[#232234] bg-[#151420] p-3.5">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <h3 className="font-ui text-sm font-semibold text-[#f3f2fa]">
            {en
              ? 'Perceptual Listener Limits & Sound Variation Patterns'
              : 'Límites por Percepción y Patrones de Variación Sonora'}
          </h3>
        </div>
        <p className="font-ui mt-1 text-xs text-[#9b99b2]">
          {en ? personaMeta.enDesc : personaMeta.esDesc}
        </p>

        {/* Listener Role Selector */}
        <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          {(['mother', 'father', 'adult_self'] as const).map((pid) => {
            const p = PERSONA_STUDIO_PRESETS[pid];
            const selected = enhancer.listenerPersona === pid;
            return (
              <button
                key={pid}
                type="button"
                aria-pressed={selected}
                onClick={() => handleSelectPersona(pid)}
                className={`font-ui min-h-[42px] rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  selected
                    ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                    : 'border-[#272638] bg-[#191826] text-[#d5d3e5] hover:border-[#3e3c59]'
                }`}
              >
                {en ? p.enLabel : p.esLabel}
              </button>
            );
          })}
        </div>

        {/* Variation Patterns */}
        <div className="mt-3">
          <span className="font-ui block text-[11px] uppercase tracking-[0.08em] text-[#9b99b2]">
            {en ? 'Variation Pattern' : 'Patrón de variación sonora'}
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'steady', es: 'Continuo fijo', en: 'Steady' },
                { id: 'breathing_swell', es: 'Respiración suave', en: 'Breathing Swell' },
                { id: 'organic_drift', es: 'Deriva orgánica', en: 'Organic Drift' },
                { id: 'horizon_tide', es: 'Marea horizonte', en: 'Horizon Tide' },
              ] as const
            ).map((pat) => {
              const selected = enhancer.variationPattern === pat.id;
              return (
                <button
                  key={pat.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onUpdateEnhancer(
                      clampSoundEnhancerConfig({
                        ...enhancer,
                        variationPattern: pat.id as VariationPatternId,
                      }),
                    )
                  }
                  className={`font-ui min-h-[36px] rounded-lg border px-2.5 text-xs transition ${
                    selected
                      ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200'
                      : 'border-[#272638] text-[#c7c5da] hover:border-[#3e3c59]'
                  }`}
                >
                  {en ? pat.en : pat.es}
                </button>
              );
            })}
          </div>
        </div>

        {/* Range Limits Grid */}
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="flex justify-between font-ui text-xs">
              <span className="text-[#9b99b2]">
                {en ? 'Max Loudness Ceiling' : 'Límite máximo (LUFS)'}
              </span>
              <span className="font-mono text-[#eceaf4]">{enhancer.maxLoudnessLufs} LUFS</span>
            </div>
            <input
              type="range"
              min={-24}
              max={-12}
              value={enhancer.maxLoudnessLufs}
              onChange={(e) =>
                onUpdateEnhancer(
                  clampSoundEnhancerConfig({
                    ...enhancer,
                    maxLoudnessLufs: Number(e.target.value),
                  }),
                )
              }
              className="mt-1 h-7 w-full cursor-pointer accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between font-ui text-xs">
              <span className="text-[#9b99b2]">
                {en ? 'Min Floor (LUFS)' : 'Piso mínimo (LUFS)'}
              </span>
              <span className="font-mono text-[#eceaf4]">{enhancer.minLoudnessLufs} LUFS</span>
            </div>
            <input
              type="range"
              min={-36}
              max={-16}
              value={enhancer.minLoudnessLufs}
              onChange={(e) =>
                onUpdateEnhancer(
                  clampSoundEnhancerConfig({
                    ...enhancer,
                    minLoudnessLufs: Number(e.target.value),
                  }),
                )
              }
              className="mt-1 h-7 w-full cursor-pointer accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between font-ui text-xs">
              <span className="text-[#9b99b2]">
                {en ? 'Variation Range' : 'Rango de variación'}
              </span>
              <span className="font-mono text-[#eceaf4]">{enhancer.variationDepthPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={65}
              value={enhancer.variationDepthPercent}
              onChange={(e) =>
                onUpdateEnhancer(
                  clampSoundEnhancerConfig({
                    ...enhancer,
                    variationDepthPercent: Number(e.target.value),
                  }),
                )
              }
              className="mt-1 h-7 w-full cursor-pointer accent-emerald-400"
            />
          </div>

          <div>
            <div className="flex justify-between font-ui text-xs">
              <span className="text-[#9b99b2]">
                {en ? 'High Softness Limit' : 'Techo agudo (suavidad)'}
              </span>
              <span className="font-mono text-[#eceaf4]">{enhancer.highCutHz} Hz</span>
            </div>
            <input
              type="range"
              min={1000}
              max={8000}
              step={100}
              value={enhancer.highCutHz}
              onChange={(e) =>
                onUpdateEnhancer(
                  clampSoundEnhancerConfig({
                    ...enhancer,
                    highCutHz: Number(e.target.value),
                  }),
                )
              }
              className="mt-1 h-7 w-full cursor-pointer accent-amber-400"
            />
          </div>
        </div>
      </div>

      {/* FILM / REAL-PLACE SOUND DESIGNER + OPTIONAL AUDIO UPLOAD + REFINEMENTS */}
      <div className="mt-3 rounded-2xl border border-[#232234] bg-[#151420] p-3.5">
        <div className="flex items-center gap-2">
          <Film className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h3 className="font-ui text-sm font-semibold text-[#f3f2fa]">
            {en
              ? 'Movie / Place Sound Designer & Parameter Correction'
              : 'Diseñador de Sonido por Película / Lugar y Corrección Fina'}
          </h3>
        </div>
        <p className="font-ui mt-1 text-xs text-[#9b99b2]">
          {en
            ? 'Describe the atmosphere, link a film scene or place you visited, optionally attach an audio clip, and refine harshness or hum.'
            : 'Describe el sonido, conéctalo con una película o lugar donde estuviste, adjunta un audio si tienes y corrige si suena punzudo o con zumbido.'}
        </p>

        {/* Inspiration presets */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {STUDIO_INSPIRATIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onUpdateEnhancer(
                  clampSoundEnhancerConfig({
                    ...enhancer,
                    scenePrompt: en ? item.promptEn : item.promptEs,
                    sceneReference: en ? item.refEn : item.refEs,
                  }),
                )
              }
              className="font-ui min-h-[32px] rounded-lg border border-[#28273a] bg-[#1a1929] px-2.5 text-[11px] text-[#c7c5da] transition hover:border-cyan-400/50"
            >
              {en ? item.enTitle : item.esTitle}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="scene-sound-desc" className="font-ui block text-xs text-[#9b99b2]">
              {en ? 'Describe the sound' : 'Describe el tipo de sonido'}
            </label>
            <input
              id="scene-sound-desc"
              type="text"
              maxLength={280}
              value={enhancer.scenePrompt}
              onChange={(e) =>
                onUpdateEnhancer(
                  clampSoundEnhancerConfig({ ...enhancer, scenePrompt: e.target.value }),
                )
              }
              placeholder={
                en
                  ? 'e.g. Calm pine wind, rounded distant waves...'
                  : 'Ej. Brisa calma en pinos, olas redondas sin zumbido...'
              }
              className="font-ui mt-1 min-h-[40px] w-full rounded-xl border border-[#2a293c] bg-[#100f18] px-3 text-xs text-[#f3f2fa] placeholder:text-[#65637c] focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="scene-film-place" className="font-ui block text-xs text-[#9b99b2]">
              {en ? 'Movie scene or place example' : 'Película o lugar de ejemplo'}
            </label>
            <input
              id="scene-film-place"
              type="text"
              maxLength={160}
              value={enhancer.sceneReference}
              onChange={(e) =>
                onUpdateEnhancer(
                  clampSoundEnhancerConfig({ ...enhancer, sceneReference: e.target.value }),
                )
              }
              placeholder={
                en
                  ? 'e.g. Totoro rain scene / Cabin in Bariloche'
                  : 'Ej. Lluvia en Totoro / Cabaña en Bariloche'
              }
              className="font-ui mt-1 min-h-[40px] w-full rounded-xl border border-[#2a293c] bg-[#100f18] px-3 text-xs text-[#f3f2fa] placeholder:text-[#65637c] focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Optional Audio File Upload */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#272638] bg-[#12111b] px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="studio-ref-audio"
              className="font-ui inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#323047] bg-[#1a1929] px-2.5 text-xs font-medium text-[#eceaf4] hover:border-cyan-400/60"
            >
              <Upload className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              <span>{en ? 'Attach audio clip (optional)' : 'Subir audio de muestra (opcional)'}</span>
            </label>
            <input
              id="studio-ref-audio"
              type="file"
              accept="audio/*"
              onChange={handleUploadReferenceAudio}
              className="sr-only"
            />
            {enhancer.sceneFileName && (
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
                <span>{enhancer.sceneFileName}</span>
                <button
                  type="button"
                  onClick={handleClearReferenceAudio}
                  aria-label={en ? 'Remove audio clip' : 'Quitar audio'}
                  className="rounded p-0.5 text-[#9b99b2] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {enhancer.sceneFileName && (
            <div className="flex items-center gap-2">
              <span className="font-ui text-[11px] text-[#9b99b2]">
                {en ? 'Clip mix' : 'Mezcla clip'} {enhancer.customRefMixPercent}%
              </span>
              <input
                type="range"
                min={5}
                max={100}
                value={enhancer.customRefMixPercent}
                onChange={(e) =>
                  onUpdateEnhancer(
                    clampSoundEnhancerConfig({
                      ...enhancer,
                      customRefMixPercent: Number(e.target.value),
                    }),
                  )
                }
                className="h-6 w-24 cursor-pointer accent-emerald-400"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={isDesigning}
          onClick={() => handleAiStudioAction('create')}
          className="font-ui mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0891b2] to-[#10b981] px-4 text-xs font-semibold text-[#061317] shadow-sm transition hover:opacity-95 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>
            {isDesigning
              ? en
                ? 'Synthesizing & calibrating soundscape…'
                : 'Recreando y calibrando paisaje sonoro…'
              : en
                ? 'Recreate & Calibrate Sound from Film / Place'
                : 'Recrear y calibrar sonido desde película / lugar'}
          </span>
        </button>

        {/* Parameter Corrections ("no tan punzudo", "más calmo", "sin tanto zumbido") */}
        <div className="mt-4 border-t border-[#252436] pt-3">
          <span className="font-ui block text-xs font-medium text-[#d5d3e5]">
            {en
              ? 'Instant Acoustic Corrections & Fine Refinement'
              : 'Correcciones rápidas y ajuste fino de parámetros'}
          </span>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'less_pointy', es: 'Menos punzudo', en: 'Less sharp / pointy' },
                { id: 'calmer', es: 'Más calmo', en: 'Calmer' },
                { id: 'less_buzz', es: 'Sin tanto zumbido', en: 'Less rumble / buzz' },
                { id: 'warmer', es: 'Más cálido', en: 'Warmer' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleQuickRefinement(btn.id)}
                className="font-ui min-h-[36px] rounded-lg border border-[#302f46] bg-[#1a1929] px-3 text-xs font-medium text-[#eceaf4] transition hover:border-amber-400/70"
              >
                {en ? btn.en : btn.es}
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 font-ui text-[11px]">
            <div>
              <div className="flex justify-between text-[#9b99b2]">
                <span>{en ? 'Anti-Sharp' : 'Anti-punzudo'}</span>
                <span className="font-mono text-[#eceaf4]">{enhancer.antiPointyPercent}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={enhancer.antiPointyPercent}
                onChange={(e) =>
                  onUpdateEnhancer(
                    clampSoundEnhancerConfig({
                      ...enhancer,
                      antiPointyPercent: Number(e.target.value),
                    }),
                  )
                }
                className="mt-1 h-6 w-full cursor-pointer accent-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[#9b99b2]">
                <span>{en ? 'Calmness' : 'Calma'}</span>
                <span className="font-mono text-[#eceaf4]">{enhancer.calmnessPercent}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={enhancer.calmnessPercent}
                onChange={(e) =>
                  onUpdateEnhancer(
                    clampSoundEnhancerConfig({
                      ...enhancer,
                      calmnessPercent: Number(e.target.value),
                    }),
                  )
                }
                className="mt-1 h-6 w-full cursor-pointer accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[#9b99b2]">
                <span>{en ? 'Anti-Buzz' : 'Anti-zumbido'}</span>
                <span className="font-mono text-[#eceaf4]">{enhancer.antiBuzzPercent}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={enhancer.antiBuzzPercent}
                onChange={(e) =>
                  onUpdateEnhancer(
                    clampSoundEnhancerConfig({
                      ...enhancer,
                      antiBuzzPercent: Number(e.target.value),
                    }),
                  )
                }
                className="mt-1 h-6 w-full cursor-pointer accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[#9b99b2]">
                <span>{en ? 'Warmth' : 'Calidez'}</span>
                <span className="font-mono text-[#eceaf4]">{enhancer.warmthPercent}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={enhancer.warmthPercent}
                onChange={(e) =>
                  onUpdateEnhancer(
                    clampSoundEnhancerConfig({
                      ...enhancer,
                      warmthPercent: Number(e.target.value),
                    }),
                  )
                }
                className="mt-1 h-6 w-full cursor-pointer accent-pink-400"
              />
            </div>
          </div>

          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="studio-refine-text" className="sr-only">
              {en ? 'Custom refinement instruction' : 'Instrucción de corrección'}
            </label>
            <input
              id="studio-refine-text"
              type="text"
              maxLength={240}
              value={refinementInput}
              onChange={(e) => setRefinementInput(e.target.value)}
              placeholder={
                en
                  ? 'e.g. Make it less sharp and remove low buzz...'
                  : 'Ej. Haz que no sea tan punzudo y quita el zumbido...'
              }
              className="font-ui min-h-[40px] flex-1 rounded-xl border border-[#2a293c] bg-[#100f18] px-3 text-xs text-[#f3f2fa] placeholder:text-[#65637c] focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              disabled={isDesigning || !refinementInput.trim()}
              onClick={() => handleAiStudioAction('refine')}
              className="font-ui min-h-[40px] rounded-xl border border-amber-400/60 bg-amber-400/15 px-3.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-45"
            >
              {en ? 'Apply AI Fix' : 'Corregir con IA'}
            </button>
          </div>
        </div>

        {studioNote && (
          <p className="font-ui mt-2.5 rounded-xl border border-[#252436] bg-[#12111b] px-3 py-2 text-xs text-cyan-200">
            {studioNote}
          </p>
        )}

        {studioError && (
          <div
            role="alert"
            className="font-ui mt-2.5 flex items-start gap-2 rounded-xl border border-[#f43f5e]/50 bg-[#f43f5e]/15 px-3 py-2 text-xs text-[#fecdd3]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#fb7185]" aria-hidden="true" />
            <span>{studioError}</span>
          </div>
        )}
      </div>
        </div>
      )}

      {activeHudTab === 'chain' && (
        <div role="tabpanel" className="mt-3">
          <SignalChainDoc
            lang={lang}
            mode={mode}
            settings={settings}
            enhancer={enhancer}
            telemetry={telemetry}
            ownerName={ownerName}
            variant="hud"
          />
        </div>
      )}

      {activeHudTab === 'glossary' && (
        <div role="tabpanel" data-testid="studio-glossary-panel" className="mt-3 space-y-3">
          <div className="rounded-2xl border border-[#232234] bg-[#13121c] p-3.5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#eceaf4]">
                  {en
                    ? 'Audio Engineering Glossary (Clear & Educational)'
                    : 'Glosario Claro de Audio y Síntesis Procedural'}
                </h3>
                <p className="font-ui mt-1 text-xs leading-relaxed text-[#9b99b2]">
                  {en
                    ? 'Understand how LFOs, Leak Integrators, Bi-Quad Lowpass filters, and Dual Oscillators work together inside Google Nap.'
                    : 'Comprende con lenguaje sencillo cómo trabajan los LFO, integradores leaky, filtros Bi-Quad Lowpass y osciladores duales dentro de la app.'}
                </p>
              </div>

              <button
                type="button"
                data-testid="glossary-export-pdf-btn"
                onClick={() => {
                  const filename = exportTechnicalAudioPdf({
                    lang,
                    mode,
                    settings,
                    enhancer,
                    telemetry,
                    ownerName,
                  });
                  setGlossaryPdfStatus(
                    en
                      ? `Technical PDF exported: ${filename}`
                      : `Guía técnica PDF descargada: ${filename}`,
                  );
                }}
                className="font-ui inline-flex min-h-[38px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-400/15 px-3 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/25 sm:w-auto"
              >
                <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{en ? 'Download PDF Guide' : 'Descargar Guía PDF'}</span>
              </button>
            </div>

            {glossaryPdfStatus && (
              <p
                role="status"
                className="font-ui mt-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200"
              >
                {glossaryPdfStatus}
              </p>
            )}

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(
                [
                  {
                    id: 'lfo_edu',
                    badge: 'LFO',
                    esTitle: 'LFO (Oscilador de Baja Frecuencia)',
                    enTitle: 'LFO (Low-Frequency Oscillator)',
                    esPlain:
                      'Imagina una mano invisible que sube y baja suavemente el volumen como olas lentas (0.1 Hz en océano o ciclos de 6–45 s aquí) para que el oído nunca sienta un zumbido mecánico.',
                    enPlain:
                      'Think of an invisible hand gently breathing volume like slow sea waves (0.1 Hz in Ocean or 6–45s cycles here) so the sound feels alive rather than mechanical.',
                    liveValue: `${enhancer.variationPattern} · ${enhancer.variationDepthPercent}% / ${enhancer.variationCycleSec}s`,
                  },
                  {
                    id: 'leak_edu',
                    badge: 'IIR',
                    esTitle: 'Integrador Leaky (Ruido Marrón Cálido)',
                    enTitle: 'Leak Integrator (Warm Brown Noise)',
                    esPlain:
                      'Suma muestras aleatorias suaves y deja "escapar" una mínima fracción en cada paso: li = (li-1 + 0.02w) / 1.02. Así construye graves tibios de cuna sin saturar el altavoz.',
                    enPlain:
                      'Accumulates gentle random samples while letting a tiny fraction "leak" away each step: li = (li-1 + 0.02w) / 1.02—creating cozy deep warmth without speaker distortion.',
                    liveValue: 'Brown IIR · fc = 650 Hz',
                  },
                  {
                    id: 'biquad_edu',
                    badge: 'BI-QUAD',
                    esTitle: 'Bi-Quad Lowpass & Bandpass',
                    enTitle: 'Bi-Quad Lowpass & Bandpass',
                    esPlain:
                      'Ventanas acústicas digitales de 2.º orden. El Bandpass (1800 Hz, Q=0.4) moldea gotas de lluvia; el Bi-Quad Lowpass atenúa brillos punzantes arriba de tu corte para cuidar oídos sensibles.',
                    enPlain:
                      'Second-order acoustic windows. Bandpass (1800 Hz, Q=0.4) shapes raindrops; Bi-Quad Lowpass smoothly rolls off sharp highs above your ceiling for sensitive ears.',
                    liveValue: `Highpass ${metrics.effectiveLowHz}Hz · Lowpass ${metrics.effectiveHighHz}Hz`,
                  },
                  {
                    id: 'dual_osc_edu',
                    badge: 'STEREO',
                    esTitle: 'Osciladores Duales Estéreo (Synergy L/R)',
                    enTitle: 'Dual Oscillators (Stereo Synergy L/R)',
                    esPlain:
                      'Dos ondas puras separadas en oído izquierdo y derecho (180/186 Hz para pulso Theta de 6 Hz o 200/210 Hz Alpha de 10 Hz), acompañadas por tono grave 174 Hz.',
                    enPlain:
                      'Two pure sine oscillators split Left/Right (180/186 Hz for a gentle 6 Hz Theta beat, or 200/210 Hz for 10 Hz Alpha), paired with calming 174 Hz grounding.',
                    liveValue: '180/186Hz Δ6Hz · 200/210Hz Δ10Hz',
                  },
                ] as const
              ).map((card) => (
                <article
                  key={card.id}
                  className="rounded-xl border border-[#252436] bg-[#100f18] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono shrink-0 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                      {card.badge}
                    </span>
                    <span className="font-mono truncate text-[10px] tabular-nums text-[#9b99b2]">
                      {card.liveValue}
                    </span>
                  </div>
                  <h4 className="mt-1 text-xs font-semibold text-[#f3f2fa]">
                    {en ? card.enTitle : card.esTitle}
                  </h4>
                  <p className="font-ui mt-1.5 text-xs leading-relaxed text-[#b9b7cc]">
                    {en ? card.enPlain : card.esPlain}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DSP_CONCEPT_GLOSSARY.filter(
                (g) => !['biquad_bandpass', 'leaky_integrator', 'lfo', 'dual_osc'].includes(g.id),
              ).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#252436] bg-[#100f18] p-2.5"
                >
                  <div className="text-xs font-semibold text-amber-200">{item.term}</div>
                  <p className="font-ui mt-1 text-xs leading-relaxed text-[#9b99b2]">
                    {en ? item.enSummary : item.esSummary}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-xl border border-[#252436] bg-[#100f18] p-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                {en ? 'FOCUS MODES (AV · AUDIO · VISUAL)' : 'MODOS DE ENFOQUE (AV · AUDIO · VISUAL)'}
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {FOCUS_MODE_DOCS.map((m) => (
                  <div key={m.id} className="text-xs">
                    <div className="font-semibold text-[#eceaf4]">
                      {en ? m.enTitle : m.esTitle}
                    </div>
                    <p className="font-ui mt-0.5 text-[11px] leading-relaxed text-[#9b99b2]">
                      {en ? m.enDetail : m.esDetail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
          </>
        )}
      />

      <button
        type="button"
        onClick={onStartNap}
        className="mt-4 flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-[#5c6b4e] px-6 py-3 text-base font-medium text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] dark:bg-[#9fb08e] dark:text-[#1d1c19]"
      >
        {en ? '😴 Start Nap with Studio Chain' : '😴 Empezar siesta con Cadena Studio'}
      </button>
    </section>
  );
}
