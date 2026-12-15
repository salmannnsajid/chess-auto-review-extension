import type { EngineScore } from './accuracy.ts';
import { PATTERNS_PORT_NAME, REVIEW_PORT_NAME, type PatternRequest, type PatternUpdate, type ReviewRequest, type ReviewUpdate, type ScanGame } from './messages.ts';
import { findBlunders, positionsToConfirm, summarisePatterns, type GameFindings } from './patterns.ts';
import { playGame, positionsToRecheck, summariseGame, type PlayedGame, type PositionEvaluation } from './review.ts';

const ENGINE_URL = 'stockfish/stockfish-19-lite-single.js';
const SEARCH_DEPTH = 14;
const RECHECK_DEPTH = 16;
const SCAN_DEPTH = 12;
const SCORE_PATTERN = / score (cp|mate) (-?\d+)/;
const LINE_NUMBER_PATTERN = / multipv (\d+)/;
const PRINCIPAL_LINE_PATTERN = / pv (.+)$/;
const LINES_TO_COMPARE = 2;

function createEngine() {
  const worker = new Worker(ENGINE_URL);
  let onLine: (line: string) => void = () => {};
  worker.onmessage = (event: MessageEvent<string>) => onLine(event.data);

  const send = (command: string, until: (line: string) => boolean) =>
    new Promise<string>((resolve, reject) => {
      worker.onerror = () => reject(new Error('Stockfish failed to load.'));
      onLine = (line) => {
        if (until(line)) resolve(line);
      };
      worker.postMessage(command);
    });

  return {
    async start() {
      await send('uci', (line) => line === 'uciok');
      worker.postMessage(`setoption name MultiPV value ${LINES_TO_COMPARE}`);
      await send('isready', (line) => line === 'readyok');
    },
    async evaluate(fen: string, depth: number): Promise<PositionEvaluation> {
      const scores: (EngineScore | null)[] = [null, null];
      let line: string[] = [];
      worker.postMessage(`position fen ${fen}`);
      const bestMoveOutput = await send(`go depth ${depth}`, (output) => {
        const match = output.startsWith('info') ? SCORE_PATTERN.exec(output) : null;
        const lineIndex = Number(LINE_NUMBER_PATTERN.exec(output)?.[1] ?? 1) - 1;
        if (match) scores[lineIndex] = { kind: match[1] === 'mate' ? 'mate' : 'cp', value: Number(match[2]) };
        const principalLine = lineIndex === 0 ? PRINCIPAL_LINE_PATTERN.exec(output) : null;
        if (principalLine) line = principalLine[1].split(' ');
        return output.startsWith('bestmove');
      });
      const bestMove = bestMoveOutput.split(' ')[1];
      return { score: scores[0] ?? { kind: 'cp', value: 0 }, secondScore: scores[1], bestMove: bestMove === '(none)' ? null : bestMove, line };
    },
    stop() {
      worker.terminate();
    },
  };
}

async function runReview(port: chrome.runtime.Port, request: ReviewRequest, isCancelled: () => boolean) {
  const send = (update: ReviewUpdate) => port.postMessage(update);
  let game: PlayedGame;
  try {
    game = playGame(request.moveList, request.startFen);
  } catch {
    send({ type: 'error', message: 'Could not read the moves of this game.' });
    return;
  }

  const engine = createEngine();
  try {
    await engine.start();
    const evaluations: PositionEvaluation[] = [];
    for (const fen of game.fens) {
      if (isCancelled()) return;
      evaluations.push(await engine.evaluate(fen, SEARCH_DEPTH));
      send({ type: 'progress', done: evaluations.length, total: game.fens.length });
    }
    const recheck = positionsToRecheck(game, evaluations);
    for (const [index, position] of recheck.entries()) {
      if (isCancelled()) return;
      evaluations[position] = await engine.evaluate(game.fens[position], RECHECK_DEPTH);
      send({ type: 'progress', done: game.fens.length + index + 1, total: game.fens.length + recheck.length });
    }
    send({ type: 'done', review: summariseGame(game, evaluations, request.whiteName, request.blackName) });
  } finally {
    engine.stop();
  }
}

function playableGame({ moveList, startFen }: ScanGame): PlayedGame | null {
  try {
    return playGame(moveList, startFen);
  } catch {
    return null;
  }
}

async function runScan(port: chrome.runtime.Port, request: PatternRequest, isCancelled: () => boolean) {
  const send = (update: PatternUpdate) => port.postMessage(update);
  const engine = createEngine();
  try {
    await engine.start();
    const findings: GameFindings[] = [];
    for (const [index, scanGame] of request.games.entries()) {
      const game = playableGame(scanGame);
      if (game) {
        const evaluations: PositionEvaluation[] = [];
        for (const fen of game.fens) {
          if (isCancelled()) return;
          send({ type: 'position', game: index, fen });
          evaluations.push(await engine.evaluate(fen, SCAN_DEPTH));
        }
        for (const position of new Set(positionsToConfirm(game, evaluations, scanGame.playerIsWhite))) {
          if (isCancelled()) return;
          send({ type: 'position', game: index, fen: game.fens[position] });
          evaluations[position] = await engine.evaluate(game.fens[position], RECHECK_DEPTH);
        }
        const gameFindings = findBlunders(game, evaluations, scanGame);
        findings.push(gameFindings);
        for (const blunder of gameFindings.blunders) send({ type: 'blunder', game: index, blunder });
      }
      send({ type: 'progress', done: index + 1, total: request.games.length });
    }
    send({ type: 'done', report: summarisePatterns(findings) });
  } finally {
    engine.stop();
  }
}

function serve<Request>(port: chrome.runtime.Port, run: (port: chrome.runtime.Port, request: Request, isCancelled: () => boolean) => Promise<void>) {
  let cancelled = false;
  port.onDisconnect.addListener(() => {
    cancelled = true;
  });
  port.onMessage.addListener((request: Request) => {
    run(port, request, () => cancelled).catch(() => {
      if (!cancelled) port.postMessage({ type: 'error', message: 'Stockfish stopped unexpectedly.' } satisfies ReviewUpdate);
    });
  });
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === REVIEW_PORT_NAME) serve(port, runReview);
  else if (port.name === PATTERNS_PORT_NAME) serve(port, runScan);
});
