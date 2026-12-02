// Starfall Keeper — every number the game runs on, in one place.
// Tuning lives here so the rules can be read at a glance: how fast things
// fall, what each catch is worth, how waves escalate, how the combo pays.
export const CONFIG = {
  // The lantern the player slides along the bottom of the sky.
  lantern: {
    width: 96,
    height: 60,
    // Pixels per second the lantern travels under keys; the mouse eases it.
    speed: 580,
    // How far above the bottom edge the lantern hovers.
    hover: 58,
  },
  lives: { start: 3, max: 5 },
  // New items appear on a timer that tightens as waves rise.
  spawn: {
    startInterval: 0.95,
    minInterval: 0.34,
    tightenPerWave: 0.07,
  },
  // Base fall speeds in pixels per second, plus this much per wave.
  fall: {
    star: 150,
    comet: 265,
    ember: 180,
    moth: 130,
    supernova: 330,
    perWave: 20,
  },
  // Points per catch, before the combo multiplier.
  points: { star: 10, comet: 25, moth: 15, supernova: 50 },
  // Every `perLevel` catches in a row raises the multiplier by one, to a cap.
  combo: { perLevel: 3, maxMultiplier: 5 },
  // Catches needed to raise the wave.
  waveEveryCaught: 18,
  // Seconds of mercy after an ember hit, so one ember cannot take two lives.
  invulnerableSeconds: 1.2,
  // Odds when an item is spawned: star, comet, ember, moth, supernova.
  odds: { star: 0.52, comet: 0.2, ember: 0.2, moth: 0.05, supernova: 0.03 },
  // How far an item may drift sideways while it falls.
  sway: 26,
};

// The night palette: deep indigo sky, warm lantern gold, and one alarming red
// reserved for the embers, so the eye always finds the nearest threat.
export const COLORS = {
  skyTop: '#070b26',
  skyMid: '#141238',
  skyBottom: '#2a1a52',
  roof: '#0a0a20',
  roofEdge: '#1c1440',
  lanternGlass: '#ffd97a',
  lanternGlow: '#ffb347',
  lanternBrass: '#c98f2e',
  star: '#ffd75e',
  comet: '#dfe8ff',
  ember: '#ff5a3c',
  emberCore: '#ffb03c',
  moth: '#7dff9a',
  supernova: '#e8b4ff',
  hud: '#f4f0ff',
  hudDim: '#b9b3dd',
  gold: '#ffd75e',
  danger: '#ff6b57',
  panel: 'rgba(8, 8, 28, 0.72)',
};
