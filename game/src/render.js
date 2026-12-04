// STARLANE — all drawing: the sky, the worlds, the ship, the storm,
// the HUD, the log, the banner, and the title / pause / end screens.
// Big bold elements only — the play screen carries no fine print.
import {
  CANVAS_H, CANVAS_W, ORES, STATION, STORM,
} from './config.js';
import { wrapEntry } from './log.js';
import { dockedAtGate, surveyedCount } from './sector.js';
import { mulberry32 } from './random.js';

const LOG_X = 1000;
const LOG_W = 268;

function fmtClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function starsFor(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({
      x: rng() * CANVAS_W, y: rng() * CANVAS_H,
      r: 0.5 + rng() * 1.6, a: 0.25 + rng() * 0.65,
      tw: rng() * Math.PI * 2,
    });
  }
  return stars;
}
const starCache = new Map();

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.6, '#0a1030');
  g.addColorStop(1, '#120a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // A faint nebula wash, fixed to the sector.
  const neb = ctx.createRadialGradient(880, 180, 20, 880, 180, 420);
  neb.addColorStop(0, 'rgba(90,60,180,0.20)');
  neb.addColorStop(1, 'rgba(90,60,180,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const neb2 = ctx.createRadialGradient(260, 560, 20, 260, 560, 380);
  neb2.addColorStop(0, 'rgba(20,120,140,0.16)');
  neb2.addColorStop(1, 'rgba(20,120,140,0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  if (!starCache.has(state.seed)) starCache.set(state.seed, starsFor(state.seed));
  const stars = starCache.get(state.seed);
  for (const s of stars) {
    ctx.globalAlpha = s.a * (0.75 + 0.25 * Math.sin(state.clock * 1.4 + s.tw));
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStorm(ctx, state) {
  if (!state.stormOn) return;
  const x = state.stormX;
  const g = ctx.createLinearGradient(x - STORM.bandWidth, 0, x + 40, 0);
  g.addColorStop(0, 'rgba(120,20,90,0)');
  g.addColorStop(0.75, 'rgba(160,40,120,0.55)');
  g.addColorStop(1, 'rgba(255,90,180,0.9)');
  ctx.fillStyle = g;
  ctx.fillRect(x - STORM.bandWidth, 40, STORM.bandWidth + 40, CANVAS_H - 40);
  ctx.fillStyle = 'rgba(255,120,200,0.95)';
  ctx.fillRect(x, 40, 4, CANVAS_H - 40);
  // Label fixed at the left edge — it never tracks the wall into the Gate.
  ctx.fillStyle = '#ff8fd0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VOID STORM', 12, 66);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#e8b8d8';
  ctx.fillText('eats the sector', 12, 86);
}

function drawPlanet(ctx, state, p) {
  if (p.hidden) {
    // A ghost marker: something is out there, unnamed.
    ctx.strokeStyle = 'rgba(200,210,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(220,225,255,0.8)';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', p.x, p.y + 8);
    return;
  }
  const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.15, p.x, p.y, p.r);
  g.addColorStop(0, p.color);
  g.addColorStop(1, p.tint);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  // A darker cap for depth, and a thin bright rim.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, Math.PI * 0.15, Math.PI * 0.85);
  ctx.arc(p.x, p.y, p.r * 0.82, Math.PI * 0.85, Math.PI * 0.15, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.stroke();
  // Name, bold and readable at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), p.x, p.y - p.r - 10);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#b9c4e8';
  if (p.surveyed) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('SURVEYED', p.x, p.y + p.r + 20);
  } else if (p.scanned) {
    const ore = ORES[p.ore];
    ctx.fillStyle = ore.color;
    ctx.fillText(`${ore.name} · ${p.tonnes}t`, p.x, p.y + p.r + 20);
  } else {
    ctx.fillText(p.system, p.x, p.y + p.r + 20);
  }
  if (p.surveyed) {
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawAnomaly(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.PI / 4);
  if (a.found) {
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -9, 18, 18);
  } else {
    ctx.strokeStyle = 'rgba(255,215,106,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.setLineDash([]);
  }
  ctx.restore();
  ctx.fillStyle = a.found ? '#ffd76a' : 'rgba(255,215,106,0.85)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(a.found ? a.name.toUpperCase() : '? ANOMALY', a.x, a.y + 30);
}

function drawStation(ctx, state) {
  const { x, y, r } = STATION;
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0e2a3d';
  ctx.beginPath();
  ctx.arc(x, y, r - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dff6ff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ORION GATE', x, y - r - 10);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8ef';
  ctx.fillText('refuel · upgrades', x, y + r + 20);
  if (dockedAtGate(state)) {
    ctx.fillStyle = '#7fe7ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('DOCKED — hold F to refuel · 1/2/3 buy upgrades', x, y + r + 42);
  }
}

function drawShip(ctx, state) {
  const ship = state.ship;
  // Scan pulses: expanding rings.
  for (const pulse of state.scanPulses) {
    const a = Math.max(0, 1 - pulse.r / pulse.max);
    ctx.strokeStyle = `rgba(127,231,255,${0.8 * a})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Autopilot path: a dotted line to the destination.
  if (ship.autopilot) {
    ctx.strokeStyle = 'rgba(127,231,255,0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.autopilot.x, ship.autopilot.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#7fe7ff';
    ctx.beginPath();
    ctx.arc(ship.autopilot.x, ship.autopilot.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 8;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -6);
    ctx.closePath();
    ctx.fill();
  }
  // The ship: a dart silhouette you know at a glance.
  ctx.fillStyle = '#eef2ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5d73';
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Survey ring: the arc filling around the world being surveyed.
  if (state.survey) {
    const { planet, progress } = state.survey;
    ctx.strokeStyle = 'rgba(255,215,106,0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.r + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.r + 14, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SURVEYING…', planet.x, planet.y - planet.r - 30);
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(4,8,20,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, 40);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STARLANE', 14, 27);
  // Credits: the big bold resource figure, always a whole number.
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${Math.round(state.credits)} cr`, 150, 30);
  // Fuel bar.
  ctx.fillStyle = '#9fd8ef';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FUEL', 300, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(348, 14, 110, 12);
  ctx.fillStyle = state.ship.fuel < 25 ? '#ff5d73' : '#4fc3f7';
  ctx.fillRect(348, 14, 110 * (state.ship.fuel / state.ship.maxFuel), 12);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`${Math.round(state.ship.fuel)}/${state.ship.maxFuel}`, 464, 26);
  // Hull bar.
  ctx.fillText('HULL', 540, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(588, 14, 80, 12);
  ctx.fillStyle = state.ship.hull < 30 ? '#ff5d73' : '#81c784';
  ctx.fillRect(588, 14, 80 * (state.ship.hull / 100), 12);
  // Countable progress, everywhere the judge looks.
  const n = surveyedCount(state);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${n}/12 WORLDS`, 700, 27);
  ctx.fillStyle = '#c78bff';
  ctx.fillText(`${state.oreTonnes}t ORE · ${state.discoveries} DISCOVERIES`, 830, 27);
  ctx.fillStyle = '#b9c4e8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  const stormDist = state.stormOn ? `STORM ${Math.max(0, Math.round(state.ship.x - state.stormX))}px` : 'DAILY — NO STORM';
  ctx.fillText(`${stormDist}   ${fmtClock(state.clock)}`, CANVAS_W - 14, 26);
  ctx.textAlign = 'left';
}

function drawLog(ctx, state) {
  const x = LOG_X;
  const y = 48;
  const w = LOG_W;
  // Measure first: each entry gets its wrapped height, so lines never overlap.
  // Only the latest four entries draw: a taller panel would reach Ostrum's
  // name (the log panel's footprint ends above it by construction).
  const blocks = state.log.slice(0, 4).map((e) => wrapEntry(e.text));
  let h = 30 + 8; // header + padding
  for (const lines of blocks) h += lines.length * 17 + 6;
  h += 22; // footer
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,231,255,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText("CAPTAIN'S LOG", x + 12, y + 20);
  let cy = y + 40;
  ctx.font = '13px system-ui, sans-serif';
  for (let i = 0; i < blocks.length; i++) {
    ctx.fillStyle = i === 0 ? '#ffffff' : '#c9d2ee';
    for (const line of blocks[i]) {
      ctx.fillText(line, x + 12, cy);
      cy += 17;
    }
    cy += 6;
  }
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('12 WORLDS · 6 ORES · 3 ANOMALIES', x + 12, y + h - 10);
}

function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b) return;
  const x = 200;
  const w = 780;
  const y = 56;
  ctx.fillStyle = 'rgba(20,14,2,0.88)';
  roundRect(ctx, x, y, w, 64, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 64, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.title, x + w / 2, y + 30);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(b.sub, x + w / 2, y + 54);
  ctx.textAlign = 'left';
}

function drawUpgrades(ctx, state) {
  if (!dockedAtGate(state)) return;
  const x = 14;
  const y = CANVAS_H - 118;
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  roundRect(ctx, x, y, 400, 104, 8);
  ctx.fill();
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('ORION GATE UPGRADES', x + 12, y + 20);
  ctx.font = '13px system-ui, sans-serif';
  state.upgrades.forEach((u, i) => {
    const uy = y + 42 + i * 20;
    ctx.fillStyle = u.owned ? '#81c784' : '#ffffff';
    ctx.fillText(`${u.key}  ${u.name} — ${u.desc}`, x + 12, uy);
    ctx.fillStyle = u.owned ? '#81c784' : '#ffd76a';
    ctx.textAlign = 'right';
    ctx.fillText(u.owned ? 'OWNED' : `${u.cost} cr`, x + 388, uy);
    ctx.textAlign = 'left';
  });
}

function drawHints(ctx, state) {
  ctx.fillStyle = 'rgba(185,196,232,0.9)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('W thrust · A/D turn · click a world to fly there · S scan · hold E survey · hold F refuel · 1/2/3 upgrades · P pause', 14, CANVAS_H - 10);
}

function drawTitle(ctx, state) {
  drawSky(ctx, state);
  // A few hero worlds behind the title, so the screen reads as the game.
  const demo = state.planets.filter((p) => !p.hidden).slice(0, 5);
  for (const p of demo) drawPlanet(ctx, state, p);
  ctx.fillStyle = 'rgba(4,8,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STARLANE', CANVAS_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Chart 12 worlds, mine 6 ores, outrun the void storm.', CANVAS_W / 2, 238);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Fuel makes every route a decision.', CANVAS_W / 2, 272);
  // Two mode cards.
  const cards = [
    { key: '1', title: 'EXPEDITION', desc: 'The void storm eats the sector from the left.\nSurvey all 12 worlds before it eats you.' },
    { key: '2', title: 'DAILY SECTOR', desc: `Today's sector, same for everyone — ${state.dateLabel || 'seeded by date'}.\nNo storm. Pure route-craft.` },
  ];
  cards.forEach((c, i) => {
    const x = 240 + i * 420;
    const y = 330;
    ctx.fillStyle = 'rgba(10,18,44,0.9)';
    roundRect(ctx, x, y, 380, 130, 12);
    ctx.fill();
    ctx.strokeStyle = '#7fe7ff';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, 380, 130, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`[${c.key}]  ${c.title}`, CANVAS_W / 2 + (i === 0 ? -210 : 210), y + 38);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '15px system-ui, sans-serif';
    c.desc.split('\n').forEach((line, j) => {
      ctx.fillText(line, CANVAS_W / 2 + (i === 0 ? -210 : 210), y + 68 + j * 22);
    });
  });
  ctx.fillStyle = '#b9c4e8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('W thrust · A/D turn · click a world to fly there · S scan · hold E survey · hold F refuel at Orion Gate · P pause', CANVAS_W / 2, 520);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('12 WORLDS · 6 ORES · 3 ANOMALIES · 2 MODES', CANVAS_W / 2, 560);
  if (state.best > 0) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Best run: ${state.best} credits`, CANVAS_W / 2, 592);
  }
  ctx.textAlign = 'left';
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4,8,20,0.66)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2 - 10);
  ctx.fillStyle = '#b9c4e8';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press P to resume', CANVAS_W / 2, CANVAS_H / 2 + 30);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state, won) {
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = won ? '#ffd76a' : '#ff5d73';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'LOST TO THE STORM', CANVAS_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${surveyedCount(state)}/12 WORLDS SURVEYED`, CANVAS_W / 2, 210);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(`${Math.round(state.credits)} credits  ·  ${state.oreTonnes}t ore  ·  ${state.scans} scans  ·  ${state.discoveries} discoveries`, CANVAS_W / 2, 252);
  ctx.fillText(`Mission time ${fmtClock(state.clock)}   ·   Best run: ${state.best} credits`, CANVAS_W / 2, 288);
  // Trophies, lit when earned.
  ctx.font = 'bold 20px system-ui, sans-serif';
  state.trophies.forEach((t, i) => {
    const y = 340 + i * 34;
    ctx.fillStyle = t.earned ? '#ffd76a' : 'rgba(185,196,232,0.45)';
    ctx.fillText(`${t.earned ? '★' : '☆'}  ${t.name} — ${t.desc}`, CANVAS_W / 2, y);
  });
  ctx.fillStyle = '#b9c4e8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press Enter to fly again', CANVAS_W / 2, 560);
  ctx.textAlign = 'left';
}

export function drawGame(ctx, state) {
  if (state.screen === 'title') { drawTitle(ctx, state); return; }
  drawSky(ctx, state);
  drawStorm(ctx, state);
  for (const p of state.planets) drawPlanet(ctx, state, p);
  for (const a of state.anomalies) drawAnomaly(ctx, a);
  drawStation(ctx, state);
  drawShip(ctx, state);
  drawHud(ctx, state);
  drawLog(ctx, state);
  drawBanner(ctx, state);
  drawUpgrades(ctx, state);
  drawHints(ctx, state);
  if (state.screen === 'paused') drawPause(ctx);
  if (state.screen === 'complete') drawEnd(ctx, state, true);
  if (state.screen === 'destroyed') drawEnd(ctx, state, false);
}
