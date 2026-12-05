// STARLANE — staged scenes for the screenshots. A stage plays the real
// game forward — real autopilot, real surveys, real fuel — at full speed,
// then freezes on the frame the screenshot needs. Nothing here fakes a
// number: every credit, trophy and log line was earned by the sim.
import { STATION } from './config.js';
import { anomalyTick, effectsTick, scanPulse, surveyTick } from './scan.js';
import { buyUpgrade, dockedAtGate, refuelTick, stormTick, surveyedCount } from './sector.js';
import { autopilotStep, setAutopilot, thrustStep } from './ship.js';

const STEP = 1 / 60;

// One fixed step of the real game, driven by a scripted input instead
// of the keyboard. The live loop calls the same code path.
export function driveStep(game, input) {
  const state = game.state;
  if (state.screen !== 'playing') return;
  state.clock += STEP;
  if (state.ship.autopilot) autopilotStep(state, STEP);
  else if (input.thrust || input.left || input.right) thrustStep(state, STEP, input);
  if (input.refuel) refuelTick(state, STEP);
  surveyTick(state, STEP, !!input.survey);
  anomalyTick(state);
  stormTick(state, STEP);
  effectsTick(state, STEP);
  state.docked = state.ship && Math.hypot(state.ship.x - STATION.x, state.ship.y - STATION.y) <= 84;
}

function runUntil(game, predicate, maxSeconds, inputFn) {
  const maxSteps = Math.ceil(maxSeconds * 60);
  for (let i = 0; i < maxSteps; i++) {
    const input = inputFn ? inputFn(game.state, i) : {};
    driveStep(game, input);
    if (predicate(game.state)) return { ok: true, steps: i + 1 };
  }
  return { ok: false, steps: maxSteps };
}

// Fly the autopilot to a target. Below 50 fuel it diverts to Orion
// Gate first and refuels — the same rule a careful pilot follows.
function flyTo(game, target, label) {
  const state = game.state;
  const goRefuel = () => {
    setAutopilot(state, STATION.x, STATION.y, 'station', null, 60);
    const arrived = runUntil(game, (s) => !s.ship.autopilot, 40);
    if (!arrived.ok) return false;
    const filled = runUntil(
      game,
      (s) => s.ship.fuel >= s.ship.maxFuel - 1 || s.credits < 1,
      30,
      () => ({ refuel: true }),
    );
    return filled.ok;
  };
  if (target.kind !== 'station' && state.ship.fuel < 50) {
    if (!goRefuel()) return { ok: false, where: `refuel before ${label}` };
  }
  setAutopilot(state, target.x, target.y, target.kind, target.ref, target.arrive);
  const arrived = runUntil(game, (s) => !s.ship.autopilot, 60);
  if (!arrived.ok) return { ok: false, where: `fly to ${label}` };
  return { ok: true };
}

function surveyPlanet(game, name) {
  const state = game.state;
  const planet = state.planets.find((p) => p.name === name);
  if (!planet) return { ok: false, where: `no planet ${name}` };
  if (planet.surveyed) return { ok: true, skipped: true };
  const flew = flyTo(game, { x: planet.x, y: planet.y, kind: 'planet', ref: planet, arrive: planet.r + 34 }, name);
  if (!flew.ok) return flew;
  scanPulse(state); // the pilot scans on arrival, as a player would
  const done = runUntil(game, () => planet.surveyed, 12, () => ({ survey: true }));
  if (!done.ok) return { ok: false, where: `survey ${name}` };
  return { ok: true };
}

function flyToAnomaly(game, id) {
  const state = game.state;
  const a = state.anomalies.find((x) => x.id === id);
  if (!a) return { ok: false, where: `no anomaly ${id}` };
  if (a.found) return { ok: true, skipped: true };
  return flyTo(game, { x: a.x, y: a.y, kind: 'anomaly', ref: a, arrive: 46 }, a.name);
}

// The cover: mid-game, 7 of 12 worlds surveyed, the Ancient Beacon
// discovery banner landing while the ship surveys Xanthe, a scan pulse
// ringing out, the storm wall at the left edge. No zeros, no modal.
function stageAction(game) {
  const order = ['Veyra', 'Keth-2', 'Solm', 'Pyrrha', 'Cinder', 'Havelock'];
  for (const name of order) {
    const r = surveyPlanet(game, name);
    if (!r.ok) return { ok: false, ...r };
  }
  let r = flyToAnomaly(game, 'meridian');
  if (!r.ok) return { ok: false, ...r };
  r = flyToAnomaly(game, 'beacon');
  if (!r.ok) return { ok: false, ...r };
  r = surveyPlanet(game, 'Xanthe');
  if (!r.ok) return { ok: false, ...r };
  const state = game.state;
  // A fresh scan pulse at the ship, so the cover shows the survey ping.
  state.scanPulses.push({ x: state.ship.x, y: state.ship.y, r: 16, max: 130 });
  const xanthe = state.planets.find((p) => p.name === 'Xanthe');
  const nearXanthe = Math.hypot(state.ship.x - xanthe.x, state.ship.y - xanthe.y) < 130;
  const checks = {
    surveyed7: surveyedCount(state) === 7,
    banner: !!state.banner && state.banner.title.includes('BEACON'),
    nearXanthe,
    stormAtEdge: state.stormX < 200,
    playing: state.screen === 'playing',
    creditsPositive: state.credits > 0,
  };
  return { ok: Object.values(checks).every(Boolean), checks, credits: Math.round(state.credits) };
}

// Docked at Orion Gate: 7 worlds done, Big Tank bought, the tank
// refilling — the upgrades panel and the refuel economy on screen.
// The old staging showed a second survey ring; the upgrades were
// invisible in every screenshot, and they are a whole game system.
function stagePlay(game) {
  const base = stageAction(game);
  if (!base.ok) return base;
  const state = game.state;
  const flew = flyTo(game, { x: STATION.x, y: STATION.y, kind: 'station', ref: null, arrive: 60 }, 'Orion Gate');
  if (!flew.ok) return { ok: false, ...flew };
  if (!dockedAtGate(state)) return { ok: false, where: 'not docked at Orion Gate' };
  if (!buyUpgrade(state, 0)) return { ok: false, where: 'Big Tank purchase failed' };
  const filled = runUntil(
    game,
    (s) => s.ship.fuel >= s.ship.maxFuel - 1 || s.credits < 1,
    30,
    () => ({ refuel: true }),
  );
  if (!filled.ok) return { ok: false, where: 'refuel to full at Orion Gate' };
  const checks = {
    surveyed7: surveyedCount(state) === 7,
    docked: dockedAtGate(state),
    tankOwned: state.upgrades[0].owned,
    tankBigger: state.ship.maxFuel === 160,
    fuelNearFull: state.ship.fuel >= state.ship.maxFuel - 1,
    creditsPositive: state.credits > 0,
    playing: state.screen === 'playing',
  };
  return { ok: Object.values(checks).every(Boolean), checks, credits: Math.round(state.credits) };
}

// The finish: from the Gate, the last five worlds, the gate anomaly
// on the way, every trophy lit, mission complete.
function stageEnd(game) {
  const base = stagePlay(game);
  if (!base.ok) return base;
  for (const name of ['Morvain', 'Ilya-9']) {
    const r = surveyPlanet(game, name);
    if (!r.ok) return { ok: false, ...r };
  }
  const gate = flyToAnomaly(game, 'gate');
  if (!gate.ok) return { ok: false, ...gate };
  for (const name of ['Nara Prime', 'Thessaly', 'Ostrum']) {
    const r = surveyPlanet(game, name);
    if (!r.ok) return { ok: false, ...r };
  }
  const state = game.state;
  const checks = {
    surveyed12: surveyedCount(state) === 12,
    complete: state.screen === 'complete',
    farVeilRevealed: state.planets.every((p) => !p.hidden),
    allTrophies: state.trophies.every((t) => t.earned),
    creditsOver1000: state.credits >= 1000,
  };
  return { ok: Object.values(checks).every(Boolean), checks, credits: Math.round(state.credits), ore: state.oreTonnes };
}

// The title screen: both modes, controls, best run.
function stageStart(game) {
  const state = game.state;
  return {
    ok: state.screen === 'title',
    checks: { title: state.screen === 'title' },
  };
}

export const STAGES = { action: stageAction, play: stagePlay, end: stageEnd, start: stageStart };

export function stageShot(game, name) {
  const fn = STAGES[name];
  if (!fn) return { ok: false, where: `unknown shot ${name}` };
  return fn(game);
}
