import { Activity, Headphones, Play, Radio, Square } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BINAURAL_AM_MAX_DEPTH,
  BINAURAL_AM_MAX_HZ,
  BINAURAL_AM_MIN_HZ,
  BINAURAL_BANDS,
  BINAURAL_PRESETS,
  clampBinauralAmDepthPercent,
  clampBinauralAmRateHz,
  clampBinauralBeatHz,
  clampBinauralCarrierHz,
  clampBinauralMixPercent,
  computeAmGainBounds,
  computeBinauralPair,
  type BinauralBandId,
} from '../utils/binauralAudio';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  clampSoundEnhancerConfig,
  type AppLanguage,
  type AppMode,
  type SoundEnhancerConfig,
} from '../utils/napLogic';

interface BinauralGeneratorPanelProps {
  enhancer: SoundEnhancerConfig;
  lang: AppLanguage;
  mode: AppMode;
  volumePercent: number;
  audioEngine: NapAudioEngine | null;
  onUpdateEnhancer: (next: SoundEnhancerConfig) => void;
}

export function BinauralGeneratorPanel({
  enhancer,
  lang,
  mode,
  volumePercent,
  audioEngine,
  onUpdateEnhancer,
}: BinauralGeneratorPanelProps) {
  const en = lang === 'en';
  const [isAuditioning, setIsAuditioning] = useState(false);

  const bandSpec = BINAURAL_BANDS[enhancer.binauralBand];
  const pair = computeBinauralPair(enhancer.binauralCarrierHz, enhancer.binauralBeatHz);
  const amBounds = computeAmGainBounds(
    enhancer.binauralAmEnabled,
    enhancer.binauralAmDepthPercent,
  );

  // Stop local preview cleanly on unmount or when switching to visual-only mode
  useEffect(() => {
    if (mode === 'visual' && isAuditioning) {
      audioEngine?.stopBinauralPreview();
      setIsAuditioning(false);
    }
  }, [audioEngine, isAuditioning, mode]);

  useEffect(() => {
    return () => {
      audioEngine?.stopBinauralPreview();
    };
  }, [audioEngine]);

  const applyUpdate = (partial: Partial<SoundEnhancerConfig>) => {
    const next = clampSoundEnhancerConfig({ ...enhancer, ...partial });
    onUpdateEnhancer(next);
    if (isAuditioning && audioEngine) {
      audioEngine.updateBinauralPreview(next, volumePercent);
    }
  };

  const handleSelectBand = (band: BinauralBandId) => {
    const spec = BINAURAL_BANDS[band];
    applyUpdate({
      binauralBand: band,
      binauralBeatHz: spec.defaultBeatHz,
      binauralCarrierHz: spec.defaultCarrierHz,
    });
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = BINAURAL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    applyUpdate({
      binauralEnabled: true,
      binauralBand: preset.band,
      binauralBeatHz: preset.beatHz,
      binauralCarrierHz: preset.carrierHz,
      binauralMixPercent: preset.mixPercent,
    });
  };

  const handleToggleEnabled = () => {
    const nextEnabled = !enhancer.binauralEnabled;
    if (!nextEnabled && isAuditioning) {
      audioEngine?.stopBinauralPreview();
      setIsAuditioning(false);
    }
    applyUpdate({ binauralEnabled: nextEnabled });
  };

  const handleToggleAudition = () => {
    if (!audioEngine || mode === 'visual') return;
    if (isAuditioning) {
      audioEngine.stopBinauralPreview();
      setIsAuditioning(false);
      return;
    }
    const nextConfig = enhancer.binauralEnabled
      ? enhancer
      : clampSoundEnhancerConfig({ ...enhancer, binauralEnabled: true });
    if (!enhancer.binauralEnabled) {
      onUpdateEnhancer(nextConfig);
    }
    audioEngine.startBinauralPreview(nextConfig, volumePercent);
    setIsAuditioning(true);
  };

  const bandLabelUpper =
    enhancer.binauralBand === 'delta'
      ? 'DELTA'
      : enhancer.binauralBand === 'theta'
        ? 'THETA'
        : en
          ? 'ALPHA'
          : 'ALFA';

  // Live SVG representation of L/R sine tones + real-time AM envelope modulation
  const cyclesL = 3.2;
  const cyclesR = cyclesL + pair.beatHz * 0.14;
  const amCycles = Math.min(4.2, Math.max(0.8, enhancer.binauralAmRateHz * 0.8));
  const amDepth = enhancer.binauralAmEnabled ? enhancer.binauralAmDepthPercent / 100 : 0;

  const sampleEnvelope = (normX: number) =>
    1 - amDepth * 0.5 + Math.cos(normX * Math.PI * 2 * amCycles) * (amDepth * 0.5);

  const buildWavePath = (cycles: number, phase = 0) => {
    const pts: string[] = [];
    for (let i = 0; i <= 56; i++) {
      const u = i / 56;
      const x = u * 240;
      const env = enhancer.binauralAmEnabled ? sampleEnvelope(u) : 1;
      const y = 22 + Math.sin(u * Math.PI * 2 * cycles + phase) * 13 * env;
      pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const buildEnvelopePath = (sign: 1 | -1) => {
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const x = u * 240;
      const env = sampleEnvelope(u);
      const y = 22 + sign * 15 * env;
      pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <section
      data-testid="binaural-generator-panel"
      aria-labelledby="binaural-generator-heading"
      className="mt-4 rounded-2xl border border-[#232234] bg-[#151420] p-3.5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Radio
              className={`h-4 w-4 ${
                enhancer.binauralEnabled ? 'text-cyan-400' : 'text-[#8e8ca8]'
              }`}
              aria-hidden="true"
            />
            <h3
              id="binaural-generator-heading"
              className="font-ui text-sm font-semibold text-[#f3f2fa]"
            >
              {en
                ? 'Delta, Theta & Alpha Binaural Generator'
                : 'Generador Binaural Delta, Theta y Alfa'}
            </h3>
          </div>
          <p className="font-ui mt-1 text-xs text-[#9b99b2]">
            {en ? bandSpec.descEn : bandSpec.descEs}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="binaural-enable-toggle"
            aria-pressed={enhancer.binauralEnabled}
            onClick={handleToggleEnabled}
            className={`font-ui min-h-[36px] rounded-xl border px-3 text-xs font-medium transition ${
              enhancer.binauralEnabled
                ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200'
                : 'border-[#2b2940] bg-[#191826] text-[#c7c5da] hover:border-[#434063]'
            }`}
          >
            {enhancer.binauralEnabled
              ? en
                ? 'Active in Nap'
                : 'Activo en siesta'
              : en
                ? 'Enable Layer'
                : 'Activar capa'}
          </button>

          <button
            type="button"
            data-testid="binaural-audition-btn"
            disabled={mode === 'visual'}
            onClick={handleToggleAudition}
            className={`font-ui inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition disabled:opacity-45 ${
              isAuditioning
                ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                : 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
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

      {/* 3-Band Switcher: Delta · Theta · Alpha */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {(['delta', 'theta', 'alpha'] as const).map((bandId) => {
          const b = BINAURAL_BANDS[bandId];
          const selected = enhancer.binauralBand === bandId;
          const activeClass =
            bandId === 'delta'
              ? 'border-indigo-400 bg-indigo-400/15 text-indigo-200'
              : bandId === 'theta'
                ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                : 'border-amber-400 bg-amber-400/15 text-amber-200';
          return (
            <button
              key={bandId}
              type="button"
              data-testid={`binaural-band-${bandId}`}
              aria-pressed={selected}
              onClick={() => handleSelectBand(bandId)}
              className={`font-ui min-h-[40px] rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition sm:text-xs ${
                selected
                  ? activeClass
                  : 'border-[#272638] bg-[#191826] text-[#c7c5da] hover:border-[#3e3c59]'
              }`}
            >
              {en ? b.labelEn : b.labelEs}
            </button>
          );
        })}
      </div>

      {/* 6 Curated Presets */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {BINAURAL_PRESETS.map((preset) => {
          const isMatch =
            enhancer.binauralBand === preset.band &&
            Math.abs(enhancer.binauralBeatHz - preset.beatHz) < 0.05 &&
            enhancer.binauralCarrierHz === preset.carrierHz;
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`binaural-preset-${preset.id}`}
              aria-pressed={isMatch}
              onClick={() => handleApplyPreset(preset.id)}
              className={`font-ui flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition ${
                isMatch
                  ? 'border-emerald-400/70 bg-emerald-400/12 text-emerald-100'
                  : 'border-[#242336] bg-[#191826] text-[#d5d3e5] hover:border-[#3e3c59]'
              }`}
            >
              <span className="text-xs font-semibold">
                {en ? preset.labelEn : preset.labelEs}
              </span>
              <span className="mt-0.5 text-[10px] text-[#9b99b2]">
                {en ? preset.benefitEn : preset.benefitEs} · {preset.carrierHz} Hz
              </span>
            </button>
          );
        })}
      </div>

      {/* Live Dual-Channel + AM Envelope Readout */}
      <div className="mt-3 rounded-xl border border-[#232234] bg-[#0f0e17] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <span className="text-cyan-300" data-testid="binaural-left-hz">
            L: {pair.leftHz.toFixed(1)} Hz
          </span>
          <span className="font-semibold text-emerald-300" data-testid="binaural-beat-hz">
            Δ {pair.beatHz.toFixed(1)} Hz · {bandLabelUpper}
          </span>
          <span className="text-amber-300" data-testid="binaural-right-hz">
            R: {pair.rightHz.toFixed(1)} Hz
          </span>
        </div>
        <svg viewBox="0 0 240 44" className="mt-1.5 h-11 w-full" aria-hidden="true">
          {enhancer.binauralAmEnabled && (
            <>
              <path
                d={buildEnvelopePath(1)}
                fill="none"
                stroke="#34d399"
                strokeWidth="1"
                strokeDasharray="3 3"
                strokeOpacity="0.65"
              />
              <path
                d={buildEnvelopePath(-1)}
                fill="none"
                stroke="#34d399"
                strokeWidth="1"
                strokeDasharray="3 3"
                strokeOpacity="0.65"
              />
            </>
          )}
          <path
            d={buildWavePath(cyclesL, 0)}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="1.5"
            strokeOpacity={enhancer.binauralEnabled || isAuditioning ? 0.9 : 0.4}
          />
          <path
            d={buildWavePath(cyclesR, 0.85)}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeOpacity={enhancer.binauralEnabled || isAuditioning ? 0.85 : 0.35}
          />
        </svg>
      </div>

      {/* Primary Frequency & Mix Sliders */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <div className="flex justify-between font-ui text-xs">
            <span className="text-[#9b99b2]">
              {en ? 'Beat Frequency' : 'Pulso binaural'}
            </span>
            <span className="font-mono text-[#eceaf4] tabular-nums">
              {pair.beatHz.toFixed(1)} Hz
            </span>
          </div>
          <input
            type="range"
            data-testid="binaural-beat-slider"
            min={bandSpec.minHz}
            max={bandSpec.maxHz}
            step={0.5}
            value={enhancer.binauralBeatHz}
            onChange={(e) =>
              applyUpdate({
                binauralBeatHz: clampBinauralBeatHz(
                  Number(e.target.value),
                  enhancer.binauralBand,
                ),
              })
            }
            aria-label={en ? 'Binaural beat frequency in hertz' : 'Frecuencia de pulso binaural en hercios'}
            className="mt-1 h-7 w-full cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#7a7894]">
            <span>{bandSpec.minHz} Hz</span>
            <span>{bandSpec.maxHz} Hz</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between font-ui text-xs">
            <span className="text-[#9b99b2]">
              {en ? 'Carrier Tone' : 'Tono portador'}
            </span>
            <span className="font-mono text-[#eceaf4] tabular-nums">
              {enhancer.binauralCarrierHz} Hz
            </span>
          </div>
          <input
            type="range"
            data-testid="binaural-carrier-slider"
            min={120}
            max={320}
            step={2}
            value={enhancer.binauralCarrierHz}
            onChange={(e) =>
              applyUpdate({
                binauralCarrierHz: clampBinauralCarrierHz(Number(e.target.value)),
              })
            }
            aria-label={en ? 'Carrier tone frequency in hertz' : 'Frecuencia portadora en hercios'}
            className="mt-1 h-7 w-full cursor-pointer accent-amber-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#7a7894]">
            <span>120 Hz</span>
            <span>320 Hz</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between font-ui text-xs">
            <span className="text-[#9b99b2]">
              {en ? 'Mix Level' : 'Nivel de mezcla'}
            </span>
            <span className="font-mono text-[#eceaf4] tabular-nums">
              {enhancer.binauralMixPercent}%
            </span>
          </div>
          <input
            type="range"
            data-testid="binaural-mix-slider"
            min={5}
            max={60}
            step={1}
            value={enhancer.binauralMixPercent}
            onChange={(e) =>
              applyUpdate({
                binauralMixPercent: clampBinauralMixPercent(Number(e.target.value)),
              })
            }
            aria-label={en ? 'Binaural layer mix level' : 'Nivel de mezcla binaural'}
            className="mt-1 h-7 w-full cursor-pointer accent-emerald-400"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#7a7894]">
            <span>5%</span>
            <span>60%</span>
          </div>
        </div>
      </div>

      {/* Real-Time Amplitude Modulation (AM) Controls */}
      <div
        data-testid="binaural-am-controls"
        className="mt-3 rounded-xl border border-[#242336] bg-[#12111c] p-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Activity
              className={`h-3.5 w-3.5 ${
                enhancer.binauralAmEnabled ? 'text-emerald-400' : 'text-[#8e8ca8]'
              }`}
              aria-hidden="true"
            />
            <span className="font-ui text-xs font-semibold text-[#eceaf4]">
              {en ? 'Real-Time Amplitude Modulation (AM)' : 'Modulación de Amplitud en Vivo (AM)'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="binaural-am-sync-breath"
              onClick={() =>
                applyUpdate({
                  binauralAmEnabled: true,
                  binauralAmRateHz: 0.3,
                  binauralAmDepthPercent: 32,
                })
              }
              className="font-ui min-h-[28px] rounded-lg border border-[#2b2940] bg-[#191826] px-2 text-[10px] text-[#c7c5da] transition hover:border-emerald-400/60"
            >
              {en ? 'Breath 0.3 Hz' : 'Respiración 0.3 Hz'}
            </button>
            <button
              type="button"
              data-testid="binaural-am-sync-beat"
              onClick={() =>
                applyUpdate({
                  binauralAmEnabled: true,
                  binauralAmRateHz: clampBinauralAmRateHz(enhancer.binauralBeatHz),
                })
              }
              className="font-ui min-h-[28px] rounded-lg border border-[#2b2940] bg-[#191826] px-2 text-[10px] text-[#c7c5da] transition hover:border-emerald-400/60"
            >
              {en ? 'Sync to beat' : 'Sinc. pulso'}
            </button>
            <button
              type="button"
              data-testid="binaural-am-toggle"
              aria-pressed={enhancer.binauralAmEnabled}
              onClick={() => applyUpdate({ binauralAmEnabled: !enhancer.binauralAmEnabled })}
              className={`font-ui min-h-[28px] rounded-lg border px-2.5 text-[11px] font-medium transition ${
                enhancer.binauralAmEnabled
                  ? 'border-emerald-400 bg-emerald-400/18 text-emerald-200'
                  : 'border-[#2b2940] bg-[#191826] text-[#c7c5da] hover:border-[#434063]'
              }`}
            >
              {enhancer.binauralAmEnabled
                ? en
                  ? 'AM On'
                  : 'AM Activa'
                : en
                  ? 'Enable AM'
                  : 'Activar AM'}
            </button>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="flex justify-between font-ui text-[11px]">
              <span className="text-[#9b99b2]">
                {en ? 'AM Rate' : 'Frecuencia AM'}
              </span>
              <span
                data-testid="binaural-am-rate-readout"
                className="font-mono text-[#eceaf4] tabular-nums"
              >
                {enhancer.binauralAmRateHz.toFixed(1)} Hz
              </span>
            </div>
            <input
              type="range"
              data-testid="binaural-am-rate-slider"
              min={BINAURAL_AM_MIN_HZ}
              max={BINAURAL_AM_MAX_HZ}
              step={0.1}
              value={enhancer.binauralAmRateHz}
              onChange={(e) =>
                applyUpdate({
                  binauralAmEnabled: true,
                  binauralAmRateHz: clampBinauralAmRateHz(Number(e.target.value)),
                })
              }
              aria-label={en ? 'Amplitude modulation rate in hertz' : 'Frecuencia de modulación AM en hercios'}
              className="mt-1 h-6 w-full cursor-pointer accent-emerald-400"
            />
          </div>

          <div>
            <div className="flex justify-between font-ui text-[11px]">
              <span className="text-[#9b99b2]">
                {en ? 'AM Depth' : 'Profundidad AM'}
              </span>
              <span
                data-testid="binaural-am-depth-readout"
                className="font-mono text-[#eceaf4] tabular-nums"
              >
                {enhancer.binauralAmDepthPercent}% ({Math.round(amBounds.minGain * 100)}–100%)
              </span>
            </div>
            <input
              type="range"
              data-testid="binaural-am-depth-slider"
              min={0}
              max={BINAURAL_AM_MAX_DEPTH}
              step={2}
              value={enhancer.binauralAmDepthPercent}
              onChange={(e) =>
                applyUpdate({
                  binauralAmEnabled: true,
                  binauralAmDepthPercent: clampBinauralAmDepthPercent(Number(e.target.value)),
                })
              }
              aria-label={en ? 'Amplitude modulation depth percent' : 'Profundidad de modulación AM'}
              className="mt-1 h-6 w-full cursor-pointer accent-emerald-400"
            />
          </div>
        </div>
      </div>

      {/* Stereo Headphone Guidance */}
      <p className="font-ui mt-2.5 flex items-center gap-1.5 text-[11px] text-[#8f8daa]">
        <Headphones className="h-3.5 w-3.5 shrink-0 text-cyan-400/80" aria-hidden="true" />
        <span>
          {en
            ? 'Stereo headphones recommended for clean Left/Right Delta, Theta & Alpha separation. AM smoothly breathes gain without clipping.'
            : 'Se recomiendan auriculares estéreo para percibir la separación real izquierda/derecha Delta, Theta y Alfa. La modulación AM suaviza el pulso sin saturar.'}
        </span>
      </p>
    </section>
  );
}
