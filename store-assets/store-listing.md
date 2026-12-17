# Chrome Web Store listing

## Name

Free Game Review & Blunder Finder for Chess.com

## Summary (max 132 characters)

Review Chess.com games with Stockfish for free, and find the blunders you keep making. With Premium, batch-run Game Review.

## Category

Tools

## Description

Paste everything between the lines into the Description field. The store shows it as plain text.

---

Review your Chess.com games for free with Stockfish, or let the extension run Chess.com's own Game Review on up to 10 games for you.

FREE STOCKFISH REVIEW
1. Finish a game (the panel appears by itself when it ends), or open any finished game on Chess.com.
2. Press Review with Stockfish.
3. A review window opens with:
• Accuracy for both players
• Brilliant, Great, Best, Excellent, Good, Inaccuracy, Mistake, Miss and Blunder counts
• Every move with its label. Click a move to see Stockfish's best move and its line, and play the line out on the board.
• A board for stepping through the game, with an arrow for the better move and an eval bar

Stockfish runs in your browser. Results can differ from Chess.com's Game Review.

FIND YOUR RECURRING BLUNDERS (FREE)
1. Open your games list, or another player's, and press Find recurring blunders.
2. Pick a game mode and how many recent games to analyse (10 to 50). It tells you how long that takes, about 6 minutes for 30 games.
3. Stockfish analyses every game in your browser and shows:
• Your #1 focus, with tips from your own games
• When you blunder: opening, middlegame or endgame
• How many blunders you made in time trouble
• How often you leave pieces hanging, and which ones
• How often you punish your opponents' blunders
• Every blunder, replayed on a board, with why it was a blunder and the better move
• The openings you played

BATCH REVIEW (NEEDS PREMIUM)
1. Open your games list, or another player's.
2. Enter how many games to review (1 to 10) and press Start reviewing.
3. It opens Chess.com's Game Review for each unreviewed game, one after another. If Chess.com shows its daily limit message, or doesn't start a review, it stops and tells you.

PRIVACY
• Collects no data and sends nothing anywhere
• Only runs on Chess.com games lists and game pages
• Does nothing while you play

Not made by or connected to Chess.com.

Open source: https://github.com/salmannnsajid/chess-auto-review-extension

---

## Store listing tab, additional fields

**Homepage URL:** https://github.com/salmannnsajid/chess-auto-review-extension

**Support URL:** https://github.com/salmannnsajid/chess-auto-review-extension/issues

## Privacy practices tab

**Single purpose:**
Reviews Chess.com games: reviews a finished game with Stockfish in the browser, finds recurring blunders across a player's recent games with Stockfish, or opens Chess.com's built-in Game Review for up to 10 unreviewed games at a time.

**Host permission justification (www.chess.com):**
Chess.com changes pages without reloading them, so the script has to be on every chess.com page to notice when the user opens a games list. It shows its panel only on games lists, on the pages of finished games and when Chess.com's game-over popup appears, and does nothing on any other page.

**Offscreen permission justification:**
Runs the Stockfish chess engine (bundled with the extension) in a web worker inside an offscreen document, so a finished game can be analysed when the user asks for a Stockfish review.

**Remote code:** No, I am not using remote code. Stockfish is bundled with the extension.

**Data usage:** don't tick any of the data types. The extension collects no user data.

Tick all three certifications: no selling of data, no use unrelated to the single purpose, and no use for creditworthiness or lending.

**Privacy policy URL:** if the store asks for one, publish this text somewhere public, such as a GitHub page or gist, and paste its link:

> Free Game Review & Blunder Finder for Chess.com collects no personal or user data and shares nothing with anyone. When you open a game, it reads that game's moves from Chess.com to check the game is over, and when you ask for a Stockfish review it analyses them in your browser. When you ask it to find recurring blunders, it loads that player's recent public games from Chess.com's public API and analyses them in your browser. The only things it stores, in your browser's local storage on chess.com, are the progress of the current review run, whether its panel is minimised, and the last player name you searched for recurring blunders.

## Images

The store takes at most 5 screenshots. Upload these, in this order. `screenshot-5-progress.png` is only used in the README.

| File | Where it goes |
|---|---|
| `screenshot-1-stockfish.png` (1280×800) | Screenshot 1 |
| `screenshot-2-review.png` (1280×800) | Screenshot 2 |
| `screenshot-3-move.png` (1280×800) | Screenshot 3 |
| `screenshot-4-batch.png` (1280×800) | Screenshot 4 |
| `screenshot-6-private.png` (1280×800) | Screenshot 5 |
| `promo-tile-440x280.png` | Small promo tile |
| `../extension/icons/icon-128.png` | Store icon |
