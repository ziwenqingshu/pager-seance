/**
 * Initialise the Station_UI component.
 *
 * @param {Object} deps
 * @param {function(string): { numericCode: string, textLine: string }} deps.encode
 * @param {function(Object): void} deps.onMessage
 * @returns {StationUI}
 */
export function createStationUI(deps) {
  const form      = document.getElementById("station-form");
  const input     = document.getElementById("station-input");
  const errorEl   = document.getElementById("station-error");

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input ? input.value.trim() : "";
      if (!value) {
        if (errorEl) errorEl.textContent = "Please enter a message.";
        return;
      }
      if (errorEl) errorEl.textContent = "";
      const result = deps.encode(value);
      const msg = {
        numericCode: result.numericCode,
        textLine: result.textLine,
        timestamp: new Date().toISOString(),
        source: "encoded",
      };
      deps.onMessage(msg);
      if (input) {
        input.value = "";
        input.focus();
      }
    });
  }

  /**
   * @typedef {Object} StationUI
   * @property {function(): void} focus
   * @property {function(): void} reset
   */
  return {
    focus() {
      if (input) input.focus();
    },
    reset() {
      if (input) input.value = "";
    },
  };
}
