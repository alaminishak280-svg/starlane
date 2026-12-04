// STARLANE — every tuning number lives here, so the game can be retuned
// without touching the logic. One sector, 12 worlds, 6 ores, 3 anomalies.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const SHIP = {
  radius: 14,
  thrustAccel: 150, // px/s^2 (Ion Drive multiplies by 1.35)
  thrustBurn: 4.5, // fuel per second of thrust
  turnRate: 3.4, // rad/s
  drag: 0.5, // velocity bleed per second — the ship drifts, never stops dead
  maxSpeed: 260,
};

export const FUEL = {
  max: 100,
  tankBonus: 60, // Big Tank upgrade
  start: 100,
  refuelRate: 26, // fuel per second while holding F at Orion Gate
  refuelCost: 0.4, // credits per unit of fuel (fractional — HUD rounds)
  autopilotRefuelAt: 45, // autopilot diverts to the Gate below this
};

export const HULL = { max: 100, stormDrain: 5 }; // hull per second inside the storm

export const STORM = {
  startX: -40, // wall starts just off the left edge
  speed: 1.5, // px/s in Expedition — a slow threat for a fast pilot
  bandWidth: 130, // glowing band drawn around the wall
};

export const SCAN = {
  range: 260, // Long Scanner adds 120
  longScannerBonus: 120,
  surveySeconds: 2.5, // hold E this long, within range, to survey a world
  surveyRange: 34, // extra px beyond a planet's radius
};

export const UPGRADES = [
  { key: '1', name: 'Big Tank', desc: '+60 max fuel', cost: 150 },
  { key: '2', name: 'Long Scanner', desc: '+120 scan range', cost: 120 },
  { key: '3', name: 'Ion Drive', desc: '+35% thrust', cost: 180 },
];

// The six ores: value is credits per tonne. Surveying a world banks
// its ore tonnage and pays tonnage x value.
export const ORES = [
  { name: 'Helium-3', short: 'He-3', value: 2.0, color: '#7fe7ff' },
  { name: 'Titanium', short: 'Ti', value: 2.6, color: '#c8ccd4' },
  { name: 'Water Ice', short: 'H2O', value: 1.4, color: '#9fd8ff' },
  { name: 'Platinum', short: 'Pt', value: 4.2, color: '#ffd76a' },
  { name: 'Xenocrystal', short: 'Xe', value: 6.0, color: '#c78bff' },
  { name: 'Voidglass', short: 'Vg', value: 8.0, color: '#ff7ad9' },
];

// The twelve worlds. Far Veil worlds are hidden (ghost "?" markers)
// until the Ancient Beacon wakes them on the charts.
export const PLANETS = [
  // Aurora Reach
  { name: 'Veyra', system: 'Aurora Reach', x: 300, y: 200, r: 30, ore: 0, tonnes: 52, color: '#4fc3f7', tint: '#0b3d5c' },
  { name: 'Keth-2', system: 'Aurora Reach', x: 430, y: 320, r: 26, ore: 1, tonnes: 44, color: '#ffb74d', tint: '#5c3a0b' },
  { name: 'Nara Prime', system: 'Aurora Reach', x: 540, y: 520, r: 34, ore: 2, tonnes: 58, color: '#81c784', tint: '#0b3d1e' },
  // Ember Belt
  { name: 'Solm', system: 'Ember Belt', x: 620, y: 242, r: 28, ore: 3, tonnes: 48, color: '#fff176', tint: '#5c4a0b' },
  { name: 'Pyrrha', system: 'Ember Belt', x: 760, y: 390, r: 24, ore: 4, tonnes: 40, color: '#ba68c8', tint: '#3d0b4d' },
  { name: 'Cinder', system: 'Ember Belt', x: 880, y: 540, r: 30, ore: 1, tonnes: 55, color: '#ff8a65', tint: '#5c1a0b' },
  { name: 'Havelock', system: 'Ember Belt', x: 700, y: 600, r: 26, ore: 0, tonnes: 46, color: '#4db6ac', tint: '#0b3d3a' },
  // Far Veil (hidden until the beacon)
  { name: 'Xanthe', system: 'Far Veil', x: 940, y: 180, r: 30, ore: 5, tonnes: 62, color: '#f06292', tint: '#4d0b24' },
  { name: 'Morvain', system: 'Far Veil', x: 1040, y: 420, r: 28, ore: 4, tonnes: 50, color: '#9575cd', tint: '#241040' },
  { name: 'Ilya-9', system: 'Far Veil', x: 860, y: 300, r: 24, ore: 3, tonnes: 42, color: '#ffd54f', tint: '#4d3a0b' },
  { name: 'Thessaly', system: 'Far Veil', x: 1150, y: 520, r: 32, ore: 2, tonnes: 60, color: '#64b5f6', tint: '#0b2d4d' },
  { name: 'Ostrum', system: 'Far Veil', x: 1120, y: 310, r: 26, ore: 5, tonnes: 48, color: '#e57373', tint: '#4d0b0b' },
];

// The three anomalies. Fly close to discover one: each changes the next move.
export const ANOMALIES = [
  { id: 'meridian', name: 'Derelict Freighter SS Meridian', x: 320, y: 460, r: 18, effect: 'fuel', amount: 40, blurb: 'SS Meridian holds 40 fuel in her tanks' },
  { id: 'beacon', name: 'Ancient Beacon', x: 990, y: 640, r: 18, effect: 'reveal', amount: 0, blurb: 'The beacon wakes — the Far Veil appears on your charts' },
  { id: 'gate', name: 'Far Veil Gate', x: 1190, y: 620, r: 18, effect: 'credits', amount: 150, blurb: 'The old gate pays a 150 cr salvage bonus' },
];

export const STATION = { name: 'Orion Gate', x: 170, y: 380, r: 26, dockRange: 84 };

export const TROPHIES = [
  { id: 'first', name: 'First Survey', desc: 'Survey your first world' },
  { id: 'six', name: '6 Worlds', desc: 'Survey 6 worlds' },
  { id: 'twelve', name: '12 Worlds', desc: 'Survey all 12 worlds' },
  { id: 'rich', name: '1000+ Credits', desc: 'Hold 1,000 credits at once' },
  { id: 'finder', name: 'Discoverer', desc: 'Wake the Ancient Beacon' },
];

export const BANNER_SECONDS = 8; // a discovery banner stays up this long
export const LOG_MAX = 7; // entries kept on screen
