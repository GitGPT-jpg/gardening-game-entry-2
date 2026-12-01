// Sunnypatch Garden — crop, season and weather definitions.
// Every crop pays off on its own schedule: fast cheap crops for quick
// coins, slow dear crops for a bigger harvest, and each crop has one
// season where it grows happiest and sells for half as much again.

export const CROPS = {
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    key: '1',
    growDays: 2,
    seedPrice: 4,
    sellPrice: 9,
    season: 'Spring',
    sprout: '#7ec850',
    leaf: '#3f9e4d',
    fruit: '#ff8c2e',
    blurb: 'Quick and sturdy, loves a cool spring bed.',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    key: '2',
    growDays: 2,
    seedPrice: 7,
    sellPrice: 15,
    season: 'Spring',
    sprout: '#7ec850',
    leaf: '#2f8f3e',
    fruit: '#e8354f',
    blurb: 'Sweet, fast, and thirsty — keep it watered.',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    key: '3',
    growDays: 3,
    seedPrice: 6,
    sellPrice: 14,
    season: 'Summer',
    sprout: '#7ec850',
    leaf: '#2f8f3e',
    fruit: '#e23b2e',
    blurb: 'A summer classic; heavy bunches when watered daily.',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Sunflower',
    key: '4',
    growDays: 3,
    seedPrice: 5,
    sellPrice: 12,
    season: 'Summer',
    sprout: '#8fce62',
    leaf: '#3f9e4d',
    fruit: '#ffc93c',
    blurb: 'Tall, cheerful, and unbothered by hot days.',
  },
  corn: {
    id: 'corn',
    name: 'Corn',
    key: '5',
    growDays: 4,
    seedPrice: 6,
    sellPrice: 18,
    season: 'Summer',
    sprout: '#8fce62',
    leaf: '#4aa84f',
    fruit: '#ffd94d',
    blurb: 'Slow to rise, then taller than the gardener.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    key: '6',
    growDays: 4,
    seedPrice: 8,
    sellPrice: 22,
    season: 'Autumn',
    sprout: '#7ec850',
    leaf: '#2f8f3e',
    fruit: '#ff7a1a',
    blurb: 'The autumn prize: big, round, and worth the wait.',
  },
};

export const CROP_ORDER = ['carrot', 'strawberry', 'tomato', 'sunflower', 'corn', 'pumpkin'];

export const SEASONS = [
  { id: 'Spring', color: '#7ec850', days: 7, tint: '#eafbe4' },
  { id: 'Summer', color: '#ffb020', days: 7, tint: '#fff6d8' },
  { id: 'Autumn', color: '#e07840', days: 7, tint: '#fdeede' },
  { id: 'Winter', color: '#6fa8d8', days: 7, tint: '#e6f0fa' },
];

export const DAYS_PER_SEASON = 7;
export const PLOT_COLS = 5;
export const PLOT_ROWS = 3;
export const SEASON_GOAL_COINS = 150;
export const START_COINS = 40;
export const START_SEEDS = 3;
export const SEED_PACK = 3;
export const RAIN_CHANCE = 0.3;
export const WILT_AFTER_DRY_DAYS = 2;

// A watered plot drinks this much overnight; a plot under this moisture
// at dawn does not grow that day.
export const OVERNIGHT_DRINK = 45;
export const GROWTH_MIN_WATER = 30;
export const WATERING_AMOUNT = 65;

export const TOOLS = {
  can: { id: 'can', name: 'Watering Can', key: 'C', hint: 'Click a bed to water it' },
  hand: { id: 'hand', name: 'Harvest Hand', key: 'H', hint: 'Click a ripe crop to harvest it' },
  shovel: { id: 'shovel', name: 'Shovel', key: 'S', hint: 'Click a bed to clear it' },
};
