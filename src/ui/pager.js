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
  const pagerEl   = document.getElementById("pager");

  /**
   * @typedef {Object} PagerDisplay
   * @property {function(Object): void} deliver
   * @property {function(): void} clear
   */
  return {
    deliver(msg) {
      if (codeEl)  codeEl.textContent  = msg.numericCode;
      if (textEl)  textEl.textContent  = msg.textLine;
      if (liveEl)  liveEl.textContent  = msg.textLine;
      if (pagerEl) {
        pagerEl.classList.remove("pager--active");
        // Force reflow to restart animation
        void pagerEl.offsetWidth;
        pagerEl.classList.add("pager--active");
        const onEnd = () => {
          pagerEl.classList.remove("pager--active");
          pagerEl.removeEventListener("animationend", onEnd);
        };
        pagerEl.addEventListener("animationend", onEnd);
      }
      deps.audio.beep();
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
    },
    clear() {
      if (codeEl)  codeEl.textContent = "";
      if (textEl)  textEl.textContent = "";
      if (liveEl)  liveEl.textContent = "";
      if (pagerEl) pagerEl.classList.remove("pager--active");
    },
  };
}
