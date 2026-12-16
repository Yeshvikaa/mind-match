import { Platform, Vibration } from 'react-native';

class SoundEngine {
  private ctx: any = null;
  private muted = false;
  private sfxVolume = 1.0;
  private hapticsEnabled = true;
  private reducedMotion = false;

  private getCtx() {
    if (Platform.OS !== 'web' || this.muted || this.sfxVolume <= 0) {
      return null;
    }
    const AudioCtx = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted() {
    return this.muted;
  }

  public setMuted(val: boolean) {
    this.muted = val;
  }

  public toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  public getSettings() {
    return {
      muted: this.muted,
      sfxVolume: this.sfxVolume,
      hapticsEnabled: this.hapticsEnabled,
      reducedMotion: this.reducedMotion,
    };
  }

  public updateSettings(opts: { muted?: boolean; sfxVolume?: number; hapticsEnabled?: boolean; reducedMotion?: boolean }) {
    if (opts.muted !== undefined) this.muted = opts.muted;
    if (opts.sfxVolume !== undefined) this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume));
    if (opts.hapticsEnabled !== undefined) this.hapticsEnabled = opts.hapticsEnabled;
    if (opts.reducedMotion !== undefined) this.reducedMotion = opts.reducedMotion;
  }

  private playTone(freq: number, endFreq: number, duration: number, type: 'sine' | 'triangle' | 'sawtooth' = 'sine', gainVal = 0.08) {
    const ctx = this.getCtx();
    if (!ctx) {
      return;
    }
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

      gain.gain.setValueAtTime(gainVal * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Safe no-op if audio blocked
    }
  }

  public haptic(ms = 12) {
    if (!this.hapticsEnabled || Platform.OS === 'web') {
      return;
    }
    try {
      Vibration.vibrate(ms);
    } catch {
      // ignore
    }
  }

  public playNav() {
    this.playTone(540, 720, 0.05, 'sine', 0.04);
  }

  public playButton() {
    this.playTone(480, 620, 0.06, 'triangle', 0.05);
    this.haptic(6);
  }

  public playFlip() {
    this.playTone(440, 660, 0.08, 'triangle', 0.06);
    this.haptic(8);
  }

  public playMatch(combo = 1) {
    const base = 520 + Math.min(combo, 5) * 90;
    this.playTone(base, base * 1.35, 0.16, 'sine', 0.09);
    setTimeout(() => this.playTone(base * 1.25, base * 1.6, 0.14, 'triangle', 0.07), 70);
    this.haptic(18);
  }

  public playMismatch() {
    this.playTone(260, 140, 0.18, 'sawtooth', 0.06);
    this.haptic(28);
  }

  public playRelic(type: string) {
    if (type === 'sonar_pulse' || type === 'quantum_reveal') {
      this.playTone(720, 1180, 0.28, 'sine', 0.09);
    } else if (type === 'static_interference') {
      this.playTone(180, 90, 0.3, 'sawtooth', 0.07);
    } else {
      this.playTone(600, 300, 0.35, 'triangle', 0.09);
    }
    this.haptic(24);
  }

  public playBossIntro() {
    [140, 120, 95].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f * 0.75, 0.28, 'sawtooth', 0.08), i * 160);
    });
    this.haptic(45);
  }

  public playBossAttack() {
    this.playTone(320, 110, 0.24, 'sawtooth', 0.08);
    this.haptic(35);
  }

  public playBossDefeat() {
    [392, 523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f * 1.1, 0.25, 'triangle', 0.09), i * 95);
    });
    this.haptic(50);
  }

  public playVictory() {
    [523, 659, 784, 1046].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq * 1.05, 0.22, 'triangle', 0.08), idx * 90);
    });
    this.haptic(40);
  }

  public playDefeat() {
    [360, 290, 220].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq * 0.85, 0.22, 'sawtooth', 0.06), idx * 120);
    });
    this.haptic(35);
  }

  public playLevelUp() {
    [440, 554, 659, 880].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq * 1.15, 0.2, 'sine', 0.09), idx * 80);
    });
    this.haptic(35);
  }

  public playReward() {
    this.playTone(660, 990, 0.18, 'triangle', 0.08);
    this.haptic(20);
  }
}

export const soundEngine = new SoundEngine();
