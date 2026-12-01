// Sunnypatch Garden — the garden's state and every rule that moves it:
// planting, watering, growth overnight, withering, harvest, the shop,
// the day/season calendar and the weather. No drawing lives here.

import {
  CROPS,
  CROP_ORDER,
  SEASONS,
  DAYS_PER_SEASON,
  PLOT_COLS,
  PLOT_ROWS,
  SEASON_GOAL_COINS,
  START_COINS,
  START_SEEDS,
  SEED_PACK,
  RAIN_CHANCE,
  WILT_AFTER_DRY_DAYS,
  OVERNIGHT_DRINK,
  GROWTH_MIN_WATER,
  WATERING_AMOUNT,
} from './config.js';

export function emptyPlot() {
  return { crop: null, stage: 0, water: 40, dryDays: 0, withered: false };
}

export function freshGarden() {
  const plots = [];
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = START_SEEDS;
    harvest[id] = 0;
  }
  return {
    plots,
    seeds,
    harvest,
    coins: START_COINS,
    earned: 0,
    harvestedCount: 0,
    dayInSeason: 1,
    seasonIndex: 0,
    year: 1,
    weather: 'sunny',
    tool: 'can',
    selectedSeed: 'carrot',
    message: 'Welcome to Sunnypatch! Pick a seed packet, plant it, and keep it watered.',
    log: [],
    muted: false,
    goalReached: false,
    // Transient effects the renderer consumes: droplets, sparkles, floaters.
    particles: [],
    floaters: [],
    report: null,
  };
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex];
}

export function dayNumber(state) {
  return (state.year - 1) * SEASONS.length * DAYS_PER_SEASON
    + state.seasonIndex * DAYS_PER_SEASON
    + state.dayInSeason;
}

export function isInSeason(crop, state) {
  return CROPS[crop].season === seasonOf(state).id;
}

export function sellValue(crop, state) {
  const base = CROPS[crop].sellPrice;
  return isInSeason(crop, state) ? Math.round(base * 1.5) : base;
}

export function isRipe(plot) {
  return plot.crop !== null && !plot.withered && plot.stage >= CROPS[plot.crop].growDays;
}

export function say(state, text) {
  state.message = text;
  state.log.unshift(text);
  if (state.log.length > 5) state.log.length = 5;
}

function burst(state, x, y, kind, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + (Math.random() - 0.5) * 36,
      y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 50,
      life: 0.7 + Math.random() * 0.4,
      kind,
    });
  }
}

function floater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1.4 });
}

export function plantSeed(state, plotIndex, px, py) {
  const plot = state.plots[plotIndex];
  const crop = state.selectedSeed;
  if (plot.crop !== null) {
    say(state, 'That bed is already planted — water it or clear it with the shovel.');
    return 'occupied';
  }
  if (state.seeds[crop] <= 0) {
    say(state, `Out of ${CROPS[crop].name} seeds — buy a pack from the seed shelf.`);
    return 'noseed';
  }
  state.seeds[crop]--;
  plot.crop = crop;
  plot.stage = 0;
  plot.water = Math.max(plot.water, 35);
  plot.dryDays = 0;
  plot.withered = false;
  burst(state, px, py, 'leaf', 8);
  say(state, `Planted ${CROPS[crop].name}. Water it every day and it will grow in ${CROPS[crop].growDays} days.`);
  return 'planted';
}

export function waterPlot(state, plotIndex, px, py) {
  const plot = state.plots[plotIndex];
  if (plot.crop === null) {
    say(state, 'Nothing planted here yet — pick a seed packet first.');
    return 'empty';
  }
  if (plot.withered) {
    say(state, 'This plant has withered. Clear it with the shovel and plant anew.');
    return 'withered';
  }
  plot.water = Math.min(100, plot.water + WATERING_AMOUNT);
  plot.dryDays = 0;
  burst(state, px, py, 'drop', 12);
  say(state, `Watered the ${CROPS[plot.crop].name}. Soil is moist — it will grow tonight.`);
  return 'watered';
}

export function harvestPlot(state, plotIndex, px, py) {
  const plot = state.plots[plotIndex];
  if (plot.crop === null) {
    say(state, 'Nothing to harvest here.');
    return 'empty';
  }
  if (plot.withered) {
    say(state, 'Withered — clear it with the shovel.');
    return 'withered';
  }
  if (!isRipe(plot)) {
    const left = CROPS[plot.crop].growDays - plot.stage;
    say(state, `${CROPS[plot.crop].name} needs ${left} more watered day${left > 1 ? 's' : ''} before it is ripe.`);
    return 'unripe';
  }
  const crop = plot.crop;
  const value = sellValue(crop, state);
  state.harvest[crop]++;
  state.harvestedCount++;
  state.coins += value;
  state.earned += value;
  burst(state, px, py, 'spark', 14);
  floater(state, px, py - 30, `+${value} coins`, '#b8860b');
  state.plots[plotIndex] = emptyPlot();
  const bonus = isInSeason(crop, state) ? ' — in-season bonus!' : '.';
  say(state, `Harvested a ${CROPS[crop].name} for ${value} coins${bonus}`);
  checkGoal(state);
  return 'harvested';
}

export function clearPlot(state, plotIndex, px, py) {
  const plot = state.plots[plotIndex];
  if (plot.crop === null) {
    say(state, 'This bed is already empty.');
    return 'empty';
  }
  const name = CROPS[plot.crop].name;
  state.plots[plotIndex] = emptyPlot();
  burst(state, px, py, 'leaf', 6);
  say(state, `Cleared the ${plot.withered ? 'withered ' : ''}${name} bed.`);
  return 'cleared';
}

export function buySeeds(state, crop) {
  const cost = CROPS[crop].seedPrice * SEED_PACK;
  if (state.coins < cost) {
    say(state, `A pack of ${CROPS[crop].name} seeds costs ${cost} coins — harvest something first.`);
    return 'poor';
  }
  state.coins -= cost;
  state.seeds[crop] += SEED_PACK;
  say(state, `Bought ${SEED_PACK} ${CROPS[crop].name} seeds for ${cost} coins.`);
  return 'bought';
}

function checkGoal(state) {
  if (!state.goalReached && state.earned >= SEASON_GOAL_COINS) {
    state.goalReached = true;
    say(state, `Season goal reached — ${SEASON_GOAL_COINS} coins earned! The garden throws a little party.`);
  }
}

// Advance one day: crops drink, watered crops grow, thirsty crops dry
// out and wither, rain waters everything, the season turns every week.
export function nextDay(state) {
  const lines = [];
  const rainy = Math.random() < RAIN_CHANCE;
  state.weather = rainy ? 'rainy' : 'sunny';
  let grown = 0;
  let withered = 0;
  let ripened = 0;
  const winter = seasonOf(state).id === 'Winter';
  if (winter) lines.push('Winter frost — crops rest and do not grow.');
  for (const plot of state.plots) {
    if (plot.crop === null || plot.withered) continue;
    if (rainy) plot.water = 100;
    if (winter) continue;
    if (plot.water >= GROWTH_MIN_WATER) {
      if (plot.stage < CROPS[plot.crop].growDays) {
        plot.stage++;
        grown++;
        if (plot.stage >= CROPS[plot.crop].growDays) ripened++;
      }
      plot.dryDays = 0;
    } else {
      plot.dryDays++;
      if (plot.dryDays >= WILT_AFTER_DRY_DAYS) {
        plot.withered = true;
        withered++;
      }
    }
    plot.water = Math.max(0, plot.water - OVERNIGHT_DRINK);
  }
  if (rainy) lines.push('Rain fell overnight — every bed is soaked.');
  if (grown > 0) lines.push(`${grown} crop${grown > 1 ? 's' : ''} grew a stage overnight.`);
  if (ripened > 0) lines.push(`${ripened} crop${ripened > 1 ? 's are' : ' is'} ripe and ready to harvest!`);
  if (withered > 0) lines.push(`${withered} thirsty crop${withered > 1 ? 's' : ''} withered — clear them with the shovel.`);
  if (lines.length === 0) lines.push('A quiet night in the garden.');

  state.dayInSeason++;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.seasonIndex++;
    if (state.seasonIndex >= SEASONS.length) {
      state.seasonIndex = 0;
      state.year++;
    }
    lines.push(`A new season begins: ${seasonOf(state).id}, Year ${state.year}.`);
  }
  const title = `${seasonOf(state).id} · Day ${state.dayInSeason} of ${DAYS_PER_SEASON}`;
  state.report = { title, weather: state.weather, lines, coins: state.coins, earned: state.earned };
  say(state, `Good morning — ${title}. ${rainy ? 'It rained last night.' : 'Sunny skies today.'}`);
  return state.report;
}
