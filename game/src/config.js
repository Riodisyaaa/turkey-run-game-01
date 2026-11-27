// Gobble Dash — tuning, stages and palette. One job: every number the game
// balances on lives here, so tuning never hides inside the game logic.

export const VIEW = { width: 1280, height: 800, groundY: 700 };
export const TURKEY_X = 300;

export const PHYSICS = {
  gravity: 2600,
  jumpVelocity: -1020,
  slideTime: 0.55,
  hideTime: 2.2,
  stumbleTime: 0.85,
  invulnerableTime: 1.4,
  runAccel: 0,
};

export const RUN = {
  baseSpeed: 380,
  stageSpeedBonus: 45,
  distanceSpeedBonus: 0.05,
  maxSpeed: 660,
  escapeMeters: 2200,
  farmerStartGap: 420,
  farmerCatchGap: 36,
  farmerMaxGap: 640,
  farmerBaseGain: 6, // px per second the farmer closes when you run plainly
  cleanRunBonus: 11, // px per second you pull away while running clean
  hidePullAway: 75, // px per second the farmer loses while you hide
  sprintClose: 270, // px per second the farmer closes while sprinting
  hitKnockback: 130, // px the farmer gains when a hazard hits you
  stumbleKnockback: 95,
  cornPullAway: 3,
  spottedRise: 0.85, // per second while in the open and the farmer is near
  spottedFall: 0.5,
  spottedNear: 280, // farmer gap under this starts the spotted meter
  spottedSprintTime: 2.5,
};

export const STAGES = [
  {
    name: 'THE FARMYARD',
    untilMeters: 600,
    skyTop: '#f9b64f',
    skyBottom: '#fde9b8',
    hill: '#c98a3d',
    ground: '#a06a2e',
    groundDark: '#7d5222',
    path: '#d9a55c',
    spawnInterval: 1.18,
    knifeChance: 0.16,
    pumpkinChance: 0.10,
    swingChance: 0,
    ovenChance: 0,
    label: 'Stage 1 — Farmyard',
  },
  {
    name: 'THE BARN',
    untilMeters: 1400,
    skyTop: '#e08a3c',
    skyBottom: '#f7cf8a',
    hill: '#8a5a2e',
    ground: '#6e4a26',
    groundDark: '#54371c',
    path: '#a67c44',
    spawnInterval: 1.0,
    knifeChance: 0.24,
    pumpkinChance: 0.14,
    swingChance: 0.16,
    ovenChance: 0,
    label: 'Stage 2 — The Barn',
  },
  {
    name: 'THE KITCHEN',
    untilMeters: 2200,
    skyTop: '#c96a2e',
    skyBottom: '#f2b25c',
    hill: '#5e3a20',
    ground: '#4c2f1a',
    groundDark: '#3a2413',
    path: '#8a5a30',
    spawnInterval: 0.82,
    knifeChance: 0.30,
    pumpkinChance: 0.16,
    swingChance: 0.20,
    ovenChance: 0.20,
    label: 'Stage 3 — The Kitchen',
  },
];

export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#5e3a1a',
  turkeyLight: '#c98a4b',
  featherGold: '#e8a83c',
  featherRed: '#c0392b',
  featherBrown: '#7a4a22',
  beak: '#f39c12',
  wattle: '#c0392b',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#2e5a88',
  farmerHat: '#d9b36a',
  farmerSkin: '#f0c08a',
  corn: '#f5d90a',
  knifeBlade: '#dfe6e9',
  knifeHandle: '#4a2c14',
  ovenBody: '#5d6d7e',
  ovenFire: '#ff7f2a',
  pumpkin: '#e67e22',
  bush: '#4e7d32',
  hay: '#e3b505',
  cream: '#fff3d6',
  ink: '#3a2413',
};

export const SCORE = {
  perMeter: 10,
  perCorn: 25,
  stageBonus: 500,
  escapeBonus: 1000,
};

export const KEYS = {
  jump: ['Space', 'ArrowUp', 'KeyW'],
  slide: ['ArrowDown', 'KeyS'],
  hide: ['KeyH'],
  start: ['Enter', 'NumpadEnter'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
};
