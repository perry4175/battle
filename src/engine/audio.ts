const MUSKET_VOLLEY_URL = '/assets/aistudio/musketvolley_61c53d59.mp3';
const CANNON_FIRE_URL = '/assets/aistudio/cannonfire_d43982f9.mp3';
const CAVALRY_CHARGE_URL = '/assets/aistudio/Cavalry_charge_sound_effect_5d44cd53.mp3';

class BattleAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musketBuffer: AudioBuffer | null = null;
  private cannonBuffer: AudioBuffer | null = null;
  private cavalryBuffer: AudioBuffer | null = null;
  private musketLoading: Promise<void> | null = null;
  private cannonLoading: Promise<void> | null = null;
  private cavalryLoading: Promise<void> | null = null;
  private rawMusketData: ArrayBuffer | null = null;
  private rawCannonData: ArrayBuffer | null = null;
  private rawCavalryData: ArrayBuffer | null = null;

  private muted = false;
  private volume = 0.8;
  private lastCannon = 0;
  private lastVolley = 0;
  private lastImpact = 0;
  private lastHooves = 0;
  private activeCannonVoices = 0;
  private activeVolleyVoices = 0;
  private activeCavalryVoices = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      void this.prefetchRaw(MUSKET_VOLLEY_URL, 'musket');
      void this.prefetchRaw(CANNON_FIRE_URL, 'cannon');
      void this.prefetchRaw(CAVALRY_CHARGE_URL, 'cavalry');
    }
  }

  private async prefetchRaw(url: string, kind: 'musket' | 'cannon' | 'cavalry'): Promise<void> {
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      if (kind === 'musket') {
        this.rawMusketData = arr;
      } else if (kind === 'cannon') {
        this.rawCannonData = arr;
      } else {
        this.rawCavalryData = arr;
      }
      if (this.ctx) {
        void this.decodeBuffers(this.ctx);
      }
    } catch {
      // Fallback synthesis handles offline/missing fetch cleanly
    }
  }

  private async decodeBuffers(ctx: AudioContext): Promise<void> {
    if (!this.musketBuffer && !this.musketLoading) {
      this.musketLoading = (async () => {
        try {
          let raw = this.rawMusketData;
          if (!raw) {
            const res = await fetch(MUSKET_VOLLEY_URL);
            if (!res.ok) return;
            raw = await res.arrayBuffer();
          }
          // Slice copy because decodeAudioData detaches the passed ArrayBuffer
          this.musketBuffer = await ctx.decodeAudioData(raw.slice(0));
        } catch {
          // Ignore decode failure; fallback synth remains active
        } finally {
          this.musketLoading = null;
        }
      })();
    }

    if (!this.cannonBuffer && !this.cannonLoading) {
      this.cannonLoading = (async () => {
        try {
          let raw = this.rawCannonData;
          if (!raw) {
            const res = await fetch(CANNON_FIRE_URL);
            if (!res.ok) return;
            raw = await res.arrayBuffer();
          }
          this.cannonBuffer = await ctx.decodeAudioData(raw.slice(0));
        } catch {
          // Ignore decode failure; fallback synth remains active
        } finally {
          this.cannonLoading = null;
        }
      })();
    }

    if (!this.cavalryBuffer && !this.cavalryLoading) {
      this.cavalryLoading = (async () => {
        try {
          let raw = this.rawCavalryData;
          if (!raw) {
            const res = await fetch(CAVALRY_CHARGE_URL);
            if (!res.ok) return;
            raw = await res.arrayBuffer();
          }
          this.cavalryBuffer = await ctx.decodeAudioData(raw.slice(0));
        } catch {
          // Ignore decode failure
        } finally {
          this.cavalryLoading = null;
        }
      })();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.01) return null;
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.22;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.noiseBuffer && this.ctx) {
        const length = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      if (this.ctx && (!this.musketBuffer || !this.cannonBuffer || !this.cavalryBuffer)) {
        void this.decodeBuffers(this.ctx);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public playPlace(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const dest = this.compressor ?? ctx.destination;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCannon(intensity = 1): void {
    const nowMs = performance.now();
    if (nowMs - this.lastCannon < 140) return;
    this.lastCannon = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const dest = this.compressor ?? ctx.destination;
    const now = ctx.currentTime;

    if (this.cannonBuffer) {
      if (this.activeCannonVoices >= 4) return;
      this.activeCannonVoices++;
      const src = ctx.createBufferSource();
      src.buffer = this.cannonBuffer;
      src.playbackRate.value = 0.94 + Math.random() * 0.12;

      // Trim 0.96s leading silence so blast hits immediately with muzzle flash
      const offset = Math.min(0.96, Math.max(0, this.cannonBuffer.duration - 1.2));
      const playDur = Math.min(2.85, Math.max(0.6, this.cannonBuffer.duration - offset));
      const peak = Math.min(1.1, 0.65 * intensity);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.setValueAtTime(peak, now + Math.max(0.1, playDur - 0.35));
      gain.gain.exponentialRampToValueAtTime(0.001, now + playDur);

      src.connect(gain);
      gain.connect(dest);
      src.onended = () => {
        this.activeCannonVoices = Math.max(0, this.activeCannonVoices - 1);
      };
      src.start(now, offset, playDur);
      return;
    }

    if (!this.noiseBuffer) return;
    const vol = Math.min(0.42, 0.24 * intensity);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    const startFreq = 95 + Math.random() * 22;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.42);
    oscGain.gain.setValueAtTime(vol * 1.15, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(oscGain);
    oscGain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.58);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 1.1);
    filter.Q.value = 0.8;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(vol, now + 0.015);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(dest);
    src.start(now, Math.random() * 0.4, 1.3);
  }

  public playImpact(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastImpact < 110) return;
    this.lastImpact = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const dest = this.compressor ?? ctx.destination;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(75, now + 0.35);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now, Math.random() * 0.5, 0.4);
  }

  /** Plays the attached real cavalry charge hoofbeat audio clip */
  public playHooves(intensity = 1): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHooves < 1400) return;
    this.lastHooves = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const dest = this.compressor ?? ctx.destination;
    const now = ctx.currentTime;

    if (this.cavalryBuffer) {
      if (this.activeCavalryVoices >= 2) return;
      this.activeCavalryVoices++;
      const src = ctx.createBufferSource();
      src.buffer = this.cavalryBuffer;
      src.playbackRate.value = 0.96 + Math.random() * 0.08;

      const offset = Math.random() * Math.max(0, Math.min(2.0, this.cavalryBuffer.duration - 2.6));
      const playDur = Math.min(2.8, Math.max(0.8, this.cavalryBuffer.duration - offset));
      const peak = Math.min(0.85, 0.52 * intensity);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.14);
      gain.gain.setValueAtTime(peak, now + Math.max(0.2, playDur - 0.45));
      gain.gain.exponentialRampToValueAtTime(0.001, now + playDur);

      src.connect(gain);
      gain.connect(dest);
      src.onended = () => {
        this.activeCavalryVoices = Math.max(0, this.activeCavalryVoices - 1);
      };
      src.start(now, offset, playDur);
    }
  }

  public playMusketVolley(count = 7): void {
    const nowMs = performance.now();
    if (nowMs - this.lastVolley < 180) return;
    this.lastVolley = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const dest = this.compressor ?? ctx.destination;
    const now = ctx.currentTime;

    if (this.musketBuffer) {
      if (this.activeVolleyVoices >= 4) return;
      this.activeVolleyVoices++;
      const src = ctx.createBufferSource();
      src.buffer = this.musketBuffer;
      src.playbackRate.value = 0.95 + Math.random() * 0.1;

      // Trim 0.58s initial silence and end at ~3.02s before trailing vocal clip
      const offset = Math.min(0.58, Math.max(0, this.musketBuffer.duration - 1.2));
      const playDur = Math.min(2.42, Math.max(0.6, this.musketBuffer.duration - offset - 2.9));
      const peak = Math.min(0.95, 0.48 + Math.min(8, count) * 0.04);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.setValueAtTime(peak, now + Math.max(0.1, playDur - 0.3));
      gain.gain.exponentialRampToValueAtTime(0.001, now + playDur);

      src.connect(gain);
      gain.connect(dest);
      src.onended = () => {
        this.activeVolleyVoices = Math.max(0, this.activeVolleyVoices - 1);
      };
      src.start(now, offset, playDur);
      return;
    }

    if (!this.noiseBuffer) return;
    const shots = Math.min(12, Math.max(4, count));

    for (let i = 0; i < shots; i++) {
      const delay = (i / shots) * 0.16 + Math.random() * 0.045;
      const t = now + delay;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100 + Math.random() * 1400, t);
      bp.Q.value = 1.1;

      const gain = ctx.createGain();
      const peak = 0.065 + Math.random() * 0.045;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11 + Math.random() * 0.07);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(dest);
      src.start(t, Math.random() * 1.2, 0.2);
    }
  }
}

export const battleAudio = new BattleAudioEngine();
