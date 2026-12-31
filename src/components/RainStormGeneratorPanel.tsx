import { CloudRain, Play, Square, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  clampSoundEnhancerConfig,
  type AppLanguage,
  type AppMode,
  type SoundEnhancerConfig,
} from '../utils/napLogic';
import {
  RAIN_CUTOFF_MAX_HZ,
  RAIN_CUTOFF_MIN_HZ,
  RAIN_STORM_PRESETS,
  clampRainCutoffHz,
  clampRainIntensityPercent,
  clampRainStormMixPercent,
  clampStormIntensityPercent,
  describeRainCutoffTone,
  formatThunderSummary,
  type ThunderEventParams,
} from '../utils/rainStormAudio';

interface RainStormGeneratorPanelProps {
  enhancer: SoundEnhancerConfig;
  lang: AppLanguage;
  mode: AppMode;
  volumePercent: number;
  audioEngine: NapAudioEngine | null;
  onUpdateEnhancer: (next: SoundEnhancerConfig) => void;
}

export function RainStormGeneratorPanel({
  enhancer,
  lang,
  mode,
  volumePercent,
  audioEngine,
  onUpdateEnhancer,
}: RainStormGeneratorPanelProps) {
  const en = lang === 'en';
  const [isAuditioning, setIsAuditioning] = useState(false);
  const [lastThunder, setLastThunder] = useState<ThunderEventParams | null>(
    () => audioEngine?.getLastThunderEvent() ?? null,
  );

  useEffect(() => {
    if (!audioEngine) return;
    setLastThunder(audioEngine.getLastThunderEvent());
    return audioEngine.subscribeThunderEvents((event) => {
      setLastThunder(event);
    });
  }, [audioEngine]);

  useEffect(() => {
    if (mode === 'visual' && isAuditioning) {
      audioEngine?.stopRainStormPreview();
      setIsAuditioning(false);
    }
  }, [audioEngine, isAuditioning, mode]);

  useEffect(() => {
    return () => {
      audioEngine?.stopRainStormPreview();
    };
  }, [audioEngine]);

  const applyUpdate = (partial: Partial<SoundEnhancerConfig>) => {
    const next = clampSoundEnhancerConfig({ ...enhancer, ...partial });
    onUpdateEnhancer(next);
    if (isAuditioning && audioEngine) {
      audioEngine.updateRainStormPreview(next, volumePercent);
    }
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = RAIN_STORM_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    applyUpdate({
      rainStormEnabled: true,
      rainCutoffHz: preset.cutoffHz,
      rainIntensityPercent: preset.rainIntensityPercent,
      stormIntensityPercent: preset.stormIntensityPercent,
      rainStormMixPercent: preset.mixPercent,
    });
  };

  const handleToggleEnabled = () => {
    const nextEnabled = !enhancer.rainStormEnabled;
    if (!nextEnabled && isAuditioning) {
      audioEngine?.stopRainStormPreview();
      setIsAuditioning(false);
    }
    applyUpdate({ rainStormEnabled: nextEnabled });
  };

  const handleToggleAudition = () => {
    if (!audioEngine || mode === 'visual') return;
    if (isAuditioning) {
      audioEngine.stopRainStormPreview();
      setIsAuditioning(false);
      return;
    }
    const nextConfig = enhancer.rainStormEnabled
      ? enhancer
      : clampSoundEnhancerConfig({ ...enhancer, rainStormEnabled: true });
    if (!enhancer.rainStormEnabled) {
      onUpdateEnhancer(nextConfig);
    }
    audioEngine.startRainStormPreview(nextConfig, volumePercent);
    setIsAuditioning(true);
  };

  const handleSoftThunder = () => {
    if (!audioEngine || mode === 'visual') return;
    const event = audioEngine.triggerSoftThunder(enhancer, volumePercent);
    if (event) {
      setLastThunder(event);
    }
  };

  // Compute lowpass visual cutoff curve x-position on log scale (400 Hz – 6000 Hz)
  const logMin = Math.log10(RAIN_CUTOFF_MIN_HZ);
  const logMax = Math.log10(RAIN_CUTOFF_MAX_HZ);
  const cutoffNorm =
    (Math.log10(clampRainCutoffHz(enhancer.rainCutoffHz)) - logMin) / (logMax - logMin);
  const cutoffX = Math.round(28 + cutoffNorm * 192);
  const curvePath = `M 0,14 L ${Math.max(12, cutoffX - 24)},14 Q ${cutoffX + 2},14 ${Math.min(238, cutoffX + 28)},34 L 240,36`;
  const fillPath = `${curvePath} L 240,40 L 0,40 Z`;

  return (
    <section
      data-testid="rain-storm-generator-panel"
      aria-labelledby="rain-storm-generator-heading"
      className="mt-4 rounded-2xl border border-[#232234] bg-[#151420] p-3.5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CloudRain
              className={`h-4 w-4 ${
                enhancer.rainStormEnabled ? 'text-sky-400' : 'text-[#8e8ca8]'
              }`}
              aria-hidden="true"
            />
            <h3
              id="rain-storm-generator-heading"
              className="font-ui text-sm font-semibold text-[#f3f2fa]"
            >
              {en
                ? 'Synthetic Rain & Storm Generator'
                : 'Generador Sintético de Lluvia y Tormenta'}
            </h3>
          </div>
          <p className="font-ui mt-1 text-xs text-[#9b99b2]">
            {en
              ? 'Procedural pink-noise rain, soft droplet texture, and distant rolling thunder with independent lowpass cutoff.'
              : 'Lluvia procedural en ruido rosa, gotas suaves y truenos lejanos con filtro de corte independiente.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="rain-storm-enable-toggle"
            aria-pressed={enhancer.rainStormEnabled}
            onClick={handleToggleEnabled}
            className={`font-ui min-h-[36px] rounded-xl border px-3 text-xs font-medium transition ${
              enhancer.rainStormEnabled
                ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200'
                : 'border-[#2b2940] bg-[#191826] text-[#c7c5da] hover:border-[#434063]'
            }`}
          >
            {enhancer.rainStormEnabled
              ? en
                ? 'Active in Nap'
                : 'Activo en siesta'
              : en
                ? 'Enable Layer'
                : 'Activar capa'}
          </button>

          <button
            type="button"
            data-testid="rain-storm-thunder-btn"
            disabled={mode === 'visual'}
            onClick={handleSoftThunder}
            className="font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/12 px-2.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-45"
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{en ? 'Soft Thunder' : 'Trueno suave'}</span>
          </button>

          <button
            type="button"
            data-testid="rain-storm-audition-btn"
            disabled={mode === 'visual'}
            onClick={handleToggleAudition}
            className={`font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition disabled:opacity-45 ${
              isAuditioning
                ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                : 'border-sky-500/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
            }`}
          >
            {isAuditioning ? (
              <>
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{en ? 'Stop' : 'Detener'}</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{en ? 'Listen' : 'Escuchar'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {RAIN_STORM_PRESETS.map((preset) => {
          const isMatch =
            Math.abs(enhancer.rainCutoffHz - preset.cutoffHz) < 50 &&
            Math.abs(enhancer.stormIntensityPercent - preset.stormIntensityPercent) <= 5;
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`rain-storm-preset-${preset.id}`}
              aria-pressed={isMatch}
              onClick={() => handleApplyPreset(preset.id)}
              className={`font-ui flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition ${
                isMatch
                  ? 'border-sky-400/70 bg-sky-400/12 text-sky-100'
                  : 'border-[#242336] bg-[#191826] text-[#d5d3e5] hover:border-[#3e3c59]'
              }`}
            >
              <span className="text-xs font-semibold">
                {en ? preset.labelEn : preset.labelEs}
              </span>
              <span className="mt-0.5 text-[10px] text-[#9b99b2]">
                {en ? preset.descEn : preset.descEs} · {preset.cutoffHz} Hz
              </span>
            </button>
          );
        })}
      </div>

      {/* Live Lowpass Cutoff Curve Readout */}
      <div className="mt-3 rounded-xl border border-[#232234] bg-[#0f0e17] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <span className="text-sky-300" data-testid="rain-storm-cutoff-readout">
            LPF {enhancer.rainCutoffHz} Hz
          </span>
          <span className="font-ui text-[11px] font-medium text-emerald-300">
            {describeRainCutoffTone(enhancer.rainCutoffHz, lang)}
          </span>
          <span className="text-amber-300">
            {en
              ? `Storm ${enhancer.stormIntensityPercent}%`
              : `Tormenta ${enhancer.stormIntensityPercent}%`}
          </span>
        </div>
        <svg viewBox="0 0 240 40" className="mt-1.5 h-10 w-full" aria-hidden="true">
          <path d={fillPath} fill="rgba(56, 189, 248, 0.14)" />
          <path
            d={curvePath}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeOpacity={enhancer.rainStormEnabled || isAuditioning ? 0.95 : 0.45}
          />
          <line
            x1={cutoffX}
            y1="4"
            x2={cutoffX}
            y2="38"
            stroke="#fbbf24"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
          <circle cx={cutoffX} cy="16" r="3" fill="#fbbf24" />
        </svg>
        <div
          data-testid="rain-storm-last-thunder"
          className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#1e1d2e] pt-1.5 font-mono text-[10px] text-[#9b99b2]"
        >
          <span>
            {en ? 'Dynamic thunder' : 'Trueno dinámico'}
          </span>
          <span className={lastThunder ? 'text-amber-300' : 'text-[#7a7894]'}>
            {lastThunder
              ? formatThunderSummary(lastThunder, lang)
              : en
                ? 'Stereo pan · Echo · Randomized'
                : 'Estéreo · Eco · Aleatorio'}
          </span>
        </div>
      </div>

      {/* Independent Controls */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <div className="flex justify-between font-ui text-xs">
            <span className="text-[#9b99b2]">
              {en ? 'Independent Cutoff Freq.' : 'Frecuencia de corte (LPF)'}
            </span>
            <span className="font-mono text-[#eceaf4] tabular-nums">
              {enhancer.rainCutoffHz} Hz
            </span>
          </div>
          <input
            type="range"
            data-testid="rain-storm-cutoff-slider"
            min={RAIN_CUTOFF_MIN_HZ}
            max={RAIN_CUTOFF_MAX_HZ}
            step={50}
            value={enhancer.rainCutoffHz}
            onChange={(e) =>
              applyUpdate({ rainCutoffHz: clampRainCutoffHz(Number(e.target.value)) })
            }
            aria-label={
              en
                ? 'Independent rain and storm lowpass cutoff frequency'
                : 'Frecuencia de corte independiente de lluvia y tormenta'
            }
            className="mt-1 h-7 w-full cursor-pointer accent-sky-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#7a7894]">
            <span>400 Hz</span>
            <span>6000 Hz</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between font-ui text-xs">
            <span className="text-[#9b99b2]">
              {en ? 'Rain Intensity' : 'Intensidad de lluvia'}
            </span>
            <span className="font-mono text-[#eceaf4] tabular-nums">
              {enhancer.rainIntensityPercent}%
            </span>
          </div>
          <input
            type="range"
            data-testid="rain-storm-rain-slider"
            min={10}
            max={100}
            step={2}
            value={enhancer.rainIntensityPercent}
            onChange={(e) =>
              applyUpdate({
                rainIntensityPercent: clampRainIntensityPercent(Number(e.target.value)),
              })
            }
            aria-label={en ? 'Rain intensity' : 'Intensidad de lluvia'}
            className="mt-1 h-7 w-full cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#7a7894]">
            <span>10%</span>
            <span>100%</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between font-ui text-xs">
            <span className="text-[#9b99b2]">
              {en ? 'Distant Thunder' : 'Truenos lejanos'}
            </span>
            <span className="font-mono text-[#eceaf4] tabular-nums">
              {enhancer.stormIntensityPercent}%
            </span>
          </div>
          <input
            type="range"
            data-testid="rain-storm-thunder-slider"
            min={0}
            max={100}
            step={2}
            value={enhancer.stormIntensityPercent}
            onChange={(e) =>
              applyUpdate({
                stormIntensityPercent: clampStormIntensityPercent(Number(e.target.value)),
              })
            }
            aria-label={en ? 'Distant thunder intensity' : 'Intensidad de truenos lejanos'}
            className="mt-1 h-7 w-full cursor-pointer accent-amber-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#7a7894]">
            <span>0%</span>
            <span>100%</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between font-ui text-xs">
            <span className="text-[#9b99b2]">
              {en ? 'Layer Mix Level' : 'Nivel de mezcla'}
            </span>
            <span className="font-mono text-[#eceaf4] tabular-nums">
              {enhancer.rainStormMixPercent}%
            </span>
          </div>
          <input
            type="range"
            data-testid="rain-storm-mix-slider"
            min={5}
            max={80}
            step={1}
            value={enhancer.rainStormMixPercent}
            onChange={(e) =>
              applyUpdate({
                rainStormMixPercent: clampRainStormMixPercent(Number(e.target.value)),
              })
            }
            aria-label={en ? 'Rain and storm mix level' : 'Nivel de mezcla de lluvia y tormenta'}
            className="mt-1 h-7 w-full cursor-pointer accent-emerald-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#7a7894]">
            <span>5%</span>
            <span>80%</span>
          </div>
        </div>
      </div>
    </section>
  );
}
