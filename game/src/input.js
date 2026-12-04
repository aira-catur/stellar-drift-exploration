// STELLAR DRIFT — keyboard, mouse and touch input.
// One job: read the player's hands and hand the game one clean
// input object per frame: thrust, turn, brake, interact, navTarget.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    thrust: 0,
    turn: 0,
    brake: false,
    interactPressed: false,
    navTarget: null, // { x, y } in world coordinates, set by click
    navTargetScreen: null,
    anyKey: false,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    KeyE: 'interact', Space: 'interact',
    KeyM: 'mute', KeyP: 'pause', KeyR: 'restart', Enter: 'confirm',
  };

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (['up', 'down', 'left', 'right', 'interact'].includes(action)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      input.keys.add(action);
      input.anyKey = true;
      if (action === 'interact') input.interactPressed = true;
      if (action === 'mute') input.mutePressed = true;
      if (action === 'pause') input.pausePressed = true;
      if (action === 'restart') input.restartPressed = true;
      if (action === 'confirm') input.confirmPressed = true;
    }
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) input.keys.delete(action);
  }

  // Click (or tap) anywhere in space: the autopilot flies there.
  // Clicking a HUD button is handled by the button, not by this.
  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const sx = event.clientX - rect.left;
    const sy = event.clientY - rect.top;
    input.navTargetScreen = { x: sx, y: sy };
    input.pointerDown = true;
  }

  function onPointerUp() {
    input.pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  return input;
}

// Read the held keys into thrust/turn/brake for this frame.
export function readFlightInput(input) {
  const keys = input.keys;
  const up = keys.has('up');
  const down = keys.has('down');
  const left = keys.has('left');
  const right = keys.has('right');
  input.thrust = up ? 1 : 0;
  input.turn = (left ? -1 : 0) + (right ? 1 : 0);
  input.brake = down;
  return input;
}

// One-shot flags, consumed after the game reads them.
export function consumePressed(input) {
  const out = {
    interact: input.interactPressed,
    mute: !!input.mutePressed,
    pause: !!input.pausePressed,
    restart: !!input.restartPressed,
    confirm: !!input.confirmPressed,
  };
  input.interactPressed = false;
  input.mutePressed = false;
  input.pausePressed = false;
  input.restartPressed = false;
  input.confirmPressed = false;
  return out;
}
