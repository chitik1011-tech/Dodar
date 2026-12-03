# Dodar Chess

Offline Android chess trainer with a chess-inspired dark-green interface, fully local Stockfish 19 Lite and 18 Lite, selectable strength, optional move suggestions and free post-game review.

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
- Play against Stockfish 19 Lite or 18 Lite, levels 1–10, either color.
- Hint modes: none, one per game (requested manually), or unlimited. Shows best UCI move as a board arrow and origin/target highlights.
- Adjustable engine thinking time, flip board, move history, PGN share and local game persistence.
- Full offline analysis after the game: each half-move re-evaluated, swing chart, approximate accuracy, labels, best-move suggestions, step-through review.
- Draws, castling, promotion, en passant and checkmate adjudicated by `chess.js`.

**Important:** Accuracy and “brilliant” move tags are **local heuristics**, not Chess.com proprietary review classifications; forced sacrifices and evaluations can be misclassified. Stockfish 18/19 Lite are compact web/WASM builds, not the full NNUE desktop variants. Approximate difficulty is not an official Elo rating.

## Licenses
Project source GPL-3.0-or-later (see LICENSE). Stockfish.js: GPL-3.0, https://github.com/nmrugg/stockfish.js; Stockfish: GPL-3.0, https://github.com/official-stockfish/Stockfish; chess.js: BSD-2-Clause, https://github.com/jhlywa/chess.js. The build downloads their exact npm releases. Full source and build instructions are linked here and in the in-app About screen.

Project has no affiliation with Chess.com or Lichess; chessboard visuals are original.
