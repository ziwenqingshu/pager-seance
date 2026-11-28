/**
 * Create an Audio_Engine instance.
 * If the Web Audio API is unavailable, all methods are no-ops.
 *
 * @returns {AudioEngine}
 */
export function createAudioEngine() {
  let ctx = null;

  function _ensureContext() {
    if (ctx) return;
    try {
      const AudioCtx = typeof AudioContext !== "undefined"
        ? AudioContext
        : (typeof webkitAudioContext !== "undefined" ? webkitAudioContext : null);
      if (AudioCtx) ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
  }

  function _playTone(startTime) {
    if (!ctx) return;
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "square";
    osc.frequency.value = 880;

    osc.connect(gain);
    gain.connect(ctx.destination);

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.4, startTime + 0.01);   // 10 ms attack
    gain.gain.setValueAtTime(0.4,  startTime + 0.15);           // 150 ms sustain
    gain.gain.linearRampToValueAtTime(0,   startTime + 0.20);   // 50 ms release

    osc.start(startTime);
    osc.stop(startTime + 0.25);
  }

  /**
   * @typedef {Object} AudioEngine
   * @property {function(): void} beep
   */
  return {
    beep() {
      _ensureContext();
      if (!ctx) return;
      _playTone(ctx.currentTime);
      _playTone(ctx.currentTime + 0.30);
    },
  };
}
