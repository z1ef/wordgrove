// Tiny synthesized sounds (Web Audio, no files): a pluck per traced tile, a
// little arpeggio for a harvested word, a low buzz for a miss, a chime for a win.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, when, length, type, gain) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, ctx.currentTime + when);
    amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + when + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + length);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + length + 0.05);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    pluck(step) {
      tone(420 + step * 36, 0, 0.09, 'triangle', 0.12);
    },
    good(wordLength) {
      [523, 659, 784].forEach((freq, i) => tone(freq, i * 0.06, 0.16, 'sine', 0.14));
      if (wordLength >= 6) tone(1047, 0.2, 0.22, 'sine', 0.12);
    },
    bad() {
      tone(160, 0, 0.16, 'sawtooth', 0.06);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.09, 0.3, 'sine', 0.14));
    },
    tick() {
      tone(880, 0, 0.05, 'square', 0.04);
    },
  };
}
