const DTMF_MAP: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

type SinkCapableAudio = HTMLAudioElement & {
  setSinkId?: (sinkId: string) => Promise<void>;
};

export class WebAudioCallEngine {
  private audioEl: SinkCapableAudio;
  private ctx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private highpass: BiquadFilterNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private midPresence: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private graphConnected = false;

  private callEqEnabled = false;
  private isMuted = false;
  private isSpeakerOn = false;
  private earpieceGain = 0.36;
  private speakerGain = 1.0;

  constructor() {
    this.audioEl = new Audio() as SinkCapableAudio;
    this.audioEl.preload = 'auto';
    (this.audioEl as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
  }

  get element(): HTMLAudioElement {
    return this.audioEl;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureGraph(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.graphConnected) return;

    try {
      this.sourceNode = ctx.createMediaElementSource(this.audioEl);
      this.highpass = ctx.createBiquadFilter();
      this.highpass.type = 'highpass';
      this.highpass.frequency.value = 20;

      this.lowpass = ctx.createBiquadFilter();
      this.lowpass.type = 'lowpass';
      this.lowpass.frequency.value = 20000;

      this.midPresence = ctx.createBiquadFilter();
      this.midPresence.type = 'peaking';
      this.midPresence.frequency.value = 1150;
      this.midPresence.Q.value = 1.1;
      this.midPresence.gain.value = 0;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -24;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 1;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.12;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.computeTargetGain();

      this.sourceNode
        .connect(this.highpass)
        .connect(this.lowpass)
        .connect(this.midPresence)
        .connect(this.compressor)
        .connect(this.masterGain)
        .connect(ctx.destination);

      this.graphConnected = true;
      this.applyEqState();
      this.applyGainState();
    } catch {
      // Graceful fallback to native HTMLAudioElement volume/mute if WebView restricts media element source
      this.graphConnected = false;
      this.applyGainState();
    }
  }

  private computeTargetGain(): number {
    if (this.isMuted) return 0;
    return this.isSpeakerOn ? this.speakerGain : this.earpieceGain;
  }

  private applyEqState(): void {
    if (!this.ctx || !this.highpass || !this.lowpass || !this.midPresence || !this.compressor) {
      return;
    }
    const now = this.ctx.currentTime;
    if (this.callEqEnabled) {
      this.highpass.frequency.setTargetAtTime(300, now, 0.03);
      this.lowpass.frequency.setTargetAtTime(3400, now, 0.03);
      this.midPresence.gain.setTargetAtTime(4.5, now, 0.03);
      this.compressor.ratio.setTargetAtTime(6, now, 0.03);
    } else {
      this.highpass.frequency.setTargetAtTime(20, now, 0.03);
      this.lowpass.frequency.setTargetAtTime(20000, now, 0.03);
      this.midPresence.gain.setTargetAtTime(0, now, 0.03);
      this.compressor.ratio.setTargetAtTime(1, now, 0.03);
    }
  }

  private applyGainState(): void {
    const target = this.computeTargetGain();
    if (this.graphConnected && this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.025);
      this.audioEl.muted = false;
      this.audioEl.volume = 1;
    } else {
      this.audioEl.muted = this.isMuted;
      this.audioEl.volume = Math.max(0, Math.min(1, target));
    }
  }

  updateSettings(opts: {
    callEqEnabled: boolean;
    earpieceGain: number;
    speakerGain: number;
  }): void {
    this.callEqEnabled = opts.callEqEnabled;
    this.earpieceGain = opts.earpieceGain;
    this.speakerGain = opts.speakerGain;
    this.applyEqState();
    this.applyGainState();
  }

  setRouting(opts: { isMuted?: boolean; isSpeakerOn?: boolean }): void {
    if (opts.isMuted !== undefined) this.isMuted = opts.isMuted;
    if (opts.isSpeakerOn !== undefined) this.isSpeakerOn = opts.isSpeakerOn;
    this.applyGainState();
  }

  async loadAndPlay(url: string): Promise<void> {
    this.ensureGraph();
    if (this.audioEl.src !== url) {
      this.audioEl.src = url;
      this.audioEl.load();
    }
    this.applyEqState();
    this.applyGainState();
    await this.audioEl.play();
  }

  async resume(): Promise<void> {
    this.ensureGraph();
    this.applyGainState();
    await this.audioEl.play();
  }

  pause(): void {
    this.audioEl.pause();
  }

  stop(): void {
    this.audioEl.pause();
    this.audioEl.currentTime = 0;
  }

  seek(timeSeconds: number): void {
    if (Number.isFinite(timeSeconds)) {
      this.audioEl.currentTime = Math.max(0, timeSeconds);
    }
  }

  async setOutputDevice(deviceId: string): Promise<boolean> {
    if (typeof this.audioEl.setSinkId === 'function') {
      try {
        await this.audioEl.setSinkId(deviceId);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  async playConnectChime(customUrl?: string | null): Promise<void> {
    if (customUrl) {
      await new Promise<void>((resolve) => {
        const intro = new Audio(customUrl);
        intro.volume = this.isSpeakerOn ? 0.75 : 0.35;
        const done = () => {
          intro.pause();
          intro.src = '';
          resolve();
        };
        const safetyTimer = window.setTimeout(done, 2600);
        intro.onended = () => {
          window.clearTimeout(safetyTimer);
          done();
        };
        intro.onerror = () => {
          window.clearTimeout(safetyTimer);
          done();
        };
        intro.play().catch(() => {
          window.clearTimeout(safetyTimer);
          done();
        });
      });
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    await new Promise<void>((resolve) => {
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      const level = this.isSpeakerOn ? 0.16 : 0.08;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(level, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      gain.gain.setValueAtTime(0.0001, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(level * 1.15, now + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      gain.connect(ctx.destination);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(440, now);
      osc1.frequency.setValueAtTime(587.33, now + 0.55);
      osc1.connect(gain);
      osc1.start(now);
      osc1.stop(now + 1.2);

      window.setTimeout(resolve, 1200);
    });
  }

  playDtmf(digit: string): void {
    const freqs = DTMF_MAP[digit];
    if (!freqs) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const level = this.isSpeakerOn ? 0.09 : 0.04;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    gain.connect(ctx.destination);

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.frequency.value = freqs[0];
    o2.frequency.value = freqs[1];
    o1.connect(gain);
    o2.connect(gain);
    o1.start(now);
    o2.start(now);
    o1.stop(now + 0.15);
    o2.stop(now + 0.15);
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
