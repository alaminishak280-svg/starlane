// STARLANE — keyboard + mouse. One key, one job.
import { CANVAS_H, CANVAS_W } from './config.js';
import { clearAutopilot, setAutopilot } from './ship.js';
import { scanPulse } from './scan.js';
import { buyUpgrade } from './sector.js';

export function createInput() {
  return {
    thrust: false, // W / ArrowUp
    left: false, // A / ArrowLeft
    right: false, // D / ArrowRight
    survey: false, // E held
    refuel: false, // F held
    scanQueued: false, // S pressed — consumed by the loop
    pauseQueued: false, // P / Escape pressed
    modeQueued: null, // '1' | '2' pressed on the title screen
    buyQueued: null, // '1' | '2' | '3' pressed while docked
    click: null, // { x, y } canvas coords — consumed by the loop
  };
}

// Installs listeners on the canvas and the window. The game loop reads
// the held keys every step and consumes the queued one-shots.
export function bindInput(canvas, state, input, hooks) {
  const key = (e) => e.key.toLowerCase();
  window.addEventListener('keydown', (e) => {
    const k = key(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === 'w' || k === 'arrowup') input.thrust = true;
    if (k === 'a' || k === 'arrowleft') input.left = true;
    if (k === 'd' || k === 'arrowright') input.right = true;
    if (k === 'e') input.survey = true;
    if (k === 'f') input.refuel = true;
    if (k === 's' && !e.repeat) input.scanQueued = true;
    if ((k === 'p' || k === 'escape') && !e.repeat) input.pauseQueued = true;
    if ((k === '1' || k === '2' || k === '3') && !e.repeat) {
      if (state.screen === 'title') input.modeQueued = k;
      else input.buyQueued = k;
    }
    if (k === 'enter' && state.screen === 'title' && !e.repeat) input.modeQueued = '1';
  });
  window.addEventListener('keyup', (e) => {
    const k = key(e);
    if (k === 'w' || k === 'arrowup') input.thrust = false;
    if (k === 'a' || k === 'arrowleft') input.left = false;
    if (k === 'd' || k === 'arrowright') input.right = false;
    if (k === 'e') input.survey = false;
    if (k === 'f') input.refuel = false;
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    input.click = { x, y };
  });
  return input;
}

// Click a planet (or an anomaly, or the Gate) to fly there.
// Clicking empty space cancels the autopilot.
export function handleClick(state, click) {
  const ship = state.ship;
  let best = null;
  let bestD = 70;
  const targets = [];
  for (const p of state.planets) {
    if (!p.hidden) targets.push({ x: p.x, y: p.y, kind: 'planet', ref: p, arrive: p.r + 34 });
  }
  for (const a of state.anomalies) targets.push({ x: a.x, y: a.y, kind: 'anomaly', ref: a, arrive: 46 });
  targets.push({ x: 170, y: 380, kind: 'station', ref: null, arrive: 60 });
  for (const t of targets) {
    const d = Math.hypot(t.x - click.x, t.y - click.y);
    if (d < bestD) { best = t; bestD = d; }
  }
  if (best) setAutopilot(state, best.x, best.y, best.kind, best.ref, best.arrive);
  else clearAutopilot(state);
}

// One-shot keys the loop consumes each step.
export function consumeQueued(state, input, hooks) {
  if (input.scanQueued) {
    input.scanQueued = false;
    if (state.screen === 'playing') scanPulse(state);
  }
  if (input.pauseQueued) {
    input.pauseQueued = false;
    hooks.onPause();
  }
  if (input.buyQueued) {
    const n = Number(input.buyQueued);
    input.buyQueued = null;
    if (state.screen === 'playing') buyUpgrade(state, n - 1);
  }
  if (input.click) {
    const c = input.click;
    input.click = null;
    if (state.screen === 'playing') handleClick(state, c);
    else if (hooks.onClick) hooks.onClick(c);
  }
}
