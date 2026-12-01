// Sunnypatch Garden — mouse and keyboard input. Clicks are hit-tested
// against the layout the renderer computes; keys mirror every tool and
// seed so the game plays fully from the keyboard too.

import { CROPS, CROP_ORDER, TOOLS } from './config.js';
import { hitTest } from './render.js';
import {
  plantSeed,
  waterPlot,
  harvestPlot,
  clearPlot,
  buySeeds,
  nextDay,
  say,
} from './state.js';
import {
  plantSound,
  waterSound,
  harvestSound,
  coinSound,
  clickSound,
  daySound,
  errorSound,
  setMuted,
  isMuted,
} from './audio.js';

export function createInput(canvas, state, layout, onPlotAction) {
  const mouse = { x: -100, y: -100 };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function useToolOnPlot(index, rect) {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    let result;
    if (state.selectedSeed !== null) {
      result = plantSeed(state, index, cx, cy);
      if (result === 'planted') plantSound();
      else errorSound();
    } else if (state.tool === 'can') {
      result = waterPlot(state, index, cx, cy);
      if (result === 'watered') waterSound();
      else errorSound();
    } else if (state.tool === 'hand') {
      result = harvestPlot(state, index, cx, cy);
      if (result === 'harvested') {
        harvestSound();
        coinSound();
      } else errorSound();
    } else {
      result = clearPlot(state, index, cx, cy);
      if (result === 'cleared') clickSound();
      else errorSound();
    }
    if (onPlotAction) onPlotAction(result, index);
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.x = -100;
    mouse.y = -100;
  });

  canvas.addEventListener('click', (event) => {
    const p = toGameCoords(event);
    const hit = hitTest(state, layout, p.x, p.y);
    if (hit.kind === 'report') {
      state.report = null;
      clickSound();
      return;
    }
    if (state.report) return;
    if (hit.kind === 'nextDay') {
      nextDay(state);
      daySound();
      return;
    }
    if (hit.kind === 'mute') {
      state.muted = !state.muted;
      setMuted(state.muted);
      say(state, state.muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (hit.kind === 'tool') {
      state.tool = hit.id;
      state.selectedSeed = null;
      clickSound();
      say(state, `${TOOLS[hit.id].name} in hand. ${TOOLS[hit.id].hint}.`);
      return;
    }
    if (hit.kind === 'seed') {
      state.selectedSeed = hit.id;
      clickSound();
      say(state, `${CROPS[hit.id].name} seeds selected — click an empty bed to plant. ${CROPS[hit.id].blurb}`);
      return;
    }
    if (hit.kind === 'buy') {
      const result = buySeeds(state, hit.id);
      if (result === 'bought') coinSound();
      else errorSound();
      return;
    }
    if (hit.kind === 'plot') {
      useToolOnPlot(hit.index, layout.plots[hit.index]);
    }
  });

  window.addEventListener('keydown', (event) => {
    if (state.report) {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
        state.report = null;
      }
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'c') {
      state.tool = 'can';
      state.selectedSeed = null;
      say(state, 'Watering can in hand. Click a bed to water it.');
    } else if (key === 'h') {
      state.tool = 'hand';
      state.selectedSeed = null;
      say(state, 'Harvest hand ready. Click a ripe crop to pick it.');
    } else if (key === 's') {
      state.tool = 'shovel';
      state.selectedSeed = null;
      say(state, 'Shovel in hand. Click a bed to clear it.');
    } else if (key === 'n') {
      nextDay(state);
      daySound();
    } else if (key === 'm') {
      state.muted = !state.muted;
      setMuted(state.muted);
      say(state, state.muted ? 'Sound off.' : 'Sound on.');
    } else {
      const crop = CROP_ORDER.find((id) => CROPS[id].key === event.key);
      if (crop) {
        state.selectedSeed = crop;
        clickSound();
        say(state, `${CROPS[crop].name} seeds selected — click an empty bed to plant.`);
      }
    }
  });

  return mouse;
}
