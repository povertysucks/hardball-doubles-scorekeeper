# Current state — milestone 0.2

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

## Next session

1. Review and build the courtside mobile interface on top of the tested engine. Confirm the proposed interface and persistence details in REQUIREMENTS.md.
2. Deploy for iPhone trial and verify offline behavior, local persistence and manual correction flows in real use.

## Working agreement

Start new sessions by reading this file and the relevant requirements on main. Keep changes small, explain decisions, distinguish confirmed behaviour from proposals and test before expanding scope. Update this file at meaningful checkpoints. Keep personal match data and credentials out of the public repository.
