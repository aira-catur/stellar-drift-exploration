// STELLAR DRIFT — the star map of the Veridia Reach.
// One job: build the whole world from a seed — planets, belts,
// canisters and stars — so every run of the same seed is identical.
import {
  WORLD_WIDTH, WORLD_HEIGHT, STAR, STATION, PLANET_DEFS,
  ASTEROID_BELTS, ASTEROID_MIN_RADIUS, ASTEROID_MAX_RADIUS,
  CANISTER_COUNT, CANISTER_RADIUS, STARFIELD_LAYERS,
} from './config.js';
import { createSeededRandom, randomRange, randomInt } from './random.js';

export function buildStarMap(seed) {
  const rng = createSeededRandom(seed);
  const planets = PLANET_DEFS.map((def) => ({
    ...def,
    scanned: false,
    mineralsLeft: def.minerals,
    relicTaken: false,
    angle: randomRange(rng, 0, Math.PI * 2),
    spin: randomRange(rng, 0.02, 0.12) * (rng() < 0.5 ? -1 : 1),
  }));
  const asteroids = buildAsteroidBelts(rng);
  const canisters = buildFuelCanisters(rng, planets);
  const stars = buildStarfield(rng);
  const nebulae = buildNebulae(rng);
  return {
    seed,
    star: { ...STAR },
    station: { ...STATION },
    planets,
    asteroids,
    canisters,
    stars,
    nebulae,
  };
}

function buildAsteroidBelts(rng) {
  const rocks = [];
  for (const belt of ASTEROID_BELTS) {
    for (let i = 0; i < belt.count; i += 1) {
      const angle = randomRange(rng, 0, Math.PI * 2);
      const dist = randomRange(rng, belt.inner, belt.outer);
      rocks.push({
        x: belt.cx + Math.cos(angle) * dist,
        y: belt.cy + Math.sin(angle) * dist,
        radius: randomRange(rng, ASTEROID_MIN_RADIUS, ASTEROID_MAX_RADIUS),
        vx: randomRange(rng, -9, 9),
        vy: randomRange(rng, -9, 9),
        spin: randomRange(rng, -0.5, 0.5),
        angle: randomRange(rng, 0, Math.PI * 2),
        shade: randomInt(rng, 0, 2),
        hitCooldown: 0,
      });
    }
  }
  return rocks;
}

// Canisters drift in open space, clear of planets and the star.
function buildFuelCanisters(rng, planets) {
  const cans = [];
  let guard = 0;
  while (cans.length < CANISTER_COUNT && guard < 400) {
    guard += 1;
    const x = randomRange(rng, 500, WORLD_WIDTH - 500);
    const y = randomRange(rng, 400, WORLD_HEIGHT - 400);
    const nearPlanet = planets.some((p) => Math.hypot(p.x - x, p.y - y) < p.radius + 220);
    const nearStar = Math.hypot(3200 - x, 2100 - y) < 700;
    const nearStation = Math.hypot(700 - x, 2100 - y) < 320;
    if (nearPlanet || nearStar || nearStation) continue;
    cans.push({ x, y, radius: CANISTER_RADIUS, taken: false, bob: randomRange(rng, 0, Math.PI * 2) });
  }
  return cans;
}

function buildStarfield(rng) {
  const layers = [];
  for (let layer = 0; layer < STARFIELD_LAYERS; layer += 1) {
    const count = 260 - layer * 70;
    const points = [];
    for (let i = 0; i < count; i += 1) {
      points.push({
        x: randomRange(rng, 0, WORLD_WIDTH),
        y: randomRange(rng, 0, WORLD_HEIGHT),
        size: randomRange(rng, 1.0, 2.2 + layer * 0.6),
        twinkle: randomRange(rng, 0, Math.PI * 2),
      });
    }
    layers.push({ depth: 0.25 + layer * 0.25, points });
  }
  return layers;
}

function buildNebulae(rng) {
  const colors = ['#2b1a5e', '#0d3b4d', '#4d1a3a', '#1a3d2b'];
  const clouds = [];
  for (let i = 0; i < 7; i += 1) {
    clouds.push({
      x: randomRange(rng, 400, WORLD_WIDTH - 400),
      y: randomRange(rng, 400, WORLD_HEIGHT - 400),
      radius: randomRange(rng, 420, 780),
      color: colors[i % colors.length],
    });
  }
  return clouds;
}

// Find the nearest unscanned planet to a point, or null.
export function nearestUnscannedPlanet(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (planet.scanned) continue;
    const d = Math.hypot(planet.x - x, planet.y - y);
    if (d < bestDist) { bestDist = d; best = planet; }
  }
  return best;
}

// Find the nearest planet that still holds minerals or its relic.
export function nearestHarvestablePlanet(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (!planet.scanned) continue;
    if (planet.mineralsLeft <= 0 && planet.relicTaken) continue;
    const d = Math.hypot(planet.x - x, planet.y - y);
    if (d < bestDist) { bestDist = d; best = planet; }
  }
  return best;
}

// Find the nearest untaken fuel canister to a point, or null.
export function nearestCanister(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const can of world.canisters) {
    if (can.taken) continue;
    const d = Math.hypot(can.x - x, can.y - y);
    if (d < bestDist) { bestDist = d; best = can; }
  }
  return best;
}
