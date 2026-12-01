import { encode } from "./core/encoder.js";
import { decode } from "./core/decoder.js";
import { encodeHash, decodeHash } from "./core/share.js";
import { DEMO_MESSAGES } from "./core/demo.js";
import { createAudioEngine } from "./ui/audio.js";
import { createPagerDisplay } from "./ui/pager.js";
import { createInboxUI } from "./ui/inbox.js";
import { createStationUI } from "./ui/station.js";
import { createDemo } from "./ui/demo.js";

/**
 * Entry point. Called once on DOMContentLoaded.
 * Wires all components together and handles the share-link flow.
 */
export function init() {
  const audio        = createAudioEngine();
  const pagerDisplay = createPagerDisplay({ audio });
  const inboxUI      = createInboxUI();
  const stationUI    = createStationUI({ encode, onMessage: handleMessage });

  // Wire the demo controller
  const demoBtn = document.getElementById("demo-button");
  const stationInput = document.getElementById("station-input");
  const stationForm = document.getElementById("station-form");

  const demo = createDemo({
    messages: DEMO_MESSAGES,
    inputSetter: (text) => {
      if (stationInput) stationInput.value = text;
    },
    submitForm: () => {
      if (stationForm) stationForm.dispatchEvent(new Event("submit"));
    },
  });

  if (demoBtn) {
    demoBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      if (!demo.isRunning()) {
        await demo.run();
      }
    });
  }

  /**
   * @param {Object} msg - PagerMessage
   */
  function handleMessage(msg) {
    pagerDisplay.deliver(msg);
    inboxUI.prepend(msg);
    location.hash = "#" + encodeHash(msg);
  }

  // Handle shared link
  if (location.hash && location.hash.length > 1) {
    const hash = location.hash.slice(1);
    const msg = decodeHash(hash);
    if (msg) {
      handleMessage({ ...msg, source: "shared" });
    }
  }

  // Copy link button
  const copyBtn = document.getElementById("copy-link");
  const copyLive = document.getElementById("copy-live");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        if (copyLive) copyLive.textContent = "Copied!";
        setTimeout(() => { if (copyLive) copyLive.textContent = ""; }, 2000);
      } catch {
        window.prompt("Copy this link:", window.location.href);
      }
    });
  }

  // Clear inbox button
  const clearBtn = document.getElementById("clear-inbox");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => inboxUI.clear());
  }

  // Decode form
  const decodeForm   = document.getElementById("decode-form");
  const decodeInput  = document.getElementById("decode-input");
  const decodeOutput = document.getElementById("decode-output");
  if (decodeForm) {
    decodeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = decodeInput ? decodeInput.value.trim() : "";
      if (!decodeOutput) return;
      try {
        const result = decode(value);
        if (result.segments.length === 0) {
          decodeOutput.textContent = "No known codes found.";
        } else {
          decodeOutput.innerHTML = result.segments
            .map((s) => `<span class="decode-segment">${s.english}${s.chinese ? ` (${s.chinese})` : ""}</span>`)
            .join(" · ");
        }
      } catch (err) {
        decodeOutput.textContent = err.message;
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", init);
