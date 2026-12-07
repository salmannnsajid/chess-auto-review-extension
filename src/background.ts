import { OPEN_ENGINE_MESSAGE } from './messages.ts';

const OFFSCREEN_URL = 'offscreen.html';
let opening: Promise<void> | null = null;

async function openEngine() {
  const existing = await chrome.runtime.getContexts({ contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT] });
  if (existing.length > 0) return;
  opening ??= chrome.offscreen
    .createDocument({ url: OFFSCREEN_URL, reasons: [chrome.offscreen.Reason.WORKERS], justification: 'Runs the Stockfish chess engine in a web worker.' })
    .finally(() => {
      opening = null;
    });
  await opening;
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (message !== OPEN_ENGINE_MESSAGE) return false;
  openEngine().then(
    () => sendResponse(true),
    () => sendResponse(false),
  );
  return true;
});
