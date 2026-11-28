// Game-wide constants: canvas size, physics, stages and the autumn palette.
// One clear job: every number the rest of the game tunes against lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const GRAVITY = 2800;
export const JUMP_VELOCITY = -1020;
export const BASE_SPEED = 430;
export const MAX_LIVES = 3;
export const ESCAPE_DISTANCE_M = 2200;
export const PX_PER_M = 22;

// Stages the turkey runs through; each grows faster and spawns nastier hazards.
export const STAGES = [
  { name: 'FARMYARD', endM: 600, speed: 430, sky: '#f7b267', far: '#e07a3f', near: '#8a5a2b', ground: '#a4713a', accent: '#d97b29' },
  { name: 'BARN', endM: 1400, speed: 520, sky: '#e88f4d', far: '#7a3b1e', near: '#5d2f16', ground: '#7c4a21', accent: '#c94f2e' },
  { name: 'KITCHEN', endM: 2200, speed: 610, sky: '#f2a541', far: '#b4552d', near: '#6e2f1a', ground: '#8a5a30', accent: '#e4572e' },
];

export const PALETTE = {
  turkeyBody: '#6b4423',
  turkeyDark: '#4a2c14',
  turkeyLight: '#8a5a2b',
  featherTip: '#c98a3f',
  wattle: '#d62828',
  beak: '#f4a259',
  farmerShirt: '#3a6ea5',
  farmerOveralls: '#2b4c7e',
  farmerSkin: '#f2c094',
  farmerHat: '#d9a441',
  corn: '#ffd23f',
  cornHusk: '#5a8f3c',
  flame: '#ff7b00',
  flameCore: '#ffd23f',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#3b2f2f',
  heart: '#e63946',
  cream: '#fff3d6',
  ink: '#2b1a0e',
};

// Where the farmer starts behind the turkey, in pixels, and how close he may get.
export const FARMER_GAP_START = 150;
export const FARMER_GAP_MAX = 210;
export const FARMER_GAP_CAUGHT = 14;
export const FARMER_GAP_HIT_PENALTY = 52;
export const FARMER_GAP_RECOVER_PER_S = 14;
export const FARMER_GAP_CORN_BONUS = 6;

export function stageFor(distanceM) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distanceM < STAGES[i].endM) return { index: i, ...STAGES[i] };
  }
  return { index: STAGES.length - 1, ...STAGES[STAGES.length - 1] };
}
