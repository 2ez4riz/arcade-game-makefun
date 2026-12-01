'use strict';
/* Starfall Salvage — all sound is synthesized with WebAudio: no audio
   files, no network. Every effect is a short oscillator blip so the game
   stays silent until the player first presses a key or clicks (browsers
   demand a gesture before audio), and every call is safe when audio is
   unavailable: a missing AudioContext just means silence. */

const Sfx = {
  ctx: null,
  muted: false,
  _master: null,

  /* Create the context on the first user gesture; callers need not care. */
  unlock() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._master = this.ctx.createGain();
      this._master.gain.value = 0.35;
      this._master.connect(this.ctx.destination);
    } catch {
      this.ctx = null; // audio unavailable: the game plays on silently
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this._master = null;
    }
    return this.muted;
  },

  /* One short tone: frequency slides from `from` to `to` over `dur`. */
  _tone(from, to, dur, type, vol, when) {
    if (!this.ctx || !this._master) return;
    try {
      const t0 = this.ctx.currentTime + (when || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this._master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      /* a failed blip must never break the game */
    }
  },

  /* Catch: a bright blip that climbs in pitch as the combo grows. */
  catch(combo) {
    const step = Math.max(1, Math.min(combo || 1, GAME.comboCap));
    const base = 520 + step * 90;
    this._tone(base, base * 1.6, 0.12, 'sine', 0.5, 0);
    this._tone(base * 2, base * 2.4, 0.08, 'triangle', 0.18, 0);
  },

  /* Junk hit: a dull low thunk plus a short noise-free thud. */
  junk() {
    this._tone(160, 55, 0.22, 'sawtooth', 0.5, 0);
    this._tone(90, 40, 0.28, 'square', 0.3, 0.02);
  },

  /* Wave clear: a quick rising arpeggio, four notes. */
  waveClear() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this._tone(f, f, 0.16, 'triangle', 0.4, i * 0.09));
  },

  /* Game start: a short two-note lift. */
  start() {
    this._tone(392, 392, 0.1, 'triangle', 0.35, 0);
    this._tone(587, 587, 0.14, 'triangle', 0.35, 0.1);
  },

  /* Game over: three descending notes. */
  gameOver() {
    const notes = [392, 311, 233];
    notes.forEach((f, i) => this._tone(f, f * 0.94, 0.3, 'sawtooth', 0.28, i * 0.16));
  },
};
