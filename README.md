# Free Game Review & Blunder Finder for Chess.com

A Chrome extension that reviews your Chess.com games with Stockfish, right in your browser.

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/free-game-review-for-ches/hjocggebfelmhcbeljohbgceenfoapin)**

<img src="store-assets/screenshot-1-stockfish.png" alt="Review a finished game with Stockfish" width="640">

## Features

### Stockfish review (free)

Open any finished game and press **Review with Stockfish**. You get:

- Accuracy for both players, worked out the way Lichess does it
- Every move labelled Brilliant, Great, Best, Excellent, Good, Inaccuracy, Mistake, Miss or Blunder
- A board with an eval bar, the better move as an arrow, and Stockfish's line, which you can play out

<img src="store-assets/screenshot-2-review.png" alt="The review window with its board, accuracy and move types" width="640">

### Recurring blunders (free)

Press **Find recurring blunders**, pick a player, a game mode and 10 to 50 recent games. Stockfish analyses them and shows:

- **Your #1 focus:** the pattern that costs you most, with a tip
- **When you blunder:** opening, middlegame or endgame
- **Time trouble, hanging pieces** and how often you punish your opponent's blunders
- **Every blunder**, replayed on a board, with why it was a blunder and the better move
- **Openings you played**

A blunder is a move that lowers your winning chances by 20 points or more. Games are analysed at depth 12, and every blunder found is checked again at depth 16. 30 games take about 6 minutes.

### Batch review (Premium)

On your games list, enter how many games to review (1 to 10) and press **Start reviewing**. The extension opens each unreviewed game's Chess.com Game Review for you, one after another. This needs a Chess.com membership that includes Game Review, and it stops if you hit Chess.com's daily limit.

<img src="store-assets/screenshot-4-batch.png" alt="Pick how many games and press Start" width="640">

## Privacy

- Collects no data. Stockfish runs in your browser.
- Reads games from Chess.com only to review them, and loads a player's games from Chess.com's public API (api.chess.com) only when you search for recurring blunders
- Runs only on Chess.com, and does nothing while you play

## Build it yourself

You need [Node.js](https://nodejs.org/) 22.18 or newer.

```sh
npm install
npm run build
npm test
```

Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the `extension` folder. Works in Chrome 116 or newer and other Chromium browsers such as Edge and Brave.

To build it for Firefox instead:

```sh
npm run build:firefox
```

Then open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and pick `extension-firefox/manifest.json`. You need Firefox 140 or newer.

## Note

This extension is not made by Chess.com and is not connected to them. If Chess.com changes its website, it may stop working until it's updated.

## License

GPL-3.0, because it includes [Stockfish](https://stockfishchess.org/) ([stockfish.js](https://github.com/nmrugg/stockfish.js)). It also uses [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause) and the cburnett pieces by [Colin M.L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett) (GPLv2+). Their licenses are copied into `extension/licenses/` when you build.
