# Scoring rules

Status: user-confirmed working specification, cross-checked against the 2024 official hardball doubles rules. The scorekeeper's game-start defaults are convenience choices, not mandatory rules.

| ID | Rule |
|---|---|
| S01 | Four players, two fixed partnerships throughout a match. |
| S02 | Best of five games; first team to three wins. |
| S03 | Each awarded point increments the winning team's score by one. First to 15 wins, including at 14–14. |
| S04 | At each game start, each team designates first and second server and left and right receiver independently. These assignments remain fixed during the game and may change between games. |
| S05 | For game one, select opening serving team manually. For subsequent games, the previous winner has the choice to serve or receive. Default the opening serving team to the previous winner; allow override during game setup. |
| S06 | Opening server is the designated first server. Tap any player during setup; in subsequent games preselect the previous winner's right-wall receiver. Default the other team's designated first server to its RW, and the opening box to the chosen player's wall; allow direct box override. If a designating assumption is wrong, correct the actual opening server before the game's first rally or the incoming team's first server before its initial service turn's first rally. This records the actual first-hand designation rather than moving to second hand. |
| S07 | If serving team wins a point, same player serves from opposite box. |
| S08 | If receiving team wins a point against the first server, the second server takes over from the opposite box, except during the opening service turn. |
| S09 | If receiving team wins a point against the second server, side-out: receiving team becomes serving team, its designated first server serves, and that player may choose either box. For scorekeeper convenience, preselect the server's assigned receiving wall; allow direct override. The engine's pending-choice state remains available before the UI applies this default. |
| S10 | Opening service exception: the opening team's first loss of a point causes side-out, regardless of how many consecutive points it won on its opening service turn. |
| S11 | Let: no change to score, server or box. |
| S12 | Strokes and conduct points are entered as ordinary points; no classification required. |
| S13 | Only the designated receiver for the receiving wall may return the serve; after return either partner may play the ball. |
| S14 | Game completion takes precedence over calculating another serve. Match ends when either team wins three games. |

## Worked example (provisional test fixture)
Home A first/B second; Away C first/D second. Home starts left. This fixture shows the engine before the UI applies any side-out box default.

| Event | Home–Away | Next server | Box |
|---|---|---|---|
| Start | 0–0 | A | Left |
| Home point | 1–0 | A | Right |
| Away point | 1–1 | C | Left (chosen) |
| Away point | 1–2 | C | Right |
| Home point | 2–2 | D | Left |
| Home point | 3–2 | A | Await choice |

## Official rule references
- [US Squash — 2024 Hardball Squash Doubles Rules](https://ussquash.org/wp-content/uploads/2024/11/2024-Hardball-Squash-Doubles-Rules.pdf)
- [Squash Canada — 2024 Hardball Squash Doubles Rules](https://squash.ca/wp-content/uploads/2025/01/2024-Hardball-Squash-Doubles-Rules.pdf)

Rules 1–2 cover scoring and match completion; Rule 3(a) covers the serving order, opening exception, and next-game choice; Rule 3(d) covers alternating service boxes; Rule 4(b) covers fixed receiving assignments. The code-of-conduct interpretation treats conduct points as rally awards. The game-start defaults in S05–S06 are user-confirmed conveniences. Exceptional game or match awards and retirements are not covered by this simplified scoring specification.
