// Gobble Dash — every sound is synthesized with WebAudio. No audio files, no
// network: the whole soundtrack is oscillators, noise and envelopes.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicOn = false;
    this.musicStep = 0;
    this.nextNoteAt = 0;
    // A cheerful autumnal loop in C major pentatonic (midi-ish frequencies).
    this.melody = [
      523.25, 0, 587.33, 659.25, 0, 659.25, 587.33, 523.25,
      440.0, 0, 523.25, 587.33, 0, 523.25, 440.0, 392.0,
      523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33,
      659.25, 587.33, 523.25, 440.0, 392.0, 0, 0, 0,
    ];
    this.bass = [130.81, 130.81, 196.0, 146.83, 130.81, 130.81, 196.0, 146.83];
  }

  // Browsers only let audio start after a user gesture; call this from one.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.context.destination);
    } catch (err) {
      this.context = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.context || !this.master || this.muted) return;
    try {
      const t0 = this.context.currentTime + (delay || 0);
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (err) { /* sound is decoration; never break the game */ }
  }

  noiseBurst(dur, vol, lowpass) {
    if (!this.context || !this.master || this.muted) return;
    try {
      const t0 = this.context.currentTime;
      const len = Math.max(1, Math.floor(this.context.sampleRate * dur));
      const buffer = this.context.createBuffer(1, len, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.context.createBufferSource();
      src.buffer = buffer;
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 900;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(vol || 0.25, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch (err) { /* sound is decoration */ }
  }

  jump() { this.tone(280, 0.16, 'sine', 0.22, 620); }
  land() { this.noiseBurst(0.07, 0.12, 500); }
  corn() { this.tone(880, 0.09, 'triangle', 0.22); this.tone(1318, 0.12, 'triangle', 0.18, 0, 0.07); }
  slide() { this.noiseBurst(0.14, 0.14, 700); }
  hide() { this.tone(520, 0.1, 'sine', 0.15, 340); }
  click() { this.tone(700, 0.05, 'square', 0.1); }

  gobble() {
    // The turkey's signature: three quick pitch-wobbling clucks.
    for (let i = 0; i < 3; i++) {
      this.tone(300 + i * 40, 0.09, 'sawtooth', 0.12, 180, i * 0.09);
    }
  }

  squawk() {
    this.tone(900, 0.18, 'sawtooth', 0.25, 300);
    this.noiseBurst(0.15, 0.2, 1400);
  }

  hit() {
    this.tone(160, 0.25, 'square', 0.28, 60);
    this.noiseBurst(0.2, 0.3, 600);
  }

  spottedAlarm() {
    this.tone(740, 0.12, 'square', 0.16);
    this.tone(740, 0.12, 'square', 0.16, 0, 0.16);
    this.tone(988, 0.18, 'square', 0.16, 0, 0.32);
  }

  stageChime() {
    this.tone(523.25, 0.12, 'triangle', 0.2);
    this.tone(659.25, 0.12, 'triangle', 0.2, 0, 0.1);
    this.tone(783.99, 0.2, 'triangle', 0.22, 0, 0.2);
  }

  escapeFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.24, 0, i * 0.13));
  }

  caughtTune() {
    const notes = [392.0, 370.0, 349.23, 311.13];
    notes.forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.16, 0, i * 0.22));
  }

  startMusic() { this.musicOn = true; this.nextNoteAt = 0; }
  stopMusic() { this.musicOn = false; }

  // Called every frame while playing; schedules the next loop note on time.
  updateMusic(nowSeconds) {
    if (!this.context || !this.musicOn || this.muted) return;
    if (this.nextNoteAt === 0) this.nextNoteAt = nowSeconds + 0.05;
    while (this.nextNoteAt <= nowSeconds + 0.12) {
      const step = this.musicStep % this.melody.length;
      const freq = this.melody[step];
      if (freq) this.tone(freq, 0.2, 'triangle', 0.07);
      if (step % 4 === 0) {
        const bassFreq = this.bass[Math.floor(step / 4) % this.bass.length];
        this.tone(bassFreq, 0.3, 'sine', 0.09);
      }
      this.musicStep += 1;
      this.nextNoteAt += 0.24;
    }
  }
}
