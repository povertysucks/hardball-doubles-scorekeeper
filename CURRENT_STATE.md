# Current state — milestone 0.1

## Documentation baseline · 2026-12-19

GitHub read and write access verified. The four project documents are the starting point for review. No application code or automated tests yet.

## Rules review · 2026-12-19

Cross-checked the core scoring rules against the official 2024 US Squash and Squash Canada rulebooks. Confirmed the opening-turn exception and service-box alternation when the second hand takes over. The official next-game serving choice differs from the previous specification; reconciled with the scorekeeper: default to the previous game winner and the opening team's previous-game right-wall receiver as first server, with editable game-start overrides. Updated S05–S06 and R03 accordingly.

## Requirements review

R10 confirmed: a single Undo button reverses the most recent point and restores its complete preceding scoring and service state, including side-outs and game or match completion.

## Next session

1. Review [requirements](REQUIREMENTS.md) with the scorekeeper. Agree manual server correction behaviour.
2. After review, implement and test the scoring engine independently of the interface, including opening side-out after multiple consecutive points and second-hand box alternation. Then build and trial the mobile screen on iPhone.

## Working agreement

Start new sessions by reading this file and the relevant requirements on main. Keep changes small, explain decisions, distinguish confirmed behaviour from proposals and test before expanding scope. Update this file at meaningful checkpoints. Keep personal match data and credentials out of the public repository.
