/**
 * Compute the CSS opacity for an inbox message given its age.
 * Linear ramp from 1.0 at 24 h to 0.2 at 168 h, clamped at both ends.
 *
 * @param {number} ageHours - Age of the message in hours (>= 0)
 * @returns {number} Opacity in [0.2, 1.0]
 */
export function computeFade(ageHours) {
  const FADE_START_H = 24;      // hours before fading begins
  const FADE_END_H   = 7 * 24; // 168 hours: minimum opacity reached
  const OPACITY_MAX  = 1.0;
  const OPACITY_MIN  = 0.2;

  if (ageHours <= FADE_START_H) return OPACITY_MAX;
  if (ageHours >= FADE_END_H)   return OPACITY_MIN;

  const t = (ageHours - FADE_START_H) / (FADE_END_H - FADE_START_H); // 0..1
  return OPACITY_MAX - t * (OPACITY_MAX - OPACITY_MIN);
}

/**
 * Return a human-readable relative time string.
 *
 * @param {string} isoString - ISO 8601 date string
 * @returns {string}
 */
function _relativeTime(isoString) {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diffMs = now - then;
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = diffHours / 24;

  if (diffHours < 1) return "just now";
  if (diffDays < 1) {
    const h = Math.floor(diffHours);
    return `${h} hour${h === 1 ? "" : "s"} ago`;
  }
  const d = Math.floor(diffDays);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

/**
 * Initialise the Inbox_UI component.
 *
 * @param {Object} [opts]
 * @param {string} [opts.storageKey="pager-seance-inbox"] - localStorage key
 * @param {number} [opts.maxMessages=50]
 * @returns {InboxUI}
 */
export function createInboxUI(opts = {}) {
  const storageKey = opts.storageKey ?? "pager-seance-inbox";
  const maxMessages = opts.maxMessages ?? 50;

  let _messages = [];
  let _storageAvailable = false;

  // Try to load from localStorage
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      _messages = JSON.parse(raw);
    }
    _storageAvailable = true;
  } catch {
    _storageAvailable = false;
    // Show notice if DOM is available
    try {
      const notice = document.getElementById("inbox-notice");
      if (notice) {
        notice.textContent = "Inbox storage unavailable — messages will not persist.";
        notice.hidden = false;
      }
    } catch {
      // DOM not available (Node.js test environment) — ignore
    }
  }

  function _persist() {
    if (!_storageAvailable) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(_messages));
    } catch {
      _storageAvailable = false;
    }
  }

  function _render() {
    // Render only when DOM is available
    try {
      const list = document.getElementById("inbox-list");
      if (!list) return;

      list.innerHTML = "";
      const now = Date.now();

      for (const msg of _messages) {
        const ageMs = now - new Date(msg.timestamp).getTime();
        const ageHours = ageMs / (1000 * 60 * 60);
        const opacity = computeFade(ageHours);
        const isGhost = ageHours >= 7 * 24;
        const relTime = _relativeTime(msg.timestamp);

        const li = document.createElement("li");
        li.dataset.timestamp = msg.timestamp;
        li.style.setProperty("--opacity", opacity);
        li.setAttribute("tabindex", "0");
        li.setAttribute("role", "listitem");
        li.setAttribute(
          "aria-label",
          `${msg.textLine} — ${msg.numericCode} — ${relTime}`
        );
        if (isGhost) {
          li.classList.add("inbox-entry--ghost");
        }
        li.classList.add("inbox-entry");

        const codeSpan = document.createElement("span");
        codeSpan.className = "inbox-entry__code";
        codeSpan.textContent = msg.numericCode;

        const textSpan = document.createElement("span");
        textSpan.className = "inbox-entry__text";
        textSpan.textContent = msg.textLine;

        const timeSpan = document.createElement("span");
        timeSpan.className = "inbox-entry__time";
        timeSpan.textContent = relTime;

        li.append(codeSpan, textSpan, timeSpan);
        list.appendChild(li);
      }
    } catch {
      // DOM not available — skip rendering
    }
  }

  /**
   * @typedef {Object} InboxUI
   * @property {function(PagerMessage): void} prepend
   * @property {function(): void} clear
   * @property {function(): PagerMessage[]} getAll
   */
  return {
    /**
     * Add a message to the top of the inbox, persist, and re-render.
     * @param {import('./share.js').PagerMessage} msg
     */
    prepend(msg) {
      _messages.unshift(msg);
      if (_messages.length > maxMessages) {
        _messages = _messages.slice(0, maxMessages);
      }
      _persist();
      _render();
    },

    /**
     * Remove all messages from the inbox and localStorage.
     */
    clear() {
      _messages = [];
      if (_storageAvailable) {
        try {
          localStorage.removeItem(storageKey);
        } catch {
          // ignore
        }
      }
      _render();
    },

    /**
     * Return a shallow copy of the current in-memory inbox array.
     * @returns {PagerMessage[]}
     */
    getAll() {
      return [..._messages];
    },
  };
}
