// Gobble Dash — keyboard and mouse input. One job: turn raw events into the
// game's actions (jump / slide / hide / start / pause / mute) plus click spots
// the game draws as on-screen buttons. Edge-triggered: holding a key never
// repeats an action.

import { KEYS } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.pressed = new Set(); // keys held right now
    this.queued = []; // actions waiting to be consumed this frame
    this.clicks = []; // {x, y} in canvas pixels, waiting to be consumed
    this.mouse = { x: 0, y: 0 };

    window.addEventListener('keydown', (event) => {
      if (KEYS.jump.includes(event.code) || KEYS.slide.includes(event.code)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.pressed.add(event.code);
      if (KEYS.jump.includes(event.code)) this.queued.push('jump');
      else if (KEYS.slide.includes(event.code)) this.queued.push('slide');
      else if (KEYS.hide.includes(event.code)) this.queued.push('hide');
      else if (KEYS.start.includes(event.code)) this.queued.push('start');
      else if (KEYS.pause.includes(event.code)) this.queued.push('pause');
      else if (KEYS.mute.includes(event.code)) this.queued.push('mute');
    });
    window.addEventListener('keyup', (event) => this.pressed.delete(event.code));
    window.addEventListener('blur', () => this.pressed.clear());

    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.x = x;
      this.mouse.y = y;
      this.clicks.push({ x, y });
      this.queued.push('tap');
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    });
  }

  // Drain this frame's actions; returns a Set of action names.
  drainActions() {
    const actions = new Set(this.queued);
    this.queued.length = 0;
    return actions;
  }

  // Drain this frame's clicks; returns an array of {x, y}.
  drainClicks() {
    const clicks = this.clicks.slice();
    this.clicks.length = 0;
    return clicks;
  }

  jumpHeld() {
    return KEYS.jump.some((code) => this.pressed.has(code));
  }

  slideHeld() {
    return KEYS.slide.some((code) => this.pressed.has(code));
  }
}
