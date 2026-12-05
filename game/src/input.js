// Neon Courier — keyboard and pointer input, kept as plain state the world reads.
// Arrow keys and WASD steer; Space/Enter confirm; P pauses; M mutes.

export const KEY_LEFT = 'left';
export const KEY_RIGHT = 'right';
export const KEY_UP = 'up';
export const KEY_DOWN = 'down';

const KEY_MAP = {
  ArrowLeft: KEY_LEFT,
  KeyA: KEY_LEFT,
  ArrowRight: KEY_RIGHT,
  KeyD: KEY_RIGHT,
  ArrowUp: KEY_UP,
  KeyW: KEY_UP,
  ArrowDown: KEY_DOWN,
  KeyS: KEY_DOWN,
};

export class Input {
  constructor(canvas) {
    this.held = { left: false, right: false, up: false, down: false };
    this.pressedConfirm = false;
    this.pressedPause = false;
    this.pressedMute = false;
    this.clickX = null;
    this.clickY = null;
    this.canvas = canvas;
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      const action = KEY_MAP[event.code];
      if (action) {
        this.held[action] = true;
        event.preventDefault();
        return;
      }
      if (event.code === 'Space' || event.code === 'Enter') {
        this.pressedConfirm = true;
        event.preventDefault();
      } else if (event.code === 'KeyP' || event.code === 'Escape') {
        this.pressedPause = true;
      } else if (event.code === 'KeyM') {
        this.pressedMute = true;
      }
    };
    this.onKeyUp = (event) => {
      const action = KEY_MAP[event.code];
      if (action) this.held[action] = false;
    };
    this.onPointerDown = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.clickX = event.clientX - rect.left;
      this.clickY = event.clientY - rect.top;
    };
    this.onBlur = () => {
      this.held.left = false;
      this.held.right = false;
      this.held.up = false;
      this.held.down = false;
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    canvas.addEventListener('pointerdown', this.onPointerDown);
  }

  /** Steering direction from the held keys: -1 left, 0 still, 1 right. */
  steer() {
    return (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
  }

  /** Vertical direction: -1 faster (up), 0 cruise, 1 slower (down). */
  throttle() {
    return (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0);
  }

  /** Take and clear the latest click in CSS pixels, or null when there was none. */
  takeClick() {
    if (this.clickX === null) return null;
    const click = { x: this.clickX, y: this.clickY };
    this.clickX = null;
    this.clickY = null;
    return click;
  }

  takeConfirm() {
    const value = this.pressedConfirm;
    this.pressedConfirm = false;
    return value;
  }

  takePause() {
    const value = this.pressedPause;
    this.pressedPause = false;
    return value;
  }

  takeMute() {
    const value = this.pressedMute;
    this.pressedMute = false;
    return value;
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
  }
}
