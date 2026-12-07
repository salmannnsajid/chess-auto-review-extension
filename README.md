# Free Game Review for Chess.com

A Chrome extension that reviews your Chess.com games. It does two things:

1. **Stockfish review (free):** reviews any finished game with Stockfish, right in your browser.
2. **Batch review (Premium):** runs Chess.com's own Game Review on up to 10 of your games in one go.

> **Batch review needs a paid Chess.com membership (Premium) that includes Game Review.** Free accounts have a daily review limit, and the extension does not get around it. The Stockfish review works for everyone.

<img src="store-assets/screenshot-1-stockfish.png" alt="Review a finished game with Stockfish" width="640">

## Stockfish review (free)

### How to use it

1. Open any finished game, on its game page (chess.com/game/live/…) or its review page (chess.com/analysis/game/live/…).
2. Press **Review with Stockfish** in the panel. The button only appears once the game is over.
3. Wait a few seconds while Stockfish analyses the game. The panel shows how many positions are done.
4. A review window opens in the middle of the page, with its own board on the left and the review on the right.
5. Click any move in the list to see why it got its label and the position on the review's own board.

Step through the game with the ‹ › buttons above the board or the arrow keys. **Flip** turns the board around. When you step forward, the piece slides to its new square. Press – at the top to shrink the window to a small button in the corner, so you can use Chess.com's page, and press the arrow on it to come back to the same move. Close it with × or Esc. Press **Show review** to open it again on the same page.

### What the review shows

- Accuracy for both players
- How many moves of each type each player made: Brilliant, Great, Best, Excellent, Good, Inaccuracy, Mistake, Miss and Blunder. A type that neither player made is left out. Click a number to jump to that player's moves of that type, one after another.
- A board showing the position after each move, with the move highlighted, its label on the square it went to, and an arrow for the better move when there was one. If you opened the game from your own games list, your side is at the bottom.
- Every move of the game with its label. Brilliant, Great and Blunder moves are highlighted.

<img src="store-assets/screenshot-2-review.png" alt="The review window with its board, accuracy and move types" width="640">

Click a move to see a short reason in plain words, using piece names instead of chess notation, for example: "Moving your pawn to g5 is a blunder. It loses a knight: …". It tells you what the move wins or gives away, what would have been better, and how your winning chances changed.

<img src="store-assets/screenshot-3-move.png" alt="Why a move got its label" width="640">

### What happens behind the scenes

1. The extension reads the game's moves from Chess.com and checks that the game is over. It does nothing while a game is being played.
2. Stockfish 19, which comes with the extension, looks at every position of the game in your browser. Nothing is sent anywhere.
3. Each move is labelled by how much it changes the player's winning chances, compared with the best move Stockfish found.
4. The reasons are made by playing out Stockfish's line after the move, to see what it wins, loses or allows.

### How moves are labelled

- **Best, Excellent, Good, Inaccuracy, Mistake, Blunder:** from smallest to biggest drop in winning chances.
- **Blunder** also covers a mistake that gives away a knight's worth of material or more.
- **Brilliant:** the best move, it gives up a piece, and no other move kept you winning.
- **Great:** the only good move in the position.
- **Miss:** not taking advantage of your opponent's mistake.

Accuracy is worked out the way Lichess does it. Results can differ from Chess.com's Game Review, which uses its own rules. There is no Book label, because the extension has no opening database.

Nothing is saved. The review is gone when you leave the page.

## Batch review (Premium)

Reviewing games one by one takes a lot of clicks. With batch review, you pick how many games you want reviewed, press Start, and it does the rest.

<img src="store-assets/screenshot-4-batch.png" alt="Pick how many games and press Start" width="640">

### How to use it

1. Go to your games list (chess.com/games/archive) or another player's (chess.com/member/their-name/games).
2. A small **Game Review** panel appears in the bottom-right corner.
3. Enter how many games to review, from 1 to 10, and press **Start reviewing**.
4. Wait while it works. The panel shows how many games are done, and you can press **Stop** at any time.
5. When it's done, go back to your games list. The reviewed games now show their accuracy.

You can make the panel smaller with the – button so it stays out of your way.

<img src="store-assets/screenshot-5-progress.png" alt="Progress while it reviews your games" width="640">

### What happens behind the scenes

The extension looks for games in the list that still have a **Review** button and skips games that are already reviewed. It opens each one's Review page in turn, waits until Chess.com has finished the review, and moves on to the next game after a short pause. When a page of the list has no unreviewed games left, it goes on to the next page. It only opens the Review links Chess.com already shows you, so it's the same as doing it by hand.

If Chess.com doesn't start a review, for example because a free account has used up its daily reviews, the run stops and tells you, instead of counting games that weren't reviewed. It also stops if a review takes more than two minutes.

## How to get it

The extension will be on the Chrome Web Store soon. Until then, you can build it yourself (see below).

## Privacy

- Collects no data and sends nothing anywhere
- Reads a game's moves from Chess.com when you open a game page, to check the game is over
- Only runs on Chess.com games lists, game pages and review pages
- Does nothing while you play
- Never touches your password or account

<img src="store-assets/screenshot-6-private.png" alt="Private and lightweight" width="640">

## The code

The extension is written in TypeScript, in `src/`:

- `content.ts`: the panel on Chess.com pages
- `chess-com-game.ts`: loads a game's moves from Chess.com
- `background.ts`, `offscreen.ts`: run Stockfish in the background
- `review.ts`, `accuracy.ts`, `classify.ts`, `explain.ts`, `tcn.ts`: turn Stockfish's scores into the review
- `review-panel.ts`, `board.ts`, `board-geometry.ts`: the review panel and its board

To build it yourself you need [Node.js](https://nodejs.org/) 22.18 or newer:

```sh
npm install
npm run build
npm test
```

Then open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and pick the `extension` folder. You need Chrome 116 or newer, or another Chromium browser such as Edge or Brave.

## Note

This extension is not made by Chess.com and is not connected to them in any way. If Chess.com changes its website, the extension may stop working until it's updated.

## License

GPL-3.0, because the extension includes [Stockfish](https://stockfishchess.org/) ([stockfish.js](https://github.com/nmrugg/stockfish.js) build), which is GPL-3.0. It also uses [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause) and the cburnett chess pieces by [Colin M.L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett) (GPLv2+, from [Lichess](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett)). Their license texts are copied into `extension/licenses/` when you build.
