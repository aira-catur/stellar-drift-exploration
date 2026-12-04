// STELLAR DRIFT — boot and main loop.
// One job: wire input, audio, simulation and rendering together and
// run the 60 Hz loop. A ?shot=start|play|end URL renders one frozen
// frame of that state for screenshots; without it, the game plays.
import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import {
  createGame, startExpedition, updateGame,
  SCREEN_MENU, SCREEN_PLAYING, SCREEN_PAUSED, SCREEN_WIN, SCREEN_GAMEOVER,
} from './game.js';
import { createRenderer, drawGame, cameraFor, screenToWorld } from './render.js';
import { createInput, readFlightInput, consumePressed } from './input.js';
import {
  createAudioEngine, startAudio, setMuted, updateEngineHum,
  playScan, playHarvest, playRelic, playDock, playHit,
  playCanister, playWin, playGameOver,
} from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');
const shotMode = shot === 'play' || shot === 'end' || shot === 'start';

let game = createGame(seed);
if (shotMode) {
  game = applyShot(game, shot || 'start');
}
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudioEngine();

function announceStatus() {
  if (!statusLine) return;
  if (game.screen === SCREEN_MENU) {
    statusLine.textContent = 'STELLAR DRIFT menu. Press Enter to launch the expedition.';
  } else if (game.screen === SCREEN_PLAYING) {
    statusLine.textContent = `Flying. Fuel ${Math.round(game.ship.fuel)}, hull ${Math.round(game.ship.hull)}, score ${game.score}, relics ${game.relics} of 6.`;
  } else if (game.screen === SCREEN_WIN) {
    statusLine.textContent = `Expedition complete. Score ${game.score}. Press R to fly again.`;
  } else if (game.screen === SCREEN_GAMEOVER) {
    statusLine.textContent = `Mission lost. ${game.gameOverReason} Press R to try again.`;
  }
}

function playEventSound(event) {
  if (!audio.started) return;
  if (event === 'scan') playScan(audio);
  else if (event === 'harvest') playHarvest(audio);
  else if (event === 'relic') playRelic(audio);
  else if (event === 'dock') playDock(audio);
  else if (event === 'hit') playHit(audio);
  else if (event === 'canister') playCanister(audio);
}

function step(dt) {
  readFlightInput(input);
  const pressed = consumePressed(input);
  if (pressed.mute) {
    game.muted = !game.muted;
    setMuted(audio, game.muted);
  }
  if (pressed.restart && (game.screen === SCREEN_WIN || game.screen === SCREEN_GAMEOVER)) {
    game = startExpedition(game);
  }
  if (pressed.confirm && game.screen === SCREEN_MENU) {
    startAudio(audio);
    game = startExpedition(game);
  }
  if (pressed.pause && game.screen === SCREEN_PLAYING) {
    game.screen = SCREEN_PAUSED;
  } else if (pressed.pause && game.screen === SCREEN_PAUSED) {
    game.screen = SCREEN_PLAYING;
  }
  // Click to navigate: convert the click to a world point.
  if (input.navTargetScreen && game.screen === SCREEN_PLAYING) {
    const cam = cameraFor(game.ship);
    game.navTarget = screenToWorld(cam, input.navTargetScreen.x, input.navTargetScreen.y);
    input.navTargetScreen = null;
    startAudio(audio);
  }
  if (game.screen === SCREEN_PLAYING) {
    const wasScreen = game.screen;
    const simInput = {
      thrust: input.thrust,
      turn: input.turn,
      brake: input.brake,
      interact: pressed.interact,
      navTarget: input.thrust === 0 && input.turn === 0 && !input.brake ? game.navTarget : null,
    };
    updateGame(game, simInput, dt);
    const event = game.lastEvent;
    game.lastEvent = '';
    if (event) playEventSound(event);
    if (game.screen === SCREEN_WIN && wasScreen === SCREEN_PLAYING) playWin(audio);
    if (game.screen === SCREEN_GAMEOVER && wasScreen === SCREEN_PLAYING) playGameOver(audio);
    updateEngineHum(audio, game.ship.thrusting ? 1 : 0.12, dt);
  }
  // Clicking the menu launches, too.
  if (game.screen === SCREEN_MENU && input.pointerDown) {
    input.pointerDown = false;
    startAudio(audio);
    game = startExpedition(game);
  }
  drawGame(renderer, game);
  announceStatus();
}

function loop() {
  const dt = 1 / 60;
  step(dt);
  if (!shotMode) {
    requestAnimationFrame(loop);
  }
}

if (shotMode) {
  // One frozen frame, exactly as the screenshot needs it.
  drawGame(renderer, game);
  announceStatus();
} else {
  requestAnimationFrame(loop);
}

// Expose the live game for debugging and for the play-test harness.
window.__stellarDrift = { get game() { return game; }, startExpedition, updateGame };
