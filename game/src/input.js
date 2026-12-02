// Keyboard and mouse state, kept apart from the rules so the world can be
// driven by a real player or, for screenshots, by an autopilot instead.
// Keys held down are a direction (-1, 0, 1); the mouse gives a target x the
// lantern eases toward. Clicks and taps are edge events the game loop reads.
export function makeInput() {
  return {
    left: false,
    right: false,
    mouseX: null,
    mouseActive: false,
    pressed: false, // a click or tap happened since the last read
    keyPressed: '', // the last key pressed since the last read (' ' or 'r' ...)
  };
}

/** Attach listeners to `element` (the canvas) and `target` (the window). */
export function attachInput(input, element, target) {
  const down = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') input.left = true;
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') input.right = true;
    if (event.key === ' ' || event.key === 'r' || event.key === 'R' || event.key === 'p' || event.key === 'P') {
      input.keyPressed = event.key.toLowerCase();
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === ' ') event.preventDefault();
  };
  const up = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') input.left = false;
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') input.right = false;
  };
  target.addEventListener('keydown', down);
  target.addEventListener('keyup', up);
  element.addEventListener('mousemove', (event) => {
    const rect = element.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseActive = true;
  });
  element.addEventListener('mousedown', () => {
    input.pressed = true;
  });
  element.addEventListener('touchstart', (event) => {
    const rect = element.getBoundingClientRect();
    const touch = event.touches[0];
    input.mouseX = touch.clientX - rect.left;
    input.mouseActive = true;
    input.pressed = true;
    event.preventDefault();
  }, { passive: false });
  element.addEventListener('touchmove', (event) => {
    const rect = element.getBoundingClientRect();
    const touch = event.touches[0];
    input.mouseX = touch.clientX - rect.left;
    event.preventDefault();
  }, { passive: false });
}

/** The steering direction from the keys: -1 left, 0 still, 1 right. */
export function keyDirection(input) {
  return (input.right ? 1 : 0) - (input.left ? 1 : 0);
}

/** Clear the edge events after the game loop has read them. */
export function clearEdges(input) {
  input.pressed = false;
  input.keyPressed = '';
}
