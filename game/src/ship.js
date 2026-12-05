// STARLANE — ship physics (thrust + drift) and the autopilot.
// Autopilot uses a PD velocity controller with retro-burn braking:
// it aims for a speed that falls to zero at the target, so it arrives
// slow and close instead of oscillating past the planet forever.
import { CANVAS_H, CANVAS_W, SHIP, STATION } from './config.js';

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// Manual flight: W/Up thrusts (and burns fuel), A/D turn. Velocity
// bleeds through drag but never stops dead — the ship always drifts.
export function thrustStep(state, dt, input) {
  const ship = state.ship;
  if (input.left) ship.angle -= SHIP.turnRate * dt;
  if (input.right) ship.angle += SHIP.turnRate * dt;
  ship.thrusting = false;
  if (input.thrust && ship.fuel > 0) {
    const a = SHIP.thrustAccel * state.thrustMul;
    ship.vx += Math.cos(ship.angle) * a * dt;
    ship.vy += Math.sin(ship.angle) * a * dt;
    ship.fuel = Math.max(0, ship.fuel - 4.5 * dt);
    ship.thrusting = true;
  }
  integrate(state, dt);
}

export function autopilotStep(state, dt) {
  const ship = state.ship;
  const target = ship.autopilot;
  if (!target) return false;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const arriveAt = target.arrive ?? 40;
  if (dist < arriveAt && speed < 55) {
    ship.vx *= 0.4; ship.vy *= 0.4;
    ship.autopilot = null;
    ship.thrusting = false;
    return true; // arrived
  }
  // Steer around anything solid that is not the destination: a straight
  // line across the sector crosses planets, and a bounce bleeds the
  // speed (and the fuel) the leg needs. A planet ahead of the ship adds
  // a perpendicular push, stronger the closer it is.
  let dirX = dx / (dist || 1);
  let dirY = dy / (dist || 1);
  const obstacles = [];
  for (const p of state.planets) {
    if (!p.hidden && target.ref !== p) obstacles.push({ x: p.x, y: p.y, r: p.r });
  }
  if (target.kind !== 'station') obstacles.push({ x: STATION.x, y: STATION.y, r: STATION.r });
  for (const o of obstacles) {
    const ox = o.x - ship.x;
    const oy = o.y - ship.y;
    const od = Math.hypot(ox, oy);
    const clearance = o.r + 55;
    if (od > clearance + 60 || od < 1) continue;
    const ahead = (ox * dirX + oy * dirY) / od;
    if (ahead < 0.2) continue;
    const strength = (1 - od / (clearance + 60)) * 1.8;
    const perpX = -dirY;
    const perpY = dirX;
    const side = (ox * perpX + oy * perpY) >= 0 ? 1 : -1;
    dirX -= perpX * side * strength;
    dirY -= perpY * side * strength;
  }
  const dirLen = Math.hypot(dirX, dirY) || 1;
  dirX /= dirLen;
  dirY /= dirLen;
  // Desired speed: fast far away, bleeding to a crawl at the target.
  // The square root is the retro-burn: braking distance grows with speed.
  const wantSpeed = Math.min(SHIP.maxSpeed, Math.sqrt(2 * 95 * Math.max(0, dist - arriveAt)) + 26);
  const wantVx = dirX * wantSpeed;
  const wantVy = dirY * wantSpeed;
  let ax = wantVx - ship.vx;
  let ay = wantVy - ship.vy;
  const aMag = Math.hypot(ax, ay);
  const aMax = SHIP.thrustAccel * state.thrustMul;
  if (aMag > aMax) { ax = (ax / aMag) * aMax; ay = (ay / aMag) * aMax; }
  if (aMag > 6 && ship.fuel > 0) {
    ship.angle = Math.atan2(ay, ax);
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    ship.fuel = Math.max(0, ship.fuel - 4.5 * dt);
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
  }
  integrate(state, dt);
  return false;
}

function integrate(state, dt) {
  const ship = state.ship;
  const bleed = Math.exp(-SHIP.drag * dt);
  ship.vx *= bleed;
  ship.vy *= bleed;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The sector's edge is a soft wall: bounce, don't stick.
  if (ship.x < 16) { ship.x = 16; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > CANVAS_W - 16) { ship.x = CANVAS_W - 16; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 48) { ship.y = 48; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > CANVAS_H - 16) { ship.y = CANVAS_H - 16; ship.vy = -Math.abs(ship.vy) * 0.4; }
  // Planets are solid: a soft bounce bleeds speed, so an arrival
  // leaves the ship slow and close, ready to survey.
  for (const p of state.planets) {
    if (p.hidden) continue;
    const dx = ship.x - p.x;
    const dy = ship.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = p.r + SHIP.radius;
    if (d < min && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = p.x + nx * min;
      ship.y = p.y + ny * min;
      const radial = ship.vx * nx + ship.vy * ny;
      if (radial < 0) {
        ship.vx -= radial * nx * 1.3;
        ship.vy -= radial * ny * 1.3;
        ship.vx *= 0.7; ship.vy *= 0.7;
      }
    }
  }
  // Orion Gate is solid too.
  const sdx = ship.x - STATION.x;
  const sdy = ship.y - STATION.y;
  const sd = Math.hypot(sdx, sdy);
  const smin = STATION.r + SHIP.radius;
  if (sd < smin && sd > 0.01) {
    ship.x = STATION.x + (sdx / sd) * smin;
    ship.y = STATION.y + (sdy / sd) * smin;
    ship.vx *= 0.6; ship.vy *= 0.6;
  }
  // The flight trail: one point every few px, the last 40 kept.
  // Both the live loop and the staged shots move through integrate().
  const trail = state.trail;
  const lastPt = trail[trail.length - 1];
  if (!lastPt || Math.hypot(ship.x - lastPt.x, ship.y - lastPt.y) >= 8) {
    trail.push({ x: ship.x, y: ship.y });
    if (trail.length > 40) trail.shift();
  }
}

export function setAutopilot(state, x, y, kind, ref, arrive) {
  state.ship.autopilot = { x, y, kind, ref, arrive };
  state.survey = null;
}

export function clearAutopilot(state) {
  state.ship.autopilot = null;
}
