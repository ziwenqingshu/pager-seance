/**
 * Demo UI component: auto-types example messages with pauses for screen recordings.
 */

/**
 * Create the Demo controller.
 *
 * @param {Object} deps
 * @param {DemoMessage[]} deps.messages - Array of demo messages
 * @param {function(string): void} deps.inputSetter - Function to set the station input value
 * @param {function(): void} deps.submitForm - Function to submit the station form
 * @returns {DemoController}
 */
export function createDemo(deps) {
  let _isRunning = false;

  /**
   * @typedef {Object} DemoController
   * @property {function(): Promise<void>} run
   * @property {function(): boolean} isRunning
   */
  return {
    /**
     * Run the demo sequence: type each message with a 3-second pause between.
     * @returns {Promise<void>}
     */
    async run() {
      if (_isRunning) return;
      _isRunning = true;

      try {
        for (let i = 0; i < deps.messages.length; i++) {
          const { text } = deps.messages[i];

          // Set the input field to the demo message
          deps.inputSetter(text);

          // Submit the form to encode and display the message
          deps.submitForm();

          // If not the last message, pause before the next one
          if (i < deps.messages.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, 3000));
          }
        }
      } finally {
        _isRunning = false;
      }
    },

    /**
     * Check if a demo is currently running.
     * @returns {boolean}
     */
    isRunning() {
      return _isRunning;
    },
  };
}
