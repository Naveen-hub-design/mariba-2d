// Marimba Archimedes — Procedural Web Audio Synthesizer (Phase 8 support)

const PITCH_FREQ = Object.freeze({
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
});

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  isMuted() {
    return this.muted;
  }

  playMarimbaPitch(pitch = "C4", intensity = 0.6) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const freq = PITCH_FREQ[pitch] || PITCH_FREQ.C4;
    const now = this.ctx.currentTime;
    const gainVal = Math.min(0.22, Math.max(0.03, intensity * 0.16));

    // Fundamental wooden bar tone
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    // Classic marimba ~4th harmonic overtone
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 4, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.exponentialRampToValueAtTime(gainVal * 0.28, now + 0.004);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.36);
    overtone.stop(now + 0.12);
  }

  playDelivery() {
    this.playMarimbaPitch("G4", 0.7);
    if (!this.muted && this.ctx && this.ctx.state === "running") {
      setTimeout(() => this.playMarimbaPitch("C5", 0.8), 65);
    }
  }

  playChargeToggle(charged) {
    this.playMarimbaPitch(charged ? "A4" : "E4", 0.55);
  }

  playRailCollision() {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.18);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playDampenerThud() {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playVictory() {
    const notes = ["C4", "E4", "G4", "C5"];
    notes.forEach((n, i) => {
      setTimeout(() => this.playMarimbaPitch(n, 0.85), i * 85);
    });
  }

  playFail() {
    const notes = ["E4", "D4", "C4"];
    notes.forEach((n, i) => {
      setTimeout(() => this.playMarimbaPitch(n, 0.65), i * 110);
    });
  }
}
