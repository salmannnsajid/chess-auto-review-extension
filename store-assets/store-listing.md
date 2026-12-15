# Chrome Web Store listing

## Name

Free Game Review for Chess.com

## Summary (max 132 characters)

Review any finished Chess.com game with Stockfish for free. With Premium, run Chess.com's Game Review on up to 10 games at once.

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
Reviews Chess.com games: reviews a finished game with Stockfish in the browser, or opens Chess.com's built-in Game Review for up to 10 unreviewed games at a time.

**Host permission justification (www.chess.com):**
Chess.com changes pages without reloading them, so the script has to be on every chess.com page to notice when the user opens a games list. It shows its panel only on games lists, on the pages of finished games and when Chess.com's game-over popup appears, and does nothing on any other page.

**Offscreen permission justification:**
Runs the Stockfish chess engine (bundled with the extension) in a web worker inside an offscreen document, so a finished game can be analysed when the user asks for a Stockfish review.

**Remote code:** No, I am not using remote code. Stockfish is bundled with the extension.

**Data usage:** don't tick any of the data types. The extension collects no user data.

Tick all three certifications: no selling of data, no use unrelated to the single purpose, and no use for creditworthiness or lending.

**Privacy policy URL:** if the store asks for one, publish this text somewhere public, such as a GitHub page or gist, and paste its link:

> Free Game Review for Chess.com collects no personal or user data and shares nothing with anyone. When you open a game, it reads that game's moves from Chess.com to check the game is over, and when you ask for a Stockfish review it analyses them in your browser. The only things it stores, in your browser's local storage on chess.com, are the progress of the current review run and whether its panel is minimised.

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
