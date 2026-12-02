// Starfall Keeper — boot and game loop. The canvas fills the window, the
// world ticks at the display's pace, and the screens flow title -> play ->
// pause / game over -> play again. With ?shot=start|play|end the game
// instead stages one fixed scene from the seed, so a screenshot is a real
// render of the game's own code, identical on every run.
import { attachInput, clearEdges, keyDirection, makeInput } from './input.js';
import { drawWorld, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { isOver, makeWorld, resetWorld, stepWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

fitCanvas();
const world = makeWorld(canvas.width, canvas.height, seed);
const input = makeInput();
attachInput(input, canvas, window);

let screen = SCREEN_TITLE;
let staged = false;

if (shot) {
  // Screenshot mode: one staged scene, drawn frozen every frame.
  const stagedShot = stageShot(shot, world);
  screen = stagedShot.screen;
  world.state.best = stagedShot.best;
  staged = true;
}

window.addEventListener('resize', () => {
  fitCanvas();
  world.state.width = canvas.width;
  world.state.height = canvas.height;
  world.state.lantern.y = canvas.height - 58 - 60;
  world.state.lantern.x = Math.max(
    0,
    Math.min(canvas.width - world.state.lantern.width, world.state.lantern.x),
  );
});

function startGame() {
  resetWorld(world);
  world.state.best = Math.max(world.state.best, 0);
  screen = SCREEN_PLAY;
}

function restartGame() {
  const best = Math.max(world.state.best, world.state.score);
  resetWorld(world);
  world.state.best = best;
  screen = SCREEN_PLAY;
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
  last = now;
  if (!staged) {
    const key = input.keyPressed;
    const clicked = input.pressed;
    if (screen === SCREEN_TITLE) {
      stepWorld(world, dt, { dir: 0, targetX: null }, true);
      if (clicked || key === ' ') startGame();
    } else if (screen === SCREEN_PLAY) {
      const steer = {
        dir: keyDirection(input),
        targetX: input.mouseActive ? input.mouseX : null,
      };
      stepWorld(world, dt, steer, false);
      if (key === 'p') screen = SCREEN_PAUSE;
      if (isOver(world)) screen = SCREEN_OVER;
    } else if (screen === SCREEN_PAUSE) {
      if (key === 'p' || clicked) screen = SCREEN_PLAY;
    } else if (screen === SCREEN_OVER) {
      if (clicked || key === 'r' || key === ' ') restartGame();
    }
    clearEdges(input);
  }
  drawWorld(ctx, world, screen);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
