# Current state — milestone 0.3 (app prototype)

## Documentation baseline · 2026-12-19

GitHub read and write access verified. The four project documents are the starting point for review. At that checkpoint, no application code or automated tests existed.

## Rules review · 2026-12-19

Cross-checked the core scoring rules against the official 2024 US Squash and Squash Canada rulebooks. Confirmed the opening-turn exception and service-box alternation when the second hand takes over. The official next-game serving choice differs from the previous specification; reconciled with the scorekeeper: default to the previous game winner and the opening team's previous-game right-wall receiver as first server, with editable game-start overrides. Updated S05–S06 and R03 accordingly.

## Requirements review

R10 confirmed: a single Undo button reverses the most recent point and restores its complete preceding scoring and service state, including side-outs and game or match completion.

R11 confirmed: correct the server and box without changing the score; derive hand from the game assignments.

## Standalone scoring engine · milestone 0.2

- [src/scoring.mjs](src/scoring.mjs): dependency-free JavaScript module with serializable state, fixed partnerships, game setup, point scoring, service-box selection/correction, match results, and point undo.
- [test/scoring.test.mjs](test/scoring.test.mjs): 14 automated tests passed locally using Node.js 24. Run from repository root with `node --test`. Both remote files were verified identical to the locally tested files.
- Manual server correction retains the opening-turn flag only if the chosen server is the opening team's first hand and the exception is still active; the engine accepts an explicit compatible flag for unusual corrections. Confirm any corresponding UI control before adding it.
- Undo across game boundaries restores the prior game immediately before its last point, discarding subsequent setup that depended on that point.

## Mobile prototype · milestone 0.3

- Added [index.html](index.html), [styles.css](styles.css), and [src/app.mjs](src/app.mjs) on main: partnerships, game setup, two large point buttons, service and receiver display, side-out box selection, correction, undo, results and match history.
- Implemented browser-local storage for one active/latest match and archived completed matches. New match archives a completed match; discarding an unfinished match requires confirmation. Names and scores are not sent to a server. Unsubmitted setup fields are not persisted.
- Added [manifest.webmanifest](manifest.webmanifest) and [sw.js](sw.js) for install/offline support. No external libraries or backend. Increment the service-worker cache version when changing static assets.
- Scoring tests: 14/14 pass; app module syntax checked and all six remote app files verified identical to local source. End-to-end and iPhone layout tests remain pending: local Chromium binary was unavailable. Actual offline and local storage behavior still require device testing.
- Deployment not confirmed: logged-out GitHub browser could not access repository Pages settings (404). Enable GitHub Pages from main branch root in repository settings, then verify published URL.

## Next session

1. Enable/verify GitHub Pages deployment (main, root folder). No repository visibility change is requested or required by this plan.
2. Trial in Safari on iPhone: setup, point recording, side-out/box choice, correction, undo game/match completion, next-game defaults, saved match reload, results archive, offline reload and scoring. Test Add to Home Screen.
3. Review courtside readability and number of taps; make adjustments before expanding the feature set.

## Working agreement

Start new sessions by reading this file and the relevant requirements on main. Keep changes small, explain decisions, distinguish confirmed behaviour from proposals and test before expanding scope. Update this file at meaningful checkpoints. Keep personal match data and credentials out of the public repository.
