// STELLAR DRIFT — everything the player sees.
// One job: draw the Reach on canvas — starfield, star, worlds,
// the Aurora, the HUD, the minimap and the discovery log — plus
// the menu, win and game-over screens. No images, only vectors.
import {
  VIEW_WIDTH, VIEW_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT,
  CAMERA_ZOOM, STAR_RADIATION_RADIUS, RELIC_COUNT,
} from './config.js';
import {
  SCREEN_MENU, SCREEN_PLAYING, SCREEN_PAUSED, SCREEN_WIN,
  SCREEN_GAMEOVER, formatTimeLeft, missionProgress,
} from './game.js';

const FONT = 'Arial, sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, time: 0 };
}

// Camera: follow the ship, clamped to the Reach.
export function cameraFor(ship) {
  const scale = CAMERA_ZOOM;
  const halfW = VIEW_WIDTH / 2 / scale;
  const halfH = VIEW_HEIGHT / 2 / scale;
  const cx = Math.max(halfW - 200, Math.min(WORLD_WIDTH - halfW + 200, ship.x));
  const cy = Math.max(halfH - 200, Math.min(WORLD_HEIGHT - halfH + 200, ship.y));
  return { x: cx, y: cy, scale };
}

export function worldToScreen(cam, wx, wy) {
  return {
    x: (wx - cam.x) * cam.scale + VIEW_WIDTH / 2,
    y: (wy - cam.y) * cam.scale + VIEW_HEIGHT / 2,
  };
}

export function screenToWorld(cam, sx, sy) {
  return {
    x: (sx - VIEW_WIDTH / 2) / cam.scale + cam.x,
    y: (sy - VIEW_HEIGHT / 2) / cam.scale + cam.y,
  };
}

export function drawGame(renderer, game) {
  const { ctx } = renderer;
  renderer.time += 1 / 60;
  const t = renderer.time;
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  if (game.screen === SCREEN_MENU) {
    drawMenuScreen(renderer, game);
    return;
  }
  const cam = cameraFor(game.ship);
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 14, (Math.random() - 0.5) * game.shake * 14);
  }
  drawNebulae(renderer, game, cam, t);
  drawStarfield(renderer, game, cam, t);
  drawStar(renderer, game, cam, t);
  drawStation(renderer, game, cam, t);
  drawPlanets(renderer, game, cam, t);
  drawAsteroids(renderer, game, cam);
  drawCanisters(renderer, game, cam, t);
  drawShip(renderer, game, cam, t);
  drawNavLine(renderer, game, cam);
  ctx.restore();

  drawHud(renderer, game);
  drawMinimap(renderer, game);
  drawDiscoveryLog(renderer, game);
  drawContextHint(renderer, game);
  drawObjectiveArrow(renderer, game, cam);

  if (game.screen === SCREEN_PAUSED) drawPausedScreen(renderer);
  if (game.screen === SCREEN_WIN) drawWinScreen(renderer, game);
  if (game.screen === SCREEN_GAMEOVER) drawGameOverScreen(renderer, game);
}

function drawNebulae(renderer, game, cam, t) {
  const { ctx } = renderer;
  for (const neb of game.world.nebulae) {
    const p = worldToScreen(cam, neb.x, neb.y);
    const r = neb.radius * cam.scale * 0.55;
    if (p.x < -r || p.x > VIEW_WIDTH + r || p.y < -r || p.y > VIEW_HEIGHT + r) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, neb.color + '77');
    g.addColorStop(1, neb.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStarfield(renderer, game, cam, t) {
  const { ctx } = renderer;
  for (const layer of game.world.stars) {
    for (const s of layer.points) {
      const px = (s.x - cam.x * layer.depth) * cam.scale + VIEW_WIDTH / 2;
      const py = (s.y - cam.y * layer.depth) * cam.scale + VIEW_HEIGHT / 2;
      if (px < 0 || px > VIEW_WIDTH || py < 0 || py > VIEW_HEIGHT) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + s.twinkle);
      ctx.globalAlpha = tw * (0.5 + layer.depth * 0.5);
      ctx.fillStyle = '#dfe9ff';
      ctx.fillRect(px, py, s.size, s.size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawStar(renderer, game, cam, t) {
  const { ctx } = renderer;
  const star = game.world.star;
  const p = worldToScreen(cam, star.x, star.y);
  const r = star.radius * cam.scale;
  // Radiation zone: a faint danger ring.
  ctx.strokeStyle = 'rgba(255, 90, 40, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, STAR_RADIATION_RADIUS * cam.scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 3.2);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  glow.addColorStop(0.35, 'rgba(255, 140, 50, 0.28)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
  body.addColorStop(0, '#fff6c8');
  body.addColorStop(0.55, '#ffb347');
  body.addColorStop(1, '#e2592a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('SOLARA', p.x, p.y + r + 22);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#ffb08a';
  ctx.fillText('RADIATION — KEEP CLEAR', p.x, p.y + r + 40);
}

function drawStation(renderer, game, cam, t) {
  const { ctx } = renderer;
  const st = game.world.station;
  const p = worldToScreen(cam, st.x, st.y);
  const r = st.radius * cam.scale;
  // Docking ring.
  ctx.strokeStyle = 'rgba(120, 220, 255, 0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, st.dockRadius * cam.scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Rotating habitat ring.
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(t * 0.25);
  ctx.strokeStyle = '#9fd8ff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#2a4a6b';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Core.
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b3a5c';
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('HAVEN STATION', p.x, p.y - r - 14);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#bfe6ff';
  ctx.fillText('HOME • REFUEL • SELL', p.x, p.y + r + 20);
}

function drawPlanets(renderer, game, cam, t) {
  const { ctx } = renderer;
  for (const planet of game.world.planets) {
    const p = worldToScreen(cam, planet.x, planet.y);
    const r = planet.radius * cam.scale;
    if (p.x < -r - 120 || p.x > VIEW_WIDTH + r + 120 || p.y < -r - 120 || p.y > VIEW_HEIGHT + r + 120) {
      continue;
    }
    // Atmosphere glow.
    const glow = ctx.createRadialGradient(p.x, p.y, r * 0.7, p.x, p.y, r * 1.5);
    glow.addColorStop(0, planet.color + '44');
    glow.addColorStop(1, planet.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, planet.accent);
    body.addColorStop(0.45, planet.color);
    body.addColorStop(1, planet.dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Craters and bands, fixed per planet.
    ctx.fillStyle = planet.dark + 'aa';
    for (let i = 0; i < 5; i += 1) {
      const a = planet.angle + i * 1.31;
      const cr = r * (0.14 + (i % 3) * 0.07);
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r * 0.45, p.y + Math.sin(a * 1.7) * r * 0.45, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rings for the gas giant.
    if (planet.rings) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.35);
      ctx.strokeStyle = 'rgba(230, 204, 255, 0.65)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230, 204, 255, 0.3)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Name plate.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(planet.name.toUpperCase(), p.x, p.y - r - 12);
    ctx.font = `12px ${FONT}`;
    if (!planet.scanned) {
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('? UNSCANNED — FLY CLOSE, PRESS E', p.x, p.y + r + 20);
    } else {
      ctx.fillStyle = planet.relicTaken ? '#9fe8b0' : '#ffd76a';
      const left = planet.mineralsLeft > 0 ? `${planet.mineralsLeft}× ${planet.resource}` : 'mined out';
      const relic = planet.relicTaken ? '• relic ✓' : `• RELIC: ${planet.relic}`;
      ctx.fillText(`${left} ${relic}`, p.x, p.y + r + 20);
    }
  }
}

function drawAsteroids(renderer, game, cam) {
  const { ctx } = renderer;
  for (const rock of game.world.asteroids) {
    const p = worldToScreen(cam, rock.x, rock.y);
    const r = rock.radius * cam.scale;
    if (p.x < -r - 20 || p.x > VIEW_WIDTH + r + 20 || p.y < -r - 20 || p.y > VIEW_HEIGHT + r + 20) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = ['#8a7f74', '#6f6a72', '#9a8f80'][rock.shade];
    ctx.strokeStyle = '#4a4238';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const rr = r * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.radius));
      const vx = Math.cos(a) * rr;
      const vy = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawCanisters(renderer, game, cam, t) {
  const { ctx } = renderer;
  for (const can of game.world.canisters) {
    if (can.taken) continue;
    const p = worldToScreen(cam, can.x, can.y);
    const r = can.radius * cam.scale;
    if (p.x < -30 || p.x > VIEW_WIDTH + 30 || p.y < -30 || p.y > VIEW_HEIGHT + 30) continue;
    const pulse = 0.6 + 0.4 * Math.sin(t * 3 + can.bob);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffcf7d';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
    ctx.restore();
    ctx.fillStyle = '#7a4a00';
    ctx.font = `bold 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('F', p.x, p.y + 3.5);
  }
}

function drawShip(renderer, game, cam, t) {
  const { ctx } = renderer;
  const ship = game.ship;
  const p = worldToScreen(cam, ship.x, ship.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  const s = cam.scale;
  // Engine flame when thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(t * 42) * 5 + Math.random() * 4;
    const flame = ctx.createLinearGradient(-14 * s, 0, (-14 - flick) * s, 0);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 120, 40, 0.8)');
    flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13 * s, -5 * s);
    ctx.lineTo((-14 - flick) * s, 0);
    ctx.lineTo(-13 * s, 5 * s);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a survey ship silhouette, gold and white.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(18 * s, 0);
  ctx.lineTo(-10 * s, -11 * s);
  ctx.lineTo(-16 * s, -6 * s);
  ctx.lineTo(-16 * s, 6 * s);
  ctx.lineTo(-10 * s, 11 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.moveTo(18 * s, 0);
  ctx.lineTo(2 * s, -6 * s);
  ctx.lineTo(2 * s, 6 * s);
  ctx.closePath();
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = '#7fd4f7';
  ctx.beginPath();
  ctx.arc(7 * s, 0, 3.4 * s, 0, Math.PI * 2);
  ctx.fill();
  // Wing lights.
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.arc(-10 * s, -11 * s, 2 * s, 0, Math.PI * 2);
  ctx.arc(-10 * s, 11 * s, 2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ship label.
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('SS AURORA', p.x, p.y + 30);
}

function drawNavLine(renderer, game, cam) {
  const { ctx } = renderer;
  if (!game.navTarget) return;
  const from = worldToScreen(cam, game.ship.x, game.ship.y);
  const to = worldToScreen(cam, game.navTarget.x, game.navTarget.y);
  ctx.strokeStyle = 'rgba(127, 212, 247, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#7fd4f7';
  ctx.beginPath();
  ctx.arc(to.x, to.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#04060f';
  ctx.font = `bold 9px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('×', to.x, to.y + 3);
}

// ---- HUD, minimap, log, hints ----

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(4, 10, 24, 0.85)';
  ctx.strokeStyle = 'rgba(127, 212, 247, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, good, bad) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  const color = frac > 0.5 ? good : frac > 0.25 ? '#ffb347' : bad;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), h, 4);
  ctx.fill();
}

function drawHud(renderer, game) {
  const { ctx } = renderer;
  const ship = game.ship;
  panel(ctx, 12, 10, 318, 96);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('FUEL', 24, 30);
  bar(ctx, 74, 20, 150, 12, ship.fuel / 100, '#4ade80', '#ff5a5a');
  ctx.fillStyle = '#fff';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(`${Math.round(ship.fuel)}`, 232, 31);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('HULL', 24, 52);
  bar(ctx, 74, 42, 150, 12, ship.hull / 100, '#7fd4f7', '#ff5a5a');
  ctx.fillStyle = '#fff';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(`${Math.round(ship.hull)}`, 232, 53);
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`◈ ${game.score.toLocaleString('en-US')} CR`, 24, 76);
  ctx.fillStyle = '#9fe8b0';
  ctx.fillText(`MINERALS ${game.minerals}   •   SCANNED ${game.scanned}/6`, 24, 96);
  // Mission block, top centre.
  panel(ctx, 470, 10, 340, 74);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('MISSION — RECOVER THE RELICS', 640, 30);
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`⬢ ${game.relics} / ${RELIC_COUNT}   •   ${formatTimeLeft(game.timeLeft)}`, 640, 58);
  bar(ctx, 500, 66, 280, 8, missionProgress(game), '#ffd76a', '#ff5a5a');
}

function drawMinimap(renderer, game) {
  const { ctx } = renderer;
  const mw = 190;
  const mh = 124;
  const mx = VIEW_WIDTH - mw - 12;
  const my = 96;
  panel(ctx, mx, my, mw, mh);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('STAR MAP', mx + 10, my + 16);
  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;
  const ox = mx;
  const oy = my;
  const dot = (wx, wy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + wx * sx, oy + wy * sy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // Star.
  dot(game.world.star.x, game.world.star.y, '#ffb347', 5);
  // Planets: gold when unscanned, green when scanned.
  for (const planet of game.world.planets) {
    dot(planet.x, planet.y, planet.scanned ? '#4ade80' : '#ffd76a', planet.scanned ? 3 : 4);
  }
  // Station.
  ctx.fillStyle = '#7fd4f7';
  ctx.fillRect(ox + game.world.station.x * sx - 3, oy + game.world.station.y * sy - 3, 6, 6);
  // Ship.
  const shipX = ox + game.ship.x * sx;
  const shipY = oy + game.ship.y * sy;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(shipX + 6, shipY);
  ctx.lineTo(shipX - 5, shipY - 4);
  ctx.lineTo(shipX - 5, shipY + 4);
  ctx.closePath();
  ctx.fill();
  // Viewport frame.
  const cam = cameraFor(game.ship);
  const vw = (VIEW_WIDTH / cam.scale) * sx;
  const vh = (VIEW_HEIGHT / cam.scale) * sy;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + (cam.x - VIEW_WIDTH / 2 / cam.scale) * sx, oy + (cam.y - VIEW_HEIGHT / 2 / cam.scale) * sy, vw, vh);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawDiscoveryLog(renderer, game) {
  const { ctx } = renderer;
  const lx = VIEW_WIDTH - 322;
  const ly = 232;
  const lw = 310;
  const lh = 330;
  panel(ctx, lx, ly, lw, lh);
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('✦ DISCOVERY LOG', lx + 12, ly + 22);
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.4)';
  ctx.beginPath();
  ctx.moveTo(lx + 12, ly + 30);
  ctx.lineTo(lx + lw - 12, ly + 30);
  ctx.stroke();
  ctx.font = `12px ${FONT}`;
  let y = ly + 50;
  const shown = game.log.slice(0, 7);
  if (shown.length === 0) {
    ctx.fillStyle = '#8fa8c8';
    ctx.fillText('No discoveries yet.', lx + 12, y);
    ctx.fillText('Fly to a world and press E to scan it.', lx + 12, y + 18);
  }
  for (const entry of shown) {
    const lines = wrapText(ctx, entry, lw - 24);
    for (const line of lines.slice(0, 2)) {
      if (y > ly + lh - 12) break;
      ctx.fillStyle = entry.includes('RELIC') ? '#9fe8b0' : entry.includes('WARNING') || entry.includes('impact') ? '#ff9a8a' : '#cfe3ff';
      ctx.fillText(line, lx + 12, y);
      y += 16;
    }
    y += 4;
  }
  ctx.fillStyle = '#8fa8c8';
  ctx.font = `11px ${FONT}`;
  ctx.fillText('WASD / arrows — thrust • E — scan / harvest', lx + 12, ly + lh - 12);
}

function nearestPlanetForHint(game) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of game.world.planets) {
    const d = Math.hypot(planet.x - game.ship.x, planet.y - game.ship.y);
    if (d < bestDist) { bestDist = d; best = planet; }
  }
  return { planet: best, dist: bestDist };
}

function drawContextHint(renderer, game) {
  const { ctx } = renderer;
  if (game.screen !== SCREEN_PLAYING) return;
  const { planet, dist } = nearestPlanetForHint(game);
  let hint = 'Click anywhere in space to set a course — or fly with WASD / arrows.';
  if (planet && dist < planet.radius + 120) {
    hint = planet.scanned
      ? `Press E to harvest ${planet.name} — ${planet.mineralsLeft} ${planet.resource} left${planet.relicTaken ? '' : `, relic "${planet.relic}"`}`
      : `Press E to SCAN ${planet.name}`;
  } else if (planet) {
    const st = game.world.station;
    const ds = Math.hypot(st.x - game.ship.x, st.y - game.ship.y);
    if (ds < st.dockRadius + 60 && game.relics >= RELIC_COUNT) {
      hint = 'ALL RELICS ABOARD — dock at Haven Station to complete the expedition!';
    } else if (ds < st.dockRadius + 60) {
      hint = 'Docked zone — Haven Station refuels you and buys minerals.';
    } else {
      hint = `Nearest world: ${planet.name} — ${Math.round(dist)} m out. Click space to fly there.`;
    }
  }
  ctx.font = `bold 15px ${FONT}`;
  const w = ctx.measureText(hint).width + 28;
  panel(ctx, (VIEW_WIDTH - w) / 2, VIEW_HEIGHT - 44, w, 32);
  ctx.fillStyle = '#eaf4ff';
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW_WIDTH / 2, VIEW_HEIGHT - 23);
}

function drawObjectiveArrow(renderer, game, cam) {
  const { ctx } = renderer;
  if (game.screen !== SCREEN_PLAYING) return;
  let target = null;
  for (const planet of game.world.planets) {
    if (!planet.scanned) { target = planet; break; }
  }
  if (!target) {
    for (const planet of game.world.planets) {
      if (planet.mineralsLeft > 0 || !planet.relicTaken) { target = planet; break; }
    }
  }
  if (!target) return;
  const p = worldToScreen(cam, target.x, target.y);
  if (p.x > 0 && p.x < VIEW_WIDTH && p.y > 0 && p.y < VIEW_HEIGHT) return;
  // Keep the arrow clear of the minimap and the discovery log.
  const cx = Math.max(40, Math.min(900, p.x));
  const cy = Math.max(130, Math.min(VIEW_HEIGHT - 60, p.y));
  const ang = Math.atan2(p.y - cy, p.x - cx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(target.name.toUpperCase(), cx, cy + 24);
}

// ---- Full-screen states ----

function drawMenuScreen(renderer, game) {
  const { ctx } = renderer;
  const t = renderer.time;
  // The menu opens on the real Reach: Solara burning at the centre,
  // its asteroid belt drifting past, nebulae behind — then a dim
  // veil so the title stays readable over the light.
  // Solara sits low-right, clear of the title and the briefing panel,
  // its belt drifting across the frame behind them.
  const menuCam = { x: 2900, y: 1800, scale: 0.62 };
  drawNebulae(renderer, game, menuCam, t);
  drawStarfield(renderer, game, menuCam, t);
  drawStar(renderer, game, menuCam, t);
  drawAsteroids(renderer, game, menuCam);
  const veil = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  veil.addColorStop(0, 'rgba(2, 6, 16, 0.42)');
  veil.addColorStop(0.5, 'rgba(2, 6, 16, 0.55)');
  veil.addColorStop(1, 'rgba(2, 6, 16, 0.68)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Title block.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('— A SURVEY EXPEDITION ACROSS THE VERIDIA REACH —', VIEW_WIDTH / 2, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('STELLAR DRIFT', VIEW_WIDTH / 2, 196);
  ctx.fillStyle = '#7fd4f7';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('Six worlds. Six relics. One ship. Ten minutes.', VIEW_WIDTH / 2, 238);
  // Briefing panel.
  panel(ctx, 300, 268, 680, 190);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Pilot the survey ship SS Aurora across a living star map.', VIEW_WIDTH / 2, 302);
  ctx.fillText('Scan each world, mine its minerals, recover its relic —', VIEW_WIDTH / 2, 330);
  ctx.fillText('then bring all six relics home to Haven Station.', VIEW_WIDTH / 2, 358);
  ctx.fillStyle = '#ffb08a';
  ctx.fillText('Watch your fuel. Dodge the asteroids. Respect the star.', VIEW_WIDTH / 2, 392);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('WASD / ARROWS — thrust & steer      E — scan / harvest      CLICK — set course', VIEW_WIDTH / 2, 428);
  // Launch prompt, pulsing.
  const pulse = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('▶  CLICK OR PRESS ENTER TO LAUNCH', VIEW_WIDTH / 2, 520);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8fa8c8';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('Original game • vector art • synthesized sound • M mute • P pause • R restart', VIEW_WIDTH / 2, 560);
  ctx.fillText('Fuel, hull, credits, relics and the discovery log are tracked live in flight.', VIEW_WIDTH / 2, 584);
}

function drawPausedScreen(renderer) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(2, 6, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 10);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Press P to keep flying', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 34);
}

function drawWinScreen(renderer, game) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(2, 10, 6, 0.85)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('EXPEDITION COMPLETE!', VIEW_WIDTH / 2, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`All ${RELIC_COUNT} relics are home at Haven Station.`, VIEW_WIDTH / 2, 220);
  panel(ctx, 400, 258, 480, 210);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = `18px ${FONT}`;
  const b = game.winBonus || { timeBonus: 0, fuelBonus: 0, hullBonus: 0 };
  ctx.fillText(`SCORE  ${game.score.toLocaleString('en-US')} CR`, VIEW_WIDTH / 2, 300);
  ctx.fillText(`Time bonus  +${b.timeBonus}  •  Fuel bonus  +${b.fuelBonus}  •  Hull bonus  +${b.hullBonus}`, VIEW_WIDTH / 2, 336);
  ctx.fillText(`Worlds scanned  ${game.scanned}/6   •   Asteroid hits  ${game.stats.hits}`, VIEW_WIDTH / 2, 372);
  ctx.fillText(`Distance flown  ${Math.round(game.stats.distance).toLocaleString('en-US')} m`, VIEW_WIDTH / 2, 408);
  ctx.fillText(`Time to spare  ${formatTimeLeft(game.timeLeft)}`, VIEW_WIDTH / 2, 440);
  const pulse = 0.65 + 0.35 * Math.sin(renderer.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('Press R to fly again', VIEW_WIDTH / 2, 540);
  ctx.globalAlpha = 1;
}

function drawGameOverScreen(renderer, game) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(16, 2, 6, 0.85)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = `bold 60px ${FONT}`;
  ctx.fillText('MISSION LOST', VIEW_WIDTH / 2, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText(game.gameOverReason, VIEW_WIDTH / 2, 220);
  panel(ctx, 400, 258, 480, 180);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = `18px ${FONT}`;
  ctx.fillText(`SCORE  ${game.score.toLocaleString('en-US')} CR`, VIEW_WIDTH / 2, 300);
  ctx.fillText(`Relics recovered  ${game.relics} / ${RELIC_COUNT}   •   Worlds scanned  ${game.scanned}/6`, VIEW_WIDTH / 2, 336);
  ctx.fillText(`Minerals mined  ${game.stats.harvests}   •   Fuel canisters  ${game.stats.canisters}`, VIEW_WIDTH / 2, 372);
  ctx.fillText(`Distance flown  ${Math.round(game.stats.distance).toLocaleString('en-US')} m`, VIEW_WIDTH / 2, 408);
  const pulse = 0.65 + 0.35 * Math.sin(renderer.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('Press R to try again', VIEW_WIDTH / 2, 510);
  ctx.globalAlpha = 1;
}
