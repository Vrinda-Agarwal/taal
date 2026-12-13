![Taal: move with your mood](docs/banner.jpg)

# Taal

**A voice-guided movement-and-mood prototype inspired by Indian dance.**

**Live demo: https://taal.wrenhouse.xyz** (prototype)

You check in with how you feel (a 0–10 slider plus a mood), and Taal picks a short, audio-led movement routine drawing on Kathak and other Indian dance vocabulary. A voice talks you through grounding, the core movement, settling and closing. Afterwards you rate how you feel, and the routine engine uses that history.

> **This is not therapy or medical advice.** It is an untested design prototype with a small *draft* routine library that has not been reviewed by a dance teacher or clinician. A crisis sheet (India helplines: Tele-MANAS 14416, emergency 112) is reachable from every screen.

<p>
  <img src="docs/screenshots/welcome.jpg" width="190" alt="Welcome screen">
  <img src="docs/screenshots/checkin.jpg" width="190" alt="Mood check-in">
  <img src="docs/screenshots/session.jpg" width="190" alt="Voice-guided session">
  <img src="docs/screenshots/progress.jpg" width="190" alt="Progress view">
</p>

<sub>Mobile screenshots of the live app. The progress screen shows sample data.</sub>

## Features

- Mood check-in → routine matched to the selected mood
- Voice-guided timed sessions (browser speech synthesis, with on-screen text always shown), pause/stop and a progress ring
- Routine engine: avoids recent repeats, tries untried routines first, then favours the best average mood change; session length grows with sessions completed (3 / 5 / 7 / 10 min)
- Before/after mood log and progress charts
- Generative dusk-sky backdrop (WebGL with a CSS/2D-canvas fallback), hand-drawn SVG mandalas, optional synthesised drone (off by default)
- Reduced-motion support and a pause-motion button

## Privacy

Everything stays in your browser (`localStorage`). No accounts, no server, no analytics, no external requests. A reset button clears it all.

## Run it locally

No dependencies, no build step.

```bash
node serve.js app        # serves ./app on http://localhost:8765
# add ?fast=1 to the URL to run sessions 20x faster (for testing)
```

## Tests

Requires Node 18+.

```bash
node --test tests/engine.test.js
```

## Status and known gaps

- **Prototype / placeholder name.** The app name is a single constant (`APP_NAME` in `app/config.js`).
- All routine text in `app/routines.js` is draft and awaiting review for Kathak accuracy, safety and wording.
- Only 2 routines per mood tag (4+ needed); no recorded audio (browser TTS voice).
- The 0–10 mood scale is unvalidated, and mood-change preferences are statistically meaningless at small n.
- No consent/privacy-law review. Crisis helplines are India-only.

More detail on engine rules and design choices: [`docs/NOTES.md`](docs/NOTES.md).

## License

Code: [MIT](LICENSE). Bundled fonts (Italiana, Lora, Instrument Sans) are under the SIL Open Font License; see `app/fonts/`.
