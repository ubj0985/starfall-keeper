// The rules of Starfall Keeper, with no drawing and no input in them: a
// lantern slides along the bottom of the night sky, stars fall, and the
// player catches the good ones while the burning embers cost a life.
// Catching in a row builds a combo multiplier; letting a good star slip past
// breaks it. Every 18 catches the wave rises and the sky falls faster.
import { CONFIG } from './config.js';
import { chance, intIn, makeRandom, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;

export const KIND_STAR = 'star';
export const KIND_COMET = 'comet';
export const KIND_EMBER = 'ember';
export const KIND_MOTH = 'moth';
export const KIND_SUPERNOVA = 'supernova';

const GOOD_KINDS = [KIND_STAR, KIND_COMET, KIND_MOTH, KIND_SUPERNOVA];

/** A fresh world for a field of `width` by `height`, seeded for replays. */
export function makeWorld(width, height, seed) {
  const world = {
    width,
    height,
    seed,
    rng: makeRandom(seed),
    state: null,
  };
  world.state = freshState(world);
  return world;
}

function freshState(world) {
  const { width, height, rng } = world;
  const lantern = {
    x: width / 2 - CONFIG.lantern.width / 2,
    y: height - CONFIG.lantern.hover - CONFIG.lantern.height,
    width: CONFIG.lantern.width,
    height: CONFIG.lantern.height,
    invulnerable: 0,
  };
  // The far sky: twinkling stars and a rooftop skyline, both dealt by the
  // same seed so the backdrop is identical on every replay.
  const skyStars = [];
  for (let i = 0; i < 90; i += 1) {
    skyStars.push({
      x: rng() * width,
      y: rng() * height * 0.72,
      r: range(rng, 0.6, 1.9),
      phase: rng() * Math.PI * 2,
      speed: range(rng, 0.4, 1.4),
    });
  }
  const roofs = [];
  let x = -20;
  while (x < width + 20) {
    const w = range(rng, 46, 120);
    roofs.push({ x, w, h: range(rng, 14, 52), lit: chance(rng, 0.45) });
    x += w + range(rng, 2, 14);
  }
  return {
    width,
    height,
    time: 0,
    score: 0,
    best: 0,
    combo: 0,
    multiplier: 1,
    caught: 0,
    lives: CONFIG.lives.start,
    wave: 1,
    lantern,
    items: [],
    particles: [],
    skyStars,
    roofs,
    spawnIn: 0.6,
    waveFlash: 0,
    shake: 0,
    over: false,
  };
}

/** Back to the first night: same seed, same sky, zero score. */
export function resetWorld(world) {
  world.rng = makeRandom(world.seed);
  world.state = freshState(world);
}

/** Seconds between spawns at the current wave. */
function spawnInterval(wave) {
  const { startInterval, minInterval, tightenPerWave } = CONFIG.spawn;
  return Math.max(minInterval, startInterval - (wave - 1) * tightenPerWave);
}

function fallSpeed(kind, wave) {
  return CONFIG.fall[kind] + (wave - 1) * CONFIG.fall.perWave;
}

function spawnItem(world) {
  const { rng, state } = world;
  const roll = rng();
  const { star, comet, ember, moth } = CONFIG.odds;
  let kind = KIND_STAR;
  if (roll < star) kind = KIND_STAR;
  else if (roll < star + comet) kind = KIND_COMET;
  else if (roll < star + comet + ember) kind = KIND_EMBER;
  else if (roll < star + comet + ember + moth) kind = KIND_MOTH;
  else kind = KIND_SUPERNOVA;
  const radius = { star: 14, comet: 11, ember: 16, moth: 13, supernova: 15 }[kind];
  state.items.push({
    kind,
    x: range(rng, 30, state.width - 30),
    y: -24,
    radius,
    speed: fallSpeed(kind, state.wave) * range(rng, 0.9, 1.1),
    swayPhase: rng() * Math.PI * 2,
    sway: range(rng, 8, CONFIG.sway),
    spin: range(rng, -1.2, 1.2),
    angle: 0,
  });
}

function burst(state, x, y, color, count, power) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + state.time;
    const speed = power * (0.4 + ((i * 37) % 10) / 14);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      life: 0.55,
      maxLife: 0.55,
      color,
      size: 2.4,
    });
  }
}

function catchItem(world, item) {
  const { state } = world;
  const points = CONFIG.points[item.kind] * state.multiplier;
  state.score += points;
  state.combo += 1;
  state.caught += 1;
  state.multiplier = Math.min(
    CONFIG.combo.maxMultiplier,
    1 + Math.floor(state.combo / CONFIG.combo.perLevel),
  );
  if (item.kind === KIND_MOTH) {
    state.lives = Math.min(CONFIG.lives.max, state.lives + 1);
  }
  const color = { star: '#ffd75e', comet: '#dfe8ff', moth: '#7dff9a', supernova: '#e8b4ff' }[item.kind];
  burst(state, item.x, item.y, color, 12, 130);
  const wave = 1 + Math.floor(state.caught / CONFIG.waveEveryCaught);
  let event = EVENT_CATCH;
  if (wave > state.wave) {
    state.wave = wave;
    state.waveFlash = 1.4;
    event |= EVENT_WAVE;
  }
  return event;
}

function hitEmber(world, item) {
  const { state } = world;
  state.lives -= 1;
  state.combo = 0;
  state.multiplier = 1;
  state.lantern.invulnerable = CONFIG.invulnerableSeconds;
  state.shake = 0.35;
  burst(state, item.x, item.y, '#ff5a3c', 18, 190);
  if (state.lives <= 0) {
    state.over = true;
    state.best = Math.max(state.best, state.score);
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

/**
 * Advance the world by `dt` seconds. `steer` is { dir, targetX }: the keys
 * give a direction, the mouse gives a target x (used when no key is held).
 * In attract mode (the title screen) items fall and fade with no catches,
 * no misses and no lives lost. Returns an event bitmask.
 */
export function stepWorld(world, dt, steer, attract) {
  const { state } = world;
  if (state.over) return EVENT_NONE;
  state.time += dt;
  if (state.waveFlash > 0) state.waveFlash -= dt;
  if (state.shake > 0) state.shake -= dt;
  const lantern = state.lantern;
  if (lantern.invulnerable > 0) lantern.invulnerable -= dt;

  // Steering: keys win; otherwise ease toward the mouse target.
  if (steer.dir !== 0) {
    lantern.x += steer.dir * CONFIG.lantern.speed * dt;
  } else if (steer.targetX !== null && steer.targetX !== undefined) {
    const centre = lantern.x + lantern.width / 2;
    const diff = steer.targetX - centre;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), CONFIG.lantern.speed * 1.25 * dt);
    lantern.x += step;
  }
  lantern.x = Math.max(0, Math.min(state.width - lantern.width, lantern.x));

  // Spawning.
  state.spawnIn -= dt;
  if (state.spawnIn <= 0) {
    spawnItem(world);
    state.spawnIn = spawnInterval(state.wave) * range(world.rng, 0.75, 1.25);
  }

  let events = EVENT_NONE;
  const catchTop = lantern.y - 4;
  const catchBottom = lantern.y + lantern.height + 6;
  for (let i = state.items.length - 1; i >= 0; i -= 1) {
    const item = state.items[i];
    item.y += item.speed * dt;
    item.x += Math.sin(state.time * 1.6 + item.swayPhase) * item.sway * dt;
    item.angle += item.spin * dt;
    const centreX = lantern.x + lantern.width / 2;
    const withinX = Math.abs(item.x - centreX) < lantern.width / 2 + item.radius * 0.6;
    const withinY = item.y + item.radius > catchTop && item.y - item.radius < catchBottom;
    if (!attract && withinX && withinY) {
      state.items.splice(i, 1);
      if (item.kind === KIND_EMBER) {
        if (lantern.invulnerable <= 0) events |= hitEmber(world, item);
      } else {
        events |= catchItem(world, item);
      }
      continue;
    }
    if (item.y - item.radius > state.height) {
      state.items.splice(i, 1);
      if (!attract && GOOD_KINDS.includes(item.kind)) {
        // A good star slipped past: the combo breaks.
        state.combo = 0;
        state.multiplier = 1;
      }
    }
  }

  // Particles fade.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  return events;
}

/** True when the run is over. */
export function isOver(world) {
  return world.state.over;
}
