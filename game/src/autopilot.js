// STELLAR DRIFT — click-to-navigate autopilot.
// One job: steer the ship toward a point — rotate to face it, thrust
// when lined up, brake when close. Used by mouse navigation in the
// game and by the headless harness that plays it end to end.
import { SHIP_MAX_SPEED } from './config.js';

// Smallest signed angle from `from` to `to`, in (-PI, PI].
export function angleDifference(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

// Returns { thrust, turn, brake } for one step toward the target.
export function steerTowardPoint(ship, target, dt) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (dist < 30) {
    // Arrived: kill the drift.
    return { thrust: 0, turn: 0, brake: speed > 12 };
  }
  const wantAngle = Math.atan2(dy, dx);
  const diff = angleDifference(ship.angle, wantAngle);
  const turn = Math.abs(diff) < 0.05 ? 0 : Math.sign(diff);
  // Brake early when flying fast at a close target, or the ship overshoots.
  const stopDist = (speed * speed) / 220 + 40;
  if (dist < stopDist && speed > 60) {
    return { thrust: 0, turn, brake: true };
  }
  // Never burn fuel at full speed: coasting is free, thrust is not.
  const thrust = Math.abs(diff) < 0.9 && speed < 260 ? 1 : 0;
  return { thrust, turn, brake: false };
}

// Choose where the autopilot should fly next, given the expedition state.
// Fuel first, then finish one world completely — scan it, mine it,
// take its relic — before moving to the next, then home with the relics.
export function chooseAutopilotTarget(game) {
  const ship = game.ship;
  const world = game.world;
  const lowFuel = ship.fuel < 55;
  if (lowFuel) {
    // A canister nearby beats a long trip home.
    let bestCan = null;
    let bestDist = 600;
    for (const can of world.canisters) {
      if (can.taken) continue;
      const d = Math.hypot(can.x - ship.x, can.y - ship.y);
      if (d < bestDist) { bestDist = d; bestCan = can; }
    }
    if (bestCan) return { x: bestCan.x, y: bestCan.y, kind: 'canister' };
    return { x: world.station.x, y: world.station.y, kind: 'station' };
  }
  // Nearest world with unfinished business: unscanned, or holding
  // minerals or its relic. Finishing one world before the next keeps
  // the route short and the tank full enough to get home.
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (planet.scanned && planet.mineralsLeft <= 0 && planet.relicTaken) continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d < bestDist) { bestDist = d; best = planet; }
  }
  if (best) return { x: best.x, y: best.y, kind: 'planet', planet: best };
  return { x: world.station.x, y: world.station.y, kind: 'station' };
}

// One autopilot decision for the harness: the target plus whether to
// press interact this step (only when close to a planet that needs it).
export function autopilotInput(game, dt) {
  const target = chooseAutopilotTarget(game);
  const ship = game.ship;
  let interact = false;
  if (target.kind === 'planet' && target.planet) {
    const d = Math.hypot(target.planet.x - ship.x, target.planet.y - ship.y);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (d < target.planet.radius + 70 && speed < 170) interact = true;
  }
  // Steer clear of the star: inside the danger ring, orbit around it
  // on the tangent that leads toward the target — never fly through
  // the radiation, and never bounce in and out of it either.
  const star = game.world.star;
  const distToStar = Math.hypot(star.x - ship.x, star.y - ship.y);
  let nav = { x: target.x, y: target.y };
  if (distToStar < 700) {
    const rx = (ship.x - star.x) / distToStar;
    const ry = (ship.y - star.y) / distToStar;
    // Two tangents; take the one pointing more toward the target.
    const toTargetX = target.x - ship.x;
    const toTargetY = target.y - ship.y;
    const dotA = -ry * toTargetX + rx * toTargetY;
    const side = dotA >= 0 ? 1 : -1;
    const tx = -ry * side;
    const ty = rx * side;
    nav = {
      x: ship.x + tx * 500 + rx * 320,
      y: ship.y + ty * 500 + ry * 320,
    };
  }
  // Dodge the nearest rock ahead: veer to the side the rock is not on,
  // far enough that the turn completes before the rock arrives.
  let nearestRock = null;
  let nearestRockDist = 260;
  const velAngle = Math.atan2(ship.vy, ship.vx);
  const speed = Math.hypot(ship.vx, ship.vy);
  for (const rock of game.world.asteroids) {
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d >= nearestRockDist) continue;
    if (speed > 40) {
      const rockAngle = Math.atan2(rock.y - ship.y, rock.x - ship.x);
      if (Math.abs(angleDifference(velAngle, rockAngle)) > 1.1) continue;
    }
    nearestRockDist = d;
    nearestRock = rock;
  }
  if (nearestRock) {
    const rockAngle = Math.atan2(nearestRock.y - ship.y, nearestRock.x - ship.x);
    const side = angleDifference(velAngle, rockAngle) > 0 ? -1 : 1;
    const evadeAngle = velAngle + side * (Math.PI / 2);
    nav = {
      x: ship.x + Math.cos(evadeAngle) * 420,
      y: ship.y + Math.sin(evadeAngle) * 420,
    };
  }
  const drive = steerTowardPoint(ship, nav, dt);
  return { ...drive, interact, navTarget: null };
}
