# Functional requirements

## Confirmed scope
| ID | Requirement | Acceptance criterion |
|---|---|---|
| R01 | Set up two teams with two named players each. | Four players and partnerships persist throughout the match. |
| R02 | Configure game assignments. | Select each team's first server and left receiver independently; derive partner assignments. Default game-one first servers to the respective right-wall receivers, with editable choices. |
| R03 | Initialize service. | Select opening team for game one. In later games, default to the previous winner and the opening team's previous-game right-wall receiver as first server; allow overriding either during setup. Select starting box. |
| R04 | Record a point for either team. | Score and service state update according to SCORING_RULES.md. |
| R05 | Handle side-out. | Automatically select incoming team's designated first server and default the service box to that player's assigned receiving wall. Allow immediate box override without mandatory confirmation or extra point-entry tap. |
| R06 | Display current score and service state. | Scorekeeper can identify server and service box at every serve. |
| R07 | Override service box. | Tap the desired service box directly to correct it without changing the score. |
| R08 | Complete games and matches. | Game ends at 15; match ends at three game wins. |
| R09 | Review completed results. | Individual game scores and overall result are available for manual Club Locker entry. |
| R10 | Undo the last recorded point. | A single Undo action restores the complete state immediately before that point, including score, serving team, server, hand, service box, and any resulting game or match completion. A side-out box selection made because of the undone point is also reverted. |
| R11 | Correct the current server and service box. | Select any player and left/right box during play without changing the score or fixed assignments. Derive first-hand or second-hand status from the game assignments. |
| R12 | Name each team. | Enter a team name during match setup; use it on the fixed scoring pad and in match results. If omitted, display Home or Away. Team names remain associated with the partnership throughout the match. |

## Proposed design (review before implementation)
- Large one-handed scoring controls and clear service display.
- Retain point history or equivalent state snapshots to support R10 reliably.
- Prepopulate other next-game assignments from previous game; allow changes. Opening-team and opening-server defaults are confirmed in R03.
- Local persistence for in-progress and completed matches; no cloud backend.
- Mobile-first PWA on GitHub Pages; test offline behavior on iPhone.
- No dedicated let button initially, because a let changes no tracked state.
- Separate scoring engine from interface; automated tests trace to scoring rule IDs.

## Out of scope
Commercial features, accounts, Club Locker integration, league administration, video/tactical analytics, detailed officiating or point classifications.
