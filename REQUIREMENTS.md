# Functional requirements

## Confirmed scope
| ID | Requirement | Acceptance criterion |
|---|---|---|
| R01 | Set up two teams with two named players each. | Collect two team names and four player names in one match-details modal; all six are required for new matches. Game setup does not edit names. Name-only corrections retain player slots and partnerships. |
| R02 | Configure game assignments. | Confirm RW/LW player placement via each team's labeled Swap walls button, with RW/LW in fixed separate chips. Tap any player to select the opening server, using the prominent setup instruction and racquet indicator. Default the other team's first server to its RW; correct the actual first server before its first rally if needed. |
| R03 | Initialize service. | Tap any player to select the game-one opening server; in later games preselect the previous winner's RW. Allow any other player selection and wall swaps. Default starting service box to selected player's wall; direct override during play. |
| R04 | Record a point for either team. | Score and service state update according to SCORING_RULES.md. |
| R05 | Handle side-out. | Automatically select incoming team's designated first server and default the service box to that player's assigned receiving wall. Allow immediate box override without mandatory confirmation or extra point-entry tap. |
| R06 | Display current score and service state. | Scorekeeper can identify server via the white racquet marker and the service box at every serve; full equal-size score pads remain tappable with a visible + Point CTA just below each score. Serving digits are larger and brighter, with a full-colour outlined pad; receiving pad is visibly recessed and muted without reducing its tap area. |
| R07 | Override service box. | Tap the desired service box directly to correct it without changing the score. |
| R08 | Complete games and matches. | Game ends at 15; match ends at three game wins. |
| R09 | Review completed results. | A team-by-game scoreboard with wins column is displayed at game/match completion and in match history, for manual Club Locker entry. |
| R10 | Undo the last recorded point. | A single Undo action restores the complete state immediately before that point, including score, serving team, server, hand, service box, and any resulting game or match completion. A side-out box selection made because of the undone point is also reverted. |
| R11 | Correct the current server and service box. | Select any player and left/right box during play without changing the score or receiving walls. Before the first rally of the game or the receiving team's initial service turn, a server correction establishes the actual first server; otherwise derive hand from the fixed game assignments. |
| R12 | Name each team. | Enter both nonblank team names in the match-details modal; display on game setup, fixed scoring pads and match results. Existing legacy records without team names continue to display Home or Away. Team names remain associated with the partnership throughout the match. |
| R13 | Configure app options. | Settings is accessible via the blue hardball button; Options contains Theme and accommodates future settings. Back returns to the parent menu, and explicit Resume match or Close returns to play. |

| R14 | Review recorded points during play. | One-tap History button opens a read-only current-game modal, newest point first, with the next serve, current score, recorded pre-point server and box, and post-point fixed Away/Home scores. Visually highlight the point winner. Close returns to play; undo removes the reversed point. |
| R15 | Export match history locally. | Matches → Export offers CSV completed-game results and recorded-point history from current/latest and archived matches, using stable match IDs, known dates and match status. Include actual game wall assignments and score/winner; point export includes recorded server, side, hand, box and score/winner. No data upload or import. |

## Proposed design (review before implementation)
- Large one-handed scoring controls and clear service display.
- Retain point history or equivalent state snapshots to support R10 reliably.
- Prepopulate other next-game assignments from previous game; allow changes. Opening-team and opening-server defaults are confirmed in R03.
- Local persistence for in-progress and completed matches; no cloud backend.
- Mobile-first PWA on GitHub Pages; test offline behavior on iPhone.
- No dedicated let button initially, because a let changes no tracked state.
- Separate scoring engine from interface; automated tests trace to scoring rule IDs.

## Out of scope
Commercial features, accounts, Club Locker integration, league administration, video/tactical analytics, detailed officiating or point classifications, importing match history.
