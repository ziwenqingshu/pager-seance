/**
 * Initialise the Pager_Display component.
 * Binds to the existing DOM elements produced by index.html.
 *
 * @param {Object} deps
 * @param {Object} deps.audio - Audio_Engine instance
 * @returns {PagerDisplay}
 */
export function createPagerDisplay(deps) {
  const codeEl    = document.getElementById("pager-code");
  const textEl    = document.getElementById("pager-text");
  const liveEl    = document.getElementById("pager-arialive");
  const bodyEl    = document.getElementById("pager");
  const ledEl     = document.getElementById("pager-led");
  const ghostEl   = document.getElementById("lcd-ghost-text");

  /**
   * Horror easter egg ghost messages shown as near-invisible flicker on the LCD.
   * @type {string[]}
   */
  const GHOST_MESSAGES = [
    "她还在等你回电话",
    "CALL HER BACK",
    "1995.10.31",
    "SHE NEVER LEFT",
    "995 995 995",
    "谁打的这个号码",
    "DON'T HANG UP",
  ];

  let _ghostIdx = 0;

  /**
   * Cycle to the next ghost message on the LCD.
   */
  function _cycleGhost() {
    if (!ghostEl) return;
    _ghostIdx = (_ghostIdx + 1) % GHOST_MESSAGES.length;
    ghostEl.textContent = GHOST_MESSAGES[_ghostIdx];
  }

  // Randomly cycle ghost text every 25–55 seconds
  function _scheduleGhost() {
    const delay = 25000 + Math.random() * 30000;
    setTimeout(() => {
      _cycleGhost();
      _scheduleGhost();
    }, delay);
  }

  _cycleGhost();
  _scheduleGhost();

  /**
   * @typedef {Object} PagerDisplay
   * @property {function(Object): void} deliver
   * @property {function(): void} clear
   */
  return {
    deliver(msg) {
      if (codeEl) codeEl.textContent = msg.numericCode;
      if (textEl) textEl.textContent = msg.textLine;
      if (liveEl) liveEl.textContent = `${msg.textLine} — ${msg.numericCode}`;

      if (bodyEl) {
        bodyEl.classList.remove("pager--active");
        // Force reflow to restart animations
        void bodyEl.offsetWidth;
        bodyEl.classList.add("pager--active");
        const onEnd = () => {
          bodyEl.classList.remove("pager--active");
          bodyEl.removeEventListener("animationend", onEnd);
        };
        bodyEl.addEventListener("animationend", onEnd);
      }

      // Flash LED
      if (ledEl) {
        ledEl.classList.add("pager-led--on");
        setTimeout(() => ledEl.classList.remove("pager-led--on"), 1200);
      }

      deps.audio.beep();
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
    },

    clear() {
      if (codeEl) codeEl.textContent = "";
      if (textEl) textEl.textContent = "";
      if (liveEl) liveEl.textContent = "";
      if (bodyEl) bodyEl.classList.remove("pager--active");
      if (ledEl)  ledEl.classList.remove("pager-led--on");
    },
  };
}
