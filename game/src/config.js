// Logical dimensions, layout zones, painterly palette, tuning, and deterministic PRNG.

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 800;
export const FIXED_DT = 1 / 60;

export const HUD_ZONE = { x: 0, y: 0, w: 1280, h: 56 };
export const SCENE_ZONE = { x: 0, y: 56, w: 1280, h: 516 };
export const FLOOR_BAND = { minX: 115, maxX: 1125, minY: 492, maxY: 554 };
export const DIALOGUE_ZONE = { x: 96, y: 576, w: 1088, h: 102 };
export const INVENTORY_ZONE = { x: 0, y: 684, w: 1280, h: 116 };

export const KEEPER_SPEED = 320;
export const LIGHTING_DURATION = 3.0;
export const TYPEWRITER_CPS = 64;
export const MAX_PARTICLES = 120;

export const FONT_SERIF = 'Georgia, "Palatino Linotype", serif';
export const FONT_SANS = '"Trebuchet MS", "Segoe UI", sans-serif';

export const PALETTE = {
  // Dusk & Sky
  nightTop: '#0b1426',
  nightMid: '#182b49',
  duskHorizon: '#485675',
  duskRose: '#7d5b68',
  stormTop: '#08101e',
  stormMid: '#14233b',
  stormHorizon: '#2a435f',
  dawnTop: '#243b6b',
  dawnMid: '#7d627d',
  dawnCoral: '#df8a68',
  dawnGold: '#f7ca77',

  // Sea & Reef
  seaDeep: '#0d2236',
  seaMid: '#183c54',
  seaFoam: '#9ec7d1',
  dawnSeaDeep: '#1b4768',
  dawnSeaLight: '#5a8ea6',
  reefDark: '#0b121d',

  // Cottage Wood & Hearth
  wallCedar: '#2d211b',
  wallPlankDark: '#211713',
  wallPlankLight: '#3c2c22',
  stoneDark: '#29303b',
  stoneLight: '#3d4756',
  floorOak: '#3b291f',
  floorHighlight: '#4f3829',
  hearthGlow: '#f59c42',
  emberCore: '#ffe29a',

  // Brass, Iron & Accents
  brassDark: '#7a5926',
  brassMid: '#b9893d',
  brassBright: '#f3cb74',
  ironDark: '#1b222c',
  ironMid: '#2e3847',
  ironEdge: '#54647a',
  glassCool: '#7aa7bd',
  glassHighlight: '#cbe6f0',

  // Characters & UI
  keeperCoat: '#1e354d',
  keeperCoatShade: '#132234',
  keeperScarf: '#b84237',
  keeperSkin: '#e6b896',
  kikiFur: '#d97e38',
  kikiStripe: '#9b4a18',
  kikiCream: '#f6dfba',
  uiPanelBg: 'rgba(13, 21, 35, 0.92)',
  uiText: '#f5ebd6',
  uiMuted: '#a7b7c9',
  uiGold: '#f2c76e',
};

/** Deterministic mulberry32 PRNG for reproducible grain, stars, waves, and particles. */
export function createSeededRng(seed = 1) {
  let state = (Number(seed) || 1) >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
