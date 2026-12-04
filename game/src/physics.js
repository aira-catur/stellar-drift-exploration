// STELLAR DRIFT — flight physics.
// One job: move the ship through the Reach — thrust, drift, brake,
// gravity, asteroid impacts and the star's radiation.
import {
  SHIP_THRUST, SHIP_TURN_SPEED, SHIP_MAX_SPEED, SHIP_BRAKE,
  SHIP_DRAG, SHIP_RADIUS, FUEL_MAX, FUEL_THRUST_DRAIN,
  FUEL_TURN_DRAIN, FUEL_BRAKE_DRAIN, HULL_MAX,
  ASTEROID_DAMAGE, ASTEROID_INVULN_SECONDS, RADIATION_DAMAGE_PER_SECOND,
  STAR_RADIATION_RADIUS, STAR_GRAVITY_RADIUS, STAR_GRAVITY_PULL,
  WORLD_WIDTH, WORLD_HEIGHT,
} from './config.js';

// Steer the ship for one step. `input` carries thrust (-1..1),
// turn (-1..1), brake (true/false) and the autopilot's target angle.
// Returns an object describing what happened this step, for sound and log.
export function stepShipPhysics(ship, input, dt) {
  const events = { thrusting: false, turning: false, braking: false, hit: null, radiated: false };
  ship.invuln = Math.max(0, (ship.invuln || 0) - dt);
  if (ship.fuel <= 0) {
    // Stranded: no thrust at all, only drift.
    input = { ...input, thrust: 0, turn: 0, brake: false };
  }
  if (input.turn !== 0) {
    ship.angle += input.turn * SHIP_TURN_SPEED * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_TURN_DRAIN * dt);
    events.turning = true;
  }
  if (input.thrust > 0 && ship.fuel > 0) {
    const accel = SHIP_THRUST * input.thrust;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_THRUST_DRAIN * input.thrust * dt);
    events.thrusting = true;
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const drop = Math.min(speed, SHIP_BRAKE * dt);
      ship.vx -= (ship.vx / speed) * drop;
      ship.vy -= (ship.vy / speed) * drop;
      ship.fuel = Math.max(0, ship.fuel - FUEL_BRAKE_DRAIN * dt);
      events.braking = true;
    }
  }
  // Gentle drag keeps drift honest without killing it: coasting is free,
  // thrust is what costs fuel, so a good pilot burns in bursts.
  const drag = Math.exp(-SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  // Cap speed so the ship never outruns the camera.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Reach has edges: bounce softly off them.
  if (ship.x < SHIP_RADIUS) { ship.x = SHIP_RADIUS; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_WIDTH - SHIP_RADIUS) { ship.x = WORLD_WIDTH - SHIP_RADIUS; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < SHIP_RADIUS) { ship.y = SHIP_RADIUS; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_HEIGHT - SHIP_RADIUS) { ship.y = WORLD_HEIGHT - SHIP_RADIUS; ship.vy = -Math.abs(ship.vy) * 0.5; }
  return events;
}

// The star pulls ships that stray too close, and burns them closer in.
export function applyStarHazards(ship, star, dt) {
  const dx = star.x - ship.x;
  const dy = star.y - ship.y;
  const dist = Math.hypot(dx, dy);
  let radiated = false;
  if (dist < STAR_GRAVITY_RADIUS && dist > star.radius + 10) {
    const pull = Math.min(70, STAR_GRAVITY_PULL / Math.max(120, dist));
    ship.vx += (dx / dist) * pull * dt;
    ship.vy += (dy / dist) * pull * dt;
  }
  if (dist < STAR_RADIATION_RADIUS) {
    ship.hull = Math.max(0, ship.hull - RADIATION_DAMAGE_PER_SECOND * dt);
    radiated = true;
  }
  return radiated;
}

// Drift every asteroid and bounce the ship off any it touches.
// Returns the asteroid hit this step, or null.
export function stepAsteroids(world, ship, dt) {
  let hit = null;
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    rock.hitCooldown = Math.max(0, rock.hitCooldown - dt);
    if (rock.x < 0) rock.x += WORLD_WIDTH;
    if (rock.x > WORLD_WIDTH) rock.x -= WORLD_WIDTH;
    if (rock.y < 0) rock.y += WORLD_HEIGHT;
    if (rock.y > WORLD_HEIGHT) rock.y -= WORLD_HEIGHT;
    if (hit || rock.hitCooldown > 0) continue;
    // A fresh impact grants a short invulnerability window, so one
    // rock cluster cannot shred the hull in a single second.
    if ((ship.invuln || 0) > 0) continue;
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const dist = Math.hypot(dx, dy);
    const minDist = rock.radius + SHIP_RADIUS;
    if (dist < minDist && dist > 0.01) {
      // Shove the ship away and bleed its speed: a real impact.
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = rock.x + nx * (minDist + 1);
      ship.y = rock.y + ny * (minDist + 1);
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 1.7 * into * nx;
        ship.vy -= 1.7 * into * ny;
      }
      ship.hull = Math.max(0, ship.hull - ASTEROID_DAMAGE);
      ship.invuln = ASTEROID_INVULN_SECONDS;
      rock.hitCooldown = 1.0;
      hit = rock;
    }
  }
  return hit;
}

// A fresh ship at Haven Station, nose pointed at the Reach.
export function createShip() {
  return {
    x: 780, y: 2100, angle: 0,
    vx: 0, vy: 0,
    fuel: FUEL_MAX, hull: HULL_MAX,
    thrusting: false, invuln: 0,
  };
}
