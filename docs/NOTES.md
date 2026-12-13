# Taal: design and implementation notes


"Taal" is a placeholder name (one constant: `APP_NAME` in `app/config.js`).


## What works
Redesigned interface (29 Nov 2026): a generative dusk-sky backdrop (WebGL, with a CSS + 2D canvas fallback), hand-drawn SVG mandalas and mood emblems, one colour palette per mood, a 16-bead session dial, a lotus completion moment, bottom/top navigation, a crisis sheet reachable from every screen (it pauses a running session and returns you to the same place), a reset confirmation dialog, a pause-motion button plus `prefers-reduced-motion` support, and an optional synthesised drone (Web Audio, off by default, not saved, lowered while a cue is spoken).

Onboarding (guided breath, reasons, comfort/injury notice last), 0-10 mood check-in + 5 mood states, routine engine, voice-guided timed session (Web Speech `speechSynthesis`, with on-screen text always shown, pause/stop, progress ring), post-session score, localStorage log `{date, mood_tag, routine_id, duration, mood_delta}` (+ before/after), progress view (before/after and change charts + tables), reset with confirmation, "not therapy" notice and crisis screen. `?fast=1` runs session time 20x faster (testing).

Engine rules: no repeat of the last 2 same-tag routines (window shrinks if library is tiny); among the rest, untried routines first, then best average mood_delta, then least-recently-used, then random. Length tiers 3/5/7/10 min at 1-3/4-7/8-14/15+ sessions; never reset. Default length is the user's tier; they can pick a shorter one (the doc says longer is opt-in; this prototype never auto-extends beyond the tier). Session shape 10% grounding / 60% core / 20% settle / 10% closing, then check-in. Isolation/shame uses an adapted "imagine a circle" solo version (stated in code and UI).

## Stubbed / placeholders
- Helplines: `config.js` (`HELPLINE_PLACEHOLDER`) now reads "India: Tele-MANAS 14416 (free, 24x7 mental health support). Emergency: 112." (added 29 Nov 2026; confirm against official sources periodically). India only.
- All routine text in `app/routines.js` is DRAFT for Vrinda's review (Kathak accuracy, safety, wording).
- Only 2 routines per mood tag (needs 4+). No recorded audio (browser TTS voice). No accounts, server, analytics, consent/DPDP review. Mood scale is an unvalidated 0-10 slider (0 = very distressed, 10 = calm). Mood-delta preference is statistically meaningless at small n.

## Tech
HTML, CSS, vanilla JavaScript (no dependencies, no build, no external requests). Files: `app.js` (screens), `art.js` (sky), `mandala.js` (SVG art), `audio.js` (drone), `engine.js`, `routines.js`, `config.js`, `style.css`. Self-hosted fonts in `app/fonts/` (Italiana, Lora, Instrument Sans; SIL OFL, licence files alongside). Browser APIs: Web Speech `speechSynthesis`, Web Audio, WebGL/Canvas, View Transitions (optional), localStorage, inline SVG. Asset links carry `?v=N` in `index.html` and `style.css`: bump it on each publish. Tests: `node --test tests/engine.test.js` (node:test, 17 tests, all passing on 29 Nov 2026).
