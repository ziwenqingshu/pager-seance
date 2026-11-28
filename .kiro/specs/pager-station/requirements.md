# Requirements Document

## Introduction

Pager Séance is a Kiroween 2026 "Resurrection" entry that recreates the 1990s Chinese paging station (寻呼台 / BP机) experience as a spooky browser app. Users type a modern message, and a ghost operator compresses it into numeric pager slang codes (e.g. 520 = I love you, 1314 = forever) plus a short pager-style text line. The result appears on a retro LCD pager with a synthesized beep. Users can also decode raw digit strings, browse a haunted local inbox of past messages, and share any page via a URL hash. The entire app runs as a static site with no backend, no bundler, and no external network calls.

## Glossary

- **App**: The Pager Séance browser application running entirely client-side.
- **Encoder**: The pure function module at `src/core/encoder.js` that converts input text into a numeric code string and a pager text line.
- **Decoder**: The pure function module at `src/core/decoder.js` that converts a numeric code string into human-readable meaning.
- **Code_Dictionary**: The data module at `src/core/codes.js` that maps numeric slang codes (e.g. `520`, `1314`) to their English and Chinese meanings.
- **Share_Codec**: The pure function module at `src/core/share.js` that encodes and decodes pager payloads to and from URL hash strings.
- **Pager_Display**: The UI component at `src/ui/pager.js` that renders the retro LCD pager screen, manages backlight animation, and plays audio.
- **Station_UI**: The UI component at `src/ui/station.js` that provides the "call the station" input form.
- **Inbox_UI**: The UI component at `src/ui/inbox.js` that renders the haunted inbox of persisted messages.
- **Audio_Engine**: The UI component at `src/ui/audio.js` that synthesizes beeps using Web Audio API oscillators.
- **Pager_Message**: A data record containing a numeric code string, a pager text line (≤ 20 characters), an ISO 8601 timestamp, and an optional source label.
- **Numeric_Code**: A string consisting solely of the characters `0–9`, space, `*`, and `#`.
- **Pager_Text_Line**: A plain-text string of at most 20 characters displayed on the pager screen.
- **Inbox**: The ordered list of Pager_Messages persisted in `localStorage` under a fixed key.
- **URL_Hash**: The fragment portion of the page URL (after `#`) used to carry an encoded Pager_Message for sharing.
- **LCD_Fade**: A CSS visual effect that progressively lowers contrast and brightness on old Inbox entries to simulate a dying LCD.

---

## Requirements

### Requirement 1: Call-the-Station Encoder

**User Story:** As a user, I want to type a modern message in English or Chinese and have the ghost operator convert it into a numeric pager code plus a short pager-style text line, so that I experience the 1990s paging station ritual.

#### Acceptance Criteria

1. THE Station_UI SHALL provide a text input field that accepts Unicode characters including Chinese (CJK) code points.
2. WHEN the user submits a non-empty message, THE Encoder SHALL produce a Numeric_Code string containing only the characters `0–9`, space, `*`, and `#`.
3. WHEN the user submits a non-empty message, THE Encoder SHALL produce a Pager_Text_Line of at most 20 characters.
4. WHEN the input text matches one or more entries in the Code_Dictionary, THE Encoder SHALL include the corresponding numeric slang codes in the Numeric_Code output.
5. WHEN the input text does not match any Code_Dictionary entry, THE Encoder SHALL still produce a valid Numeric_Code using numeric encoding of the input.
6. WHEN the user submits an empty input, THE Station_UI SHALL not invoke the Encoder and SHALL display an inline validation message.
7. THE Encoder SHALL be a pure function with zero DOM access, accepting a string and returning `{ numericCode: string, textLine: string }`.
8. FOR ALL non-empty input strings, `decode(encode(input).numericCode)` SHALL return a result semantically equivalent to the original input (round-trip property).
9. WHEN the user submits a message, THE Station_UI SHALL be operable by keyboard alone (Enter key to submit, Tab to reach the submit button).

---

### Requirement 2: Retro LCD Pager Display

**User Story:** As a user, I want to see my encoded message arrive on a retro LCD pager with a green backlight, pixel font, synthesized beep, and vibration, so that I feel the full 1990s pager experience.

#### Acceptance Criteria

1. WHEN a Pager_Message is delivered to the Pager_Display, THE Pager_Display SHALL render the Numeric_Code on the first display line and the Pager_Text_Line on the second display line.
2. WHEN a Pager_Message is delivered, THE Pager_Display SHALL animate a green backlight glow for a minimum of 1 second.
3. WHEN a Pager_Message is delivered, THE Audio_Engine SHALL synthesize and play a beep using Web Audio API oscillators with no audio files loaded from the network.
4. WHEN a Pager_Message is delivered and the browser Vibration API is available, THE Pager_Display SHALL trigger a vibration pattern of `[200, 100, 200]` milliseconds.
5. THE Pager_Display SHALL use a monospace pixel-style font; the font SHALL be bundled with the app or fall back to a system monospace font with no external network request.
6. THE Pager_Display SHALL present a green-on-dark LCD color scheme.
7. WHEN a Pager_Message is delivered, THE Pager_Display SHALL update an `aria-live="polite"` region with the Pager_Text_Line so that screen readers announce the new message.
8. IF the Vibration API is not available, THEN THE Pager_Display SHALL proceed without vibration and SHALL NOT throw an uncaught error.
9. IF the Web Audio API is not available, THEN THE Audio_Engine SHALL proceed silently and SHALL NOT throw an uncaught error.

---

### Requirement 3: Decode Mode

**User Story:** As a user, I want to type a digit string (e.g. `5201314`) and get its human-readable meaning, so that I can decode messages I receive or look up pager slang.

#### Acceptance Criteria

1. THE App SHALL provide a decode input field distinct from the encode input field.
2. WHEN the user submits a Numeric_Code string to the Decoder, THE Decoder SHALL return the English meaning for each recognised code segment.
3. WHEN a recognised code has a Chinese origin, THE Decoder SHALL also return the original Chinese text alongside the English translation.
4. WHEN the submitted string contains no recognised code segments, THE Decoder SHALL return a message indicating that no known codes were found.
5. WHEN the submitted string contains characters outside `0–9`, space, `*`, and `#`, THE Decoder SHALL return a descriptive validation error.
6. THE Decoder SHALL be a pure function with zero DOM access, accepting a string and returning `{ segments: Array<{ code: string, english: string, chinese?: string }>, unrecognised: string[] }`.
7. FOR ALL Numeric_Code strings produced by the Encoder, the Decoder SHALL recognise at least one segment (completeness property).
8. WHEN the user submits a decode query, THE App SHALL be operable by keyboard alone.

---

### Requirement 4: Haunted Inbox

**User Story:** As a user, I want to see all my past pager messages persisted locally with older messages visually fading like a dying LCD, so that I feel the haunted accumulation of ghostly communication.

#### Acceptance Criteria

1. WHEN a Pager_Message is delivered (via encode or share link), THE Inbox_UI SHALL prepend the message to the Inbox and persist the updated Inbox to `localStorage`.
2. THE Inbox_UI SHALL load and display all previously persisted messages when the App initialises.
3. WHEN the Inbox contains more than 50 messages, THE Inbox_UI SHALL remove the oldest messages so that at most 50 messages are retained.
4. WHILE a Pager_Message has been in the Inbox for more than 24 hours, THE Inbox_UI SHALL apply the LCD_Fade effect, reducing its visual opacity proportionally to its age up to a minimum opacity of 0.2.
5. WHILE a Pager_Message has been in the Inbox for more than 7 days, THE Inbox_UI SHALL apply maximum LCD_Fade (opacity 0.2) and add a visual "ghost" indicator.
6. THE Inbox_UI SHALL display each message's Pager_Text_Line, Numeric_Code, and human-readable relative timestamp (e.g. "2 hours ago").
7. WHEN the user activates a "Clear Inbox" control, THE Inbox_UI SHALL remove all messages from the Inbox and from `localStorage`.
8. IF `localStorage` is unavailable or throws, THEN THE Inbox_UI SHALL operate in a session-only in-memory mode and SHALL display a non-blocking notice that persistence is unavailable.
9. THE Inbox_UI SHALL be navigable by keyboard, with each inbox entry reachable via Tab and announcing its content to screen readers.

---

### Requirement 5: Share via URL Hash

**User Story:** As a user, I want to share a pager message by copying a URL whose hash encodes the message, so that a friend opening the link receives the same page on their own pager display.

#### Acceptance Criteria

1. WHEN a Pager_Message is delivered, THE App SHALL update `window.location.hash` with a Share_Codec-encoded representation of the Pager_Message without triggering a page navigation.
2. THE App SHALL provide a "Copy link" control that copies the current page URL (including hash) to the clipboard.
3. WHEN the App loads and `window.location.hash` is non-empty, THE Share_Codec SHALL decode the hash and deliver the resulting Pager_Message to the Pager_Display as if freshly received.
4. THE Share_Codec SHALL be a pure function module with zero DOM access, exporting `encodeHash(message: PagerMessage): string` and `decodeHash(hash: string): PagerMessage | null`.
5. FOR ALL Pager_Messages with Unicode text, `decodeHash(encodeHash(message))` SHALL return an equivalent Pager_Message (round-trip property).
6. IF the URL hash is present but malformed or corrupted, THEN THE Share_Codec SHALL return `null` and THE App SHALL ignore the hash and display the default empty state.
7. THE Share_Codec SHALL produce URL-safe hash strings using only characters in the unreserved URI set (`A–Z`, `a–z`, `0–9`, `-`, `_`, `.`, `~`) or percent-encoded octets.
8. WHEN the "Copy link" control is activated, THE App SHALL provide accessible feedback (e.g. a brief "Copied!" announcement in an `aria-live` region) confirming the copy succeeded.
