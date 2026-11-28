// Keyboard + mouse input: jump, duck, pause, restart and clickable buttons.
// The game asks this module what the player did; it never touches the DOM itself.
export function createInput(canvas) {
  const state = {
    jumpPressed: false, // edge: true for one frame after a jump key/click
    duckHeld: false,
    pausePressed: false,
    restartPressed: false,
    startPressed: false,
    pointerX: 0,
    pointerY: 0,
    pointerClicked: false,
  };
  const keys = new Set();

  function pressJump() {
    if (!state.jumpPressed) state.jumpPressed = true;
    state.startPressed = true;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      event.preventDefault();
      pressJump();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      event.preventDefault();
      state.duckHeld = true;
      keys.add(code);
    } else if (code === 'KeyP' || code === 'Escape') {
      state.pausePressed = true;
    } else if (code === 'KeyR' || code === 'Enter') {
      state.restartPressed = true;
      state.startPressed = true;
    }
    keys.add(code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      state.duckHeld = keys.has('ArrowDown') || keys.has('KeyS');
    }
  }

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onPointerDown(event) {
    const pos = canvasPos(event);
    state.pointerX = pos.x;
    state.pointerY = pos.y;
    state.pointerClicked = true;
    pressJump();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    state,
    // Call once per frame after the game has read the edge flags.
    consumeEdges() {
      state.jumpPressed = false;
      state.pausePressed = false;
      state.restartPressed = false;
      state.startPressed = false;
      state.pointerClicked = false;
    },
    isDuckHeld() {
      return state.duckHeld;
    },
  };
}
