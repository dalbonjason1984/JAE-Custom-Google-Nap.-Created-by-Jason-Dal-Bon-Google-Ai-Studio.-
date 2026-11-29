import {
  calculateFadeMultiplier,
  type AmbientSoundId,
  type NoiseShieldLevel,
  type SleepMusicId,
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

export class NapAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private shieldGain: GainNode | null = null;
  private shieldSource: AudioBufferSourceNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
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
      this.masterGain = this.ctx.createGain();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -18;
      this.compressor.knee.value = 24;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.01;
      this.compressor.release.value = 0.25;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.85;

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    this.baseVolume = Math.min(1, Math.max(0.05, volumePercent / 100));
    this.applyGain();
    return this.ctx;
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || (this.activeNodes.length === 0 && this.activeTimers.length === 0 && !this.shieldSource)) {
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

    const overall = (low * 0.45 + mid * 0.35 + high * 0.2);

    return {
      active: hasAudio || this.isNapAudioPlaying,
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

  private getShieldBaseGain(): number {
    if (this.noiseShield === 'off') return 0;
    if (this.noiseShield === 'heavy') return 0.34;
    return 0.14;
  }

  private applyShieldGain(): void {
    if (!this.ctx || !this.shieldGain) return;
    const target = Math.min(0.68, this.getShieldBaseGain() + this.shieldBoost);
    this.shieldGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.22);
  }

  private ensureShieldLayer(ctx: AudioContext): void {
    if (!this.masterGain || this.shieldSource) return;
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 'brown');
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.6;

    const gain = ctx.createGain();
    gain.gain.value = this.getShieldBaseGain();

    src.connect(filter).connect(gain).connect(this.masterGain);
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
    this.shieldBoost = 0.28;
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

  private applyGain(): void {
    const target = Math.min(1, Math.max(0, this.baseVolume * this.fadeMultiplier));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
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

  public stopAll(): void {
    this.isNapAudioPlaying = false;
    this.shieldSource = null;
    this.shieldGain = null;
    this.shieldBoost = 0;
    if (this.boostDecayTimer !== null) {
      window.clearTimeout(this.boostDecayTimer);
      this.boostDecayTimer = null;
    }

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
  ): void {
    this.stopAll();
    this.noiseShield = noiseShield;
    if (ambient === 'none' && music === 'none' && noiseShield === 'off') return;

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
        if (noiseShield !== 'off') this.ensureShieldLayer(ctx);
        if (music === 'lull') this.startLullaby(ctx);
      }
      return;
    }

    const ctx = this.ensureContext(volumePercent);
    if (!ctx || !this.masterGain) return;

    this.applyGain();

    if (noiseShield !== 'off') {
      this.ensureShieldLayer(ctx);
      this.applyShieldGain();
    }
    if (ambient !== 'none') {
      this.startAmbient(ctx, ambient);
    }
    if (music === 'lull') {
      this.startLullaby(ctx);
    }
  }

  private createNoiseBuffer(ctx: AudioContext, mode: 'white' | 'brown' | 'pink'): AudioBuffer {
    const sampleCount = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (mode === 'brown') {
      let last = 0;
      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      }
      return buffer;
    }

    if (mode === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      return buffer;
    }

    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private startAmbient(
    ctx: AudioContext,
    ambient: Exclude<AmbientSoundId, 'none' | 'custom_amb'>,
  ): void {
    if (!this.masterGain) return;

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
      panL.pan.value = -1;
      panR.pan.value = 1;
      subGain.gain.value = 0.25;

      oscL.connect(panL).connect(subGain);
      oscR.connect(panR).connect(subGain);
      subGain.connect(this.masterGain);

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
      gain.gain.value = 0.16;

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      sub.start();
      this.activeNodes.push(osc, sub, gain);
      return;
    }

    const src = ctx.createBufferSource();
    const bufType = ambient === 'ocean' || ambient === 'brown' ? 'brown' : ambient === 'pink' ? 'pink' : 'white';
    src.buffer = this.createNoiseBuffer(ctx, bufType);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (ambient === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 0.4;
      gain.gain.value = 0.5;
    } else if (ambient === 'white') {
      filter.type = 'lowpass';
      filter.frequency.value = 6000;
      gain.gain.value = 0.25;
    } else if (ambient === 'pink') {
      filter.type = 'lowpass';
      filter.frequency.value = 4200;
      gain.gain.value = 0.28;
    } else if (ambient === 'brown') {
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      gain.gain.value = 0.45;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      gain.gain.value = 0.9;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.1;
      lfoGain.gain.value = 0.35;
      lfo.connect(lfoGain).connect(gain.gain);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    }

    src.connect(filter).connect(gain).connect(this.masterGain);
    src.start();
    this.activeNodes.push(src, filter, gain);
  }

  private scheduleTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    durationSec: number,
    wave: OscillatorType,
    peakGain: number,
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    osc.connect(gain).connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.05);
  }

  private startLullaby(ctx: AudioContext): void {
    const playNote = () => {
      const note = PENTATONIC_FREQS[Math.floor(Math.random() * PENTATONIC_FREQS.length)];
      const octaveDiv = Math.random() < 0.4 ? 2 : 1;
      this.scheduleTone(ctx, note / octaveDiv, ctx.currentTime, 3, 'sine', 0.12);
    };
    playNote();
    const timerId = window.setInterval(playNote, 2200);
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
          this.scheduleTone(ctx, freq, t + i * 0.6, 2, 'sine', 0.22),
        );
      } else if (effectiveWake === 'bells') {
        BELL_FREQS.forEach((freq, i) => {
          this.scheduleTone(ctx, freq, t + i * 0.5, 2.5, 'triangle', 0.25);
          this.scheduleTone(ctx, freq * 2, t + i * 0.5, 1.2, 'sine', 0.06);
        });
      } else if (effectiveWake === 'harp') {
        HARP_FREQS.forEach((freq, i) => {
          this.scheduleTone(ctx, freq, t + i * 0.28, 2.4, 'sine', 0.19);
          this.scheduleTone(ctx, freq * 2, t + i * 0.28, 1.1, 'triangle', 0.05);
        });
      } else if (effectiveWake === 'prog528') {
        this.scheduleTone(ctx, 528, t, 2.8, 'sine', 0.2);
        this.scheduleTone(ctx, 264, t + 0.1, 2.6, 'sine', 0.08);
      } else {
        for (let i = 0; i < 4; i++) {
          this.scheduleTone(ctx, 880, t + i * 0.3, 0.18, 'square', 0.12);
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
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.analyser = null;
    }
  }
}
