# Dodar Chess

Offline Android chess app centered on **playing bots**. Chess.com-inspired dark UI with an original Dodar identity, compact mobile layout, character portraits, smooth piece transitions and touch/mouse drag-and-drop. Everything runs offline.

The app is built as a native Android WebView shell around an offline HTML/CSS/JS chess UI. `chess.js` validates moves; Stockfish WASM is downloaded from official npm packages **at build time**, then bundled with the APK. No paid Chess.com services, accounts, or network connection are required to play or analyze.

## Build
GitHub Actions → **Android APK** → Run workflow (or push). Download `Dodar-Chess-debug-apk` from the workflow run's Artifacts section.

Local:
```bash
node scripts/prepare-assets.mjs
gradle --no-daemon :app:assembleDebug
```
Requires JDK 17+ and Android SDK 35. Output: `app/build/outputs/apk/debug/app-debug.apk`.

## Features
- Choose one of **12 local bot personalities**, from an intentionally error-prone 200/300 beginner up to a 2500 approximate strength label. Weak bots sometimes miss immediate mates instead of playing best moves automatically.
- Pick white, black or random; configure Classic or Chessnut SVG pieces, green/wood/blue board, and challenge/friendly/assisted hint modes in the pregame menu.
- Play on touch screens by tapping squares or dragging pieces with a finger; animations run locally and respect reduced-motion settings.
- Stockfish 19 Lite/18 Lite included for stronger bots, hints and review; no accounts, online opponents or internet required.
- Hint modes: none, one per game (requested manually), or unlimited. Shows best UCI move as a board arrow and origin/target highlights.
- Adjustable engine thinking time, flip board, move history, PGN share and local game persistence.
- Free offline Game Review: every position evaluated by local Stockfish with two principal variations, interactive advantage graph, colored key moments, approximate accuracy for both sides, move classification counts (best/excellent/good/inaccuracy/mistake/miss/blunder, conservative great/brilliant), explanations, best-move arrows, and a safe retry mode to practice moves without changing the saved game.
- Click the chart, select moves from history, or use next key moment to navigate the review.
- Draws, castling, promotion, en passant and checkmate adjudicated by `chess.js`.

**Important:** Accuracy and move tags are **local approximations**, not Chess.com's proprietary, rating-dependent Expected Points Model. The app does not claim to reproduce Chess.com's actual Accuracy, Brilliant, or Great scores; short engine searches can misclassify tactics. Stockfish 18/19 Lite are compact web/WASM builds, not the full NNUE desktop variants. Approximate difficulty is not an official Elo rating.

## Licenses
Project source GPL-3.0-or-later (see LICENSE). Stockfish.js: GPL-3.0, https://github.com/nmrugg/stockfish.js; Stockfish: GPL-3.0, https://github.com/official-stockfish/Stockfish; chess.js: BSD-2-Clause, https://github.com/jhlywa/chess.js. The build downloads their exact npm releases. Full source and build instructions are linked here and in the in-app About screen.

Project has no affiliation with Chess.com or Lichess; chessboard visuals are original.

## Board artwork and licenses

Vector pieces are bundled directly with the source so they work without network access.
- **Classic** (Cburnett), Colin M. L. Burnett, GPL-2.0-or-later: [upstream files](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett).
- **Modern** (Chessnut), Alexis Luengas, Apache-2.0: [upstream files](https://github.com/lichess-org/lila/tree/master/public/piece/chessnut).
- Licensing metadata: [Lichess COPYING.md](https://github.com/lichess-org/lila/blob/master/COPYING.md). SVG source code is embedded in `pieces-classic.mjs` and `pieces-modern.mjs` respectively.

Chess.com and its marks, bot portraits, proprietary art, and game-review algorithms are not copied; Dodar is not affiliated with Chess.com. The UI follows familiar bot-selection and chessboard interaction patterns.

## Review and coaching v4

- **Auto** coaching mode is available in setup and in-game: the full-strength local engine automatically displays a green arrow for the player's turn; stale results are discarded when a move is made or review starts. It does not play moves for the user.
- Persistent board cells and piece images, compositor-based dragging, and eased movement transitions reduce abrupt redraws.
- Game review starts at the initial position; previous/next/first/last controls and a brief explanation are directly beneath the board. Green arrows show the best move and orange arrows show the move actually played. Review does not require scrolling down to statistics to navigate.
- Analysis compares the best and played moves from the same root position, using Stockfish's restricted `searchmoves` when required. The accuracy metric combines centipawn and expected-score loss, with arithmetic/harmonic aggregation and forced moves excluded. This is intentionally a stricter independent approximation, not Chess.com CAPS2; there is no guarantee of identical percentages. The expected-score accuracy transform is adapted from [Lichess's public accuracy documentation](https://lichess.org/page/accuracy).

## Local two-player games

The new game menu supports a friend on the same device, with no network play. Both bot and friend games can use unlimited time, 5 minutes per side or 1 minute per side. In bullet games the piece movement animations are disabled. Clocks switch on each legal move, stop at game end and pause during review; saved positions restore the last saved remaining times. The optional shared friend training mode displays a small translucent coordinate hint for the active side, explicitly available to both participants. It is off by default. Clock flag fall with only an opposing king is declared a draw; more complex possible-mate exceptions are not adjudicated.

## Refined match screen (0.6)

- Android system-bar/cutout insets keep the board and controls clear of the status/navigation bars (including target SDK 35 edge-to-edge).
- Compact player rows, clock display, action icons and navigation leave more room for the chessboard.
- In a local friend game, enable **Автоповорот фигур** during setup or use the visible **Фигуры ↻** control during play. As of 0.8 the piece artwork alone rotates to face the active seat; the board, coordinates, player rows and clocks stay fixed. Manual board flip is independent. Undo and saved-game restoration keep the orientation consistent. Disabled by default; manual flip remains available when off. Bullet still has no piece animation. Shared training remains explicitly visible to both players.

## Skill profiles (0.7)

The 12 offline opponents no longer switch between uniform random moves and a coarse engine skill slider. Ratings 200–1200 use distinct opening priorities, material-threat awareness, mate-in-one recognition probabilities and a temperature-controlled choice among legal moves. Ratings 800–1200 sometimes use a Stockfish search limited to its supported Elo floor of 1320. Ratings 1400–2500 use Stockfish's native UCI_Elo and UCI_LimitStrength, without arbitrary random blunders. Hints and review explicitly disable the strength limit. See [Stockfish's UCI documentation](https://github.com/official-stockfish/Stockfish/wiki/UCI-&-Commands). The rating labels are target approximations, not measured Chess.com Elo; Stockfish calibration uses a different rating pool and time control. No external model or internet connection is required. Regression tests exercise mate detection/misses, opening priorities, unsafe captures, history preservation and engine strength reset.

## Piece-only rotation (0.8)

In a local friend game, the optional rotation setting turns all piece artwork by 180 degrees for the player seated across the phone. The squares, file/rank labels, clocks and player positions do not move. Dragged pieces and promotion icons follow the current orientation. The one-minute mode switches instantly; other games use a short transition. Manual board flip remains independent.

## Meme pieces (0.9)

Three original offline SVG sets — cats, capybaras and pixel characters — join the classic and modern sets. Select a theme using illustrated cards before a bot or friend match. All roles have distinct headgear and role labels, and the two colors have contrasting palettes. Dragging, promotion and piece-only rotation use the same artwork.

## Meme chess variant (0.10)

Open New game → Мем-шахматы for a separate offline variant with new movement rules. Cat combines rook and knight; capybara slides up to three diagonally or steps orthogonally; frog jumps exactly two squares in any direction; pixel moves like a knight or steps orthogonally. Kings and pawns have standard basic moves; no castling or en passant. Pawns promote to any new role. Check, checkmate, stalemate, threefold repetition and a 50-move draw are supported. Independent two-ply local bot (no rated Elo), same-device friend mode, time controls and optional piece rotation. Variant uses tap-to-move, drag-and-drop and its own history; classic Stockfish hints, analysis and PGN do not apply. Returning to classic chess ends the variant session.

## Chaos chess (0.11)

Replaces the earlier 8×8 meme variant with a 16×16 board. No pawns. Both armies draft the same 14 distinct types from a pool of 18, independently shuffle their positions in their own two home ranks, and keep two royal kings fixed at h1/i1 and h16/i16. No initial check; either king being checkmated ends the match. Both kings must be protected. The worker-based bot uses bounded two-ply search. The board has zoom and pan controls and the selected piece's movement description. Classic chess remains unchanged. This is a new, uncalibrated variant, not standard chess.

## Chaos powers (0.12)

Three filled ranks per side, empty outer ranks 1 and 16, 46 distinct nonroyal types drafted from 48 and mirrored across the center. Orthogonal king (+) starts on h2/h15; diagonal king (×) on i2/i15. Both move one square and are royal. Each side has a one-use remote enemy nonroyal removal and a one-use nonroyal teleport to an empty square or enemy nonroyal capture. Each spends a turn and must leave both own kings safe. Undo restores charges; legal power escapes prevent premature checkmate. The variant bot can use both powers. Classic mode is unaffected. New piece values and balance are provisional.

## Chaos 3D (0.13)

Independent mode alongside the existing 2D game. Three 16×16 levels (768 cells), original mirrored 96-piece formation on the middle level, all planar rules plus one-level vertical steps. Orthogonal king moves along any one axis; diagonal king moves along two axes. Both kings are protected across levels. Single-use powers apply across the volume. Three.js 0.160.1 is bundled offline with its MIT license; WebGL draws real mesh pieces and three boards, with orbit, zoom and raycast selection. Level buttons isolate the active plane; a top-view grid is available on devices without WebGL. Bot calculation runs in a worker. Custom rules, not calibrated Elo; 3D sessions are not persisted. No native Vulkan engine, and physical-device rendering/performance has not been measured.

## Strategy (0.14)

New turn-based conquest mode: 16×16 mirrored terrain, forests and factories earn coins when occupied, paid bridges over swamp, rocky obstacles, worker and meme-unit recruitment, 3×3 tanks with ranged attacks, planes and expensive area bombs. Buy units in your home zone, each action spends a turn and pays income. Both enemy kings must be captured; area bombs cannot destroy kings. Separate local bot and same-device friend mode. Switch between a 2D board and a single-plane 3D terrain view with the offline Three.js renderer. Existing 2D/3D chaos chess remains available, but teleportation is disabled in both. Strategy is not standard chess; the economy and bot are provisional, and long matches and physical-device performance are not yet measured.

## Grand Strategy (0.15)

Independent 1024×1024 procedural world, 18 fictional cities including two capitals and six ports. Each side starts with 2,400 coins, three controlled cities, finite resources, no troops and no constructed facilities. Ten buildable facilities, sequential production queues, recruit training, land/air units, 3×3 tanks, abstract rail and sea cargo routes with delivery delays, variable market prices, population taxes, resource consumption, upkeep and supply. Pan/pinch and zoom via a viewport-only 2D Canvas renderer; the older 16×16 2D/3D strategy remains. Local friend play, a simple expansion/economy bot, and local campaign saves. Rail and sea links are abstract routes, not navigated vehicles on a physical track network; the bot is provisional and not a fully competitive campaign AI. No giant 3D world in this release. Game balance and physical Android performance are unmeasured.

## Expanded world (0.16)

Grand Strategy now spans 50,000×50,000 cells. Terrain is deterministic and computed on demand; exploration uses sparse per-side 32×32 chunk sets. Unexplored settlements and enemy units outside current sight are hidden. Recon aircraft can receive multi-turn expedition orders. Nearby frontier settlements and distant procedural settlements extend the existing campaign, with the original starting region kept at its previous local scale. Legacy 1024 saves are translated into the larger world. Optional six-step tutorial and compact panels. The world remains a fictional 2D turn-based game; the full map is not allocated or rendered at once. Large-map performance and long campaign balance remain unmeasured on a physical Android device.

## Grand Tactical Civilization — foundation (0.17)

Incremental upgrade of Grand Strategy, not a rewrite. Stage 1: independent civil-world module, lazily populated 128×128 terrain chunks with a 32-chunk LRU cap (512 KiB maximum raw tile arrays, excluding JS overhead); sparse saved bridges and previous 32×32 exploration chunks. City-indexed territory, cell details, new terrain categories and political tint; central water barrier is a river, crossings can be built one cell at a time by engineers. Stage 2 partial: regional ownership follows city control; captured cities undergo three turns of reduced output and cannot order construction/training. Stage 3/4 partial: aggregate age cohorts, finite mobilization reserve, labor-dependent output, adjustable taxes, resource buying and selling, debt/interest/repayment and transaction history. Versioned schema 2 persists these fields and upgrades previous saves. Existing tactical modes remain unchanged.

Outstanding: detailed military readiness/combat, equipment and energy-dependent industrial chains, real transport infrastructure and capacity, occupation/supply administration, diplomacy, research, scenario victory options, deeper AI, and full UI. The 50k world remains procedural; no full-world iteration per turn. Actual device performance is unmeasured. 

## Grand Tactical Civilization — command interface (0.18)

Original grand-strategy interface inspired by the information hierarchy of Hearts of Iron: persistent national HUD, responsive map and management panes, minimap, political/terrain/supply layers, national policies, technology progress and industry management. Three economic policies spend political capital; six research projects have timed, persistent effects. Five new industries use finite inputs, labor, energy and maintenance. Schema 3 migrates previous campaign saves. The game retains fictional nations, turn-based rules and original assets. This is not a HOI4 port or full feature parity. Diplomacy, front-line automation, detailed equipment, and physical rail infrastructure remain future systems.

## Grand Tactical Civilization — diplomacy and readiness (0.19)

Two-state diplomacy: the existing war scenario can negotiate a five-round truce or indefinite peace; treaties require both factions' acceptance, and peace can be ended at a political/stability cost. Attacks and capture of enemy cities are blocked by treaties. Neutral settlements remain available for expansion. Negotiated trades transfer real stock and currency atomically; delivery is immediate on acceptance (not a physical transport route). The AI answers proposals using its budget and stability. Three fictional training presets for infantry and engineers alter cost, time and initial readiness; experience and readiness persist, and resting a supplied unit restores readiness and health. These are preparation presets, not yet customizable multi-battalion division compositions. Save schema 4 initializes missing data on older campaigns. Existing game modes remain. Full front-line automation, advanced logistics and measured mobile performance remain outstanding.
