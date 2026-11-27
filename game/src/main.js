// Gobble Dash — entry point. One job: wire the canvas, the input, the sound
// and the game together, run the frame loop, and honour ?shot= for staged
// screenshots (title, play, end, escaped).

import { Game } from './game.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';

const canvas = document.getElementById('game');
const input = new Input(canvas);
const sound = new SoundEngine();
const game = new Game(canvas, input, sound);

// Surface load errors in the document title so a headless check can see them.
window.addEventListener('error', (event) => {
  document.title = `ERR: ${event.message || 'unknown error'}`;
});
window.addEventListener('unhandledrejection', (event) => {
  document.title = `ERR: ${event.reason && event.reason.message ? event.reason.message : 'unhandled rejection'}`;
});

// Staged screenshots: ?shot=title | play | end | escaped
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.startShot(shot);
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.0001, (now - lastTime) / 1000));
  lastTime = now;
  if (!game.frozen) {
    const actions = input.drainActions();
    const clicks = input.drainClicks();
    game.handleInput(actions, clicks);
    game.update(dt);
  } else {
    // A staged frame still renders every frame; the world keeps its pose.
    input.drainActions();
    input.drainClicks();
    game.time += dt;
  }
  game.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
