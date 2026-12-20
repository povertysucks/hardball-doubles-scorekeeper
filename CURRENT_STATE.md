# Current state — milestone 1.2 (referee usability polish)

## Score-pad hierarchy · 2026-12-20

Moved + Point directly below the score number in a vertically centered group. Serving pad keeps full team colour, large digits and white inset outline; receiving pad uses a darker team shade, subtle recessed shadow and 82% size digits with 78% opacity. Both fixed Away/Home pads remain equal-size, fully tappable buttons; emphasis follows current service automatically, including side-out and undo. No change to the scoring engine, match data or menus. All 21 automated tests passed, including both enabled point targets and serving-class transfer on side-out. PWA cache v7 and stylesheet v7; app/scoring module versions unchanged. Receiving digits retain at least 5.3:1 contrast across all four themes. Local Chromium launch unavailable; real-device visual verification pending.

## Referee usability polish · 2026-12-20

User selected white strung diagonal racquet icon A for the active server in both game setup and live scoring. The blue red-dot hardball is now the Settings button (existing accessible Settings name and touch target). Setup displays a prominent Tap a player to serve first instruction above team/player cards, fixed separate RW/LW chips beside each name, and a bordered Swap walls icon/text button with the existing vertical touch buffer. The names change slots while wall chips stay fixed. Primary workflow buttons use a neutral high-contrast colour instead of a team colour; scoring team names are larger and + Point has an inset CTA treatment while the whole score pad remains tappable. Receiving digit opacity and player dimming remain unchanged.

Settings now contains Teams, Matches, Options, New match, and Close. Options contains Theme; theme choice applies immediately and stays open for comparison. Back and Escape in Theme/Options navigate to parent menu. Back from Matches restores the previous scoring/setup/result screen and Settings dialog, while Resume match/View result returns directly. Teams Back and cancelled new-match confirmation return to Settings when opened there. Archived results return to Matches. Added automated settings navigation regression coverage; all 21 tests passed. Scoring engine, data format, and separate trial unchanged. PWA cache v6 versions application JS/CSS; unchanged scoring module retains v5 URL. Actual iPad/airplane-mode testing remains pending.

## Referee feedback release · 2026-12-20

User approved splitting match details from game configuration. New match opens a single modal for two nonblank team names and four named players; modal-only name corrections preserve player indexes, receiving walls and scoring history/Undo snapshots. The live setup screen shows team names without Away/Home headers, RW/LW cards with one active hardball marker and three muted cards after selection, and a bordered 56×48 px swap button with 12 px vertical buffer. First-entered player defaults to RW for new matches; each game may change walls. Any player may be selected as opening server, and later games preselect the previous winner's current RW. The starting box defaults to the selected player's wall and is directly correctable during play. Removed separate opening-service/receiving-first-server controls; the other team defaults to its RW. Before the first game rally or receiving team's initial service turn, direct server correction records the actual first-hand designation, preserving the opening exception, score, receiving walls and normal subsequent hand transitions. Ordinary service correction is unchanged.

Game/match completion and archived results now use a large team-by-game scoreboard with win totals, not winner narration. Existing storage key, archives and prior match compatibility retained. PWA cache and versioned assets bumped to v5, including the scoring module. All 20 automated tests passed (16 engine, 1 trial UX, 3 production tests). The standalone trial is unchanged. Actual iPad and offline validation remain pending.

## Production release · 2026-12-20

The user approved the court-first UX for production. The GitHub Pages root [scorekeeper](index.html) now uses the approved design: Away left/Home right, blue red-dot server marker, quarter-circle L/R service selection, compact side-out/second-hand status, centered undo, direct server correction with confirmation, muted receiving score, and settings menu. New matches start with blank player names (no fictional trial players). The games-won display and results columns follow the same Away–Home order as the scoring pads.

The original storage key and match/archive structure are retained and extended with team names; original saved matches and archived results remain readable with default Home/Away labels. The current match is saved after points, undo, service correction and team-name changes. Completed games/matches show all game scores for Club Locker entry; a new match archives the last completed match and requires explicit confirmation to discard an unfinished match. Settings provides access to saved matches, team names, theme, and new match. No server or account is required. The separate UX trial remains available for practice, with no live-match storage.

PWA manifest retained, service-worker cache bumped to v4, and main stylesheet/module URLs versioned so existing cached assets do not override the new interface. All 18 automated tests passed (14 unchanged engine, 1 trial UI, 3 production tests for match lifecycle/persistence, legacy data, and PWA asset consistency). Production deployment and actual iPad/iPhone offline/install testing are separate checks; browser-local storage is device/browser-specific.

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

## Referee UX review · landscape trial

User reports Pages is ready for feedback. The primary courtside context is a small iPad resting on the referee's lap; point entry precedes announcing the score. Focus on glance time, one tap per ordinary rally, stable scoring targets, and no scrolling during play. Assistant selected landscape-first, with responsive portrait fallback, at the user's request.

Confirmed visual preferences (latest revision): fixed team columns (Away left, Home right, right-wall player above left-wall player within each team), a blue red-dot hardball icon on the current server's name (replacing the checkmark), a highlighted service box without an S marker, and a minimal status line below Undo (only Side out · Choice or Second hand; blank otherwise). The player marker and box identify the current service, and the last serve remains in point history. Use the minimal court primarily for box selection. Official 2024 rules G17 require the serving team's score to be announced first. Home/Away score pads stay fixed; the latest UAT design emphasizes the serving score with full-opacity digits and a white inset outline; the receiving score is muted, with no serving pill.

[ux-preview.html](ux-preview.html) is a separate interactive practice prototype using the unchanged scoring engine, fictional players, no persistence or offline guarantee, and visual game setup with one-tap wall swaps, independent first-server selection, opening-team choice and starting-box selection. The existing main app is unchanged. Source syntax checked; all 14 scoring tests passed. Browser/iPad usability and published preview URL not yet verified. Do not substitute the trial UI for the main application until reviewed.

R12 confirmed: add team names. The landscape trial has editable Home/Away names via the Teams control; the assigned wall layout and engine are unaffected. The final app should collect names during match setup and retain them with saved results. This trial does not persist names.

The scorekeeper approved visual wall swaps in game setup. Wall assignments carry forward to subsequent games; opening-team and first-server defaults follow R03. A local simulated DOM-action smoke test passed for setup, side-out, undo and next-game defaults; actual iPad visual testing remains pending.

The court illustration now uses quarter-circle service boxes next to the short line and side walls, consistent with the [official US Squash court diagram](https://ussquash.org/wp-content/uploads/2020/07/Hardball-Doubles-Court-Dimensions-copy.pdf). Diagram is schematic rather than to scale to preserve legibility; both rear halves remain tappable during box selection. No scoring logic changed.

Side-out UAT feedback: the mandatory box-choice tap interrupted flow and its text cue was too subtle. Updated the landscape trial to preselect the incoming team's designated first server and that player's own receiving wall, show a prominent side-out status, and keep both service-box halves directly tappable for override. Game-one first-server defaults follow the right-wall player unless manually overridden. All 14 engine tests and a simulated UI-action test for automatic side-out, left-wall override, continued scoring and undo passed. The original app and scoring engine are unchanged.

UAT court-centric refinement: score call, hand/side-out status and four fixed wall-assignment player labels are overlaid on the front portion of the court. Removed visible left/right headings and service-box words; the highlighted quarter circle and spatial layout convey the box. Accessible service-box names remain; last recorded serve remains separately visible. Scoring pads remain fixed outside the court. All 14 scoring tests and the simulated side-out UI smoke test passed; visual device testing pending.

UAT thumb-reach refinement: moved the court above the two fixed Home/Away point pads in both portrait and landscape. Undo and Correct service are now above the court so the large scoring pads occupy the bottom of the screen. Court overlay and scoring engine remain unchanged. All 14 engine tests pass; actual iPad layout/ergonomics pending user review.

UAT colour exploration: added a Theme control to the court-first trial with Midnight (cobalt/crimson, default), Arena (navy/gold, light), Slate (plum/steel), and Original (green/orange). Theme choice changes pads, player labels, serving score, service-box highlight and surrounding surfaces without changing the layout or match state. Theme preference alone is saved locally when storage is available. Score-pad white-text contrast exceeds 4.5:1 for all options; 14 engine tests and simulated theme-switch/continued-scoring checks passed. Final palette and real-device visual review remain open.

UAT single-score refinement: removed the duplicate numeric score call from the court and the duplicate final-game score. The two fixed bottom pads are the sole point-score display. The serving team's pad has an explicit SERVING label and a white inset outline; the marker transfers immediately on side-out while pad locations remain fixed. The court retains the hand/side-out status, player checkmark, service box and last-serve information. All 14 engine tests and a simulated UI test through first hand, second hand, side-out and undo passed. Published/device visual review pending.

UAT server emphasis: inactive court player cards now use a 25% team-colour tint mixed with the court surface, a subdued outline and dark readable labels, while the server retains full team colour, white outline, checkmark and bold name. Applies across all four themes, without changing setup or scoring pads. All 14 engine tests pass; inactive name contrast is at least 5.8:1 across themes. Visual device review pending.

UAT announcement order: only the currently highlighted next-service quarter circle shows an L or R; inactive box is unlabeled. Removed the front-wall title and moved current hand/side-out status and the last recorded server/box into a centered two-line announcement immediately above the fixed point pads. Last-serve meaning is preserved (it may differ from the highlighted next-service box); no visible Last served label, but screen-reader context is retained. All 14 engine tests and a simulated render/action check for active box label, announcement order and last-serve preservation through scoring, side-out, override and undo passed. Device visual review pending.

UAT team-column revision: user superseded the earlier receiving-wall columns. Player cards in the court are now grouped by team, Away on the left and Home on the right, with the right-wall player above the left-wall player in each column. User explicitly approved matching scoring pads (Away left, Home right), fixed regardless of serving team. Game setup, wall assignment and scoring engine unchanged. All 14 engine tests and simulated checks for default/swapped wall assignments, score pad order, side-out and undo passed. Device visual review pending.

UAT proportions: simplified the outer court panel, enlarged the player cards and score digits, tightened spacings, made the announcement a distinct compact band, adjusted the court service-area proportion to 40%, and placed header and correction controls on one row on wide landscape displays. Added a small schematic blue hardball with a red dot next to the game header. Layout remains responsive, team columns/pads fixed, and scoring logic unchanged. Source syntax and header IDs checked; 14 engine tests passed. Actual iPad/small-phone viewport verification pending.

UAT interaction simplification: replaced top Teams/Theme/Reset buttons with a settings gear and menu; reset now requires confirmation from that menu. Removed the separate Correct service button. Tap a non-serving player card and confirm Change server; current box is retained (or defaults to that player's wall if no box exists), with direct court-box override unchanged. Undo is now an enlarged centered icon at the top of the court, and remains available in game-complete/next-game setup. No new scoring logic; 14 engine tests plus simulated settings, theme, reset confirmation, direct server confirmation/cancel, retained score/box, and cross-game undo passed. Device visual review pending.

UAT hardball marker: moved the blue red-dot ball from the header to the active server card, replacing the checkmark. Only one ball is rendered during play, with a white outline for visibility against all themes. Reserve the marker column to avoid card shifts. Simulated side-out, hand transition and undo marker checks and all 14 engine tests passed. Actual device visual review pending.

UAT undo glyph: replaced the hooked Unicode arrow with a conventional counterclockwise circular line icon. Location, hit target, disabled state, accessibility label and undo behaviour are unchanged. Syntax and 14 engine tests passed.

UAT side-out announcement: on an actual side-out, the two-line announcement now reads Side out / incoming server · Choice (no first-hand or wall call). The preselected next-service box remains visually highlighted and directly overridable, without a mandatory confirmation. After another rally, restore the usual hand/last-serve announcement. Identifies an actual side-out from the preceding rally's score and service state to avoid false side-out calls after manual correction. All 14 engine tests and simulated opening/regular side-outs, box override, normal points, second hand, undo and manual correction passed.

UAT quick game setup: inline editable team names and game-one player names, Away/Home columns matching play, right-wall player above left-wall player, and an icon-only wall swap. One primary Who serves first? decision selects the opening team (previous winner preselected for subsequent games). Both teams default to their current right-wall player as first server, including after an unoverridden wall swap; opening server and box can be changed, with the opening player's own wall preselected. An optional collapsed receiving-team service-order override preserves independent first-server assignment for exceptions. Player partnerships are locked after game one starts; team names remain editable. Actual names are passed to the existing engine on first game start. Scoring engine and main app untouched. All 14 engine tests and simulated name edits, swaps, choices, defaults, next-game setup and blank-name guard passed. Device visual review pending.

UAT defect fix: the announcement previously showed the last recorded server/box while the court displayed the next serve, causing contradictory instructions at hand changes and every alternating box. It now uses the same current service object as the player highlight, ball, box and serving pad. At side-out it still shows incoming server · Choice; outside side-out it displays the current next server and selected box, including game opening, direct correction and undo. Last recorded serve remains stored and available at game completion. Added test/ux-preview.test.mjs regression coverage for the reported 1–1 Casey/Left scenario, side-out, alternating boxes, overrides, manual server correction and undo. Original engine/app unchanged.

UAT minimal service status: removed the separate middle announcement panel, including duplicate name/wall text. Directly below the centered Undo icon and above the player names, a stable one-line status reads Side out · Choice on side-out or Second hand while on the second hand; otherwise blank, including opening and first hand. The ball and highlighted L/R sector remain authoritative, with fixed bottom scoring pads and unchanged scoring engine. Updated the existing UI regression test to cover the compact status, visual markers, overrides and undo.

UAT score hierarchy: removed the visible SERVING pill and its reserved header row. The serving team's digits remain full opacity with the existing white inset border; the receiving team's digits are 65% opacity (large-text contrast remains above 3:1 in all four themes). Team labels, pad backgrounds, point labels and touch targets remain unchanged and accessible serving-team context is retained. Both scores return to equal digit opacity at game completion. Extended the UI regression test to check the visual roles through hand changes, side-outs, corrections and undo.

## Next session

1. Verify the root production URL and use the scorekeeper on a real iPad match. Test Add to Home Screen, offline reload and saved-match recovery on actual iPad/iPhone; monitor for defects.
2. Record any referee usability feedback and keep the scoring engine independent. Preserve local data compatibility and increment the PWA cache version on static release changes.

## Working agreement

Start new sessions by reading this file and the relevant requirements on main. Keep changes small, explain decisions, distinguish confirmed behaviour from proposals and test before expanding scope. Update this file at meaningful checkpoints. Keep personal match data and credentials out of the public repository.
