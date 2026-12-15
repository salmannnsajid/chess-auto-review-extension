# Free Game Review for Chess.com

A Chrome extension that reviews your Chess.com games. It does two things:

1. **Stockfish review (free):** reviews any finished game with Stockfish, right in your browser.
2. **Batch review (Premium):** runs Chess.com's own Game Review on up to 10 of your games in one go.

> **Batch review needs a paid Chess.com membership (Premium) that includes Game Review.** Free accounts have a daily review limit, and the extension does not get around it. The Stockfish review works for everyone.

<img src="store-assets/screenshot-1-stockfish.png" alt="Review a finished game with Stockfish" width="640">

## Stockfish review (free)

### How to use it

1. Finish a game, or open any finished game on its game page (chess.com/game/live/…) or its review page (chess.com/analysis/game/live/…). When a game you're playing ends, the panel appears as soon as Chess.com shows its game-over popup.
2. Press **Review with Stockfish** in the panel. The button only appears once the game is over.
3. Wait a few seconds while Stockfish analyses the game. The panel shows how many positions are done.
4. A review window opens in the middle of the page, with its own board on the left and the review on the right.
5. Click any move in the list to see Stockfish's best move and its line, which you can play out on the board, and the position on the review's own board with Stockfish's eval beside it.

Step through the game with the ‹ › buttons above the board or the arrow keys. **Flip** turns the board around. When you step forward, the piece slides to its new square. Press – at the top to shrink the window to a small button in the corner, so you can use Chess.com's page, and press the arrow on it to come back to the same move. Close it with × or Esc. Press **Show review** to open it again on the same page.

### What the review shows

- Accuracy for both players
- How many moves of each type each player made: Brilliant, Great, Best, Excellent, Good, Inaccuracy, Mistake, Miss and Blunder. A type that neither player made is left out. Click a number to jump to that player's moves of that type, one after another.
- A board showing the position after each move, with the move highlighted, its label on the square it went to, and an arrow for the better move when there was one, and an eval bar beside it showing Stockfish's eval of that position. If you opened the game from your own games list, your side is at the bottom.
- Every move of the game with its label. Brilliant, Great and Blunder moves are highlighted.

<img src="store-assets/screenshot-2-review.png" alt="The review window with its board, accuracy and move types" width="640">

Click a move to see what Stockfish returned for it: the best move when you played something else, and Stockfish's whole line after your move. The best move is written with piece names, for example "Moving your knight to f3". The line's moves are buttons: click one to play the line up to that move on the board, step through it with the arrow keys, and press Back to game to return.

<img src="store-assets/screenshot-3-move.png" alt="A move with its label, Stockfish's best move and its line played out on the board" width="640">

### What happens behind the scenes

1. The extension reads the game's moves from Chess.com and checks that the game is over. It does nothing while a game is being played.
2. Stockfish 19, which comes with the extension, looks at every position of the game in your browser. Nothing is sent anywhere.
3. Each move is labelled by how much it changes the player's winning chances, compared with the best move Stockfish found. A move that gives up a piece and is close to the best is looked at again, deeper, so a real sacrifice isn't missed.
4. Each move shows only what Stockfish returned: its eval on the eval bar, the best move and Stockfish's line, with the best move put into words. The extension adds no reasons of its own.

### How moves are labelled

- **Best, Excellent, Good, Inaccuracy, Mistake, Blunder:** from smallest to biggest drop in winning chances.
- **Best:** the move Stockfish picked. Any other move gets a label from the drop in winning chances: under 2 points Excellent, under 5 Good, under 10 Inaccuracy, under 20 Mistake, 20 or more Blunder.
- **Brilliant:** a move that gives up a piece (by moving it where it can be taken, or by leaving one there), is the best move or loses less than 5 points, and leaves you at least level.
- **Great:** the best move when Stockfish's second choice loses 10 points or more, unless it is a recapture or checkmate.
- **Miss:** right after your opponent lost 10 points or more, a move that loses 10 points or more but no more than they gave you.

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

If Chess.com shows its "Daily Limit Reached" message, or doesn't start a review at all, the run stops and tells you, instead of counting games that weren't reviewed. It also stops if a review takes more than two minutes.

## How to get it

Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/free-game-review-for-ches/hjocggebfelmhcbeljohbgceenfoapin), or build it yourself (see below).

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
- `background-firefox.ts`: runs Stockfish in Firefox's background page, which needs no offscreen document
- `review.ts`, `accuracy.ts`, `classify.ts`, `describe.ts`, `tcn.ts`: turn Stockfish's scores into the review
- `review-panel.ts`, `board.ts`, `board-geometry.ts`: the review panel and its board

To build it yourself you need [Node.js](https://nodejs.org/) 22.18 or newer:

```sh
npm install
npm run build
npm test
```

Then open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and pick the `extension` folder. You need Chrome 116 or newer, or another Chromium browser such as Edge or Brave.

To build it for Firefox instead:

```sh
npm run build:firefox
```

Then open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and pick `extension-firefox/manifest.json`. You need Firefox 140 or newer.

## Note

This extension is not made by Chess.com and is not connected to them in any way. If Chess.com changes its website, the extension may stop working until it's updated.

## License

GPL-3.0, because the extension includes [Stockfish](https://stockfishchess.org/) ([stockfish.js](https://github.com/nmrugg/stockfish.js) build), which is GPL-3.0. It also uses [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause) and the cburnett chess pieces by [Colin M.L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett) (GPLv2+, from [Lichess](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett)). Their license texts are copied into `extension/licenses/` when you build.
