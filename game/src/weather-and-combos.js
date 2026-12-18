// weather-and-combos.js — 6 rotating weather fronts and the 6 lane combos.
// A front favours one suit (+1 power per kite of that suit, both sides),
// so the same hand plays differently every round. Combos reward building
// a lane more than one way: suit, cost ladder, rainbow, or twin peaks.

export const WEATHER_FRONTS_6 = [
  { id: 'trade-gust',   name: 'TRADE GUST',   suit: 'wind',   note: 'Wind kites +1' },
  { id: 'rain-veil',    name: 'RAIN VEIL',    suit: 'rain',   note: 'Rain kites +1' },
  { id: 'sun-glare',    name: 'SUN GLARE',    suit: 'sun',    note: 'Sun kites +1' },
  { id: 'bamboo-calm',  name: 'BAMBOO CALM',  suit: 'bamboo', note: 'Bamboo kites +1' },
  { id: 'storm-front',  name: 'STORM FRONT',  suit: 'wind',   note: 'Wind kites +1' },
  { id: 'harbour-dawn', name: 'HARBOUR DAWN', suit: 'sun',    note: 'Sun kites +1' },
];

export function weatherForRound(round) {
  return WEATHER_FRONTS_6[(round - 1) % WEATHER_FRONTS_6.length];
}

// Returns [{name, bonus}] for one side's kites in one lane.
export function laneCombos(kites) {
  const combos = [];
  if (kites.length < 2) return combos;
  const suitCount = {};
  for (const k of kites) suitCount[k.suit] = (suitCount[k.suit] || 0) + 1;
  const biggestSuit = Math.max(...Object.values(suitCount));
  if (biggestSuit >= 3) combos.push({ name: 'Suit Trio', bonus: 5 });
  else if (biggestSuit === 2) combos.push({ name: 'Suit Pair', bonus: 2 });
  const costs = [...new Set(kites.map((k) => k.cost))].sort((a, b) => a - b);
  const hasRun = (n) => costs.some((c) =>
    Array.from({ length: n }, (_, i) => c + i).every((v) => costs.includes(v)));
  if (hasRun(4)) combos.push({ name: 'Full Flight 1-2-3-4', bonus: 8 });
  else if (hasRun(3)) combos.push({ name: 'Tailwind Sequence', bonus: 4 });
  if (Object.keys(suitCount).length === 4) combos.push({ name: 'Rainbow Flight', bonus: 6 });
  if (kites.filter((k) => k.cost >= 5).length >= 2) combos.push({ name: 'Twin Peaks', bonus: 4 });
  return combos;
}

export const COMBO_NAMES_6 = [
  'Suit Pair +2', 'Suit Trio +5', 'Tailwind Sequence +4',
  'Full Flight +8', 'Rainbow Flight +6', 'Twin Peaks +4',
];
