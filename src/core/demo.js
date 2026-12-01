/**
 * Demo message sequences for screen recordings and product showcase.
 */

/**
 * @typedef {Object} DemoMessage
 * @property {string} english - English description of the message
 * @property {string} text - The input text to encode
 */

/**
 * List of example messages for the demo sequence.
 * @type {DemoMessage[]}
 */
export const DEMO_MESSAGES = [
  {
    english: "I love you forever",
    text: "I love you forever, call me back",
  },
  {
    english: "Meet me at midnight",
    text: "Meet me at midnight",
  },
  {
    english: "Save me",
    text: "Help me",
  },
];

/**
 * Validate that DEMO_MESSAGES is a non-empty array of objects with
 * 'english' and 'text' string properties.
 *
 * @returns {boolean} true if valid, false otherwise
 */
export function validateDemoMessages() {
  if (!Array.isArray(DEMO_MESSAGES) || DEMO_MESSAGES.length === 0) {
    return false;
  }
  for (const msg of DEMO_MESSAGES) {
    if (
      typeof msg.english !== "string" ||
      typeof msg.text !== "string" ||
      msg.english.length === 0 ||
      msg.text.length === 0
    ) {
      return false;
    }
  }
  return true;
}
