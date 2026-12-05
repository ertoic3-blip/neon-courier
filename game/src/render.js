// Neon Courier — every pixel is drawn in code: the neon city, the road, the
// scooter, traffic, pickups and the HUD, plus the title, pause, end and win screens.

import { GOAL_DELIVERIES, LANE_WIDTH, PALETTE, ROAD, VIEW, laneCenter } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const BUILDING_WIDTH = 118;
const BUILDING_HEIGHT = 190;

function hash(value) {
  let h = (value * 2654435761) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function drawHeart(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -10, 0, -5);
  ctx.bezierCurveTo(6, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawBuildings(ctx, world) {
  const scroll = world.scroll;
  const startIndex = Math.floor(scroll / BUILDING_HEIGHT) - 1;
  const rows = Math.ceil(VIEW.height / BUILDING_HEIGHT) + 2;
  for (let side = 0; side < 2; side += 1) {
    const sideX = side === 0 ? 0 : ROAD.right;
    for (let row = 0; row < rows; row += 1) {
      const index = startIndex + row;
      const y = index * BUILDING_HEIGHT - scroll + 40;
      const seed = index * 2 + side;
      const lit = hash(seed);
      ctx.fillStyle = lit > 0.5 ? PALETTE.buildingA : PALETTE.buildingB;
      ctx.fillRect(sideX + 6, y, BUILDING_WIDTH, BUILDING_HEIGHT - 8);
      ctx.fillStyle = PALETTE.buildingEdge;
      ctx.fillRect(sideX + 6, y, BUILDING_WIDTH, 3);
      // Lit windows.
      const cols = 4;
      const rowsW = 6;
      for (let c = 0; c < cols; c += 1) {
        for (let r = 0; r < rowsW; r += 1) {
          const on = hash(seed * 31 + c * 7 + r * 13) > 0.55;
          ctx.fillStyle = on ? PALETTE.windowLit : PALETTE.windowDim;
          ctx.globalAlpha = on ? 0.9 : 0.5;
          ctx.fillRect(sideX + 16 + c * 26, y + 14 + r * 26, 14, 16);
        }
      }
      ctx.globalAlpha = 1;
      // Rooftop neon sign on some buildings.
      if (hash(seed * 17 + 3) > 0.72) {
        ctx.save();
        ctx.shadowColor = PALETTE.roadEdge;
        ctx.shadowBlur = 12;
        ctx.fillStyle = PALETTE.roadEdge;
        ctx.fillRect(sideX + 20, y + 4, 78, 6);
        ctx.restore();
      }
    }
  }
}

function drawRoad(ctx, world) {
  ctx.fillStyle = PALETTE.sidewalk;
  ctx.fillRect(ROAD.left - 26, 0, 26, VIEW.height);
  ctx.fillRect(ROAD.right, 0, 26, VIEW.height);
  ctx.fillStyle = PALETTE.road;
  ctx.fillRect(ROAD.left, 0, ROAD.right - ROAD.left, VIEW.height);
  // Neon road edges.
  ctx.save();
  ctx.shadowColor = PALETTE.roadEdge;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.roadEdge;
  ctx.fillRect(ROAD.left - 3, 0, 3, VIEW.height);
  ctx.fillRect(ROAD.right, 0, 3, VIEW.height);
  ctx.restore();
  // Lane dashes, scrolling with the road.
  const dash = 34;
  const gap = 30;
  const offset = world.scroll % (dash + gap);
  ctx.fillStyle = PALETTE.laneDash;
  for (let lane = 1; lane < ROAD.lanes; lane += 1) {
    const x = ROAD.left + lane * LANE_WIDTH;
    for (let y = -dash - offset; y < VIEW.height; y += dash + gap) {
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x - 2, y, 4, dash);
    }
  }
  ctx.globalAlpha = 1;
}

function drawScooter(ctx, world) {
  const player = world.player;
  const blink = player.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.shield) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(world.time * 6);
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 3;
    ctx.shadowColor = PALETTE.shield;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (blink) ctx.globalAlpha = 0.35;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 30, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Scooter body.
  ctx.shadowColor = PALETTE.scooter;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.scooter;
  roundRect(ctx, -13, -26, 26, 52, 10);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.scooterDark;
  roundRect(ctx, -13, 6, 26, 20, 8);
  ctx.fill();
  // Headlight beam.
  ctx.fillStyle = 'rgba(255, 240, 180, 0.12)';
  ctx.beginPath();
  ctx.moveTo(-8, -28);
  ctx.lineTo(8, -28);
  ctx.lineTo(18, -72);
  ctx.lineTo(-18, -72);
  ctx.closePath();
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#0c0a18';
  ctx.beginPath();
  ctx.arc(0, -30, 9, 0, Math.PI * 2);
  ctx.arc(0, 30, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfd6ff';
  ctx.beginPath();
  ctx.arc(0, -30, 3.5, 0, Math.PI * 2);
  ctx.arc(0, 30, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Rider.
  ctx.fillStyle = PALETTE.rider;
  ctx.beginPath();
  ctx.arc(0, -6, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9ec';
  ctx.beginPath();
  ctx.arc(0, -8, 6, 0, Math.PI * 2);
  ctx.fill();
  // Parcel strapped on the back while carrying.
  if (world.carrying) {
    ctx.save();
    ctx.translate(0, 16);
    ctx.rotate(0.12);
    ctx.shadowColor = PALETTE.parcel;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.parcel;
    roundRect(ctx, -11, -9, 22, 18, 3);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#8a6d1f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawTrafficCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, car.height / 2 - 4, car.width / 2, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = car.color;
  roundRect(ctx, -car.width / 2, -car.height / 2, car.width, car.height, 9);
  ctx.fill();
  ctx.fillStyle = '#101018';
  roundRect(ctx, -car.width / 2 + 6, -car.height / 2 + 14, car.width - 12, 18, 4);
  ctx.fill();
  roundRect(ctx, -car.width / 2 + 6, car.height / 2 - 34, car.width - 12, 16, 4);
  ctx.fill();
  // Taillights (they face the player).
  ctx.fillStyle = '#ff2d3e';
  ctx.shadowColor = '#ff2d3e';
  ctx.shadowBlur = 8;
  ctx.fillRect(-car.width / 2 + 4, car.height / 2 - 5, 10, 4);
  ctx.fillRect(car.width / 2 - 14, car.height / 2 - 5, 10, 4);
  ctx.shadowBlur = 0;
  if (car.kind === 'taxi') {
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(-12, -6, 24, 8);
    ctx.fillStyle = '#111';
    ctx.font = '700 7px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TAXI', 0, 1);
  }
  if (car.kind === 'truck') {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-car.width / 2 + 6, -car.height / 2 + 34, car.width - 12, 30);
  }
  ctx.restore();
}

function drawParcel(ctx, parcel, time) {
  const bob = Math.sin(parcel.bob) * 3;
  ctx.save();
  ctx.translate(parcel.x, parcel.y + bob);
  ctx.shadowColor = PALETTE.parcel;
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.parcel;
  roundRect(ctx, -20, -17, 40, 34, 4);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(0, 17);
  ctx.moveTo(-20, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();
  ctx.fillStyle = '#8a6d1f';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PARCEL', 0, -24);
  ctx.restore();
}

function drawCoin(ctx, coin) {
  const squish = Math.abs(Math.cos(coin.spin));
  ctx.save();
  ctx.translate(coin.x, coin.y);
  ctx.scale(Math.max(0.25, squish), 1);
  ctx.shadowColor = PALETTE.coin;
  ctx.shadowBlur = 10;
  ctx.fillStyle = PALETTE.coin;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#b8860b';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, power) {
  const bob = Math.sin(power.bob) * 4;
  const color = power.kind === 'shield' ? PALETTE.shield : power.kind === 'clock' ? PALETTE.clock : PALETTE.turbo;
  ctx.save();
  ctx.translate(power.x, power.y + bob);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(power.kind === 'shield' ? 'S' : power.kind === 'clock' ? '+5' : '»', 0, 1);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

function drawBeacon(ctx, world) {
  const beacon = world.beacon;
  if (!beacon) return;
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 6);
  ctx.save();
  // Arrow above the beacon lane, below the HUD timer bar.
  ctx.fillStyle = PALETTE.beacon;
  ctx.globalAlpha = 0.75 + 0.25 * pulse;
  ctx.beginPath();
  ctx.moveTo(beacon.x, 82);
  ctx.lineTo(beacon.x - 12, 62);
  ctx.lineTo(beacon.x + 12, 62);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DELIVER HERE', beacon.x, 54);
  // Ring on the road.
  ctx.translate(beacon.x, beacon.y);
  ctx.shadowColor = PALETTE.beacon;
  ctx.shadowBlur = 22;
  ctx.strokeStyle = PALETTE.beacon;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.55 + 0.35 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, 34 + pulse * 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = PALETTE.beacon;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, world) {
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world, best, muted) {
  const pad = 16;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(`SCORE ${String(world.score).padStart(5, '0')}`, pad, 34);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`BEST ${String(Math.max(best, world.score)).padStart(5, '0')}`, pad, 56);
  ctx.fillText(`LEVEL ${world.level}`, pad, 78);

  // Deliveries.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`DELIVERIES ${world.deliveries}/${GOAL_DELIVERIES}`, VIEW.width - pad, 34);
  if (world.combo > 1) {
    ctx.fillStyle = PALETTE.parcel;
    ctx.fillText(`COMBO x${world.multiplier.toFixed(1)}`, VIEW.width - pad, 58);
  }
  // Lives.
  for (let i = 0; i < 3; i += 1) {
    const x = VIEW.width - pad - 14 - i * 30;
    drawHeart(ctx, x, 82, 20, i < world.lives ? '#ff3b5c' : 'rgba(255,255,255,0.18)');
  }

  // Delivery timer bar, top centre.
  ctx.textAlign = 'center';
  if (world.beacon) {
    const ratio = Math.max(0, world.timeLeft / world.deliveryTime);
    const barWidth = 280;
    const barX = VIEW.width / 2 - barWidth / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, barX - 6, 12, barWidth + 12, 34, 8);
    ctx.fill();
    ctx.fillStyle = ratio < 0.3 ? PALETTE.danger : PALETTE.beacon;
    const inner = barWidth * ratio;
    roundRect(ctx, barX, 20, inner, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`DELIVER IN ${world.timeLeft.toFixed(1)}s`, VIEW.width / 2, 42);
  } else {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(world.carrying ? 'DELIVERING…' : 'PICK UP THE NEXT PARCEL', VIEW.width / 2, 34);
  }

  // Power-up status.
  let statusY = 104;
  ctx.textAlign = 'left';
  ctx.font = '700 14px system-ui, sans-serif';
  if (world.player.shield) {
    ctx.fillStyle = PALETTE.shield;
    ctx.fillText('SHIELD READY', pad, statusY);
    statusY += 20;
  }
  if (world.player.turbo > 0) {
    ctx.fillStyle = PALETTE.turbo;
    ctx.fillText(`TURBO ${world.player.turbo.toFixed(1)}s`, pad, statusY);
    statusY += 20;
  }
  if (muted) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', VIEW.width - pad, VIEW.height - 14);
  }
}

function panel(ctx, x, y, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 26, 0.82)';
  ctx.strokeStyle = PALETTE.roadEdge;
  ctx.lineWidth = 2;
  ctx.shadowColor = PALETTE.roadEdge;
  ctx.shadowBlur = 24;
  roundRect(ctx, x, y, width, height, 16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 180, 92, 600, 456);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = PALETTE.roadEdge;
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ff5fa2';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('NEON', VIEW.width / 2, 180);
  ctx.fillStyle = PALETTE.scooter;
  ctx.shadowColor = PALETTE.scooter;
  ctx.fillText('COURIER', VIEW.width / 2, 246);
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Ride the night city. Grab parcels, beat the clock,', VIEW.width / 2, 296);
  ctx.fillText('dodge the traffic — and finish all 10 deliveries.', VIEW.width / 2, 322);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('ARROWS / WASD — steer and speed up or slow down', VIEW.width / 2, 366);
  ctx.fillText('SPACE — start · P — pause · M — mute', VIEW.width / 2, 390);
  ctx.fillText('Shield blocks one crash · Clock adds 5s · Turbo doubles your pace', VIEW.width / 2, 414);
  ctx.fillStyle = PALETTE.parcel;
  ctx.font = '800 22px system-ui, sans-serif';
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS SPACE OR CLICK TO START', VIEW.width / 2, 472);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${best}`, VIEW.width / 2, 508);
  }
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 330, 250, 300, 140);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 310);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Press P to keep riding', VIEW.width / 2, 346);
}

function drawEnd(ctx, world, best, won) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 230, 120, 500, 400);
  ctx.textAlign = 'center';
  ctx.save();
  if (won) {
    ctx.shadowColor = PALETTE.beacon;
    ctx.fillStyle = PALETTE.beacon;
  } else {
    ctx.shadowColor = PALETTE.danger;
    ctx.fillStyle = '#ff5f7a';
  }
  ctx.shadowBlur = 24;
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(won ? 'SHIFT COMPLETE!' : 'SHIFT OVER', VIEW.width / 2, 196);
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score}`, VIEW.width / 2, 258);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`Deliveries ${world.deliveries} of ${GOAL_DELIVERIES}  ·  Best combo x${world.multiplier.toFixed(1)}`, VIEW.width / 2, 292);
  ctx.fillText(`Near misses ${world.nearMissCount}  ·  Level ${world.level}`, VIEW.width / 2, 318);
  if (world.score >= best && world.score > 0) {
    ctx.fillStyle = PALETTE.parcel;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText('NEW BEST SCORE!', VIEW.width / 2, 352);
  } else {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(`Best score ${best}`, VIEW.width / 2, 352);
  }
  ctx.fillStyle = PALETTE.parcel;
  ctx.font = '800 22px system-ui, sans-serif';
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS SPACE OR CLICK TO RIDE AGAIN', VIEW.width / 2, 448);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('The night city is still waiting.', VIEW.width / 2, 482);
}

/** Draw the whole frame for the given screen. */
export function drawFrame(ctx, world, screen, best, muted) {
  ctx.save();
  if (world.shake > 0) {
    const amount = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
  }
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
  drawBuildings(ctx, world);
  drawRoad(ctx, world);
  drawBeacon(ctx, world);
  for (const parcel of world.parcels) drawParcel(ctx, parcel, world.time);
  for (const coin of world.coins) drawCoin(ctx, coin);
  for (const power of world.powerups) drawPowerup(ctx, power);
  for (const car of world.traffic) drawTrafficCar(ctx, car);
  if (screen !== SCREEN_TITLE) drawScooter(ctx, world);
  drawParticles(ctx, world);
  drawFloats(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(57, 255, 136, ${world.flash * 0.3})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();

  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawHud(ctx, world, best, muted);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  if (screen === SCREEN_PAUSE) drawPause(ctx);
  if (screen === SCREEN_OVER) {
    drawHud(ctx, world, best, muted);
    drawEnd(ctx, world, best, false);
  }
  if (screen === SCREEN_WIN) {
    drawHud(ctx, world, best, muted);
    drawEnd(ctx, world, best, true);
  }
}
