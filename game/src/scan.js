// STARLANE — scan (reveal what a world holds) and survey (hold E,
// mine the ore, bank the credits). Anomalies are found by flying close.
import { ORES, SCAN } from './config.js';
import { addLog } from './log.js';
import { checkTrophies, earnTrophy, saveBest, showBanner, surveyedCount } from './sector.js';

// S fires a scan pulse: every unhidden world inside scanner range
// shows its name and its ore on the chart.
export function scanPulse(state) {
  const ship = state.ship;
  state.scanPulses.push({ x: ship.x, y: ship.y, r: 12, max: state.scanRange });
  let found = 0;
  for (const p of state.planets) {
    if (p.hidden || p.scanned) continue;
    const d = Math.hypot(p.x - ship.x, p.y - ship.y);
    if (d <= state.scanRange + p.r) {
      p.scanned = true;
      found++;
    }
  }
  if (found > 0) {
    state.scans += found;
    addLog(state, `Scan complete: ${found} world${found > 1 ? 's' : ''} charted.`);
  }
  return found;
}

function nearestSurveyable(state) {
  const ship = state.ship;
  let best = null;
  let bestD = Infinity;
  for (const p of state.planets) {
    if (p.hidden || p.surveyed) continue;
    const d = Math.hypot(p.x - ship.x, p.y - ship.y) - p.r;
    if (d <= SCAN.surveyRange && d < bestD) { best = p; bestD = d; }
  }
  return best;
}

// Hold E beside a world: the ring fills, then the survey lands.
export function surveyTick(state, dt, holding) {
  const planet = nearestSurveyable(state);
  if (!holding || !planet) {
    state.survey = null;
    return false;
  }
  if (!state.survey || state.survey.planet !== planet) {
    state.survey = { planet, progress: 0 };
  }
  state.survey.progress += dt / SCAN.surveySeconds;
  if (state.survey.progress >= 1) {
    completeSurvey(state, planet);
    state.survey = null;
    return true;
  }
  return false;
}

function completeSurvey(state, planet) {
  planet.surveyed = true;
  const ore = ORES[planet.ore];
  const pay = Math.round(planet.tonnes * ore.value);
  state.credits += pay;
  state.oreTonnes += planet.tonnes;
  state.cargo[planet.ore] += planet.tonnes;
  state.surveyedCount = surveyedCount(state);
  // A survey pings the chart: a scan pulse marks the moment.
  state.scanPulses.push({ x: planet.x, y: planet.y, r: planet.r, max: planet.r + 90 });
  addLog(state, `Surveyed ${planet.name}: ${planet.tonnes}t ${ore.name}, +${pay} cr.`);
  checkTrophies(state);
  if (state.surveyedCount >= 12) {
    state.screen = 'complete';
    saveBest(state);
    addLog(state, 'All 12 worlds surveyed. Mission complete.');
  }
  return pay;
}

// Flying within range of an anomaly discovers it. Each one changes
// the next move: fuel, a revealed sector, or a salvage bonus.
export function anomalyTick(state) {
  const ship = state.ship;
  for (const a of state.anomalies) {
    if (a.found) continue;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d > 70) continue;
    a.found = true;
    state.discoveries += 1;
    if (a.effect === 'fuel') {
      ship.fuel = Math.min(ship.maxFuel, ship.fuel + a.amount);
      addLog(state, `${a.blurb} (+${a.amount} fuel).`);
      showBanner(state, 'DERELICT FREIGHTER FOUND', a.blurb);
    } else if (a.effect === 'reveal') {
      for (const p of state.planets) if (p.system === 'Far Veil') p.hidden = false;
      earnTrophy(state, 'finder');
      addLog(state, `${a.blurb} — 5 new worlds.`);
      showBanner(state, 'ANCIENT BEACON AWAKENS', 'The Far Veil appears on your charts');
    } else if (a.effect === 'credits') {
      state.credits += a.amount;
      addLog(state, `${a.blurb} (+${a.amount} cr).`);
      showBanner(state, 'FAR VEIL GATE FOUND', a.blurb);
    }
  }
}

// Scan pulses expand and fade; the banner expires on the mission clock.
export function effectsTick(state, dt) {
  for (const pulse of state.scanPulses) pulse.r += 260 * dt;
  state.scanPulses = state.scanPulses.filter((p) => p.r < p.max);
  if (state.banner && state.clock > state.banner.until) state.banner = null;
}
