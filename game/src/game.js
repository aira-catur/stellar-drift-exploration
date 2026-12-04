// STELLAR DRIFT — the expedition itself.
// One job: the game state machine — menu, flight, scan, harvest, dock,
// win and game over — plus the discovery log and the score.
// This file never touches the DOM, so a headless harness can play it.
import {
  MISSION_TIME_SECONDS, RELIC_COUNT, FUEL_MAX, FUEL_CANISTER,
  FUEL_SCAN_COST, SCORE_SCAN, SCORE_MINERAL, SCORE_RELIC,
  SCORE_WIN_TIME_BONUS_PER_SECOND, SCORE_WIN_FUEL_BONUS,
  SCORE_WIN_HULL_BONUS, PLANET_INTERACT_RANGE, ASTEROID_DAMAGE,
  INTERACT_COOLDOWN_SECONDS, CANISTER_RADIUS,
} from './config.js';
import { buildStarMap } from './world.js';
import { createShip, stepShipPhysics, applyStarHazards, stepAsteroids } from './physics.js';
import { steerTowardPoint } from './autopilot.js';

export const SCREEN_MENU = 'menu';
export const SCREEN_PLAYING = 'playing';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_GAMEOVER = 'gameover';

export function createGame(seed = 1) {
  const world = buildStarMap(seed);
  return {
    seed,
    world,
    ship: createShip(),
    screen: SCREEN_MENU,
    timeLeft: MISSION_TIME_SECONDS,
    elapsed: 0,
    score: 0,
    minerals: 0,
    relics: 0,
    scanned: 0,
    interactCooldown: 0,
    navTarget: null,
    log: [],
    stats: { scans: 0, harvests: 0, hits: 0, canisters: 0, docks: 0, distance: 0 },
    dockCooldown: 0,
    winBonus: null,
    gameOverReason: '',
    shake: 0,
    muted: false,
    lastEvent: '',
  };
}

export function startExpedition(game) {
  const fresh = createGame(game.seed);
  fresh.screen = SCREEN_PLAYING;
  fresh.muted = game.muted;
  addLog(fresh, 'Expedition launched from Haven Station.');
  addLog(fresh, `Mission: recover ${RELIC_COUNT} relics, then come home.`);
  return fresh;
}

// One simulation step. `input` is { thrust, turn, brake, interact, navTarget }.
// The autopilot fills thrust/turn when a navTarget is set and no manual keys.
export function updateGame(game, input, dt) {
  if (game.screen !== SCREEN_PLAYING) return;
  game.elapsed += dt;
  game.timeLeft = Math.max(0, game.timeLeft - dt);
  game.interactCooldown = Math.max(0, game.interactCooldown - dt);
  game.dockCooldown = Math.max(0, game.dockCooldown - dt);
  game.shake = Math.max(0, game.shake - dt * 3);

  const manual = input.thrust !== 0 || input.turn !== 0 || input.brake;
  let drive = input;
  if (!manual && input.navTarget) {
    drive = { ...input, ...steerTowardPoint(game.ship, input.navTarget, dt) };
  }
  const prevX = game.ship.x;
  const prevY = game.ship.y;
  const phys = stepShipPhysics(game.ship, drive, dt);
  game.ship.thrusting = phys.thrusting;
  game.stats.distance += Math.hypot(game.ship.x - prevX, game.ship.y - prevY);

  const radiated = applyStarHazards(game.ship, game.world.star, dt);
  if (radiated && !game._radWarned) {
    addLog(game, 'WARNING — radiation from Solara is burning the hull!');
    game._radWarned = true;
  }
  if (!radiated) game._radWarned = false;

  const hit = stepAsteroids(game.world, game.ship, dt);
  if (hit) {
    game.stats.hits += 1;
    game.shake = 0.5;
    game.lastEvent = 'hit';
    addLog(game, `Asteroid impact! Hull -${ASTEROID_DAMAGE}.`);
    if (game.ship.hull <= 34 && game.ship.hull > 0) {
      addLog(game, 'Hull critical — find shelter or return home.');
    }
  }

  collectCanisters(game);
  if (input.interact && game.interactCooldown <= 0) {
    tryInteract(game);
  }
  checkDocking(game);
  checkEndings(game);
}

function collectCanisters(game) {
  for (const can of game.world.canisters) {
    if (can.taken) continue;
    const d = Math.hypot(can.x - game.ship.x, can.y - game.ship.y);
    if (d < can.radius + 18) {
      can.taken = true;
      game.ship.fuel = Math.min(FUEL_MAX, game.ship.fuel + FUEL_CANISTER);
      game.stats.canisters += 1;
      game.lastEvent = 'canister';
      addLog(game, `Fuel canister recovered (+${FUEL_CANISTER} fuel).`);
    }
  }
}

// E near a world: scan it first, then harvest what it holds.
function tryInteract(game) {
  game.interactCooldown = INTERACT_COOLDOWN_SECONDS;
  const ship = game.ship;
  for (const planet of game.world.planets) {
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d > planet.radius + PLANET_INTERACT_RANGE) continue;
    if (!planet.scanned) {
      scanPlanet(game, planet);
      return;
    }
    if (planet.mineralsLeft > 0) {
      planet.mineralsLeft -= 1;
      game.minerals += 1;
      game.score += SCORE_MINERAL;
      game.stats.harvests += 1;
      game.lastEvent = 'harvest';
      addLog(game, `Mined ${planet.resource} on ${planet.name} (+${SCORE_MINERAL} cr).`);
      return;
    }
    if (!planet.relicTaken) {
      planet.relicTaken = true;
      game.relics += 1;
      game.score += SCORE_RELIC;
      game.stats.harvests += 1;
      game.lastEvent = 'relic';
      addLog(game, `RELIC RECOVERED — ${planet.relic} of ${planet.name} (+${SCORE_RELIC} cr).`);
      return;
    }
    addLog(game, `${planet.name} is picked clean — nothing left here.`);
    return;
  }
  // Nothing to scan here: the scan just sweeps empty space.
  game.lastEvent = 'scan-empty';
}

function scanPlanet(game, planet) {
  planet.scanned = true;
  game.scanned += 1;
  game.score += SCORE_SCAN;
  game.stats.scans += 1;
  game.ship.fuel = Math.max(0, game.ship.fuel - FUEL_SCAN_COST);
  game.lastEvent = 'scan';
  addLog(game, `Discovered ${planet.name} — ${planet.blurb}.`);
  addLog(game, `Scan: ${planet.minerals} ${planet.resource}, relic "${planet.relic}" aboard.`);
}

// Docking at Haven Station: refuel, sell minerals, and end the run
// in triumph when every relic is aboard. Docking needs a slow approach
// and moors the ship, so nobody can farm free fuel while thrusting past.
function checkDocking(game) {
  const st = game.world.station;
  const d = Math.hypot(st.x - game.ship.x, st.y - game.ship.y);
  if (d > st.dockRadius) return;
  if (game.dockCooldown > 0) return;
  if (Math.hypot(game.ship.vx, game.ship.vy) >= 60) return;
  if (game.ship.fuel < FUEL_MAX || game.minerals > 0) {
    const sold = game.minerals * 25;
    if (sold > 0) {
      game.score += sold;
      addLog(game, `Sold ${game.minerals} minerals at Haven Station (+${sold} cr).`);
      game.minerals = 0;
    }
    if (game.ship.fuel < FUEL_MAX) {
      game.ship.fuel = FUEL_MAX;
      addLog(game, 'Docked at Haven Station — tanks refuelled.');
    }
    game.stats.docks += 1;
    game.lastEvent = 'dock';
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.dockCooldown = 2;
  }
  if (game.relics >= RELIC_COUNT && game.screen === SCREEN_PLAYING) {
    const timeBonus = Math.round(game.timeLeft) * SCORE_WIN_TIME_BONUS_PER_SECOND;
    const fuelBonus = Math.round(game.ship.fuel) * SCORE_WIN_FUEL_BONUS;
    const hullBonus = Math.round(game.ship.hull) * SCORE_WIN_HULL_BONUS;
    game.winBonus = { timeBonus, fuelBonus, hullBonus };
    game.score += timeBonus + fuelBonus + hullBonus;
    game.screen = SCREEN_WIN;
    addLog(game, `ALL ${RELIC_COUNT} RELICS HOME — expedition complete!`);
  }
}

function checkEndings(game) {
  if (game.screen !== SCREEN_PLAYING) return;
  if (game.ship.hull <= 0) {
    game.screen = SCREEN_GAMEOVER;
    game.gameOverReason = 'The Aurora was torn apart. The Reach keeps its secrets — for now.';
    addLog(game, 'SHIP LOST — hull integrity zero.');
    return;
  }
  if (game.ship.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 8) {
    game.screen = SCREEN_GAMEOVER;
    game.gameOverReason = 'Out of fuel, adrift in the dark. The expedition ends here.';
    addLog(game, 'STRANDED — fuel exhausted, drifting.');
    return;
  }
  if (game.timeLeft <= 0) {
    game.screen = SCREEN_GAMEOVER;
    game.gameOverReason = 'The expedition window closed with relics still out there.';
    addLog(game, 'MISSION CLOCK EXPIRED.');
  }
}

// The discovery log: newest first, capped so the panel stays readable.
export function addLog(game, text) {
  const stamp = formatClock(game.elapsed);
  game.log.unshift(`[${stamp}] ${text}`);
  if (game.log.length > 40) game.log.length = 40;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatTimeLeft(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

// Mission progress as a fraction, for the HUD bar.
export function missionProgress(game) {
  return game.relics / RELIC_COUNT;
}
