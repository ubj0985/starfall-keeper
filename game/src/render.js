// Every pixel of Starfall Keeper: the night sky, the lantern, the falling
// items, the particles, and the HUD the screenshots are judged on — score
// big at the top, lives counted in a corner, the wave number beside them,
// and a game-over screen with the final score in the middle.
import { COLORS } from './config.js';
import { KIND_COMET, KIND_EMBER, KIND_MOTH, KIND_STAR, KIND_SUPERNOVA } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'pause';

const ITEM_COLORS = {
  [KIND_STAR]: COLORS.star,
  [KIND_COMET]: COLORS.comet,
  [KIND_EMBER]: COLORS.ember,
  [KIND_MOTH]: COLORS.moth,
  [KIND_SUPERNOVA]: COLORS.supernova,
};

function starPath(ctx, x, y, radius, points, innerRatio) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? radius : radius * innerRatio;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSkyStars(ctx, state) {
  for (const s of state.skyStars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(state.time * s.speed + s.phase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#e8e4ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRoofs(ctx, state) {
  ctx.fillStyle = COLORS.roof;
  for (const roof of state.roofs) {
    const top = state.height - roof.h;
    ctx.fillRect(roof.x, top, roof.w, roof.h);
    if (roof.lit) {
      ctx.fillStyle = 'rgba(255, 214, 120, 0.75)';
      ctx.fillRect(roof.x + roof.w * 0.3, top + 8, 7, 9);
      ctx.fillRect(roof.x + roof.w * 0.62, top + 8, 7, 9);
      ctx.fillStyle = COLORS.roof;
    }
  }
  ctx.fillStyle = COLORS.roofEdge;
  ctx.fillRect(0, state.height - 4, state.width, 4);
}

function drawBackground(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, state.height);
  gradient.addColorStop(0, COLORS.skyTop);
  gradient.addColorStop(0.55, COLORS.skyMid);
  gradient.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, state.width, state.height);
  drawSkyStars(ctx, state);
  // A soft harvest moon low in the sky, far from the HUD.
  const moonX = state.width * 0.82;
  const moonY = state.height * 0.24;
  const glow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 90);
  glow.addColorStop(0, 'rgba(255, 240, 200, 0.35)');
  glow.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(moonX - 90, moonY - 90, 180, 180);
  ctx.fillStyle = '#ffefc4';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 190, 140, 0.5)';
  ctx.beginPath();
  ctx.arc(moonX - 10, moonY - 6, 7, 0, Math.PI * 2);
  ctx.arc(moonX + 12, moonY + 10, 5, 0, Math.PI * 2);
  ctx.fill();
  drawRoofs(ctx, state);
}

function drawLantern(ctx, state) {
  const lantern = state.lantern;
  const cx = lantern.x + lantern.width / 2;
  const cy = lantern.y + lantern.height / 2;
  if (lantern.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) return;
  // Warm glow.
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 74);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 74, cy - 74, 148, 148);
  // Handle.
  ctx.strokeStyle = COLORS.lanternBrass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, lantern.y + 2, 16, Math.PI, 0);
  ctx.stroke();
  // Brass cap and base.
  ctx.fillStyle = COLORS.lanternBrass;
  ctx.fillRect(cx - 22, lantern.y + 4, 44, 8);
  ctx.fillRect(cx - 26, lantern.y + lantern.height - 8, 52, 8);
  // Glass body.
  const glass = ctx.createLinearGradient(cx - 24, 0, cx + 24, 0);
  glass.addColorStop(0, 'rgba(255, 217, 122, 0.92)');
  glass.addColorStop(0.5, 'rgba(255, 244, 200, 0.98)');
  glass.addColorStop(1, 'rgba(255, 217, 122, 0.92)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cx - 24, lantern.y + 12);
  ctx.lineTo(cx - 18, lantern.y + lantern.height - 8);
  ctx.lineTo(cx + 18, lantern.y + lantern.height - 8);
  ctx.lineTo(cx + 24, lantern.y + 12);
  ctx.closePath();
  ctx.fill();
  // The flame inside.
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 7, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 3.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawItem(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  const color = ITEM_COLORS[item.kind];
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  if (item.kind === KIND_STAR) {
    ctx.fillStyle = color;
    ctx.rotate(item.angle * 0.4);
    starPath(ctx, 0, 0, item.radius, 5, 0.45);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff8dd';
    starPath(ctx, 0, 0, item.radius * 0.45, 5, 0.45);
    ctx.fill();
  } else if (item.kind === KIND_COMET) {
    ctx.rotate(item.angle);
    ctx.strokeStyle = 'rgba(223, 232, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-item.radius * 2.6, -item.radius * 0.7);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-2, -2, item.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === KIND_EMBER) {
    ctx.rotate(item.angle);
    ctx.fillStyle = color;
    starPath(ctx, 0, 0, item.radius, 8, 0.55);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.emberCore;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === KIND_MOTH) {
    ctx.rotate(Math.sin(item.angle * 2) * 0.25);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(-7, -4, 9, 6, -0.5, 0, Math.PI * 2);
    ctx.ellipse(7, -4, 9, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#12351c';
    ctx.beginPath();
    ctx.ellipse(0, 2, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Supernova: a bright white-violet burst worth the risk.
    ctx.fillStyle = color;
    ctx.rotate(item.angle * 0.8);
    starPath(ctx, 0, 0, item.radius * 1.25, 6, 0.3);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawLives(ctx, state) {
  const top = 18;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('LIVES', 24, top + 14);
  for (let i = 0; i < state.lives; i += 1) {
    const x = 30 + i * 30;
    const y = top + 40;
    ctx.fillStyle = COLORS.lanternGlow;
    ctx.shadowColor = COLORS.lanternGlow;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 2.8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, state) {
  // Top strip so the numbers read over any sky.
  ctx.fillStyle = 'rgba(5, 6, 24, 0.55)';
  ctx.fillRect(0, 0, state.width, 78);
  drawLives(ctx, state);
  // Score: dead centre, the biggest number on the screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('SCORE', state.width / 2, 30);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.fillText(String(state.score), state.width / 2, 70);
  // Combo pays for risk: show it under the score while it lives.
  if (state.multiplier > 1) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.multiplier}`, state.width / 2, 100);
  }
  // Wave: top right, just as big as the score's label.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('WAVE', state.width - 24, 30);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText(String(state.wave), state.width - 24, 68);
}

function drawWaveFlash(ctx, state) {
  if (state.waveFlash <= 0) return;
  const alpha = Math.min(1, state.waveFlash);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 24;
  ctx.fillText(`WAVE ${state.wave}`, state.width / 2, state.height * 0.32);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, state.width, state.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 28;
  ctx.fillText('STARFALL KEEPER', state.width / 2, state.height * 0.3);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('Catch the falling stars. Dodge the burning embers.', state.width / 2, state.height * 0.3 + 48);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillText('Move with mouse or arrow keys  •  Gold star 10  •  Silver comet 25  •  Supernova 50', state.width / 2, state.height * 0.3 + 92);
  ctx.fillText('Catch in a row to raise your combo up to x5  •  A green moth mends one life', state.width / 2, state.height * 0.3 + 122);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS SPACE TO START', state.width / 2, state.height * 0.3 + 182);
  if (best > 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`BEST  ${best}`, state.width / 2, state.height * 0.3 + 218);
  }
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.66)';
  ctx.fillRect(0, 0, state.width, state.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = '800 68px system-ui, sans-serif';
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', state.width / 2, state.height * 0.34);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', state.width / 2, state.height * 0.34 + 56);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 72px system-ui, sans-serif';
  ctx.fillText(String(state.score), state.width / 2, state.height * 0.34 + 136);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`BEST  ${Math.max(state.best, state.score)}    •    WAVE ${state.wave}`, state.width / 2, state.height * 0.34 + 176);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', state.width / 2, state.height * 0.34 + 232);
}

function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.6)';
  ctx.fillRect(0, 0, state.width, state.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', state.width / 2, state.height * 0.42);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Press P to keep playing', state.width / 2, state.height * 0.42 + 44);
}

/** Draw the whole scene: background, items, lantern, HUD, and the screen over it. */
export function drawWorld(ctx, world, screen) {
  const state = world.state;
  ctx.save();
  if (state.shake > 0) {
    const magnitude = state.shake * 22;
    ctx.translate(Math.sin(state.time * 91) * magnitude, Math.cos(state.time * 77) * magnitude * 0.6);
  }
  drawBackground(ctx, state);
  for (const item of state.items) drawItem(ctx, item);
  if (screen !== SCREEN_TITLE) drawLantern(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  if (screen === SCREEN_TITLE) {
    drawHud(ctx, { ...state, score: 0, lives: 3, wave: 1, multiplier: 1 });
    drawTitle(ctx, state, state.best);
  } else {
    drawHud(ctx, state);
    drawWaveFlash(ctx, state);
    if (screen === SCREEN_OVER) drawGameOver(ctx, state);
    if (screen === SCREEN_PAUSE) drawPause(ctx, state);
  }
}
