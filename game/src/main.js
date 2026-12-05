// Neon Courier — wiring: the fixed-step loop, the screen state machine, sounds,
// the best score and the deterministic screenshot mode (?shot=title|play|deliver|over).

import { STEP, VIEW } from './config.js';
import { World } from './world.js';
import {
  EVENT_COIN,
  EVENT_CRASH,
  EVENT_DELIVER,
  EVENT_GAME_OVER,
  EVENT_NEAR_MISS,
  EVENT_PICKUP,
  EVENT_POWERUP,
  EVENT_SHIELD,
  EVENT_TIMEOUT,
  EVENT_WIN,
} from './world.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import { drawFrame } from './render.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'neon-courier-best';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const world = new World();
const sound = new SoundEngine();
const input = new Input(canvas);

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}

function saveBest() {
  if (world.score > best) {
    best = world.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Storage may be unavailable; the score still shows this session.
    }
  }
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function startGame() {
  sound.unlock();
  world.reset((Date.now() % 2147483647) + 1);
  screen = SCREEN_PLAY;
  announce('Neon Courier started. Deliver 10 parcels before you run out of lives.');
}

function endGame(won) {
  saveBest();
  screen = won ? SCREEN_WIN : SCREEN_OVER;
  if (won) {
    sound.win();
    announce(`Shift complete! Score ${world.score}. Press Space to ride again.`);
  } else {
    sound.gameOver();
    announce(`Shift over. Score ${world.score}. Press Space to ride again.`);
  }
}

function handleEvents(events) {
  for (const event of events) {
    if (event === EVENT_PICKUP) sound.pickup();
    else if (event === EVENT_COIN) sound.coin();
    else if (event === EVENT_DELIVER) sound.deliver();
    else if (event === EVENT_CRASH) sound.crash();
    else if (event === EVENT_SHIELD) sound.crash();
    else if (event === EVENT_NEAR_MISS) sound.nearMiss();
    else if (event === EVENT_POWERUP) sound.powerup();
    else if (event === EVENT_TIMEOUT) sound.denied();
    else if (event === EVENT_WIN) endGame(true);
    else if (event === EVENT_GAME_OVER) endGame(false);
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

let lastTime = 0;
let accumulator = 0;

function frame(timestamp) {
  requestAnimationFrame(frame);
  if (lastTime === 0) lastTime = timestamp;
  let dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (dt > 0.25) dt = 0.25;

  if (input.takeMute()) {
    const muted = sound.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (input.takePause() && (screen === SCREEN_PLAY || screen === SCREEN_PAUSE)) {
    screen = screen === SCREEN_PLAY ? SCREEN_PAUSE : SCREEN_PLAY;
    announce(screen === SCREEN_PAUSE ? 'Paused. Press P to keep riding.' : 'Riding again.');
  }
  const confirm = input.takeConfirm();
  const click = input.takeClick();
  if (screen === SCREEN_TITLE && (confirm || click)) {
    startGame();
  } else if ((screen === SCREEN_OVER || screen === SCREEN_WIN) && (confirm || click)) {
    startGame();
  }

  if (screen === SCREEN_PLAY) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP, input.steer(), input.throttle());
      handleEvents(events);
      if (screen !== SCREEN_PLAY) break;
    }
    sound.setEngine(world.scrollSpeed / 430, true);
  } else {
    sound.setEngine(0, false);
    if (screen === SCREEN_TITLE) {
      // The city keeps moving behind the title, steered by nobody.
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        world.step(STEP, 0, 0);
      }
    } else if (screen === SCREEN_OVER || screen === SCREEN_WIN || screen === SCREEN_PAUSE) {
      // Let the delivery flash and the crash shake fade behind the end screens.
      world.settle(dt);
    }
  }

  drawFrame(ctx, world, screen, best, sound.muted);
}

// Screenshot mode: stage one deterministic scene, draw it once, signal readiness.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
// A small read-only handle for automated play-testing in a browser console.
window.__neonCourier = {
  world,
  sound,
  get screen() {
    return screen;
  },
};
if (shot) {
  const seed = Number(params.get('seed')) || 7;
  const staged = stageShot(shot, world, seed);
  world.shake = 0;
  world.settle(0.4);
  screen = staged.screen;
  if (screen === SCREEN_OVER) saveBest();
  drawFrame(ctx, world, screen, best, true);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
