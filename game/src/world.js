// Neon Courier — the game state: scooter, traffic, parcels, coins, power-ups,
// the delivery timer, difficulty and every collision. No drawing here.

import {
  GOAL_DELIVERIES,
  LANE_WIDTH,
  PALETTE,
  PLAYER,
  ROAD,
  START_LIVES,
  STEP,
  TUNING,
  VIEW,
  laneCenter,
} from './config.js';
import { makeRandom, randomChance, randomInt, randomPick } from './random.js';

export const EVENT_PICKUP = 'pickup';
export const EVENT_COIN = 'coin';
export const EVENT_DELIVER = 'deliver';
export const EVENT_CRASH = 'crash';
export const EVENT_SHIELD = 'shield';
export const EVENT_NEAR_MISS = 'nearmiss';
export const EVENT_POWERUP = 'powerup';
export const EVENT_TIMEOUT = 'timeout';
export const EVENT_GAME_OVER = 'gameover';
export const EVENT_WIN = 'win';

const POWERUP_KINDS = ['shield', 'clock', 'turbo'];

function overlap(a, b) {
  return (
    a.x - a.width / 2 < b.x + b.width / 2 &&
    a.x + a.width / 2 > b.x - b.width / 2 &&
    a.y - a.height / 2 < b.y + b.height / 2 &&
    a.y + a.height / 2 > b.y - b.height / 2
  );
}

export class World {
  constructor() {
    this.random = makeRandom(1);
    this.reset(1);
  }

  reset(seed) {
    this.random = makeRandom(seed);
    this.time = 0;
    this.scroll = 0;
    this.score = 0;
    this.deliveries = 0;
    this.lives = START_LIVES;
    this.combo = 0;
    this.bestCombo = 0;
    this.carrying = false;
    this.timeLeft = 0;
    this.player = {
      x: laneCenter(1),
      y: PLAYER.startY,
      width: PLAYER.width,
      height: PLAYER.height,
      invulnerable: 0,
      shield: false,
      turbo: 0,
    };
    this.traffic = [];
    this.parcels = [];
    this.coins = [];
    this.powerups = [];
    this.beacon = null;
    this.particles = [];
    this.floats = [];
    this.shake = 0;
    this.trafficTimer = 0.8;
    this.parcelTimer = 1.2;
    this.coinTimer = 2.5;
    this.powerupTimer = TUNING.powerupInterval;
    this.spawnedPowerup = 0;
    this.nearMissCount = 0;
    this.flash = 0;
    this.over = false;
    this.won = false;
  }

  get level() {
    return 1 + Math.floor(this.deliveries / 2);
  }

  get scrollSpeed() {
    const base = Math.min(
      TUNING.maxScroll,
      TUNING.baseScroll + TUNING.scrollPerLevel * (this.level - 1),
    );
    return this.player.turbo > 0 ? base + TUNING.boostSpeed : base;
  }

  get deliveryTime() {
    return Math.max(
      TUNING.deliveryTimeMin,
      TUNING.deliveryTimeStart - TUNING.deliveryTimePerLevel * (this.level - 1),
    );
  }

  get multiplier() {
    return 1 + Math.min(TUNING.comboMax, this.combo * TUNING.comboPerDelivery);
  }

  spawnTraffic() {
    const random = this.random;
    const lanes = [0, 1, 2, 3];
    // Never block every lane at once: drop lanes that already have a car near the top.
    const free = lanes.filter((lane) => {
      const x = laneCenter(lane);
      return !this.traffic.some((car) => Math.abs(car.x - x) < LANE_WIDTH * 0.6 && car.y < 160);
    });
    if (free.length === 0) return;
    const lane = randomPick(random, free);
    const isTruck = randomChance(random, 0.22);
    const speed =
      TUNING.trafficSpeedMin +
      random() * (TUNING.trafficSpeedMax - TUNING.trafficSpeedMin) +
      TUNING.trafficSpeedPerLevel * (this.level - 1);
    const car = {
      lane,
      x: laneCenter(lane),
      targetX: laneCenter(lane),
      y: -90,
      width: isTruck ? 52 : 46,
      height: isTruck ? 110 : 78,
      speed: isTruck ? speed * 0.55 : speed,
      color: randomPick(random, PALETTE.carColors),
      kind: isTruck ? 'truck' : randomChance(random, 0.2) ? 'taxi' : 'car',
      changeTimer: 3 + random() * 4,
      counted: false,
    };
    this.traffic.push(car);
  }

  spawnParcel() {
    const lane = randomInt(this.random, 0, ROAD.lanes - 1);
    this.parcels.push({
      x: laneCenter(lane),
      y: -40,
      width: 40,
      height: 34,
      lane,
      bob: this.random() * Math.PI * 2,
    });
  }

  spawnCoinRun() {
    const lane = randomInt(this.random, 0, ROAD.lanes - 1);
    const count = 3 + randomInt(this.random, 0, 2);
    for (let i = 0; i < count; i += 1) {
      this.coins.push({
        x: laneCenter(lane),
        y: -40 - i * 56,
        width: 26,
        height: 26,
        spin: this.random() * Math.PI * 2,
      });
    }
  }

  spawnPowerup() {
    const kind = POWERUP_KINDS[this.spawnedPowerup % POWERUP_KINDS.length];
    this.spawnedPowerup += 1;
    const lane = randomInt(this.random, 0, ROAD.lanes - 1);
    this.powerups.push({
      x: laneCenter(lane),
      y: -40,
      width: 40,
      height: 40,
      kind,
      bob: 0,
    });
  }

  placeBeacon() {
    const lane = randomInt(this.random, 0, ROAD.lanes - 1);
    this.beacon = { lane, x: laneCenter(lane), y: 180, width: 84, height: 84 };
    this.timeLeft = this.deliveryTime;
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const velocity = speed * (0.4 + this.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 40,
        life: 0.5 + this.random() * 0.5,
        maxLife: 1,
        color,
        size: 2 + this.random() * 4,
      });
    }
  }

  floatText(x, y, text, color) {
    // Stack a new line above any line still floating near the same spot.
    let stackedY = y;
    for (const other of this.floats) {
      if (Math.abs(other.x - x) < 120 && Math.abs(other.y - stackedY) < 26) stackedY -= 26;
    }
    this.floats.push({ x, y: stackedY, text, color, life: 1.1, maxLife: 1.1 });
  }

  /** Let flashes, shake, particles and floating text fade while the game is not stepping. */
  settle(dt) {
    if (this.flash > 0) this.flash -= dt;
    if (this.shake > 0) this.shake -= dt;
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i -= 1) {
      const f = this.floats[i];
      f.life -= dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  }

  /** Advance the world one fixed step. Returns the events that happened. */
  step(dt, steer, vertical) {
    const events = [];
    if (this.over || this.won) return events;
    this.time += dt;
    const scroll = this.scrollSpeed;
    this.scroll += scroll * dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.shake > 0) this.shake -= dt;

    const player = this.player;
    player.x += steer * PLAYER.steerSpeed * dt;
    player.y += vertical * PLAYER.verticalSpeed * dt;
    player.x = Math.max(ROAD.left + 26, Math.min(ROAD.right - 26, player.x));
    player.y = Math.max(PLAYER.minY, Math.min(PLAYER.maxY, player.y));
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.turbo > 0) player.turbo -= dt;

    // Delivery countdown.
    if (this.beacon) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.beacon = null;
        this.carrying = false;
        this.combo = 0;
        this.lives -= 1;
        this.floatText(player.x, player.y - 60, 'TOO LATE!', PALETTE.danger);
        this.shake = 0.35;
        events.push(EVENT_TIMEOUT);
        if (this.lives <= 0) {
          this.over = true;
          events.push(EVENT_GAME_OVER);
          return events;
        }
      }
    }

    // Spawning.
    this.trafficTimer -= dt;
    if (this.trafficTimer <= 0) {
      this.spawnTraffic();
      const interval = Math.max(
        TUNING.trafficIntervalMin,
        TUNING.trafficIntervalStart - TUNING.trafficIntervalPerLevel * (this.level - 1),
      );
      this.trafficTimer = interval * (0.7 + this.random() * 0.6);
    }
    this.parcelTimer -= dt;
    if (this.parcelTimer <= 0 && !this.carrying && this.parcels.length === 0 && !this.beacon) {
      this.spawnParcel();
      this.parcelTimer = TUNING.parcelInterval;
    }
    this.coinTimer -= dt;
    if (this.coinTimer <= 0) {
      if (randomChance(this.random, TUNING.coinRunChance)) this.spawnCoinRun();
      this.coinTimer = 3 + this.random() * 3;
    }
    this.powerupTimer -= dt;
    if (this.powerupTimer <= 0) {
      this.spawnPowerup();
      this.powerupTimer = TUNING.powerupInterval * (0.8 + this.random() * 0.5);
    }

    // Traffic movement, lane changes and near misses.
    for (let i = this.traffic.length - 1; i >= 0; i -= 1) {
      const car = this.traffic[i];
      car.y += (scroll - car.speed) * dt;
      if (this.level >= 3) {
        car.changeTimer -= dt;
        if (car.changeTimer <= 0) {
          car.changeTimer = 3 + this.random() * 4;
          const direction = this.random() < 0.5 ? -1 : 1;
          const nextLane = car.lane + direction;
          if (nextLane >= 0 && nextLane < ROAD.lanes) {
            car.lane = nextLane;
            car.targetX = laneCenter(nextLane);
          }
        }
      }
      const dx = car.targetX - car.x;
      car.x += Math.max(-140 * dt, Math.min(140 * dt, dx));
      if (!car.counted && car.y - car.height / 2 > player.y + player.height / 2) {
        car.counted = true;
        const lateral = Math.abs(car.x - player.x);
        if (lateral < TUNING.nearMissDistance + car.width / 2 && player.invulnerable <= 0) {
          this.score += TUNING.nearMissScore;
          this.nearMissCount += 1;
          this.floatText(player.x, player.y - 56, `CLOSE +${TUNING.nearMissScore}`, PALETTE.textDim);
          events.push(EVENT_NEAR_MISS);
        }
      }
      if (car.y - car.height / 2 > VIEW.height + 120) this.traffic.splice(i, 1);
    }

    // Parcels, coins and power-ups ride down with the road.
    for (let i = this.parcels.length - 1; i >= 0; i -= 1) {
      const parcel = this.parcels[i];
      parcel.y += scroll * dt;
      parcel.bob += dt * 4;
      if (parcel.y > VIEW.height + 60) this.parcels.splice(i, 1);
    }
    for (let i = this.coins.length - 1; i >= 0; i -= 1) {
      const coin = this.coins[i];
      coin.y += scroll * dt;
      coin.spin += dt * 6;
      if (coin.y > VIEW.height + 40) this.coins.splice(i, 1);
    }
    for (let i = this.powerups.length - 1; i >= 0; i -= 1) {
      const power = this.powerups[i];
      power.y += scroll * dt;
      power.bob += dt * 3;
      if (power.y > VIEW.height + 40) this.powerups.splice(i, 1);
    }

    // Pickups.
    const playerBox = {
      x: player.x,
      y: player.y,
      width: player.width * 0.8,
      height: player.height * 0.8,
    };
    for (let i = this.parcels.length - 1; i >= 0; i -= 1) {
      if (overlap(playerBox, this.parcels[i])) {
        const parcel = this.parcels[i];
        this.parcels.splice(i, 1);
        this.carrying = true;
        this.placeBeacon();
        this.burst(parcel.x, parcel.y, PALETTE.parcel, 14, 160);
        this.floatText(parcel.x, parcel.y - 30, 'PICKED UP!', PALETTE.parcel);
        events.push(EVENT_PICKUP);
      }
    }
    for (let i = this.coins.length - 1; i >= 0; i -= 1) {
      if (overlap(playerBox, this.coins[i])) {
        const coin = this.coins[i];
        this.coins.splice(i, 1);
        this.score += TUNING.coinScore;
        this.burst(coin.x, coin.y, PALETTE.coin, 6, 110);
        events.push(EVENT_COIN);
      }
    }
    for (let i = this.powerups.length - 1; i >= 0; i -= 1) {
      if (overlap(playerBox, this.powerups[i])) {
        const power = this.powerups[i];
        this.powerups.splice(i, 1);
        if (power.kind === 'shield') player.shield = true;
        if (power.kind === 'clock' && this.beacon) this.timeLeft += TUNING.clockBonus;
        if (power.kind === 'turbo') player.turbo = TUNING.turboTime;
        this.burst(power.x, power.y, PALETTE.shield, 12, 140);
        this.floatText(power.x, power.y - 30, power.kind.toUpperCase() + '!', PALETTE.shield);
        events.push(EVENT_POWERUP);
      }
    }

    // Delivery.
    if (this.beacon && overlap(playerBox, this.beacon)) {
      const bonus = Math.round(this.timeLeft * TUNING.deliveryTimeBonus);
      const gained = Math.round((TUNING.deliveryBase + bonus) * this.multiplier);
      this.score += gained;
      this.deliveries += 1;
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.carrying = false;
      this.beacon = null;
      this.flash = 0.35;
      this.burst(player.x, player.y - 40, PALETTE.beacon, 26, 240);
      this.floatText(player.x, player.y - 70, `DELIVERED +${gained}`, PALETTE.beacon);
      events.push(EVENT_DELIVER);
      if (this.deliveries >= GOAL_DELIVERIES) {
        this.won = true;
        events.push(EVENT_WIN);
        return events;
      }
    }

    // Crashes.
    if (player.invulnerable <= 0) {
      for (let i = this.traffic.length - 1; i >= 0; i -= 1) {
        const car = this.traffic[i];
        const carBox = {
          x: car.x,
          y: car.y,
          width: car.width * 0.72,
          height: car.height * 0.78,
        };
        if (overlap(playerBox, carBox)) {
          this.burst(player.x, player.y, '#ff8c42', 30, 260);
          this.burst(car.x, car.y, '#ffffff', 12, 180);
          this.shake = 0.45;
          if (player.shield) {
            player.shield = false;
            player.invulnerable = 1.2;
            this.traffic.splice(i, 1);
            this.floatText(player.x, player.y - 60, 'SHIELD!', PALETTE.shield);
            events.push(EVENT_SHIELD);
          } else {
            this.lives -= 1;
            this.carrying = false;
            this.beacon = null;
            this.combo = 0;
            player.invulnerable = TUNING.crashInvulnerable;
            this.floatText(player.x, player.y - 60, 'CRASH!', PALETTE.danger);
            events.push(EVENT_CRASH);
            if (this.lives <= 0) {
              this.over = true;
              events.push(EVENT_GAME_OVER);
              return events;
            }
          }
          break;
        }
      }
    }

    // Particles and floating text.
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt + scroll * dt * 0.4;
      p.vy += 60 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i -= 1) {
      const f = this.floats[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
    return events;
  }
}

export { STEP };
