// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (chase the lowest good star, keep clear of the embers),
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.
import { CONFIG } from './config.js';
import { EVENT_OVER, KIND_EMBER, isOver, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 36;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
/** Extra clearance the play pilot keeps from an ember, covering its sway. */
const SWAY_MARGIN = 24;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move:
 * the play scene's pilot looks well ahead and keeps all its lives; the end
 * scene's looks only a moment ahead, so it is caught out once the embers
 * speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.25;

/** Seconds until moving in `direction` runs the lantern into an ember. */
function timeToHit(state, direction, horizon) {
  const lantern = state.lantern;
  const catchTop = lantern.y - 4;
  const catchBottom = lantern.y + lantern.height + 6;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(
      state.width - lantern.width,
      Math.max(0, lantern.x + direction * CONFIG.lantern.speed * t),
    );
    const centre = x + lantern.width / 2;
    for (const item of state.items) {
      if (item.kind !== KIND_EMBER) continue;
      const y = item.y + item.speed * t;
      if (
        y + item.radius > catchTop &&
        y - item.radius < catchBottom &&
        Math.abs(item.x - centre) < lantern.width / 2 + item.radius * 0.6 + SWAY_MARGIN
      ) {
        return t;
      }
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest good star. A reckless
 *  pilot chases the star and never looks at the embers at all. */
function autopilot(state, horizon, reckless) {
  const lantern = state.lantern;
  let target = null;
  for (const item of state.items) {
    if (item.kind === KIND_EMBER) continue;
    if (target === null || item.y > target.y) target = item;
  }
  const aim = target === null ? state.width / 2 : target.x;
  const centre = lantern.x + lantern.width / 2;
  const wanted = aim > centre + 8 ? 1 : aim < centre - 8 ? -1 : 0;
  if (reckless) return wanted;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const direction of DIRECTIONS) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS * 60; i += 1) {
      stepWorld(world, 1 / 60, { dir: 0, targetX: null }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  const reckless = name === 'end';
  for (let i = 0; i < limit * 60; i += 1) {
    const events = stepWorld(world, 1 / 60, { dir: autopilot(world.state, horizon, reckless), targetX: null }, false);
    if (events & EVENT_OVER) break;
  }
  const over = isOver(world);
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
