// Neon Courier — tuning, palette and layout constants.
// Every number that shapes how the game feels lives here, so tuning is one edit away.

export const VIEW = { width: 960, height: 640 };

export const ROAD = { left: 240, right: 720, lanes: 4 };
export const LANE_WIDTH = (ROAD.right - ROAD.left) / ROAD.lanes;

/** Centre x of a lane index (0..3). */
export function laneCenter(lane) {
  return ROAD.left + LANE_WIDTH * (lane + 0.5);
}

export const PLAYER = {
  width: 46,
  height: 66,
  startY: 520,
  minY: 150,
  maxY: 560,
  steerSpeed: 460,
  verticalSpeed: 260,
};

export const GOAL_DELIVERIES = 10;
export const START_LIVES = 3;

export const PALETTE = {
  skyTop: '#12082e',
  skyBottom: '#2b0f4d',
  buildingA: '#1b1038',
  buildingB: '#241448',
  buildingEdge: '#3b2370',
  windowLit: '#ffd166',
  windowDim: '#4d3a78',
  sidewalk: '#241a3d',
  road: '#171029',
  roadEdge: '#ff2d95',
  laneDash: '#8f7bd8',
  scooter: '#00e5ff',
  scooterDark: '#0090a8',
  rider: '#ff5fa2',
  parcel: '#ffd166',
  beacon: '#39ff88',
  coin: '#ffe066',
  shield: '#4dc9ff',
  clock: '#ffb347',
  turbo: '#ff2d95',
  carColors: ['#ff5a5a', '#5a8cff', '#ffb347', '#b678ff', '#4dd0a6'],
  text: '#f4f0ff',
  textDim: '#b9a8e8',
  danger: '#ff3b5c',
};

export const TUNING = {
  baseScroll: 250,
  scrollPerLevel: 22,
  maxScroll: 430,
  boostSpeed: 150,
  slowSpeed: 130,
  trafficIntervalStart: 1.15,
  trafficIntervalMin: 0.42,
  trafficIntervalPerLevel: 0.09,
  trafficSpeedMin: 60,
  trafficSpeedMax: 150,
  trafficSpeedPerLevel: 9,
  parcelInterval: 5.5,
  coinRunChance: 0.55,
  powerupInterval: 14,
  deliveryTimeStart: 15,
  deliveryTimePerLevel: 0.6,
  deliveryTimeMin: 9,
  deliveryBase: 200,
  deliveryTimeBonus: 12,
  coinScore: 25,
  nearMissScore: 15,
  nearMissDistance: 86,
  crashInvulnerable: 2.0,
  shieldTime: 0,
  turboTime: 4,
  clockBonus: 5,
  comboPerDelivery: 0.1,
  comboMax: 1.0,
};

export const STEP = 1 / 60;
