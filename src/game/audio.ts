export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmActive = false;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public unlock() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    } else if (this.bgmActive) {
      this.startBgmLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startBgm() {
    this.bgmActive = true;
    if (this.muted) return;
    this.unlock();
    this.startBgmLoop();
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public pauseBgm() {
    this.bgmActive = false;
    this.stopBgm();
  }

  private startBgmLoop() {
    this.stopBgm();
    // Cheerful pentatonic adventure marimba melody (C major pentatonic)
    const melody = [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25, 440, 0, 523.25, 659.25, 587.33, 0, 523.25, 0];
    const bass = [130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 164.81, 0, 220.0, 0, 196.0, 0, 130.81, 0];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.bgmStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];

      if (m > 0) {
        this.playToneAt(m, now, 0.14, 'triangle', 0.032);
      }
      if (b > 0) {
        this.playToneAt(b, now, 0.2, 'sine', 0.038);
      }
      this.bgmStep++;
    }, 185);
  }

  private playToneAt(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number
  ) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.09,
    endFreq?: number
  ) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    this.playToneAt(freq, this.ctx.currentTime, duration, type, volume, endFreq);
  }

  public jump(doubleJump = false) {
    if (doubleJump) {
      this.playTone(420, 0.16, 'triangle', 0.1, 880);
    } else {
      this.playTone(280, 0.16, 'triangle', 0.11, 610);
    }
  }

  public coin(combo = 0) {
    const pitchBoost = Math.min(260, combo * 22);
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.playToneAt(988 + pitchBoost, now, 0.08, 'sine', 0.09);
    this.playToneAt(1318 + pitchBoost, now + 0.06, 0.18, 'sine', 0.09);
  }

  public gem() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playToneAt(f, now + i * 0.065, 0.24, 'triangle', 0.1);
    });
  }

  public blockHit() {
    this.playTone(220, 0.09, 'square', 0.06, 120);
  }

  public stomp() {
    this.playTone(320, 0.12, 'sawtooth', 0.08, 110);
    if (this.ctx && !this.muted) {
      this.playToneAt(480, this.ctx.currentTime + 0.05, 0.11, 'triangle', 0.08, 720);
    }
  }

  public spring() {
    this.playTone(220, 0.28, 'sine', 0.12, 920);
  }

  public powerup() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 554, 659, 880, 1108].forEach((f, i) => {
      this.playToneAt(f, now + i * 0.055, 0.18, 'triangle', 0.09);
    });
  }

  public checkpoint() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.playToneAt(587.33, now, 0.14, 'triangle', 0.09);
    this.playToneAt(880, now + 0.1, 0.28, 'triangle', 0.1);
  }

  public hurt() {
    this.playTone(240, 0.22, 'sawtooth', 0.11, 75);
  }

  public gameover() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [392, 349.23, 329.63, 261.63].forEach((f, i) => {
      this.playToneAt(f, now + i * 0.14, 0.25, 'triangle', 0.1);
    });
  }

  public victory() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.3, 0.48, 0.6];
    notes.forEach((f, i) => {
      this.playToneAt(f, now + times[i], i === notes.length - 1 ? 0.55 : 0.18, 'triangle', 0.12);
    });
  }

  public dispose() {
    this.pauseBgm();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
