// Sunnypatch Garden — boot and the render loop. The canvas is fixed at
// 1280×800 and scaled by CSS to fit the window; the loop redraws every
// frame so particles, the watering can and the day report stay alive.

import { freshGarden } from './state.js';
import { computeLayout, drawScene, VIEW_W, VIEW_H } from './render.js';
import { createInput } from './input.js';
import { applyShotPreset, demoCursorOf } from './shots.js';

const canvas = document.getElementById('garden');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const ctx = canvas.getContext('2d');
const state = freshGarden();
const layout = computeLayout();
const mouse = createInput(canvas, state, layout);

// A screenshot preset stages a real mid-game state before the first frame.
applyShotPreset(state);

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const demo = demoCursorOf(state);
  const pointer = demo !== null ? demo : mouse;
  drawScene(ctx, state, layout, pointer, dt);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
