// STELLAR DRIFT — tuning constants and the map of the Veridia Reach.
// One job: every number the game balances on lives here, named for what it does.
export const WORLD_WIDTH = 6400;
export const WORLD_HEIGHT = 4200;

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// Ship handling: thrust you can feel, drift you can see.
export const SHIP_THRUST = 175; // px per second squared
export const SHIP_TURN_SPEED = 3.4; // radians per second
export const SHIP_MAX_SPEED = 305; // px per second
export const SHIP_BRAKE = 260; // px per second squared
export const SHIP_DRAG = 0.15; // exponential velocity decay per second
export const SHIP_RADIUS = 15;

// The expedition clock: ten minutes to bring every relic home.
export const MISSION_TIME_SECONDS = 600;
export const RELIC_COUNT = 6;

// Fuel: thrust is the decision. Full thrust burns about 2.2 units a second,
// so a full tank buys roughly 45 seconds of burn between refuels.
export const FUEL_MAX = 100;
export const FUEL_THRUST_DRAIN = 2.2;
export const FUEL_TURN_DRAIN = 0.4;
export const FUEL_BRAKE_DRAIN = 1.0;
export const FUEL_SCAN_COST = 2;
export const FUEL_CANISTER = 40;

// Hull: asteroid hits hurt, the star's radiation burns.
export const HULL_MAX = 100;
export const ASTEROID_DAMAGE = 8;
export const ASTEROID_INVULN_SECONDS = 1.2;
export const RADIATION_DAMAGE_PER_SECOND = 4;
export const STAR_RADIATION_RADIUS = 540;
export const STAR_GRAVITY_RADIUS = 950;
export const STAR_GRAVITY_PULL = 5200;

// Scoring: survey data, minerals, relics, and a time bonus on return.
export const SCORE_SCAN = 10;
export const SCORE_MINERAL = 50;
export const SCORE_RELIC = 250;
export const SCORE_WIN_TIME_BONUS_PER_SECOND = 2;
export const SCORE_WIN_FUEL_BONUS = 1;
export const SCORE_WIN_HULL_BONUS = 1;

// The star at the heart of the Reach.
export const STAR = {
  name: 'Solara',
  x: 3200,
  y: 2100,
  radius: 132,
};

// Haven Station is home: refuel, sell minerals, end the expedition.
export const STATION = {
  name: 'Haven Station',
  x: 700,
  y: 2100,
  radius: 58,
  dockRadius: 150,
};

// Six worlds, each with its own character, resource and relic.
export const PLANET_DEFS = [
  {
    id: 'cinder', name: 'Cinder', x: 1560, y: 880, radius: 92,
    color: '#e2592a', dark: '#7a2410', accent: '#ffb347',
    resource: 'Ferrite', relic: 'Ember Crown',
    blurb: 'a volcanic world still cooling from its birth',
    minerals: 3,
  },
  {
    id: 'verdant', name: 'Verdant', x: 2250, y: 3150, radius: 112,
    color: '#3fae5a', dark: '#14532a', accent: '#a5f2b0',
    resource: 'Bio-crystals', relic: 'Seed of Verdant',
    blurb: 'a jungle world singing with green light',
    minerals: 3,
  },
  {
    id: 'glaciem', name: 'Glaciem', x: 4250, y: 860, radius: 102,
    color: '#7fd4f7', dark: '#1d5f8a', accent: '#eafaff',
    resource: 'Cryo-ice', relic: 'Frozen Tear',
    blurb: 'an ice world where the seas never thaw',
    minerals: 3,
  },
  {
    id: 'rustfall', name: 'Rustfall', x: 5120, y: 1480, radius: 96,
    color: '#d99a4e', dark: '#7c4a16', accent: '#ffe1a8',
    resource: 'Dune-spice', relic: 'Sun Dial of Rustfall',
    blurb: 'a desert of buried cities and red wind',
    minerals: 3,
  },
  {
    id: 'zephyr', name: 'Zephyr', x: 4780, y: 3300, radius: 142,
    color: '#b48ce8', dark: '#5b2d8f', accent: '#e6ccff',
    resource: 'Helium-3', relic: 'Storm Heart',
    blurb: 'a ringed gas giant that never stops turning',
    minerals: 3,
    rings: true,
  },
  {
    id: 'umbra', name: 'Umbra', x: 5830, y: 2580, radius: 72,
    color: '#8a7fd6', dark: '#241d4d', accent: '#c9c2ff',
    resource: 'Void shards', relic: 'Umbral Lens',
    blurb: 'a dark rogue world lit by no sun',
    minerals: 3,
  },
];

// How close the ship must be to scan or harvest a world.
export const PLANET_INTERACT_RANGE = 78;
export const INTERACT_COOLDOWN_SECONDS = 0.35;

// Asteroid belts: a ring around Solara and a drift field past Verdant.
export const ASTEROID_BELTS = [
  { cx: 3200, cy: 2100, inner: 780, outer: 1250, count: 42 },
  { cx: 3600, cy: 2900, inner: 350, outer: 950, count: 26 },
];
export const ASTEROID_MIN_RADIUS = 9;
export const ASTEROID_MAX_RADIUS = 26;

// Fuel canisters adrift between the worlds.
export const CANISTER_COUNT = 10;
export const CANISTER_RADIUS = 13;

// Camera and starfield.
export const CAMERA_ZOOM = 0.85;
export const STARFIELD_LAYERS = 3;
