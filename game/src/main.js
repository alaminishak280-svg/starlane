// STARLANE — boot, fixed-step loop, screens, and the shot hook.
// The game is plain ES modules under game/: no build step, no network.
import { CANVAS_H, CANVAS_W } from './config.js';
import { bindInput, consumeQueued, createInput } from './input.js';
import { drawGame } from './render.js';
import { anomalyTick, effectsTick, scanPulse, surveyTick } from './scan.js';
import { createGame, dockedAtGate, refuelTick, saveBest, startDaily, stormTick } from './sector.js';
import { autopilotStep, thrustStep } from './ship.js';
import { driveStep, stageShot } from './shots.js';
import { dailySeed } from './random.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || 7);
const shotParam = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const input = createInput();
let state = createGame('expedition', seedParam);
try {
  const { label } = dailySeed();
  state.dateLabel = label;
} catch { /* date label is cosmetic */ }

const game = {
  state,
  step(dt, scripted) {
    const s = game.state;
    if (s.screen !== 'playing') return;
    s.clock += dt;
    if (s.ship.autopilot) autopilotStep(s, dt);
    else thrustStep(s, dt, scripted || input);
    if ((scripted && scripted.refuel) || input.refuel) refuelTick(s, dt);
    surveyTick(s, dt, (scripted && scripted.survey) || input.survey);
    anomalyTick(s);
    stormTick(s, dt);
    effectsTick(s, dt);
    s.docked = dockedAtGate(s);
  },
};

// The state object keeps its identity for the whole page: input handlers,
// the shot hook and window.__starlane all captured it at boot, so a new
// run loads INTO it instead of replacing it.
function loadState(next) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, next);
}

function startMode(mode) {
  const next = mode === 'daily' ? startDaily() : createGame('expedition', seedParam);
  loadState(next);
  try {
    const { label } = dailySeed();
    state.dateLabel = label;
  } catch { /* cosmetic */ }
  state.screen = 'playing';
  document.getElementById('status').textContent =
    mode === 'daily' ? `Daily Sector ${state.dateLabel} — no storm, pure route-craft.` : 'Expedition — the void storm is coming. Survey all 12 worlds.';
}

function togglePause() {
  if (state.screen === 'playing') state.screen = 'paused';
  else if (state.screen === 'paused') state.screen = 'playing';
}

function restart() {
  loadState(createGame(state.mode, state.seed, state.dateLabel));
  state.screen = 'playing';
}

bindInput(canvas, state, input, {
  onPause: togglePause,
  onClick: (c) => {
    if (state.screen === 'complete' || state.screen === 'destroyed') restart();
  },
});

// Title-screen keys and the end-screen restart live outside the loop.
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (state.screen === 'title' && (k === '1' || k === '2' || k === 'enter')) {
    startMode(k === '2' ? 'daily' : 'expedition');
  } else if ((state.screen === 'complete' || state.screen === 'destroyed') && k === 'enter') {
    restart();
  }
});

// Fixed-step loop: the sim always advances in 1/60s slices.
let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.screen === 'playing') {
    acc += dt;
    while (acc >= 1 / 60) {
      game.step(1 / 60);
      acc -= 1 / 60;
    }
    consumeQueued(state, input, { onPause: togglePause });
    if (input.modeQueued) {
      const m = input.modeQueued;
      input.modeQueued = null;
      if (state.screen === 'title') startMode(m === '2' ? 'daily' : 'expedition');
    }
  } else if (state.screen === 'title') {
    state.clock += dt; // the title sky twinkles
    if (input.modeQueued) {
      const m = input.modeQueued;
      input.modeQueued = null;
      startMode(m === '2' ? 'daily' : 'expedition');
    }
  } else {
    consumeQueued(state, input, { onPause: togglePause });
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

// The shot hook: ?shot=action|play|end|start&seed=N stages a scene by
// playing the real game forward, renders one frame, and reports the
// assertions the playtest checks. No loop runs afterwards.
if (shotParam) {
  const shotGame = { state, step: (dt, inp) => driveStep(shotGame, inp) };
  if (shotParam !== 'start') {
    state.screen = 'playing';
    document.getElementById('status').textContent = `Staged shot: ${shotParam}`;
  }
  let result;
  try {
    result = stageShot(shotGame, shotParam);
  } catch (err) {
    result = { ok: false, where: String(err && err.message ? err.message : err) };
  }
  drawGame(ctx, state);
  window.__starlane = { state, game, input, result };
  window.__shotReady = { shot: shotParam, ...result };
} else {
  window.__starlane = { state, game, input };
  requestAnimationFrame(frame);
}
