/**
 * Pure Web Audio API winter morning ambience:
 * soft bandpass-filtered winter breeze, occasional distant chapel bell harmonic,
 * rhythmic steam-train chug proportional to train speed, and two-tone steam whistle.
 * Starts cleanly on user gesture or toggle; never throws if audio is blocked in headless browsers.
 */
export class WinterAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.chugFilter = null;
    this.chugGain = null;
    this.noiseBuf = null;
    this.enabled = false;
    this.bellTimer = 4.0;
    this.chugTimer = 0;
    this.trainSpeed = 0;
  }

  toggle() {
    if (!this.ctx) {
      this._init();
    }
    this.enabled = !this.enabled;
    if (this.ctx && this.ctx.state === 'suspended' && this.enabled) {
      this.ctx.resume().catch(() => {});
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.22 : 0.0, this.ctx.currentTime, 0.25);
    }
    return this.enabled;
  }

  setTrainSpeed(speed) {
    this.trainSpeed = Math.max(0, speed);
  }

  playWhistle() {
    if (!this.enabled || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    for (const [freq, amp] of [
      [349.23, 0.08],
      [440.0, 0.06],
    ]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.98, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.14);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(amp, now + 0.12);
      g.gain.setValueAtTime(amp * 0.85, now + 0.75);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.4);
    }
  }

  _init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);

    // Gentle pink-like noise buffer shared by breeze and steam chugs
    const bufLen = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      ch[i] = (b0 + b1 + b2 + white * 0.04) * 0.35;
    }
    this.noiseBuf = buf;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.9;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.28;

    noise.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.master);
    noise.start();
  }

  update(dt) {
    if (!this.enabled || !this.ctx) return;

    this.bellTimer -= dt;
    if (this.bellTimer <= 0) {
      this.bellTimer = 11 + Math.random() * 8;
      this._playSoftChime();
    }

    if (this.trainSpeed > 0.4) {
      const pulseInterval = Math.max(0.14, 0.55 - this.trainSpeed * 0.026);
      this.chugTimer -= dt;
      if (this.chugTimer <= 0) {
        this.chugTimer = pulseInterval;
        this._playSteamChug(Math.min(1, this.trainSpeed / 13.5));
      }
    } else {
      this.chugTimer = 0;
    }
  }

  _playSteamChug(intensity) {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260 + intensity * 180;
    filter.Q.value = 1.4;

    const g = this.ctx.createGain();
    const peak = 0.075 * (0.4 + intensity * 0.6);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now, Math.random() * 2.0);
    src.stop(now + 0.16);
  }

  _playSoftChime() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    for (const [freq, amp] of [
      [523.25, 0.06],
      [783.99, 0.03],
    ]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(amp, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 3.3);
    }
  }
}
