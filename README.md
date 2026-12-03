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
