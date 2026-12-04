// STARLANE — the captain's log. Short lines by design: every entry is
// capped at two wrapped lines on screen, so the log never overlaps itself.
import { LOG_MAX } from './config.js';

export function addLog(state, text) {
  state.log.unshift({ text, t: state.clock });
  if (state.log.length > LOG_MAX) state.log.length = LOG_MAX;
}

// Wrap one entry to at most two lines of roughly this many characters.
export function wrapEntry(text, width = 34) {
  const words = text.split(' ');
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (cur.length + w.length + 1 > width && cur.length > 0) {
      if (lines.length >= 2) break;
      lines.push(w);
    } else {
      lines[lines.length - 1] = cur ? `${cur} ${w}` : w;
    }
  }
  return lines;
}
