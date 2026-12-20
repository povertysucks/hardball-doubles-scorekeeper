# Functional requirements

## Confirmed scope
| ID | Requirement | Acceptance criterion |
|---|---|---|
| R01 | Set up two teams with two named players each. | Four players and partnerships persist throughout the match. |
| R02 | Configure game assignments. | Select each team's first server and left receiver independently; derive partner assignments. |
| R03 | Initialize service. | Select opening team for game one. In later games, default to the previous winner and the opening team's previous-game right-wall receiver as first server; allow overriding either during setup. Select starting box. |
| R04 | Record a point for either team. | Score and service state update according to SCORING_RULES.md. |
| R05 | Handle side-out. | Incoming team's first server is selected automatically; prompt for box choice before next serve. |
| R06 | Display current score and service state. | Scorekeeper can identify server and service box at every serve. |
| R07 | Override service box. | Correct the box without changing the score. |
| R08 | Complete games and matches. | Game ends at 15; match ends at three game wins. |
| R09 | Review completed results. | Individual game scores and overall result are available for manual Club Locker entry. |

## Proposed design (review before implementation)
- Large one-handed scoring controls and clear service display.
- Undo restores prior score and service state; retain event history for reliable corrections.
- Manual server correction with consistent serving-turn state; exact behavior to be agreed.
- Prepopulate other next-game assignments from previous game; allow changes. Opening-team and opening-server defaults are confirmed in R03.
- Local persistence for in-progress and completed matches; no cloud backend.
- Mobile-first PWA on GitHub Pages; test offline behavior on iPhone.
- No dedicated let button initially, because a let changes no tracked state.
- Separate scoring engine from interface; automated tests trace to scoring rule IDs.

## Out of scope
Commercial features, accounts, Club Locker integration, league administration, video/tactical analytics, detailed officiating or point classifications.
