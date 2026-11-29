// EMBER CLASH — audio.js
// All sound is synthesized with WebAudio: no audio files, no network.
// The context is created lazily on the first user gesture (browsers block
// audio before one), and every call is a no-op until then, so headless
// play-tests and screenshots never throw.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* audio is cosmetic; never break the game */ }
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t);
    } catch { /* cosmetic */ }
  }

  punch() { this._noise(0.09, 0.9, 900); this._tone(160, 0.08, 'square', 0.35, 70); }
  kick() { this._noise(0.14, 1.0, 600); this._tone(110, 0.13, 'square', 0.45, 45); }
  block() { this._tone(520, 0.05, 'triangle', 0.4, 380); this._noise(0.04, 0.35, 3000); }
  whiff() { this._noise(0.07, 0.3, 1400); }
  jump() { this._tone(280, 0.1, 'sine', 0.25, 520); }
  special() { this._tone(220, 0.35, 'sawtooth', 0.35, 980); this._noise(0.3, 0.5, 2400); }
  superHit() { this._noise(0.25, 1.0, 500); this._tone(90, 0.25, 'square', 0.5, 35); }
  ko() { this._tone(70, 0.7, 'sawtooth', 0.6, 28); this._noise(0.5, 0.9, 350); }
  bell() { this._tone(880, 0.5, 'sine', 0.5); this._tone(1320, 0.4, 'sine', 0.3); }
  select() { this._tone(660, 0.07, 'triangle', 0.4, 880); }
  lock() { this._tone(520, 0.09, 'triangle', 0.45, 780); this._tone(1040, 0.12, 'sine', 0.3); }
}
