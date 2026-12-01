// Sunnypatch Garden — staged garden states for the maker's screenshots.
// Each preset is the real game with a real state: the same state object
// a player reaches by playing, laid out so one picture shows beds at
// several growth stages, the watering can in hand, the seed shelf, the
// harvest basket and the season calendar together.

function setPlot(state, index, crop, stage, water) {
  const plot = state.plots[index];
  plot.crop = crop;
  plot.stage = stage;
  plot.water = water;
  plot.dryDays = 0;
  plot.withered = false;
}

// Shot 1 — the cover: spring, beds at every stage, can in hand.
function coverShot(state) {
  state.seasonIndex = 0;
  state.dayInSeason = 4;
  state.coins = 86;
  state.earned = 74;
  state.harvest = { carrot: 3, strawberry: 1, tomato: 2, sunflower: 0, corn: 0, pumpkin: 0 };
  state.harvestedCount = 6;
  state.seeds = { carrot: 4, strawberry: 2, tomato: 3, sunflower: 5, corn: 2, pumpkin: 1 };
  setPlot(state, 0, 'carrot', 2, 80); // ripe
  setPlot(state, 1, 'carrot', 1, 65);
  setPlot(state, 2, 'strawberry', 2, 90); // ripe
  setPlot(state, 3, 'tomato', 1, 55);
  setPlot(state, 4, 'tomato', 0, 40);
  setPlot(state, 5, 'sunflower', 2, 75);
  setPlot(state, 6, 'sunflower', 3, 85); // ripe
  setPlot(state, 7, 'corn', 2, 60);
  setPlot(state, 8, 'corn', 1, 45);
  setPlot(state, 9, 'pumpkin', 1, 70);
  setPlot(state, 10, 'strawberry', 0, 35);
  setPlot(state, 11, 'carrot', 1, 50);
  // plots 12-14 stay empty so the picture shows empty beds too
  state.tool = 'can';
  state.selectedSeed = null;
  state.message = 'Spring · Day 4 — water what is thirsty, harvest what is ripe!';
  state.demoCursor = { x: 760, y: 300 };
  return state;
}

// Shot 2 — high summer: a full, mostly ripe garden, hand tool ready.
function summerShot(state) {
  state.seasonIndex = 1;
  state.dayInSeason = 2;
  state.weather = 'sunny';
  state.coins = 148;
  state.earned = 142;
  state.harvest = { carrot: 6, strawberry: 4, tomato: 5, sunflower: 3, corn: 1, pumpkin: 0 };
  state.harvestedCount = 19;
  state.seeds = { carrot: 2, strawberry: 3, tomato: 2, sunflower: 2, corn: 4, pumpkin: 2 };
  setPlot(state, 0, 'tomato', 3, 85);
  setPlot(state, 1, 'tomato', 3, 90);
  setPlot(state, 2, 'sunflower', 3, 80);
  setPlot(state, 3, 'sunflower', 3, 75);
  setPlot(state, 4, 'corn', 4, 88);
  setPlot(state, 5, 'corn', 3, 70);
  setPlot(state, 6, 'tomato', 2, 60);
  setPlot(state, 7, 'strawberry', 2, 82);
  setPlot(state, 8, 'carrot', 2, 78);
  setPlot(state, 9, 'pumpkin', 2, 65);
  setPlot(state, 10, 'pumpkin', 3, 72);
  setPlot(state, 11, 'corn', 4, 92);
  setPlot(state, 12, 'sunflower', 2, 55);
  setPlot(state, 13, 'tomato', 3, 86);
  setPlot(state, 14, 'strawberry', 1, 50);
  state.tool = 'hand';
  state.selectedSeed = null;
  state.message = 'Summer · Day 2 — so much ripe! Click a glowing crop to harvest it.';
  state.demoCursor = null;
  return state;
}

// Shot 3 — autumn morning after a rainy night: the day report open.
function autumnShot(state) {
  coverShot(state);
  state.seasonIndex = 2;
  state.dayInSeason = 6;
  state.weather = 'rainy';
  state.coins = 121;
  state.earned = 118;
  state.report = {
    title: 'Autumn · Day 6 of 7',
    weather: 'rainy',
    lines: [
      'Rain fell overnight — every bed is soaked.',
      '5 crops grew a stage overnight.',
      '2 crops are ripe and ready to harvest!',
      'Pumpkins love autumn — they sell for half as much again.',
    ],
    coins: 121,
    earned: 118,
  };
  state.message = 'Autumn · Day 6 — a rainy morning, and the pumpkins are almost ready.';
  state.demoCursor = null;
  return state;
}

const SHOTS = { 1: coverShot, 2: summerShot, 3: autumnShot };

// Read ?shot=N from the page URL and stage that garden. Returns true
// when a preset was applied.
export function applyShotPreset(state) {
  const params = new URLSearchParams(window.location.search);
  const shot = Number(params.get('shot'));
  if (!SHOTS[shot]) return false;
  // Play one quiet day first so the log and the calendar read naturally.
  SHOTS[shot](state);
  return true;
}

// A cursor position the preset wants the watering can drawn at, used
// only while a screenshot preset is active.
export function demoCursorOf(state) {
  return state.demoCursor || null;
}
