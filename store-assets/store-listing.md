# Chrome Web Store listing

## Name

Auto Game Review for Chess.com

## Summary (max 132 characters)

Runs Chess.com game reviews for up to 10 games at a time, or reviews a game with Stockfish if you don't have Premium.

## Category

Tools

## Description

Paste everything between the lines into the Description field. The store shows it as plain text.

---

A Chrome extension that reviews your Chess.com games for you.

Reviewing games one by one takes a lot of clicks. With this extension, you pick how many games you want reviewed (up to 10), press Start, and it does the rest. This needs a paid Chess.com membership (Premium) that includes Game Review. No Premium? You can still review any finished game with Stockfish, for free.

WHAT IT DOES
• Opens Chess.com's Game Review for each game that has not been reviewed yet
• Skips games that are already reviewed
• Shows how many games are done, and you can stop it at any time
• Works on your games and on other players' games
• Reviews a finished game with Stockfish, right in your browser, if you don't have Premium

HOW IT WORKS
1. Go to your games list (chess.com/games/archive) or another player's (chess.com/member/their-name/games).
2. A small Auto Review panel appears in the bottom-right corner.
3. Enter how many games to review, from 1 to 10, and press Start reviewing.
4. The extension opens each game that still has a Review button, waits for Chess.com to finish the review, and moves on to the next one. It pauses for a moment between games.
5. When it's done, go back to your games list. The reviewed games now show their accuracy.

You can make the panel smaller with the – button so it stays out of your way.

STOCKFISH REVIEW (FREE)
1. Open any finished game, on its game page or its review page.
2. Press Review with Stockfish in the panel. The button only appears once the game is over.
3. Stockfish analyses the game in your browser, then a panel opens on the right side of the page, next to the board, showing each player's accuracy, how many Brilliant, Great, Best, Excellent, Good, Inaccuracy, Mistake, Miss and Blunder moves they made, and every move of the game with its label. Click a move to see why it got its label and what would have been better.

Nothing is saved. Accuracy is worked out the way Lichess does it, so results can differ from Chess.com's Game Review.

WHAT YOU NEED
• Google Chrome, or another Chromium browser such as Edge or Brave
• A Chess.com account, logged in
• For Chess.com's own reviews: a paid Chess.com membership (Premium) that includes Game Review. Free accounts have a daily review limit, and the extension does not get around it.
• For Stockfish reviews: nothing extra

PRIVACY
• Collects no data and sends nothing anywhere
• Reads a game's moves from Chess.com when you open a game page, to check the game is over
• Only runs on Chess.com games lists, game pages and review pages
• Does nothing while you play
• Never touches your password or account

PLEASE NOTE
This extension is not made by Chess.com and is not connected to them in any way. It automates clicks on Chess.com's website, so please check Chess.com's terms of service and use it at your own discretion. If Chess.com changes its website, the extension may stop working until it's updated.

---

## Privacy practices tab

**Single purpose:**
Reviews Chess.com games: opens Chess.com's built-in Game Review for up to 10 unreviewed games at a time, or reviews one finished game with Stockfish in the browser.

**Host permission justification (www.chess.com):**
Chess.com changes pages without reloading them, so the script has to be on every chess.com page to notice when the user opens a games list. It shows its panel only on games lists and on the pages of finished games, and does nothing on any other page.

**Offscreen permission justification:**
Runs the Stockfish chess engine (bundled with the extension) in a web worker inside an offscreen document, so a finished game can be analysed when the user asks for a Stockfish review.

**Remote code:** No, I am not using remote code. Stockfish is bundled with the extension.

**Data usage:** don't tick any of the data types. The extension collects no user data.

Tick all three certifications: no selling of data, no use unrelated to the single purpose, and no use for creditworthiness or lending.

**Privacy policy URL:** if the store asks for one, publish this text somewhere public, such as a GitHub page or gist, and paste its link:

> Auto Game Review for Chess.com collects no personal or user data and shares nothing with anyone. When you open a game, it reads that game's moves from Chess.com to check the game is over, and when you ask for a Stockfish review it analyses them in your browser. The only thing it stores is the progress of the current review run, in your browser's local storage on chess.com.

## Images

| File | Where it goes |
|---|---|
| `screenshot-1-start.png` (1280×800) | Screenshots |
| `screenshot-2-progress.png` (1280×800) | Screenshots |
| `screenshot-3-private.png` (1280×800) | Screenshots |
| `screenshot-4-stockfish.png` (1280×800) | Screenshots |
| `screenshot-5-review.png` (1280×800) | Screenshots |
| `screenshot-6-move.png` (1280×800) | Screenshots |
| `promo-tile-440x280.png` | Small promo tile |
| `../extension/icons/icon-128.png` | Store icon |
