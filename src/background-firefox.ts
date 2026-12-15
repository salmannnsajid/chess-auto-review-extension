import './offscreen.ts';
import { OPEN_ENGINE_MESSAGE } from './messages.ts';

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (message !== OPEN_ENGINE_MESSAGE) return false;
  sendResponse(true);
  return false;
});
