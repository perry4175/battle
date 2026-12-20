/**
 * Procedural Web Audio synthesizer for Battle Atlas.
 * Produces deep cannon booms, rolling musket volleys, impacts, and subtle UI ticks
 * without external audio dependencies.
 */
class BattleAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private lastCannon = 0;
  private lastVolley = 0;
  private lastImpact = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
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
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playPlace(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCannon(intensity = 1): void {
    const nowMs = performance.now();
    if (nowMs - this.lastCannon < 75) return;
    this.lastCannon = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.42, 0.24 * intensity);

    // Low-end cannon thump
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    const startFreq = 95 + Math.random() * 22;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.42);
    oscGain.gain.setValueAtTime(vol * 1.15, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);

    // Rolling gunpowder blast noise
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
    noiseGain.connect(ctx.destination);
    src.start(now, Math.random() * 0.4, 1.3);
  }

  public playImpact(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastImpact < 90) return;
    this.lastImpact = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + 0.35);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.5, 0.4);
  }

  public playMusketVolley(count = 7): void {
    const nowMs = performance.now();
    if (nowMs - this.lastVolley < 130) return;
    this.lastVolley = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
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
      gain.connect(ctx.destination);
      src.start(t, Math.random() * 1.2, 0.2);
    }
  }
}

export const battleAudio = new BattleAudioEngine();
