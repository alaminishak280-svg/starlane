# STARLANE — chart 12 worlds, mine 6 ores, outrun the void storm

[![Make the best space exploration game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/alaminishak280-svg/starlane/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/alaminishak280-svg/starlane/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Pilot a survey ship across one sector of space. Scan worlds to learn what they hold, dock slow and survey them for ore and credits, and find the three anomalies. **Fuel makes every route a decision**: thrust costs fuel, the void storm eats the sector from the left, and Orion Gate is the only place to refuel and buy upgrades.

- **12 worlds** in 3 systems: Aurora Reach (Veyra, Keth-2, Nara Prime), Ember Belt (Solm, Pyrrha, Cinder, Havelock), and the **hidden Far Veil** (Xanthe, Morvain, Ilya-9, Thessaly, Ostrum — ghost "?" markers until the Ancient Beacon wakes them on your charts)
- **6 ores** — Helium-3, Titanium, Water Ice, Platinum, Xenocrystal, Voidglass — different values, shown as coloured cargo on screen
- **3 anomalies that change the next move:** Derelict Freighter SS Meridian (+40 fuel), Ancient Beacon (reveals the 5 Far Veil worlds), Far Veil Gate (+150 cr bonus)
- **2 modes:** Expedition (void storm advances from the left, hull drains inside it) and Daily Sector (today's date-seeded sector, same for everyone, no storm)
- **3 upgrades** at Orion Gate: Big Tank +60 fuel (150 cr), Long Scanner +120 range (120 cr), Ion Drive +35% thrust (180 cr)
- **Captain's log** of everything found, trophies (First Survey, 6 Worlds, 12 Worlds, 1000+ Credits, Discoverer), best score saved, mission clock, storm distance, ore mined

## How to play

| Key | Action |
|---|---|
| W / ↑ | Thrust (the ship drifts — velocity bleeds, never stops dead) |
| A / D | Turn |
| Click a planet | Autopilot there (retro-burn braking) |
| S | Scan — reveal worlds in range |
| Hold E | Survey the world beside you |
| Hold F | Refuel at Orion Gate |
| 1 / 2 / 3 | Buy upgrades at Orion Gate |
| P / Esc | Pause |

Survey all 12 worlds before the storm eats the sector. Enter the bounty at https://make.fun/bounty/best-space-exploration-game-20261204-1200.

## Run it

No build step, no network — plain static files under `game/`:

```
node serve.ts   # then open http://localhost:8080
```

Screenshots live in `screenshots/` (cover first). The dossier builds with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Screenshots

1. **Cover — mid-game:** 7 of 12 worlds surveyed, the Ancient Beacon discovery banner landing, the ship at Xanthe with a scan pulse ringing out, the storm wall at the left edge.
2. **Docked at Orion Gate:** Big Tank bought (max fuel 100 → 160), the tank refilling, the upgrades panel open — the refuel and upgrade economy on screen.
3. **Mission complete:** 12 of 12 worlds, every trophy lit, final credits and ore.
4. **Title screen:** both modes, the six-ore legend, controls.

Worlds have seeded surface detail (craters, bands) and Thessaly wears a ring; the ship leaves a fading flight trail; the three systems are named on the chart; the cargo strip along the bottom shows all six ores with the tonnes banked.
