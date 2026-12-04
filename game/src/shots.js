// STELLAR DRIFT — deterministic screenshot states.
// One job: build the exact game state each screenshot shows, from the
// same seed every time, so the cover, the flight and the ending are
// reproducible renders of the real game — never staged pictures.
import { createGame, startExpedition, addLog, SCREEN_WIN } from './game.js';
import { FUEL_MAX } from './config.js';

// A mid-expedition flight: two worlds scanned, two relics aboard,
// minerals in the hold, the log full, the Aurora burning toward Verdant.
export function buildPlayShot(seed) {
  let game = createGame(seed);
  game = startExpedition(game);
  const verdant = game.world.planets.find((p) => p.id === 'verdant');
  const cinder = game.world.planets.find((p) => p.id === 'cinder');
  // Cinder: scanned and picked clean, relic aboard.
  cinder.scanned = true;
  cinder.mineralsLeft = 0;
  cinder.relicTaken = true;
  // Verdant: scanned, one mineral taken, relic still waiting.
  verdant.scanned = true;
  verdant.mineralsLeft = 2;
  game.scanned = 2;
  game.relics = 1;
  game.minerals = 4;
  game.score = 760;
  game.elapsed = 138;
  game.timeLeft = 462;
  game.ship.x = verdant.x - 260;
  game.ship.y = verdant.y - 190;
  game.ship.angle = Math.atan2(verdant.y - game.ship.y, verdant.x - game.ship.x);
  game.ship.vx = 190;
  game.ship.vy = 130;
  game.ship.fuel = 72;
  game.ship.hull = 88;
  game.ship.thrusting = true;
  game.navTarget = { x: verdant.x, y: verdant.y };
  game.log = [];
  addLog(game, 'Discovered Verdant — a jungle world singing with green light.');
  addLog(game, 'Scan: 3 Bio-crystals, relic "Seed of Verdant" aboard.');
  addLog(game, 'Mined Bio-crystals on Verdant (+50 cr).');
  addLog(game, 'RELIC RECOVERED — Ember Crown of Cinder (+250 cr).');
  addLog(game, 'Fuel canister recovered (+40 fuel).');
  addLog(game, 'Asteroid impact! Hull -8.');
  // Re-stamp the log to the shot's clock so it reads as one flight.
  game.log = game.log.map((line) => line.replace(/^\[\d\d:\d\d\]/, '[02:18]'));
  return game;
}

// The ending: every relic home, the expedition complete.
export function buildEndShot(seed) {
  let game = createGame(seed);
  game = startExpedition(game);
  for (const planet of game.world.planets) {
    planet.scanned = true;
    planet.mineralsLeft = 0;
    planet.relicTaken = true;
  }
  game.scanned = 6;
  game.relics = 6;
  game.minerals = 0;
  game.score = 3250;
  game.elapsed = 421;
  game.timeLeft = 179;
  game.ship.x = 780;
  game.ship.y = 2100;
  game.ship.fuel = 96;
  game.ship.hull = 91;
  game.stats.hits = 3;
  game.stats.harvests = 24;
  game.stats.distance = 48230;
  game.winBonus = { timeBonus: 358, fuelBonus: 96, hullBonus: 91 };
  game.screen = SCREEN_WIN;
  game.log = [];
  addLog(game, 'ALL 6 RELICS HOME — expedition complete!');
  addLog(game, 'Sold 3 minerals at Haven Station (+75 cr).');
  addLog(game, 'Docked at Haven Station — tanks refuelled.');
  game.log = game.log.map((line) => line.replace(/^\[\d\d:\d\d\]/, '[07:01]'));
  return game;
}

// Pick a shot by its ?shot= name: start (menu), play, end.
export function applyShot(game, shot) {
  if (shot === 'play') return buildPlayShot(game.seed);
  if (shot === 'end') return buildEndShot(game.seed);
  return game; // 'start' is the menu, exactly as the game opens.
}
