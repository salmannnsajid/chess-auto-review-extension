# Auto Game Review for Chess.com

A Chrome extension that reviews your Chess.com games for you.

Reviewing games one by one takes a lot of clicks. With this extension, you pick how many games you want reviewed (up to 10), press Start, and it does the rest.

> **You need a paid Chess.com membership that includes Game Review.** Free accounts have a daily review limit, and the extension does not get around it.

<img src="store-assets/screenshot-1-start.png" alt="Pick how many games and press Start" width="640">

## What it does

- Opens Chess.com's Game Review for each game that has not been reviewed yet
- Skips games that are already reviewed
- Shows how many games are done, and you can stop it at any time
- Works on your games and on other players' games

<img src="store-assets/screenshot-2-progress.png" alt="Progress while it reviews your games" width="640">

## How to get it

The extension will be on the Chrome Web Store soon. This repo is here so anyone can see the code.

## Privacy

- Collects no data and sends nothing anywhere
- Only runs on Chess.com games lists and review pages
- Does nothing while you play
- Never touches your password or account

<img src="store-assets/screenshot-3-private.png" alt="Private and lightweight" width="640">

## The code

The extension is written in TypeScript. All the code is in `src/content.ts`.

To build it yourself:

```sh
npm install
npm run build
```

Then open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and pick the `extension` folder.

## Note

This extension is not made by Chess.com and is not connected to them in any way.
