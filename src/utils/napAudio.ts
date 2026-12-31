import {
  clampBinauralAmRateHz,
  computeAmGainBounds,
  computeBinauralPair,
} from './binauralAudio';
import {
  clampRainCutoffHz,
  computeRainDropletFreqHz,
  computeThunderIntervalRangeMs,
  computeWindGustFreqHz,
  generateThunderEventParams,
  type ThunderEventParams,
} from './rainStormAudio';
import {
  DEFAULT_SOUND_ENHANCER,
  calculateFadeMultiplier,
  type AmbientSoundId,
  type BackgroundAtmosphereId,
  type NoiseShieldLevel,
  type SleepMusicId,
  type SoundEnhancerConfig,
  type WakeSoundId,
} from './napLogic';

const PENTATONIC_FREQS = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3];
const BELL_FREQS = [523.3, 659.3, 784.0, 1046.5];
const HARP_FREQS = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25];

export interface AudioSpectrumSnapshot {
  active: boolean;
  low: number;
  mid: number;
  high: number;
  overall: number;
  shieldLevel: NoiseShieldLevel;
  shieldBoost: number;
  micActive: boolean;
  micRms: number;
  mitigatedCount: number;
}

export interface StudioTelemetryMetrics {
  active: boolean;
  estimatedLufs: number;
  peakDbtp: number;
  effectiveLowHz: number;
  effectiveHighHz: number;
  sampleRateKhz: number;
  customRefDurationSec: number | null;
  customRefSummary: string | null;
}

export class NapAudioEngine {
  private ctx: AudioContext | null = null;
  private preMasterBus: GainNode | null = null;
  private enhancerHighpass: BiquadFilterNode | null = null;
  private enhancerBuzzCut: BiquadFilterNode | null = null;
  private enhancerWarmth: BiquadFilterNode | null = null;
  private enhancerDeHarsh: BiquadFilterNode | null = null;
  private enhancerCalmLowpass: BiquadFilterNode | null = null;
  private variationGain: GainNode | null = null;
  private variationLfo: OscillatorNode | null = null;
  private variationDepthNode: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;

  private shieldGain: GainNode | null = null;
  private shieldSource: AudioBufferSourceNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];

  private atmosphereNodes: AudioNode[] = [];
  private atmosphereTimers: number[] = [];
  private atmosphereGain: GainNode | null = null;
  private atmosphere: BackgroundAtmosphereId = 'none';
  private atmosphereVol = 35;

  private enhancer: SoundEnhancerConfig = { ...DEFAULT_SOUND_ENHANCER };
  private customRefBuffer: AudioBuffer | null = null;
  private customRefSource: AudioBufferSourceNode | null = null;
  private customRefGain: GainNode | null = null;
  private customRefSummary: string | null = null;

  private binauralOscL: OscillatorNode | null = null;
  private binauralOscR: OscillatorNode | null = null;
  private binauralMerger: ChannelMergerNode | null = null;
  private binauralFilter: BiquadFilterNode | null = null;
  private binauralModGain: GainNode | null = null;
  private binauralAmOsc: OscillatorNode | null = null;
  private binauralAmDepthGain: GainNode | null = null;
  private binauralGain: GainNode | null = null;
  private isBinauralPreviewActive = false;

  private rainSheetSource: AudioBufferSourceNode | null = null;
  private rainCutoffFilter: BiquadFilterNode | null = null;
  private rainSheetGain: GainNode | null = null;
  private rainDropSource: AudioBufferSourceNode | null = null;
  private rainDropBandFilter: BiquadFilterNode | null = null;
  private rainDropLfo: OscillatorNode | null = null;
  private rainDropLfoDepth: GainNode | null = null;
  private rainDropGain: GainNode | null = null;
  private rainWindSource: AudioBufferSourceNode | null = null;
  private rainWindFilter: BiquadFilterNode | null = null;
  private rainWindLfo: OscillatorNode | null = null;
  private rainWindLfoDepth: GainNode | null = null;
  private rainWindGain: GainNode | null = null;
  private rainStormBusGain: GainNode | null = null;
  private rainStormThunderTimer: number | null = null;
  private isRainStormPreviewActive = false;
  private isAmbientStormActive = false;
  private lastThunderEvent: ThunderEventParams | null = null;
  private thunderListeners = new Set<(event: ThunderEventParams) => void>();

  private baseVolume = 0.5;
  private fadeMultiplier = 1;
  private noiseShield: NoiseShieldLevel = 'balanced';
  private shieldBoost = 0;
  private boostDecayTimer: number | null = null;
  private mitigatedCount = 0;
  private isNapAudioPlaying = false;

  private customAmbUrl: string | null = null;
  private customWakeUrl: string | null = null;
  private customAmbEl: HTMLAudioElement | null = null;
  private customWakeEl: HTMLAudioElement | null = null;

  private micStream: MediaStream | null = null;
  private micCtx: AudioContext | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private micPollTimer: number | null = null;
  private micRms = 0;
  private lastSpikeAt = 0;

  public setCustomAudioUrl(kind: 'amb' | 'wake', url: string | null): void {
    if (kind === 'amb') {
      if (this.customAmbEl) {
        this.customAmbEl.pause();
        this.customAmbEl = null;
      }
      if (this.customAmbUrl && this.customAmbUrl !== url) {
        URL.revokeObjectURL(this.customAmbUrl);
      }
      this.customAmbUrl = url;
    } else {
      if (this.customWakeEl) {
        this.customWakeEl.pause();
        this.customWakeEl = null;
      }
      if (this.customWakeUrl && this.customWakeUrl !== url) {
        URL.revokeObjectURL(this.customWakeUrl);
      }
      this.customWakeUrl = url;
    }
  }

  private ensureContext(volumePercent: number): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    if (!this.ctx) {
      this.ctx = new Ctor();
      this.preMasterBus = this.ctx.createGain();
      this.enhancerHighpass = this.ctx.createBiquadFilter();
      this.enhancerBuzzCut = this.ctx.createBiquadFilter();
      this.enhancerWarmth = this.ctx.createBiquadFilter();
      this.enhancerDeHarsh = this.ctx.createBiquadFilter();
      this.enhancerCalmLowpass = this.ctx.createBiquadFilter();
      this.variationGain = this.ctx.createGain();
      this.masterGain = this.ctx.createGain();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.analyser = this.ctx.createAnalyser();

      this.enhancerHighpass.type = 'highpass';
      this.enhancerHighpass.Q.value = 0.65;

      this.enhancerBuzzCut.type = 'peaking';
      this.enhancerBuzzCut.frequency.value = 100;
      this.enhancerBuzzCut.Q.value = 1.3;

      this.enhancerWarmth.type = 'lowshelf';
      this.enhancerWarmth.frequency.value = 225;

      this.enhancerDeHarsh.type = 'peaking';
      this.enhancerDeHarsh.frequency.value = 2750;
      this.enhancerDeHarsh.Q.value = 0.85;

      this.enhancerCalmLowpass.type = 'lowpass';
      this.enhancerCalmLowpass.Q.value = 0.55;

      this.variationGain.gain.value = 1;

      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 26;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.015;
      this.compressor.release.value = 0.35;

      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.86;

      this.preMasterBus
        .connect(this.enhancerHighpass)
        .connect(this.enhancerBuzzCut)
        .connect(this.enhancerWarmth)
        .connect(this.enhancerDeHarsh)
        .connect(this.enhancerCalmLowpass)
        .connect(this.variationGain)
        .connect(this.masterGain)
        .connect(this.compressor)
        .connect(this.analyser)
        .connect(this.ctx.destination);

      this.applyEnhancerFilters();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    this.baseVolume = Math.min(1, Math.max(0.05, volumePercent / 100));
    this.applyGain();
    return this.ctx;
  }

  private getEffectiveLowHz(): number {
    return Math.min(260, Math.round(this.enhancer.lowCutHz + this.enhancer.antiBuzzPercent * 0.42));
  }

  private getEffectiveHighHz(): number {
    const calmRatio = Math.max(0.42, 1 - (this.enhancer.calmnessPercent / 100) * 0.42);
    return Math.max(900, Math.round(this.enhancer.highCutHz * calmRatio));
  }

  private applyEnhancerFilters(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    if (this.enhancerHighpass) {
      this.enhancerHighpass.frequency.setTargetAtTime(this.getEffectiveLowHz(), t, 0.08);
    }
    if (this.enhancerBuzzCut) {
      const buzzCutDb = -(this.enhancer.antiBuzzPercent / 100) * 9.5;
      this.enhancerBuzzCut.gain.setTargetAtTime(buzzCutDb, t, 0.08);
    }
    if (this.enhancerWarmth) {
      const warmthDb = (this.enhancer.warmthPercent / 100) * 4.2;
      this.enhancerWarmth.gain.setTargetAtTime(warmthDb, t, 0.08);
    }
    if (this.enhancerDeHarsh) {
      const deHarshDb = -1.2 - (this.enhancer.antiPointyPercent / 100) * 9.5;
      this.enhancerDeHarsh.gain.setTargetAtTime(deHarshDb, t, 0.08);
    }
    if (this.enhancerCalmLowpass) {
      this.enhancerCalmLowpass.frequency.setTargetAtTime(this.getEffectiveHighHz(), t, 0.08);
    }
    if (this.compressor) {
      const thresh = Math.min(-10, Math.max(-28, this.enhancer.maxLoudnessLufs - 2));
      this.compressor.threshold.setTargetAtTime(thresh, t, 0.12);
    }
    if (this.customRefGain) {
      const mix = Math.min(0.85, Math.max(0.05, (this.enhancer.customRefMixPercent / 100) * 0.72));
      this.customRefGain.gain.setTargetAtTime(mix, t, 0.1);
    }

    this.syncVariationModulator();
    this.applyGain();
  }

  private stopVariationModulator(): void {
    if (this.variationLfo) {
      try {
        this.variationLfo.stop();
      } catch {
        // Ignore already stopped
      }
      try {
        this.variationLfo.disconnect();
      } catch {
        // Ignore disconnected
      }
      this.variationLfo = null;
    }
    if (this.variationDepthNode) {
      try {
        this.variationDepthNode.disconnect();
      } catch {
        // Ignore disconnected
      }
      this.variationDepthNode = null;
    }
    if (this.ctx && this.variationGain) {
      this.variationGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.08);
    }
  }

  private syncVariationModulator(): void {
    if (!this.ctx || !this.variationGain) return;
    this.stopVariationModulator();

    if (!this.isNapAudioPlaying || this.enhancer.variationPattern === 'steady') {
      return;
    }

    const cycleSec = Math.max(6, this.enhancer.variationCycleSec);
    let freqHz = 1 / cycleSec;
    let waveform: OscillatorType = 'sine';
    let patternScale = 1;

    if (this.enhancer.variationPattern === 'breathing_swell') {
      freqHz = 1 / Math.min(20, Math.max(8, cycleSec * 0.8));
      waveform = 'sine';
      patternScale = 0.85;
    } else if (this.enhancer.variationPattern === 'horizon_tide') {
      freqHz = 1 / Math.max(16, cycleSec * 1.25);
      waveform = 'triangle';
      patternScale = 1.05;
    } else {
      freqHz = 1 / cycleSec;
      waveform = 'sine';
      patternScale = 0.9;
    }

    const depthFraction = Math.min(
      0.34,
      (this.enhancer.variationDepthPercent / 100) * 0.42 * patternScale,
    );
    const center = Math.max(0.66, 1 - depthFraction * 0.5);
    this.variationGain.gain.setTargetAtTime(center, this.ctx.currentTime, 0.12);

    const lfo = this.ctx.createOscillator();
    lfo.type = waveform;
    lfo.frequency.value = freqHz;

    const depth = this.ctx.createGain();
    depth.gain.value = depthFraction * 0.5;

    lfo.connect(depth).connect(this.variationGain.gain);
    lfo.start();

    this.variationLfo = lfo;
    this.variationDepthNode = depth;
  }

  public setEnhancerConfig(config: SoundEnhancerConfig): void {
    const prevRefActive = this.enhancer.customRefActive;
    const prevBinauralEnabled = this.enhancer.binauralEnabled;
    this.enhancer = { ...config };
    this.applyEnhancerFilters();

    if (this.isNapAudioPlaying && this.ctx && prevRefActive !== config.customRefActive) {
      if (config.customRefActive && this.customRefBuffer) {
        this.startCustomRefLayer(this.ctx);
      } else {
        this.stopCustomRefLayer();
      }
    }

    if (this.ctx) {
      if (this.isBinauralPreviewActive) {
        this.syncBinauralParams(this.ctx, config);
      } else if (this.isNapAudioPlaying) {
        if (config.binauralEnabled && !prevBinauralEnabled) {
          this.startBinauralLayer(this.ctx, config);
        } else if (!config.binauralEnabled && prevBinauralEnabled) {
          this.stopBinauralLayer();
        } else if (config.binauralEnabled) {
          this.syncBinauralParams(this.ctx, config);
        }
      }

      if (this.isRainStormPreviewActive || this.isAmbientStormActive) {
        this.syncRainStormParams(this.ctx, this.getEffectiveRainStormConfig(config));
      } else if (this.isNapAudioPlaying) {
        if (config.rainStormEnabled && !this.rainStormBusGain) {
          this.startRainStormLayer(this.ctx, config);
        } else if (!config.rainStormEnabled && this.rainStormBusGain) {
          this.stopRainStormLayer();
        } else if (config.rainStormEnabled) {
          this.syncRainStormParams(this.ctx, config);
        }
      }
    }
  }

  private getBinauralTargetGain(config: SoundEnhancerConfig): number {
    return Math.min(0.28, Math.max(0.015, (config.binauralMixPercent / 100) * 0.36));
  }

  private stopBinauralLayer(): void {
    const sources: Array<AudioScheduledSourceNode | null> = [
      this.binauralOscL,
      this.binauralOscR,
      this.binauralAmOsc,
    ];
    for (const src of sources) {
      if (!src) continue;
      try {
        src.stop();
      } catch {
        // Ignore already stopped
      }
      try {
        src.disconnect();
      } catch {
        // Ignore disconnected
      }
    }
    for (const node of [
      this.binauralMerger,
      this.binauralFilter,
      this.binauralAmDepthGain,
      this.binauralModGain,
      this.binauralGain,
    ]) {
      if (node) {
        try {
          node.disconnect();
        } catch {
          // Ignore disconnected
        }
      }
    }
    this.binauralOscL = null;
    this.binauralOscR = null;
    this.binauralAmOsc = null;
    this.binauralAmDepthGain = null;
    this.binauralModGain = null;
    this.binauralMerger = null;
    this.binauralFilter = null;
    this.binauralGain = null;
  }

  private syncBinauralParams(ctx: AudioContext, config: SoundEnhancerConfig): void {
    if (!this.binauralOscL || !this.binauralOscR || !this.binauralGain) return;
    const { leftHz, rightHz } = computeBinauralPair(
      config.binauralCarrierHz,
      config.binauralBeatHz,
    );
    const t = ctx.currentTime;
    this.binauralOscL.frequency.setTargetAtTime(leftHz, t, 0.08);
    this.binauralOscR.frequency.setTargetAtTime(rightHz, t, 0.08);
    this.binauralGain.gain.setTargetAtTime(this.getBinauralTargetGain(config), t, 0.12);

    const am = computeAmGainBounds(config.binauralAmEnabled, config.binauralAmDepthPercent);
    if (this.binauralModGain) {
      this.binauralModGain.gain.setTargetAtTime(am.centerGain, t, 0.1);
    }
    if (this.binauralAmDepthGain) {
      this.binauralAmDepthGain.gain.setTargetAtTime(am.lfoGain, t, 0.1);
    }
    if (this.binauralAmOsc) {
      this.binauralAmOsc.frequency.setTargetAtTime(
        clampBinauralAmRateHz(config.binauralAmRateHz),
        t,
        0.08,
      );
    }
  }

  private startBinauralLayer(ctx: AudioContext, config: SoundEnhancerConfig): void {
    if (!this.preMasterBus) return;
    if (this.binauralOscL && this.binauralOscR && this.binauralGain) {
      this.syncBinauralParams(ctx, config);
      return;
    }

    this.stopBinauralLayer();
    const { leftHz, rightHz } = computeBinauralPair(
      config.binauralCarrierHz,
      config.binauralBeatHz,
    );

    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.value = leftHz;
    oscR.frequency.value = rightHz;

    // ChannelMergerNode guarantees pure discrete L/R ear separation for genuine binaural beats
    const merger = ctx.createChannelMerger(2);
    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.value = 720;
    warmthFilter.Q.value = 0.5;

    // Real-time amplitude modulation (AM) stage: oscillates smoothly within [1 - depth, 1.0]
    const am = computeAmGainBounds(config.binauralAmEnabled, config.binauralAmDepthPercent);
    const modGain = ctx.createGain();
    modGain.gain.value = am.centerGain;

    const amOsc = ctx.createOscillator();
    amOsc.type = 'sine';
    amOsc.frequency.value = clampBinauralAmRateHz(config.binauralAmRateHz);

    const amDepthGain = ctx.createGain();
    amDepthGain.gain.value = am.lfoGain;
    amOsc.connect(amDepthGain).connect(modGain.gain);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.setTargetAtTime(this.getBinauralTargetGain(config), ctx.currentTime, 0.18);

    oscL.connect(merger, 0, 0);
    oscR.connect(merger, 0, 1);
    merger.connect(warmthFilter).connect(modGain).connect(gain).connect(this.preMasterBus);

    oscL.start();
    oscR.start();
    amOsc.start();

    this.binauralOscL = oscL;
    this.binauralOscR = oscR;
    this.binauralAmOsc = amOsc;
    this.binauralAmDepthGain = amDepthGain;
    this.binauralModGain = modGain;
    this.binauralMerger = merger;
    this.binauralFilter = warmthFilter;
    this.binauralGain = gain;
  }

  public startBinauralPreview(config: SoundEnhancerConfig, volumePercent: number): void {
    const ctx = this.ensureContext(volumePercent);
    if (!ctx) return;
    this.enhancer = { ...config };
    this.isBinauralPreviewActive = true;
    this.applyEnhancerFilters();
    this.startBinauralLayer(ctx, config);
  }

  public updateBinauralPreview(config: SoundEnhancerConfig, volumePercent: number): void {
    this.enhancer = { ...config };
    if (!this.isBinauralPreviewActive || !this.ctx) return;
    this.baseVolume = Math.min(1, Math.max(0.05, volumePercent / 100));
    this.applyGain();
    this.syncBinauralParams(this.ctx, config);
  }

  public stopBinauralPreview(): void {
    if (!this.isBinauralPreviewActive) return;
    this.isBinauralPreviewActive = false;
    if (!this.isNapAudioPlaying || !this.enhancer.binauralEnabled) {
      this.stopBinauralLayer();
    }
  }

  private clearRainStormThunderTimer(): void {
    if (this.rainStormThunderTimer !== null) {
      window.clearTimeout(this.rainStormThunderTimer);
      this.rainStormThunderTimer = null;
    }
  }

  private getEffectiveRainStormConfig(config: SoundEnhancerConfig): SoundEnhancerConfig {
    if (!this.isAmbientStormActive) return config;
    return {
      ...config,
      rainStormEnabled: true,
      rainIntensityPercent: Math.max(66, config.rainIntensityPercent),
      stormIntensityPercent: Math.max(58, config.stormIntensityPercent),
      rainStormMixPercent: Math.max(54, config.rainStormMixPercent),
    };
  }

  public subscribeThunderEvents(listener: (event: ThunderEventParams) => void): () => void {
    this.thunderListeners.add(listener);
    return () => {
      this.thunderListeners.delete(listener);
    };
  }

  public getLastThunderEvent(): ThunderEventParams | null {
    return this.lastThunderEvent;
  }

  private emitThunderEvent(event: ThunderEventParams): void {
    this.lastThunderEvent = event;
    for (const listener of this.thunderListeners) {
      try {
        listener(event);
      } catch {
        // Ignore listener errors so audio scheduling continues cleanly
      }
    }
  }

  private stopRainStormLayer(): void {
    this.clearRainStormThunderTimer();
    const sources: Array<AudioScheduledSourceNode | null> = [
      this.rainSheetSource,
      this.rainDropSource,
      this.rainDropLfo,
      this.rainWindSource,
      this.rainWindLfo,
    ];
    for (const src of sources) {
      if (!src) continue;
      try {
        src.stop();
      } catch {
        // Ignore already stopped
      }
      try {
        src.disconnect();
      } catch {
        // Ignore disconnected
      }
    }
    const nodes: Array<AudioNode | null> = [
      this.rainCutoffFilter,
      this.rainSheetGain,
      this.rainDropBandFilter,
      this.rainDropLfoDepth,
      this.rainDropGain,
      this.rainWindFilter,
      this.rainWindLfoDepth,
      this.rainWindGain,
      this.rainStormBusGain,
    ];
    for (const node of nodes) {
      if (!node) continue;
      try {
        node.disconnect();
      } catch {
        // Ignore disconnected
      }
    }
    this.rainSheetSource = null;
    this.rainCutoffFilter = null;
    this.rainSheetGain = null;
    this.rainDropSource = null;
    this.rainDropBandFilter = null;
    this.rainDropLfo = null;
    this.rainDropLfoDepth = null;
    this.rainDropGain = null;
    this.rainWindSource = null;
    this.rainWindFilter = null;
    this.rainWindLfo = null;
    this.rainWindLfoDepth = null;
    this.rainWindGain = null;
    this.rainStormBusGain = null;
  }

  private getRainStormBusTarget(config: SoundEnhancerConfig): number {
    return Math.min(0.75, Math.max(0.03, (config.rainStormMixPercent / 100) * 0.72));
  }

  private syncRainStormParams(ctx: AudioContext, config: SoundEnhancerConfig): void {
    const effective = this.getEffectiveRainStormConfig(config);
    const t = ctx.currentTime;
    const cutoffHz = clampRainCutoffHz(effective.rainCutoffHz);
    const rainRatio = Math.min(1, Math.max(0.1, effective.rainIntensityPercent / 100));
    const stormRatio = Math.min(1, Math.max(0, effective.stormIntensityPercent / 100));

    if (this.rainCutoffFilter) {
      this.rainCutoffFilter.frequency.setTargetAtTime(cutoffHz, t, 0.06);
    }
    if (this.rainSheetGain) {
      this.rainSheetGain.gain.setTargetAtTime(0.14 + rainRatio * 0.34, t, 0.12);
    }
    if (this.rainDropBandFilter) {
      this.rainDropBandFilter.frequency.setTargetAtTime(
        computeRainDropletFreqHz(cutoffHz),
        t,
        0.08,
      );
    }
    if (this.rainDropGain) {
      this.rainDropGain.gain.setTargetAtTime(0.03 + rainRatio * 0.09, t, 0.12);
    }
    if (this.rainWindFilter) {
      this.rainWindFilter.frequency.setTargetAtTime(computeWindGustFreqHz(cutoffHz), t, 0.15);
    }
    if (this.rainWindGain) {
      this.rainWindGain.gain.setTargetAtTime(0.025 + stormRatio * 0.11, t, 0.22);
    }
    if (this.rainWindLfoDepth) {
      this.rainWindLfoDepth.gain.setTargetAtTime(0.015 + stormRatio * 0.055, t, 0.25);
    }
    if (this.rainStormBusGain) {
      this.rainStormBusGain.gain.setTargetAtTime(this.getRainStormBusTarget(effective), t, 0.12);
    }

    if (effective.stormIntensityPercent <= 0) {
      this.clearRainStormThunderTimer();
    } else if (this.rainStormThunderTimer === null) {
      this.scheduleNextThunder();
    }
  }

  private scheduleNextThunder(): void {
    this.clearRainStormThunderTimer();
    if ((!this.isNapAudioPlaying && !this.isRainStormPreviewActive) || !this.ctx) return;
    const effective = this.getEffectiveRainStormConfig(this.enhancer);
    if (!effective.rainStormEnabled && !this.isRainStormPreviewActive) return;
    if (effective.stormIntensityPercent <= 0) return;

    const { minMs, maxMs } = computeThunderIntervalRangeMs(effective.stormIntensityPercent);
    const delayMs = minMs + Math.random() * (maxMs - minMs);
    this.rainStormThunderTimer = window.setTimeout(() => {
      this.rainStormThunderTimer = null;
      if (!this.ctx || !this.rainStormBusGain) return;
      const latest = this.getEffectiveRainStormConfig(this.enhancer);
      const event = this.playSoftThunderRoll(
        this.ctx,
        this.rainStormBusGain,
        latest.stormIntensityPercent,
        latest.rainCutoffHz,
      );
      this.emitThunderEvent(event);
      this.scheduleNextThunder();
    }, delayMs);
  }

  private playSoftThunderRoll(
    ctx: AudioContext,
    destination: AudioNode,
    stormIntensityPercent: number,
    rainCutoffHz: number = this.enhancer.rainCutoffHz,
  ): ThunderEventParams {
    const params = generateThunderEventParams(stormIntensityPercent, rainCutoffHz);
    const t = ctx.currentTime;
    const brownBuf = this.createNoiseBuffer(ctx, 'brown');

    // Dedicated stereo panner that drifts organically across the horizon
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(params.panStart, t);
    panner.pan.linearRampToValueAtTime(params.panEnd, t + params.durationSec);
    panner.connect(destination);

    // Stage 1: Optional muffled distant crack/pressure thump
    if (params.hasDistantCrack && params.crackGain > 0) {
      const crackStart = t + params.crackDelaySec;
      const crackSrc = ctx.createBufferSource();
      crackSrc.buffer = this.createNoiseBuffer(ctx, 'pink');

      const crackBand = ctx.createBiquadFilter();
      crackBand.type = 'bandpass';
      crackBand.frequency.setValueAtTime(Math.min(480, params.cutoffPeakHz * 1.45), crackStart);
      crackBand.frequency.exponentialRampToValueAtTime(115, crackStart + 0.55);
      crackBand.Q.value = 0.75;

      const crackEnv = ctx.createGain();
      crackEnv.gain.setValueAtTime(0.0001, crackStart);
      crackEnv.gain.linearRampToValueAtTime(params.crackGain, crackStart + 0.09);
      crackEnv.gain.exponentialRampToValueAtTime(0.0001, crackStart + 0.85);

      crackSrc.connect(crackBand).connect(crackEnv).connect(panner);
      crackSrc.start(crackStart);
      crackSrc.stop(crackStart + 0.92);
    }

    // Stage 2: Main multi-swell low-end rolling thunder
    const src = ctx.createBufferSource();
    src.buffer = brownBuf;
    src.loop = true;

    const rumbleLowpass = ctx.createBiquadFilter();
    rumbleLowpass.type = 'lowpass';
    rumbleLowpass.Q.value = 0.78;
    const openHz = Math.max(85, Math.round(params.cutoffPeakHz * 0.62));
    rumbleLowpass.frequency.setValueAtTime(openHz, t);
    rumbleLowpass.frequency.exponentialRampToValueAtTime(
      params.cutoffPeakHz,
      t + params.attackSec,
    );
    rumbleLowpass.frequency.exponentialRampToValueAtTime(
      Math.max(92, Math.round(params.cutoffPeakHz * 0.78)),
      t + params.durationSec * params.secondaryPeakAtRatio,
    );
    rumbleLowpass.frequency.exponentialRampToValueAtTime(68, t + params.durationSec);

    const env = ctx.createGain();
    const dipTime = Math.max(params.attackSec + 0.25, params.durationSec * params.secondaryPeakAtRatio * 0.82);
    const swellTime = Math.min(params.durationSec - 0.65, params.durationSec * params.secondaryPeakAtRatio);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(params.peakGain, t + params.attackSec);
    if (swellTime > dipTime + 0.2) {
      env.gain.exponentialRampToValueAtTime(params.peakGain * 0.56, t + dipTime);
      env.gain.linearRampToValueAtTime(params.peakGain * params.secondaryPeakRatio, t + swellTime);
    } else {
      env.gain.exponentialRampToValueAtTime(
        params.peakGain * params.secondaryPeakRatio,
        t + params.durationSec * 0.52,
      );
    }
    env.gain.exponentialRampToValueAtTime(0.0001, t + params.durationSec);

    src.connect(rumbleLowpass).connect(env).connect(panner);
    src.start(t);
    src.stop(t + params.durationSec + 0.08);

    // Stage 3: Soft distant horizon echo tail (opposite stereo tilt)
    if (params.hasEchoTail && params.echoGain > 0) {
      const echoStart = t + params.echoDelaySec;
      const echoDur = Math.max(2.6, params.durationSec * 0.62);
      const echoSrc = ctx.createBufferSource();
      echoSrc.buffer = brownBuf;
      echoSrc.loop = true;

      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.setValueAtTime(Math.max(105, params.cutoffPeakHz * 0.58), echoStart);
      echoFilter.frequency.exponentialRampToValueAtTime(60, echoStart + echoDur);
      echoFilter.Q.value = 0.55;

      const echoPan = ctx.createStereoPanner();
      echoPan.pan.value = Math.max(-0.85, Math.min(0.85, -params.panEnd * 0.6));

      const echoEnv = ctx.createGain();
      echoEnv.gain.setValueAtTime(0.0001, echoStart);
      echoEnv.gain.linearRampToValueAtTime(params.echoGain, echoStart + 0.65);
      echoEnv.gain.exponentialRampToValueAtTime(0.0001, echoStart + echoDur);

      echoSrc.connect(echoFilter).connect(echoEnv).connect(echoPan).connect(destination);
      echoSrc.start(echoStart);
      echoSrc.stop(echoStart + echoDur + 0.1);
    }

    return params;
  }

  private startRainStormLayer(ctx: AudioContext, config: SoundEnhancerConfig): void {
    if (!this.preMasterBus) return;
    if (this.rainStormBusGain) {
      this.syncRainStormParams(ctx, config);
      return;
    }

    this.stopRainStormLayer();
    const cutoffHz = clampRainCutoffHz(config.rainCutoffHz);
    const rainRatio = Math.min(1, Math.max(0.1, config.rainIntensityPercent / 100));

    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    busGain.gain.setTargetAtTime(this.getRainStormBusTarget(config), ctx.currentTime, 0.22);
    busGain.connect(this.preMasterBus);

    // 1. Primary stereo pink-noise rain bed with dedicated independent lowpass cutoff
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.createNoiseBuffer(ctx, 'pink');
    rainSrc.loop = true;

    const cutoffFilter = ctx.createBiquadFilter();
    cutoffFilter.type = 'lowpass';
    cutoffFilter.frequency.value = cutoffHz;
    cutoffFilter.Q.value = 0.55;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.14 + rainRatio * 0.34;

    rainSrc.connect(cutoffFilter).connect(rainGain).connect(busGain);
    rainSrc.start();

    // 2. Soft organic droplet/patter texture modulated gently under the rain cutoff
    const dropSrc = ctx.createBufferSource();
    dropSrc.buffer = this.createNoiseBuffer(ctx, 'white');
    dropSrc.loop = true;

    const dropBand = ctx.createBiquadFilter();
    dropBand.type = 'bandpass';
    dropBand.frequency.value = computeRainDropletFreqHz(cutoffHz);
    dropBand.Q.value = 0.85;

    const dropGain = ctx.createGain();
    dropGain.gain.value = 0.03 + rainRatio * 0.09;

    const dropLfo = ctx.createOscillator();
    dropLfo.type = 'sine';
    dropLfo.frequency.value = 0.14;
    const dropLfoDepth = ctx.createGain();
    dropLfoDepth.gain.value = 0.025;
    dropLfo.connect(dropLfoDepth).connect(dropGain.gain);

    dropSrc.connect(dropBand).connect(dropGain).connect(busGain);
    dropSrc.start();
    dropLfo.start();

    // 3. Soft sweeping wind-gust layer driven by a slow sub-Hz LFO
    const stormRatio = Math.min(1, Math.max(0, config.stormIntensityPercent / 100));
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.createNoiseBuffer(ctx, 'brown');
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = computeWindGustFreqHz(cutoffHz);
    windFilter.Q.value = 1.15;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.025 + stormRatio * 0.11;

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.085;
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 0.015 + stormRatio * 0.055;
    windLfo.connect(windLfoDepth).connect(windGain.gain);

    windSrc.connect(windFilter).connect(windGain).connect(busGain);
    windSrc.start();
    windLfo.start();

    this.rainSheetSource = rainSrc;
    this.rainCutoffFilter = cutoffFilter;
    this.rainSheetGain = rainGain;
    this.rainDropSource = dropSrc;
    this.rainDropBandFilter = dropBand;
    this.rainDropLfo = dropLfo;
    this.rainDropLfoDepth = dropLfoDepth;
    this.rainDropGain = dropGain;
    this.rainWindSource = windSrc;
    this.rainWindFilter = windFilter;
    this.rainWindLfo = windLfo;
    this.rainWindLfoDepth = windLfoDepth;
    this.rainWindGain = windGain;
    this.rainStormBusGain = busGain;

    if (config.stormIntensityPercent > 0) {
      this.scheduleNextThunder();
    }
  }

  public startRainStormPreview(config: SoundEnhancerConfig, volumePercent: number): void {
    const ctx = this.ensureContext(volumePercent);
    if (!ctx) return;
    this.enhancer = { ...config };
    this.isRainStormPreviewActive = true;
    this.applyEnhancerFilters();
    this.startRainStormLayer(ctx, config);
  }

  public updateRainStormPreview(config: SoundEnhancerConfig, volumePercent: number): void {
    this.enhancer = { ...config };
    if (!this.isRainStormPreviewActive || !this.ctx) return;
    this.baseVolume = Math.min(1, Math.max(0.05, volumePercent / 100));
    this.applyGain();
    this.syncRainStormParams(this.ctx, config);
  }

  public stopRainStormPreview(): void {
    if (!this.isRainStormPreviewActive) return;
    this.isRainStormPreviewActive = false;
    if (!this.isNapAudioPlaying || (!this.enhancer.rainStormEnabled && !this.isAmbientStormActive)) {
      this.stopRainStormLayer();
    }
  }

  public triggerSoftThunder(
    config?: SoundEnhancerConfig,
    volumePercent?: number,
  ): ThunderEventParams | null {
    const ctx = this.ensureContext(volumePercent ?? this.baseVolume * 100);
    if (!ctx || !this.preMasterBus) return null;
    const effective = config ?? this.enhancer;
    const dest = this.rainStormBusGain ?? this.preMasterBus;
    const event = this.playSoftThunderRoll(
      ctx,
      dest,
      Math.max(38, effective.stormIntensityPercent),
      effective.rainCutoffHz,
    );
    this.emitThunderEvent(event);
    return event;
  }

  public async loadCustomReferenceFile(file: File): Promise<{
    ok: boolean;
    durationSec?: number;
    summary?: string;
    error?: string;
  }> {
    const ctx = this.ensureContext(this.baseVolume * 100);
    if (!ctx) {
      return { ok: false, error: 'Web Audio API unavailable in this browser.' };
    }

    try {
      const arrayBuf = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));

      // Compute gentle DC offset removal & basic spectral tilt inspection on channel 0
      const ch0 = decoded.getChannelData(0);
      const sampleStep = Math.max(1, Math.floor(ch0.length / 24000));
      let rmsSum = 0;
      let diffSum = 0;
      let prev = 0;
      let count = 0;
      for (let i = 0; i < ch0.length; i += sampleStep) {
        const v = ch0[i];
        rmsSum += v * v;
        diffSum += Math.abs(v - prev);
        prev = v;
        count++;
      }
      const rms = Math.sqrt(rmsSum / Math.max(1, count));
      const brightnessRatio = diffSum / Math.max(0.0001, rms * count);
      const toneProfile =
        brightnessRatio > 0.65
          ? 'bright/harsh edges smoothed'
          : brightnessRatio < 0.25
            ? 'deep low warmth stabilized'
            : 'balanced warm contour';

      this.customRefBuffer = decoded;
      const summary = `${decoded.duration.toFixed(1)}s · ${decoded.numberOfChannels}ch · ${toneProfile}`;
      this.customRefSummary = summary;

      if (this.isNapAudioPlaying && this.enhancer.customRefActive) {
        this.startCustomRefLayer(ctx);
      }

      return {
        ok: true,
        durationSec: Number(decoded.duration.toFixed(1)),
        summary,
      };
    } catch {
      return {
        ok: false,
        error: 'Could not decode that audio file. Try MP3, WAV, M4A, or OGG.',
      };
    }
  }

  public clearCustomReferenceFile(): void {
    this.stopCustomRefLayer();
    this.customRefBuffer = null;
    this.customRefSummary = null;
  }

  private stopCustomRefLayer(): void {
    if (this.customRefSource) {
      try {
        this.customRefSource.stop();
      } catch {
        // Ignore already stopped
      }
      try {
        this.customRefSource.disconnect();
      } catch {
        // Ignore disconnected
      }
      this.customRefSource = null;
    }
    if (this.customRefGain) {
      try {
        this.customRefGain.disconnect();
      } catch {
        // Ignore disconnected
      }
      this.customRefGain = null;
    }
  }

  private startCustomRefLayer(ctx: AudioContext): void {
    this.stopCustomRefLayer();
    if (!this.preMasterBus || !this.customRefBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.customRefBuffer;
    src.loop = true;

    const gain = ctx.createGain();
    const mix = Math.min(0.85, Math.max(0.05, (this.enhancer.customRefMixPercent / 100) * 0.72));
    gain.gain.value = mix;

    src.connect(gain).connect(this.preMasterBus);
    src.start();
    this.customRefSource = src;
    this.customRefGain = gain;
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (
      !this.analyser ||
      (this.activeNodes.length === 0 &&
        this.activeTimers.length === 0 &&
        this.atmosphereNodes.length === 0 &&
        !this.customRefSource &&
        !this.binauralOscL &&
        !this.rainSheetSource &&
        !this.shieldSource)
    ) {
      return false;
    }
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  public getBinCount(): number {
    return this.analyser ? this.analyser.frequencyBinCount : 64;
  }

  public getSpectrumSnapshot(): AudioSpectrumSnapshot {
    const binCount = this.getBinCount();
    const data = new Uint8Array(binCount);
    const hasAudio = this.getFrequencyData(data);

    let low = 0;
    let mid = 0;
    let high = 0;

    if (hasAudio && binCount >= 6) {
      const lowEnd = Math.max(2, Math.floor(binCount * 0.22));
      const midEnd = Math.max(lowEnd + 2, Math.floor(binCount * 0.6));

      for (let i = 0; i < lowEnd; i++) low += data[i];
      for (let i = lowEnd; i < midEnd; i++) mid += data[i];
      for (let i = midEnd; i < binCount; i++) high += data[i];

      low = low / (lowEnd * 255);
      mid = mid / ((midEnd - lowEnd) * 255);
      high = high / ((binCount - midEnd) * 255);
    }

    const overall = low * 0.45 + mid * 0.35 + high * 0.2;

    return {
      active:
        hasAudio ||
        this.isNapAudioPlaying ||
        this.isBinauralPreviewActive ||
        this.isRainStormPreviewActive,
      low,
      mid,
      high,
      overall,
      shieldLevel: this.noiseShield,
      shieldBoost: this.shieldBoost,
      micActive: Boolean(this.micStream),
      micRms: this.micRms,
      mitigatedCount: this.mitigatedCount,
    };
  }

  public getStudioMetrics(): StudioTelemetryMetrics {
    const snap = this.getSpectrumSnapshot();
    const ceilingLufs = this.enhancer.maxLoudnessLufs;
    const minLufs = this.enhancer.minLoudnessLufs;
    const dynamicSpan = Math.max(2, ceilingLufs - minLufs);
    const estimatedLufs = snap.active
      ? Number((minLufs + Math.min(1, snap.overall * 1.45) * dynamicSpan).toFixed(1))
      : ceilingLufs;
    const sampleRateKhz = this.ctx?.sampleRate
      ? Math.round((this.ctx.sampleRate / 1000) * 10) / 10
      : 48;

    return {
      active: snap.active,
      estimatedLufs,
      peakDbtp: this.enhancer.peakCeilingDbtp,
      effectiveLowHz: this.getEffectiveLowHz(),
      effectiveHighHz: this.getEffectiveHighHz(),
      sampleRateKhz,
      customRefDurationSec: this.customRefBuffer ? Number(this.customRefBuffer.duration.toFixed(1)) : null,
      customRefSummary: this.customRefSummary,
    };
  }

  private getShieldBaseGain(): number {
    if (this.noiseShield === 'off') return 0;
    if (this.noiseShield === 'heavy') return 0.28;
    return 0.11;
  }

  private applyShieldGain(): void {
    if (!this.ctx || !this.shieldGain) return;
    const target = Math.min(0.58, this.getShieldBaseGain() + this.shieldBoost);
    this.shieldGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.22);
  }

  private ensureShieldLayer(ctx: AudioContext): void {
    if (!this.preMasterBus || this.shieldSource) return;
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 'brown');
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.55;

    const gain = ctx.createGain();
    gain.gain.value = this.getShieldBaseGain();

    src.connect(filter).connect(gain).connect(this.preMasterBus);
    src.start();

    this.shieldSource = src;
    this.shieldGain = gain;
    this.activeNodes.push(src, filter, gain);
  }

  public setNoiseShield(level: NoiseShieldLevel): void {
    this.noiseShield = level;
    if (this.isNapAudioPlaying && this.ctx) {
      if (level !== 'off') {
        this.ensureShieldLayer(this.ctx);
      }
      this.applyShieldGain();
    }
  }

  public triggerDisturbanceBoost(): number {
    this.mitigatedCount += 1;
    this.shieldBoost = 0.22;
    if (this.isNapAudioPlaying && this.ctx) {
      this.ensureShieldLayer(this.ctx);
      this.applyShieldGain();
    }
    if (this.boostDecayTimer !== null) {
      window.clearTimeout(this.boostDecayTimer);
    }
    this.boostDecayTimer = window.setTimeout(() => {
      this.shieldBoost = 0;
      this.applyShieldGain();
      this.boostDecayTimer = null;
    }, 6000);
    return this.mitigatedCount;
  }

  public async startMicSentinel(
    onSpike?: (rms: number, mitigatedCount: number) => void,
  ): Promise<{ ok: boolean; error?: string }> {
    if (this.micStream) return { ok: true };
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return { ok: false, error: 'Microphone monitoring is not supported in this browser.' };
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) {
        stream.getTracks().forEach((t) => t.stop());
        return { ok: false, error: 'Web Audio API unavailable.' };
      }

      const micCtx = new Ctor();
      const source = micCtx.createMediaStreamSource(stream);
      const analyser = micCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      this.micStream = stream;
      this.micCtx = micCtx;
      this.micAnalyser = analyser;

      const sampleBuffer = new Float32Array(analyser.fftSize);
      this.micPollTimer = window.setInterval(() => {
        if (!this.micAnalyser) return;
        this.micAnalyser.getFloatTimeDomainData(sampleBuffer);
        let sumSq = 0;
        for (let i = 0; i < sampleBuffer.length; i++) {
          sumSq += sampleBuffer[i] * sampleBuffer[i];
        }
        const rms = Math.sqrt(sumSq / sampleBuffer.length);
        this.micRms = rms;

        const spikeThreshold = this.noiseShield === 'heavy' ? 0.08 : 0.14;
        const now = Date.now();
        if (rms >= spikeThreshold && now - this.lastSpikeAt > 2500) {
          this.lastSpikeAt = now;
          const count = this.triggerDisturbanceBoost();
          onSpike?.(rms, count);
        }
      }, 140);

      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Microphone permission was not granted. Software Noise Shield remains active.',
      };
    }
  }

  public stopMicSentinel(): void {
    if (this.micPollTimer !== null) {
      window.clearInterval(this.micPollTimer);
      this.micPollTimer = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.micCtx) {
      void this.micCtx.close().catch(() => {});
      this.micCtx = null;
    }
    this.micAnalyser = null;
    this.micRms = 0;
  }

  public resetMitigatedCount(): void {
    this.mitigatedCount = 0;
  }

  private getPersonaCeilingGainScale(): number {
    // -12 LUFS ~ 1.0, -14 LUFS ~ 0.85, -18 LUFS ~ 0.56, -24 LUFS ~ 0.35
    const delta = this.enhancer.maxLoudnessLufs - -12;
    return Math.min(1, Math.max(0.28, Math.pow(10, delta / 26)));
  }

  private applyGain(): void {
    const personaScale = this.getPersonaCeilingGainScale();
    const target = Math.min(1, Math.max(0, this.baseVolume * this.fadeMultiplier * personaScale));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
    if (this.customAmbEl) {
      this.customAmbEl.volume = target;
    }
    if (this.customWakeEl) {
      this.customWakeEl.volume = Math.min(1, Math.max(0.05, this.baseVolume));
    }
  }

  public setVolume(volumePercent: number): void {
    this.baseVolume = Math.min(1, Math.max(0.05, volumePercent / 100));
    this.applyGain();
  }

  public updateFade(remainingSeconds: number, fadeSeconds: number): void {
    const nextMult = calculateFadeMultiplier(remainingSeconds, fadeSeconds);
    if (nextMult !== this.fadeMultiplier) {
      this.fadeMultiplier = nextMult;
      this.applyGain();
    }
  }

  private stopAtmosphereLayer(): void {
    for (const id of this.atmosphereTimers) {
      window.clearInterval(id);
      window.clearTimeout(id);
    }
    this.atmosphereTimers = [];

    for (const node of this.atmosphereNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
      } catch {
        // Ignore already stopped sources
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnected nodes
      }
    }
    this.atmosphereNodes = [];
    this.atmosphereGain = null;
  }

  private getAtmosphereTargetGain(): number {
    return Math.min(0.75, Math.max(0.03, (this.atmosphereVol / 100) * 0.58));
  }

  private applyAtmosphereGain(): void {
    if (!this.ctx || !this.atmosphereGain) return;
    this.atmosphereGain.gain.setTargetAtTime(
      this.getAtmosphereTargetGain(),
      this.ctx.currentTime,
      0.16,
    );
  }

  private startAtmosphereLayer(
    ctx: AudioContext,
    atmosphere: BackgroundAtmosphereId,
  ): void {
    this.stopAtmosphereLayer();
    if (!this.preMasterBus || atmosphere === 'none') return;

    const busGain = ctx.createGain();
    busGain.gain.value = this.getAtmosphereTargetGain();
    busGain.connect(this.preMasterBus);
    this.atmosphereGain = busGain;
    this.atmosphereNodes.push(busGain);

    if (atmosphere === 'forest') {
      // Soft velvety pine-canopy breeze (stereo pink, warm dual slope, zero shrill hiss)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.createNoiseBuffer(ctx, 'pink');
      windSrc.loop = true;

      const windLowcut = ctx.createBiquadFilter();
      windLowcut.type = 'highpass';
      windLowcut.frequency.value = 140;
      windLowcut.Q.value = 0.5;

      const windLowpass = ctx.createBiquadFilter();
      windLowpass.type = 'lowpass';
      windLowpass.frequency.value = 560;
      windLowpass.Q.value = 0.5;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.34;

      const breezeLfo = ctx.createOscillator();
      breezeLfo.frequency.value = 0.068;
      const breezeDepth = ctx.createGain();
      breezeDepth.gain.value = 0.1;
      breezeLfo.connect(breezeDepth).connect(windGain.gain);

      windSrc.connect(windLowcut).connect(windLowpass).connect(windGain).connect(busGain);
      windSrc.start();
      breezeLfo.start();
      this.atmosphereNodes.push(windSrc, windLowcut, windLowpass, windGain, breezeLfo, breezeDepth);

      // Gentle warm distant woodland chimes / soft dove-like intervals (low pitch, slow attack, never pointy)
      const SOFT_WOODLAND = [440, 493.88, 523.25, 587.33, 659.25];
      const scheduleWoodlandEcho = () => {
        if (!this.ctx || !this.atmosphereGain) return;
        const t = this.ctx.currentTime;
        const baseFreq = SOFT_WOODLAND[Math.floor(Math.random() * SOFT_WOODLAND.length)];
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, t);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, t + 0.75);

        noteGain.gain.setValueAtTime(0, t);
        noteGain.gain.linearRampToValueAtTime(0.022, t + 0.16);
        noteGain.gain.exponentialRampToValueAtTime(0.0006, t + 1.1);

        osc.connect(noteGain).connect(this.atmosphereGain);
        osc.start(t);
        osc.stop(t + 1.15);
      };

      const initialTimeout = window.setTimeout(scheduleWoodlandEcho, 1400);
      const chirpInterval = window.setInterval(scheduleWoodlandEcho, 6500);
      this.atmosphereTimers.push(initialTimeout, chirpInterval);
      return;
    }

    if (atmosphere === 'rain') {
      // Warm gentle roof/leaf rain (pink noise shaped cleanly under 2kHz, zero fizz)
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this.createNoiseBuffer(ctx, 'pink');
      rainSrc.loop = true;

      const rainLowcut = ctx.createBiquadFilter();
      rainLowcut.type = 'highpass';
      rainLowcut.frequency.value = 180;
      rainLowcut.Q.value = 0.5;

      const rainLowpass = ctx.createBiquadFilter();
      rainLowpass.type = 'lowpass';
      rainLowpass.frequency.value = 1850;
      rainLowpass.Q.value = 0.5;

      const rainShelf = ctx.createBiquadFilter();
      rainShelf.type = 'highshelf';
      rainShelf.frequency.value = 2600;
      rainShelf.gain.value = -7;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.38;

      rainSrc
        .connect(rainLowcut)
        .connect(rainLowpass)
        .connect(rainShelf)
        .connect(rainGain)
        .connect(busGain);
      rainSrc.start();
      this.atmosphereNodes.push(rainSrc, rainLowcut, rainLowpass, rainShelf, rainGain);
      return;
    }

    // Lush calming Ocean surf (dual-sloped warm swell, never clipping or buzzing)
    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = this.createNoiseBuffer(ctx, 'brown');
    surfSrc.loop = true;

    const surfHighpass = ctx.createBiquadFilter();
    surfHighpass.type = 'highpass';
    surfHighpass.frequency.value = 65;
    surfHighpass.Q.value = 0.55;

    const surfLowpass1 = ctx.createBiquadFilter();
    surfLowpass1.type = 'lowpass';
    surfLowpass1.frequency.value = 420;
    surfLowpass1.Q.value = 0.5;

    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.34;

    const waveLfo = ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.value = 0.068;
    const waveDepth = ctx.createGain();
    waveDepth.gain.value = 0.14;
    waveLfo.connect(waveDepth).connect(surfGain.gain);

    surfSrc.connect(surfHighpass).connect(surfLowpass1).connect(surfGain).connect(busGain);
    surfSrc.start();
    waveLfo.start();

    // Soft foam crest texture at very subtle level
    const foamSrc = ctx.createBufferSource();
    foamSrc.buffer = this.createNoiseBuffer(ctx, 'pink');
    foamSrc.loop = true;

    const foamBand = ctx.createBiquadFilter();
    foamBand.type = 'bandpass';
    foamBand.frequency.value = 820;
    foamBand.Q.value = 0.45;

    const foamGain = ctx.createGain();
    foamGain.gain.value = 0.045;

    const foamDepth = ctx.createGain();
    foamDepth.gain.value = 0.032;
    waveLfo.connect(foamDepth).connect(foamGain.gain);

    foamSrc.connect(foamBand).connect(foamGain).connect(busGain);
    foamSrc.start();

    this.atmosphereNodes.push(
      surfSrc,
      surfHighpass,
      surfLowpass1,
      surfGain,
      waveLfo,
      waveDepth,
      foamSrc,
      foamBand,
      foamGain,
      foamDepth,
    );
  }

  public setAtmosphere(atmosphere: BackgroundAtmosphereId): void {
    this.atmosphere = atmosphere;
    if (this.isNapAudioPlaying && this.ctx) {
      if (atmosphere === 'none') {
        this.stopAtmosphereLayer();
      } else {
        this.startAtmosphereLayer(this.ctx, atmosphere);
      }
    }
  }

  public setAtmosphereVolume(volumePercent: number): void {
    this.atmosphereVol = Math.min(100, Math.max(5, Math.round(volumePercent)));
    this.applyAtmosphereGain();
  }

  public stopAll(): void {
    this.isNapAudioPlaying = false;
    this.shieldSource = null;
    this.shieldGain = null;
    this.shieldBoost = 0;
    if (this.boostDecayTimer !== null) {
      window.clearTimeout(this.boostDecayTimer);
      this.boostDecayTimer = null;
    }

    this.isBinauralPreviewActive = false;
    this.isRainStormPreviewActive = false;
    this.stopVariationModulator();
    this.stopAtmosphereLayer();
    this.stopCustomRefLayer();
    this.stopBinauralLayer();
    this.stopRainStormLayer();
    this.isAmbientStormActive = false;

    for (const id of this.activeTimers) {
      window.clearInterval(id);
      window.clearTimeout(id);
    }
    this.activeTimers = [];

    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
      } catch {
        // Ignore already stopped sources
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnected nodes
      }
    }
    this.activeNodes = [];

    if (this.customAmbEl) {
      this.customAmbEl.pause();
      this.customAmbEl.currentTime = 0;
    }
    if (this.customWakeEl) {
      this.customWakeEl.pause();
      this.customWakeEl.currentTime = 0;
    }
    this.fadeMultiplier = 1;
  }

  public startNapAudio(
    ambient: AmbientSoundId,
    music: SleepMusicId,
    volumePercent: number,
    noiseShield: NoiseShieldLevel = this.noiseShield,
    atmosphere: BackgroundAtmosphereId = this.atmosphere,
    atmosphereVol: number = this.atmosphereVol,
    enhancerConfig?: SoundEnhancerConfig,
  ): void {
    this.stopAll();
    this.noiseShield = noiseShield;
    this.atmosphere = atmosphere;
    this.atmosphereVol = Math.min(100, Math.max(5, Math.round(atmosphereVol)));
    if (enhancerConfig) {
      this.enhancer = { ...enhancerConfig };
    }

    const hasCustomRef = this.enhancer.customRefActive && Boolean(this.customRefBuffer);
    const hasBinaural = this.enhancer.binauralEnabled;
    const hasRainStorm = this.enhancer.rainStormEnabled;

    if (
      ambient === 'none' &&
      music === 'none' &&
      noiseShield === 'off' &&
      atmosphere === 'none' &&
      !hasCustomRef &&
      !hasBinaural &&
      !hasRainStorm
    ) {
      return;
    }

    this.baseVolume = Math.min(1, Math.max(0.05, volumePercent / 100));
    this.fadeMultiplier = 1;
    this.isNapAudioPlaying = true;

    if (ambient === 'custom_amb') {
      if (this.customAmbUrl && typeof Audio !== 'undefined') {
        const audio = new Audio(this.customAmbUrl);
        audio.loop = true;
        audio.volume = this.baseVolume;
        this.customAmbEl = audio;
        void audio.play().catch(() => {});
      }
      const ctx = this.ensureContext(volumePercent);
      if (ctx) {
        this.applyEnhancerFilters();
        if (noiseShield !== 'off') this.ensureShieldLayer(ctx);
        if (atmosphere !== 'none') this.startAtmosphereLayer(ctx, atmosphere);
        if (hasCustomRef) this.startCustomRefLayer(ctx);
        if (hasBinaural) this.startBinauralLayer(ctx, this.enhancer);
        if (hasRainStorm) this.startRainStormLayer(ctx, this.enhancer);
        if (music === 'lull') this.startLullaby(ctx);
      }
      return;
    }

    const ctx = this.ensureContext(volumePercent);
    if (!ctx || !this.preMasterBus) return;

    this.applyEnhancerFilters();
    this.applyGain();

    if (noiseShield !== 'off') {
      this.ensureShieldLayer(ctx);
      this.applyShieldGain();
    }
    if (ambient !== 'none') {
      this.startAmbient(ctx, ambient);
    }
    if (atmosphere !== 'none') {
      this.startAtmosphereLayer(ctx, atmosphere);
    }
    if (hasCustomRef) {
      this.startCustomRefLayer(ctx);
    }
    if (hasBinaural) {
      this.startBinauralLayer(ctx, this.enhancer);
    }
    if (hasRainStorm || ambient === 'storm') {
      this.startRainStormLayer(ctx, this.getEffectiveRainStormConfig(this.enhancer));
    }
    if (music === 'lull') {
      this.startLullaby(ctx);
    }
  }

  private createNoiseBuffer(ctx: AudioContext, mode: 'white' | 'brown' | 'pink'): AudioBuffer {
    const durationSec = 6;
    const sampleCount = ctx.sampleRate * durationSec;
    const crossfadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.25), Math.floor(sampleCount / 6));
    const buffer = ctx.createBuffer(2, sampleCount, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);

      if (mode === 'brown') {
        let last = 0;
        for (let i = 0; i < sampleCount; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.015 * white) / 1.015;
          data[i] = Math.max(-0.95, Math.min(0.95, last * 3.1));
        }
      } else if (mode === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < sampleCount; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
          b6 = white * 0.115926;
        }
      } else {
        for (let i = 0; i < sampleCount; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.65;
        }
      }

      // DC-offset removal so looping never steps or hums
      let sum = 0;
      for (let i = 0; i < sampleCount; i++) sum += data[i];
      const mean = sum / sampleCount;
      for (let i = 0; i < sampleCount; i++) data[i] -= mean;

      // Smooth equal-power loop crossfade at the seam so loop boundaries are inaudible
      for (let i = 0; i < crossfadeSamples; i++) {
        const t = i / crossfadeSamples;
        const fadeOut = Math.cos(t * Math.PI * 0.5);
        const fadeIn = Math.sin(t * Math.PI * 0.5);
        const tailIdx = sampleCount - crossfadeSamples + i;
        const blended = data[i] * fadeIn + data[tailIdx] * fadeOut;
        data[i] = blended;
      }
    }

    return buffer;
  }

  private startAmbient(
    ctx: AudioContext,
    ambient: Exclude<AmbientSoundId, 'none' | 'custom_amb'>,
  ): void {
    if (!this.preMasterBus) return;

    if (ambient === 'storm') {
      this.isAmbientStormActive = true;
      return;
    }

    if (ambient === 'binaural' || ambient === 'alpha10') {
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      const subGain = ctx.createGain();

      if (ambient === 'alpha10') {
        oscL.frequency.value = 200;
        oscR.frequency.value = 210;
      } else {
        oscL.frequency.value = 180;
        oscR.frequency.value = 186;
      }
      panL.pan.value = -0.85;
      panR.pan.value = 0.85;
      subGain.gain.value = 0.2;

      oscL.connect(panL).connect(subGain);
      oscR.connect(panR).connect(subGain);
      subGain.connect(this.preMasterBus);

      oscL.start();
      oscR.start();
      this.activeNodes.push(oscL, oscR, panL, panR, subGain);
      return;
    }

    if (ambient === 'delta174') {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 174;
      sub.type = 'sine';
      sub.frequency.value = 87;
      gain.gain.value = 0.14;

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.preMasterBus);
      osc.start();
      sub.start();
      this.activeNodes.push(osc, sub, gain);
      return;
    }

    const src = ctx.createBufferSource();
    const bufType =
      ambient === 'ocean' || ambient === 'brown' ? 'brown' : ambient === 'pink' ? 'pink' : 'white';
    src.buffer = this.createNoiseBuffer(ctx, bufType);
    src.loop = true;

    const lowcut = ctx.createBiquadFilter();
    lowcut.type = 'highpass';
    lowcut.frequency.value = ambient === 'brown' ? 55 : 110;
    lowcut.Q.value = 0.5;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (ambient === 'rain') {
      filter.type = 'lowpass';
      filter.frequency.value = 2050;
      filter.Q.value = 0.5;
      gain.gain.value = 0.42;
    } else if (ambient === 'white') {
      filter.type = 'lowpass';
      filter.frequency.value = 3400;
      filter.Q.value = 0.5;
      gain.gain.value = 0.2;
    } else if (ambient === 'pink') {
      filter.type = 'lowpass';
      filter.frequency.value = 2600;
      filter.Q.value = 0.5;
      gain.gain.value = 0.26;
    } else if (ambient === 'brown') {
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      filter.Q.value = 0.5;
      gain.gain.value = 0.36;
    } else {
      // Smooth lush ocean swell without clipping
      filter.type = 'lowpass';
      filter.frequency.value = 430;
      filter.Q.value = 0.5;
      gain.gain.value = 0.36;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.072;
      lfoGain.gain.value = 0.15;
      lfo.connect(lfoGain).connect(gain.gain);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    }

    src.connect(lowcut).connect(filter).connect(gain).connect(this.preMasterBus);
    src.start();
    this.activeNodes.push(src, lowcut, filter, gain);
  }

  private scheduleTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    durationSec: number,
    wave: OscillatorType,
    peakGain: number,
    useMasterEnhancer = true,
  ): void {
    const dest = useMasterEnhancer ? this.preMasterBus : this.masterGain;
    if (!dest) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    osc.connect(gain).connect(dest);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.05);
  }

  private startLullaby(ctx: AudioContext): void {
    const playNote = () => {
      const note = PENTATONIC_FREQS[Math.floor(Math.random() * PENTATONIC_FREQS.length)];
      const octaveDiv = Math.random() < 0.4 ? 2 : 1;
      this.scheduleTone(ctx, note / octaveDiv, ctx.currentTime, 3.2, 'sine', 0.095, true);
    };
    playNote();
    const timerId = window.setInterval(playNote, 2400);
    this.activeTimers.push(timerId);
  }

  public startWakeAlarm(wakeType: WakeSoundId, volumePercent: number): void {
    this.stopAll();
    this.baseVolume = Math.min(1, Math.max(0.05, volumePercent / 100));
    this.fadeMultiplier = 1;

    if (wakeType === 'custom_wake' && this.customWakeUrl && typeof Audio !== 'undefined') {
      const audio = new Audio(this.customWakeUrl);
      audio.loop = true;
      audio.volume = this.baseVolume;
      this.customWakeEl = audio;
      void audio.play().catch(() => {});
      const stopCustomId = window.setTimeout(() => {
        audio.pause();
      }, 30000);
      this.activeTimers.push(stopCustomId);
      return;
    }

    const ctx = this.ensureContext(volumePercent);
    if (!ctx) return;

    this.applyGain();

    const effectiveWake = wakeType === 'custom_wake' ? 'soft' : wakeType;
    const triggerPattern = () => {
      const t = ctx.currentTime;
      if (effectiveWake === 'soft') {
        PENTATONIC_FREQS.forEach((freq, i) =>
          this.scheduleTone(ctx, freq, t + i * 0.6, 2, 'sine', 0.22, false),
        );
      } else if (effectiveWake === 'bells') {
        BELL_FREQS.forEach((freq, i) => {
          this.scheduleTone(ctx, freq, t + i * 0.5, 2.5, 'triangle', 0.25, false);
          this.scheduleTone(ctx, freq * 2, t + i * 0.5, 1.2, 'sine', 0.06, false);
        });
      } else if (effectiveWake === 'harp') {
        HARP_FREQS.forEach((freq, i) => {
          this.scheduleTone(ctx, freq, t + i * 0.28, 2.4, 'sine', 0.19, false);
          this.scheduleTone(ctx, freq * 2, t + i * 0.28, 1.1, 'triangle', 0.05, false);
        });
      } else if (effectiveWake === 'prog528') {
        this.scheduleTone(ctx, 528, t, 2.8, 'sine', 0.2, false);
        this.scheduleTone(ctx, 264, t + 0.1, 2.6, 'sine', 0.08, false);
      } else {
        for (let i = 0; i < 4; i++) {
          this.scheduleTone(ctx, 880, t + i * 0.3, 0.18, 'square', 0.12, false);
        }
      }
    };

    triggerPattern();
    const repeatMs = effectiveWake === 'alarm' ? 1800 : 4500;
    const intervalId = window.setInterval(triggerPattern, repeatMs);
    const stopTimeoutId = window.setTimeout(() => {
      window.clearInterval(intervalId);
    }, 30000);

    this.activeTimers.push(intervalId, stopTimeoutId);
  }

  public dispose(): void {
    this.stopAll();
    this.stopMicSentinel();
    if (this.customAmbUrl) URL.revokeObjectURL(this.customAmbUrl);
    if (this.customWakeUrl) URL.revokeObjectURL(this.customWakeUrl);
    this.customAmbUrl = null;
    this.customWakeUrl = null;
    this.customRefBuffer = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.preMasterBus = null;
      this.enhancerHighpass = null;
      this.enhancerBuzzCut = null;
      this.enhancerWarmth = null;
      this.enhancerDeHarsh = null;
      this.enhancerCalmLowpass = null;
      this.variationGain = null;
      this.masterGain = null;
      this.compressor = null;
      this.analyser = null;
    }
  }
}
