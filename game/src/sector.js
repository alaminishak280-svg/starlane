// STARLANE — the sector: planets, the station, the storm, and the
// pilot's ledger (credits, fuel, hull, ore, trophies). One state object
// carries the whole run; every other module reads and writes it.
import {
  ANOMALIES, CANVAS_W, FUEL, HULL, ORES, PLANETS, SCAN,
  STATION, STORM, TROPHIES, UPGRADES,
} from './config.js';
import { addLog } from './log.js';
import { dailySeed, mulberry32 } from './random.js';

export function createGame(mode, seed = 1, dateLabel = '') {
  const rng = mulberry32(seed);
  // A daily sector shuffles which ore each world holds; expedition
  // keeps the charted assignment. Either way the same seed replays.
  const oreOrder = ORES.map((_, i) => i);
  if (mode === 'daily') {
    for (let i = oreOrder.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [oreOrder[i], oreOrder[j]] = [oreOrder[j], oreOrder[i]];
    }
  }
  const planets = PLANETS.map((p, i) => ({
    ...p,
    ore: mode === 'daily' ? oreOrder[p.ore] : p.ore,
    tonnes: p.tonnes + Math.floor(rng() * 9) - 4,
    scanned: false,
    surveyed: false,
    hidden: p.system === 'Far Veil',
  }));
  const state = {
    mode, // 'expedition' | 'daily'
    seed,
    dateLabel,
    screen: 'title', // title | playing | paused | complete | destroyed
    clock: 0,
    stormX: STORM.startX,
    stormOn: mode === 'expedition',
    credits: 0,
    oreTonnes: 0,
    cargo: [0, 0, 0, 0, 0, 0], // tonnes banked per ore, in ORES order
    trail: [], // recent ship positions — the flight trail on screen
    discoveries: 0,
    scans: 0,
    surveyedCount: 0,
    ship: {
      x: STATION.x + 70, y: STATION.y, vx: 0, vy: 0, angle: 0,
      fuel: FUEL.start, maxFuel: FUEL.max, hull: HULL.max,
      autopilot: null, // { x, y, kind, ref } — a clicked destination
      thrusting: false,
    },
    planets,
    anomalies: ANOMALIES.map((a) => ({ ...a, found: false })),
    upgrades: UPGRADES.map((u) => ({ ...u, owned: false })),
    scanRange: SCAN.range,
    thrustMul: 1,
    log: [],
    trophies: TROPHIES.map((t) => ({ ...t, earned: false })),
    banner: null, // { title, sub, until }
    scanPulses: [], // expanding rings: { x, y, r, max }
    survey: null, // { planet, progress } while E is held on a world
    docked: false,
    best: 0,
    shot: null, // set by the staging hook, never by play
  };
  try {
    state.best = Number(localStorage.getItem('starlane-best') || 0) || 0;
  } catch { state.best = 0; }
  addLog(state, 'Survey ship Starlane cleared Orion Gate.');
  addLog(state, 'Chart 12 worlds. Mind the storm.');
  return state;
}

export function startDaily(date = new Date()) {
  const { seed, label } = dailySeed(date);
  return createGame('daily', seed, label);
}

export function surveyedCount(state) {
  return state.planets.filter((p) => p.surveyed).length;
}

export function maxFuel(state) {
  return state.ship.maxFuel;
}

export function scanRange(state) {
  return state.scanRange;
}

export function dockedAtGate(state) {
  const dx = state.ship.x - STATION.x;
  const dy = state.ship.y - STATION.y;
  return Math.hypot(dx, dy) <= STATION.dockRange;
}

// Hold F at Orion Gate: fuel flows in, credits flow out (fractional —
// the HUD rounds for display, the ledger keeps the exact figure).
export function refuelTick(state, dt) {
  const ship = state.ship;
  if (!dockedAtGate(state) || ship.fuel >= ship.maxFuel) return false;
  const want = Math.min(FUEL.refuelRate * dt, ship.maxFuel - ship.fuel);
  const cost = want * FUEL.refuelCost;
  if (state.credits < cost) return false;
  ship.fuel += want;
  state.credits -= cost;
  return true;
}

export function buyUpgrade(state, index) {
  const up = state.upgrades[index];
  if (!up || up.owned) return false;
  if (!dockedAtGate(state)) return false;
  if (state.credits < up.cost) return false;
  state.credits -= up.cost;
  up.owned = true;
  if (index === 0) {
    state.ship.maxFuel += 60;
    state.ship.fuel = Math.min(state.ship.maxFuel, state.ship.fuel + 60);
  }
  if (index === 1) state.scanRange += 120;
  if (index === 2) state.thrustMul = 1.35;
  addLog(state, `${up.name} installed at Orion Gate.`);
  return true;
}

export function earnTrophy(state, id) {
  const t = state.trophies.find((x) => x.id === id);
  if (t && !t.earned) {
    t.earned = true;
    addLog(state, `Trophy earned: ${t.name}.`);
  }
}

export function checkTrophies(state) {
  const n = surveyedCount(state);
  if (n >= 1) earnTrophy(state, 'first');
  if (n >= 6) earnTrophy(state, 'six');
  if (n >= 12) earnTrophy(state, 'twelve');
  if (state.credits >= 1000) earnTrophy(state, 'rich');
}

// The void storm eats the sector from the left. Inside it the hull drains.
export function stormTick(state, dt) {
  if (!state.stormOn || state.screen !== 'playing') return;
  state.stormX += STORM.speed * dt;
  const ship = state.ship;
  if (ship.x < state.stormX + 24) {
    ship.hull -= HULL.stormDrain * dt;
    if (ship.hull <= 0) {
      ship.hull = 0;
      state.screen = 'destroyed';
      addLog(state, 'Starlane lost to the void storm.');
    }
  }
  if (state.stormX > CANVAS_W) state.stormX = CANVAS_W;
}

export function showBanner(state, title, sub) {
  state.banner = { title, sub, until: state.clock + 8 };
}

export function saveBest(state) {
  const score = Math.round(state.credits);
  if (score > state.best) {
    state.best = score;
    try { localStorage.setItem('starlane-best', String(score)); } catch { /* private mode */ }
  }
}
