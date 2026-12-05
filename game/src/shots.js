// Neon Courier — deterministic screenshot scenes behind ?shot=title|play|deliver|over.
// Each scene plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (chase the parcel or the beacon, keep clear of
// traffic), so every frame is what a real game looks like and the same seed always
// gives the same frame.

import { PLAYER, ROAD, STEP, VIEW, laneCenter } from './config.js';
import { EVENT_DELIVER, EVENT_GAME_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 26;
const DELIVER_LIMIT_SECONDS = 120;
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.25;
const SAMPLE = 1 / 30;

/** Where the pilot wants to be: the beacon when carrying, else the parcel, else a coin. */
function pickTarget(world) {
  const player = world.player;
  if (world.beacon) return { x: world.beacon.x, y: 190 };
  if (world.parcels.length > 0) {
    const parcel = world.parcels[0];
    return { x: parcel.x, y: Math.min(PLAYER.maxY, parcel.y + 50) };
  }
  if (world.coins.length > 0) {
    const coin = world.coins[0];
    return { x: coin.x, y: Math.min(PLAYER.maxY, coin.y + 40) };
  }
  return { x: laneCenter(1), y: 480 };
}

/** Seconds until the player, steering `steer` and moving `vertical`, hits traffic. */
function timeToHit(world, steer, vertical, horizon) {
  const player = world.player;
  const scroll = world.scrollSpeed;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.max(
      ROAD.left + 26,
      Math.min(ROAD.right - 26, player.x + steer * PLAYER.steerSpeed * t),
    );
    const y = Math.max(
      PLAYER.minY,
      Math.min(PLAYER.maxY, player.y + vertical * PLAYER.verticalSpeed * t),
    );
    for (const car of world.traffic) {
      const cy = car.y + (scroll - car.speed) * t;
      if (
        cy + car.height * 0.4 > y - player.height * 0.4 &&
        cy - car.height * 0.4 < y + player.height * 0.4 &&
        car.x + car.width * 0.4 > x - player.width * 0.4 &&
        car.x - car.width * 0.4 < x + player.width * 0.4
      ) {
        return t;
      }
    }
  }
  return Infinity;
}

/** Steer toward the target when it is safe; otherwise take the way out that lasts longest. */
export function autopilot(world, horizon) {
  const player = world.player;
  const target = pickTarget(world);
  const dx = target.x - player.x;
  const wantedSteer = dx > 14 ? 1 : dx < -14 ? -1 : 0;
  const dy = target.y - player.y;
  const wantedVertical = dy > 14 ? 1 : dy < -14 ? -1 : 0;
  let bestSteer = wantedSteer;
  let bestTime = timeToHit(world, wantedSteer, wantedVertical, horizon);
  for (const steer of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const time = timeToHit(world, steer, wantedVertical, horizon);
    if (time > bestTime) {
      bestTime = time;
      bestSteer = steer;
    }
  }
  // Never drive up into a car sitting right above the scooter.
  let vertical = wantedVertical;
  if (vertical < 0) {
    const blocked = world.traffic.some(
      (car) =>
        Math.abs(car.x - player.x) < 60 && car.y < player.y && car.y > player.y - 170,
    );
    if (blocked) vertical = 0;
  }
  return { steer: bestSteer, vertical };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any unknown name is the title scene.
 */
export function stageShot(name, world, seed = 7) {
  world.reset(seed);
  if (name === 'play' || name === 'deliver' || name === 'over') {
    const horizon = name === 'over' ? HORIZON_END : HORIZON_PLAY;
    const limit = name === 'play' ? PLAY_SECONDS : name === 'deliver' ? DELIVER_LIMIT_SECONDS : END_LIMIT_SECONDS;
    for (let index = 0; index < limit / STEP; index += 1) {
      const { steer, vertical } = autopilot(world, horizon);
      const events = world.step(STEP, steer, vertical);
      if (name === 'deliver' && events.includes(EVENT_DELIVER)) {
        for (let frame = 0; frame < 12; frame += 1) world.step(STEP, 0, 0);
        return { screen: SCREEN_PLAY };
      }
      if (events.includes(EVENT_GAME_OVER)) break;
    }
    if (name === 'over' && world.over) return { screen: SCREEN_OVER };
    if (name === 'deliver' && world.deliveries > 0) return { screen: SCREEN_PLAY };
    return { screen: SCREEN_PLAY };
  }
  for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
    const { steer, vertical } = autopilot(world, HORIZON_PLAY);
    world.step(STEP, steer, vertical);
  }
  return { screen: SCREEN_TITLE };
}

export { VIEW };
