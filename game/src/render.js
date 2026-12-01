// Sunnypatch Garden — everything the player sees, drawn on one canvas:
// the top bar with coins and the season calendar, the tool shelf and
// seed packets on the left, the beds in the middle, the harvest basket
// along the bottom, and the watering can that follows the mouse.

import { CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, PLOT_COLS, PLOT_ROWS, SEASON_GOAL_COINS, GROWTH_MIN_WATER, TOOLS } from './config.js';
import { seasonOf, isRipe, isInSeason, sellValue } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const PANEL = '#fff8e7';
const PANEL_EDGE = '#e0c9a0';
const INK = '#4a3220';
const SOFT_INK = '#8a6f52';
const GRASS_A = '#8fce62';
const GRASS_B = '#79bd4f';
const SOIL = '#7a5230';
const SOIL_DARK = '#5f3d22';
const SOIL_WET = '#4e3018';

// Every clickable rectangle, recomputed from one place so the input
// handler and the renderer always agree about where things are.
export function computeLayout() {
  const plots = [];
  const plotW = 200;
  const plotH = 200;
  const gapX = 14;
  const gapY = 14;
  const originX = 216;
  const originY = 86;
  for (let r = 0; r < PLOT_ROWS; r++) {
    for (let c = 0; c < PLOT_COLS; c++) {
      plots.push({
        x: originX + c * (plotW + gapX),
        y: originY + r * (plotH + gapY),
        w: plotW,
        h: plotH,
      });
    }
  }
  const tools = {};
  let ty = 118;
  for (const id of ['can', 'hand', 'shovel']) {
    tools[id] = { x: 12, y: ty, w: 184, h: 52 };
    ty += 60;
  }
  const seeds = {};
  let sy = 330;
  for (const id of CROP_ORDER) {
    seeds[id] = { x: 12, y: sy, w: 184, h: 46, buy: { x: 130, y: sy + 7, w: 60, h: 32 } };
    sy += 52;
  }
  return {
    plots,
    tools,
    seeds,
    nextDay: { x: 1120, y: 12, w: 148, h: 40 },
    mute: { x: 1064, y: 12, w: 44, h: 40 },
    reportContinue: { x: 540, y: 560, w: 200, h: 48 },
    help: { x: 12, y: 700, w: 184, h: 28 },
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function inRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function hitTest(state, layout, px, py) {
  if (state.report && inRect(px, py, layout.reportContinue)) return { kind: 'report' };
  if (inRect(px, py, layout.nextDay)) return { kind: 'nextDay' };
  if (inRect(px, py, layout.mute)) return { kind: 'mute' };
  for (const id of ['can', 'hand', 'shovel']) {
    if (inRect(px, py, layout.tools[id])) return { kind: 'tool', id };
  }
  for (const id of CROP_ORDER) {
    const row = layout.seeds[id];
    if (inRect(px, py, row.buy)) return { kind: 'buy', id };
    if (inRect(px, py, row)) return { kind: 'seed', id };
  }
  for (let i = 0; i < layout.plots.length; i++) {
    if (inRect(px, py, layout.plots[i])) return { kind: 'plot', index: i };
  }
  return { kind: 'none' };
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One plant, drawn for its growth stage: a sprout, then a rising stem
// with leaves, then the ripe crop itself, recognisable at a glance.
export function drawPlant(ctx, crop, stage, cx, baseY, size) {
  const def = CROPS[crop];
  const total = def.growDays;
  const frac = total === 0 ? 1 : stage / total;
  const height = size * (0.25 + 0.65 * frac);
  const topY = baseY - height;
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = Math.max(3, size * 0.05);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  if (stage === 0) {
    ctx.quadraticCurveTo(cx - size * 0.08, baseY - height * 0.6, cx - size * 0.12, topY);
    ctx.stroke();
    drawLeaf(ctx, cx - size * 0.1, topY + size * 0.06, size * 0.34, -0.7, def.sprout);
    drawLeaf(ctx, cx + size * 0.1, topY + size * 0.06, size * 0.34, 0.7, def.sprout);
    return;
  }
  ctx.quadraticCurveTo(cx + size * 0.06, baseY - height * 0.55, cx, topY);
  ctx.stroke();
  const leaves = 2 + Math.min(3, stage);
  for (let i = 0; i < leaves; i++) {
    const t = 0.3 + (i / leaves) * 0.6;
    const ly = baseY - height * t;
    const side = i % 2 === 0 ? -1 : 1;
    drawLeaf(ctx, cx + side * size * 0.08, ly, size * (0.3 + 0.1 * frac), side * 0.8, def.leaf);
  }
  if (stage >= total) drawRipeCrop(ctx, crop, cx, topY, size);
  else if (stage >= Math.ceil(total / 2)) drawBud(ctx, crop, cx, topY, size * 0.5);
}

function drawBud(ctx, crop, cx, y, size) {
  ctx.fillStyle = CROPS[crop].fruit;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(cx, y, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawRipeCrop(ctx, crop, cx, y, size) {
  const def = CROPS[crop];
  ctx.fillStyle = def.fruit;
  if (crop === 'sunflower') {
    ctx.beginPath();
    ctx.arc(cx, y, size * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath();
    ctx.arc(cx, y, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffc93c';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * size * 0.34, y + Math.sin(a) * size * 0.34, size * 0.13, size * 0.06, a, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (crop === 'corn') {
    ctx.save();
    ctx.translate(cx, y - size * 0.1);
    ctx.rotate(0.08);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.2, size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * size * 0.09, -size * 0.36);
      ctx.lineTo(i * size * 0.09, size * 0.36);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (crop === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx, y + size * 0.08, size * 0.42, size * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + i * size * 0.14, y + size * 0.08, size * 0.12, size * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  if (crop === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.14, y - size * 0.1);
    ctx.lineTo(cx + size * 0.14, y - size * 0.1);
    ctx.lineTo(cx, y + size * 0.42);
    ctx.closePath();
    ctx.fill();
    return;
  }
  const n = crop === 'tomato' ? 3 : 4;
  for (let i = 0; i < n; i++) {
    const a = -0.6 + i * 0.45;
    const fx = cx + Math.sin(a) * size * 0.22;
    const fy = y + size * 0.05 + Math.abs(i - (n - 1) / 2) * size * 0.06;
    ctx.beginPath();
    ctx.arc(fx, fy, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(fx - size * 0.04, fy - size * 0.04, size * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = def.fruit;
  }
}

export function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = '#5b8dd9';
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.lineTo(14, -8);
  ctx.lineTo(18, 14);
  ctx.lineTo(-14, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a7ac2';
  ctx.fillRect(-16, -12, 30, 6);
  // Spout
  ctx.strokeStyle = '#5b8dd9';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, 2);
  ctx.lineTo(30, -6);
  ctx.stroke();
  ctx.fillStyle = '#7fb0e8';
  ctx.beginPath();
  ctx.arc(31, -7, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = '#4a7ac2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 2, 9, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  // Droplets falling from the spout
  ctx.fillStyle = '#7fc4f0';
  for (const [dx, dy, r] of [[34, 4, 3], [38, 12, 2.5], [33, 20, 2]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(0, 62, VIEW_W, 2);
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunnypatch Garden', 16, 32);
  // Coins
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#b8860b';
  ctx.fillText(`🪙 ${state.coins}`, 300, 32);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = SOFT_INK;
  ctx.fillText(`earned ${state.earned}`, 380, 33);
  // Season calendar: four seasons, seven day dots each.
  const season = seasonOf(state);
  let cx = 520;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`${season.id} · Day ${state.dayInSeason}/${DAYS_PER_SEASON} · Year ${state.year}`, cx, 20);
  for (let s = 0; s < SEASONS.length; s++) {
    const sx = cx + s * 108;
    ctx.fillStyle = SEASONS[s].color;
    ctx.globalAlpha = s === state.seasonIndex ? 1 : 0.45;
    roundRect(ctx, sx, 28, 100, 20, 6);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = s === state.seasonIndex ? '#ffffff' : INK;
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(SEASONS[s].id, sx + 50, 42);
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dx = sx + 10 + d * 12.5;
      const done = s < state.seasonIndex || (s === state.seasonIndex && d < state.dayInSeason - 1);
      const current = s === state.seasonIndex && d === state.dayInSeason - 1;
      ctx.fillStyle = done ? '#ffffff' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(dx, 56, 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (current) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, 56, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.textAlign = 'left';
  }
  // Weather
  ctx.font = '22px serif';
  ctx.fillText(state.weather === 'rainy' ? '🌧️' : '☀️', 990, 32);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = SOFT_INK;
  ctx.fillText(state.weather === 'rainy' ? 'Rainy' : 'Sunny', 1018, 33);
  // Mute + Next Day
  ctx.fillStyle = '#efe3c8';
  roundRect(ctx, 1064, 12, 44, 40, 8);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '20px serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? '🔇' : '🔔', 1086, 33);
  ctx.fillStyle = '#5da24a';
  roundRect(ctx, 1120, 12, 148, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Next Day ▶', 1194, 33);
  ctx.textAlign = 'left';
}

function drawToolbar(ctx, state, layout) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, 8, 72, 196, 656, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Tools  (C / H / S)', 20, 100);
  for (const id of ['can', 'hand', 'shovel']) {
    const r = layout.tools[id];
    const active = state.tool === id && state.selectedSeed === null;
    const toolActive = state.tool === id;
    ctx.fillStyle = toolActive ? '#dcefc8' : '#fbf3df';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (toolActive) {
      ctx.strokeStyle = '#5da24a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (id === 'can') drawWateringCan(ctx, r.x + 26, r.y + 30, 0.8, -0.15);
    else {
      ctx.font = '26px serif';
      ctx.textAlign = 'center';
      ctx.fillText(id === 'hand' ? '✋' : '🪏', r.x + 26, r.y + 32);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(TOOLS[id].name, r.x + 52, r.y + 20);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = SOFT_INK;
    ctx.fillText(toolActive ? '— in hand' : `key ${TOOLS[id].key}`, r.x + 52, r.y + 38);
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Seed packets  (1–6)', 20, 316);
  ctx.font = '11px Georgia, serif';
  ctx.fillStyle = SOFT_INK;
  ctx.fillText('Click a packet to plant it,', 20, 660);
  ctx.fillText('or its Buy button to stock up.', 20, 676);
  ctx.fillText('Ripe crops sell on harvest.', 20, 692);
  ctx.fillText('Green names are in season (+50%).', 20, 708);
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    const r = layout.seeds[id];
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? '#dcefc8' : '#fbf3df';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#5da24a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    drawPlant(ctx, id, def.growDays, r.x + 22, r.y + 38, 26);
    const inSeason = isInSeason(id, state);
    ctx.fillStyle = inSeason ? '#2f7a2a' : INK;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(def.name, r.x + 42, r.y + 18);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = SOFT_INK;
    ctx.fillText(`×${state.seeds[id]} · ${def.growDays}d · ${sellValue(id, state)}c`, r.x + 42, r.y + 34);
    ctx.fillStyle = '#c98f2e';
    roundRect(ctx, r.buy.x, r.buy.y, r.buy.w, r.buy.h, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Buy ${def.seedPrice * 3}c`, r.buy.x + r.buy.w / 2, r.buy.y + 21);
    ctx.textAlign = 'left';
  }
}

function drawPlot(ctx, state, plot, index, rect) {
  const wet = plot.water >= GROWTH_MIN_WATER;
  ctx.fillStyle = plot.withered ? '#8a7a5a' : wet ? SOIL_WET : SOIL;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  // Furrows
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const fy = rect.y + (rect.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, fy);
    ctx.lineTo(rect.x + rect.w - 12, fy);
    ctx.stroke();
  }
  // Water level strip
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, rect.x + 12, rect.y + rect.h - 22, rect.w - 24, 10, 5);
  ctx.fill();
  ctx.fillStyle = plot.water > 60 ? '#4aa8e0' : plot.water > 25 ? '#7fc4f0' : '#d8b25e';
  roundRect(ctx, rect.x + 12, rect.y + rect.h - 22, (rect.w - 24) * (plot.water / 100), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '10px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('💧', rect.x + rect.w - 6, rect.y + rect.h - 26);
  ctx.textAlign = 'left';
  if (plot.crop === null) {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', rect.x + rect.w / 2, rect.y + rect.h / 2 - 6);
    ctx.font = '11px Georgia, serif';
    ctx.fillText('pick a seed, then click', rect.x + rect.w / 2, rect.y + rect.h / 2 + 12);
    ctx.textAlign = 'left';
    return;
  }
  const def = CROPS[plot.crop];
  if (plot.withered) {
    ctx.strokeStyle = '#6b5a3a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const cx = rect.x + rect.w / 2;
    const by = rect.y + rect.h - 34;
    ctx.beginPath();
    ctx.moveTo(cx, by);
    ctx.lineTo(cx - 6, by - 46);
    ctx.moveTo(cx, by);
    ctx.lineTo(cx + 8, by - 38);
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('withered — shovel it', cx, rect.y + 26);
    ctx.textAlign = 'left';
    return;
  }
  drawPlant(ctx, plot.crop, plot.stage, rect.x + rect.w / 2, rect.y + rect.h - 34, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  const label = isRipe(plot) ? `✓ ${def.name} — ripe!` : `${def.name} · ${plot.stage}/${def.growDays}`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 24);
  if (isRipe(plot)) {
    ctx.fillStyle = '#ffe27a';
    ctx.font = '15px serif';
    ctx.fillText('✦', rect.x + 18, rect.y + 26);
    ctx.fillText('✦', rect.x + rect.w - 18, rect.y + 26);
  }
  ctx.textAlign = 'left';
}

function drawGarden(ctx, state, layout) {
  const grad = ctx.createLinearGradient(0, 72, 0, 728);
  grad.addColorStop(0, GRASS_A);
  grad.addColorStop(1, GRASS_B);
  ctx.fillStyle = grad;
  roundRect(ctx, 208, 72, 1064, 656, 14);
  ctx.fill();
  // Decorative fence dots along the top of the lawn
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let x = 228; x < 1260; x += 26) {
    ctx.beginPath();
    ctx.arc(x, 80, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  state.plots.forEach((plot, i) => drawPlot(ctx, state, plot, i, layout.plots[i]));
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, 736, VIEW_W, 64);
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(0, 736, VIEW_W, 2);
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('🧺 Harvest basket', 16, 760);
  let hx = 150;
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(hx + 10, 770, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '13px Georgia, serif';
    ctx.fillText(`×${state.harvest[id]}`, hx + 22, 774);
    hx += 62;
  }
  // Goal tracker
  const goalX = 560;
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(`Season goal: ${SEASON_GOAL_COINS} coins`, goalX, 760);
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, goalX, 768, 220, 10, 5);
  ctx.fill();
  ctx.fillStyle = state.goalReached ? '#5da24a' : '#c98f2e';
  roundRect(ctx, goalX, 768, 220 * Math.min(1, state.earned / SEASON_GOAL_COINS), 10, 5);
  ctx.fill();
  ctx.fillStyle = state.goalReached ? '#5da24a' : SOFT_INK;
  ctx.font = '12px Georgia, serif';
  ctx.fillText(state.goalReached ? '✓ goal reached!' : `${state.earned}/${SEASON_GOAL_COINS} earned`, goalX + 228, 777);
  // Message line
  ctx.fillStyle = SOFT_INK;
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(state.message, 16, 792);
}

function drawParticles(ctx, state, dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.kind === 'drop' ? '#4aa8e0' : p.kind === 'spark' ? '#ffd94d' : '#7ec850';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.kind === 'spark' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) {
    f.life -= dt;
    f.y -= 30 * dt;
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
    ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
  state.floaters = state.floaters.filter((f) => f.life > 0);
}

function drawReport(ctx, state, layout) {
  const report = state.report;
  ctx.fillStyle = 'rgba(40, 26, 10, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 340, 130, 600, 470, 16);
  ctx.fill();
  ctx.strokeStyle = '#e0c9a0';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌅 ' + report.title, 640, 180);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = SOFT_INK;
  ctx.fillText(report.weather === 'rainy' ? '🌧️ It rained last night — every bed is soaked.' : '☀️ A sunny morning in Sunnypatch.', 640, 212);
  ctx.textAlign = 'left';
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = INK;
  let y = 258;
  for (const line of report.lines) {
    ctx.fillText('•  ' + line, 380, y);
    y += 30;
  }
  y += 8;
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(380, y, 520, 1);
  y += 30;
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`🪙 Coins: ${report.coins}   ·   Earned so far: ${report.earned}`, 380, y);
  y += 34;
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = SOFT_INK;
  ctx.fillText('Water what is thirsty, harvest what is ripe, and plant anew.', 380, y);
  const b = layout.reportContinue;
  ctx.fillStyle = '#5da24a';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Back to the garden', b.x + b.w / 2, b.y + 31);
  ctx.textAlign = 'left';
}

export function drawScene(ctx, state, layout, mouse, dt) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f3e9c8';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBar(ctx, state);
  drawToolbar(ctx, state, layout);
  drawGarden(ctx, state, layout);
  drawBottomBar(ctx, state);
  drawParticles(ctx, state, dt);
  // The watering can in hand follows the mouse over the garden.
  const overGarden = mouse.x >= 208 && mouse.x <= 1272 && mouse.y >= 72 && mouse.y <= 728;
  if (state.tool === 'can' && overGarden && !state.report) {
    drawWateringCan(ctx, mouse.x, mouse.y - 6, 1.15, -0.2);
  }
  if (state.report) drawReport(ctx, state, layout);
}
