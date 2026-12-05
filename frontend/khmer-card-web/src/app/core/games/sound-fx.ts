export type SoundName =
  | 'jump'
  | 'coin'
  | 'shoot'
  | 'laser'
  | 'boom'
  | 'hit'
  | 'powerup'
  | 'chomp'
  | 'eat'
  | 'bounce'
  | 'flap'
  | 'clear'
  | 'rotate'
  | 'win'
  | 'gameover';

const MUTE_KEY = 'kga-muted';

/**
 * Zero-asset 8-bit Web Audio synthesizer for retro game sound effects.
 * Safely no-ops in headless/SSR environments without AudioContext.
 */
class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    if (typeof localStorage !== 'undefined') {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(mute: boolean): void {
    this.muted = mute;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_KEY, mute ? '1' : '0');
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak = 0.12,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  private noise(duration: number, gainPeak = 0.15): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  play(name: SoundName): void {
    switch (name) {
      case 'jump':
        this.tone('square', 220, 560, 0.14, 0.1);
        break;
      case 'coin':
        this.tone('square', 988, 988, 0.06, 0.1, 0);
        this.tone('square', 1319, 1319, 0.18, 0.1, 0.06);
        break;
      case 'shoot':
        this.tone('square', 680, 170, 0.08, 0.09);
        break;
      case 'laser':
        this.tone('sawtooth', 920, 260, 0.09, 0.08);
        break;
      case 'boom':
        this.noise(0.24, 0.18);
        this.tone('sawtooth', 140, 45, 0.22, 0.12);
        break;
      case 'hit':
        this.tone('sawtooth', 240, 75, 0.18, 0.12);
        break;
      case 'powerup':
        [523, 659, 784, 1046].forEach((f, i) => this.tone('square', f, f, 0.08, 0.1, i * 0.06));
        break;
      case 'chomp':
        this.tone('triangle', 340, 520, 0.05, 0.09);
        break;
      case 'eat':
        this.tone('square', 440, 880, 0.09, 0.1);
        break;
      case 'bounce':
        this.tone('square', 480, 620, 0.05, 0.09);
        break;
      case 'flap':
        this.tone('triangle', 280, 460, 0.08, 0.11);
        break;
      case 'rotate':
        this.tone('square', 360, 460, 0.04, 0.07);
        break;
      case 'clear':
        [523, 659, 784].forEach((f, i) => this.tone('square', f, f, 0.09, 0.1, i * 0.05));
        break;
      case 'win':
        [523, 659, 784, 1046].forEach((f, i) => this.tone('square', f, f, 0.14, 0.12, i * 0.1));
        break;
      case 'gameover':
        [392, 349, 311, 247].forEach((f, i) => this.tone('sawtooth', f, f * 0.9, 0.16, 0.11, i * 0.12));
        break;
    }
  }
}

export const soundFx = new RetroSoundEngine();
