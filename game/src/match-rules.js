// match-rules.js — the duel itself: 3 sky lanes, 8 rounds, wind energy
// that grows, telegraphed intent, lane margins that cut life (shield
// first) and tear the loser's weakest kite when the margin reaches 4.
import { shuffledDeckOf36 } from './kite-cards.js';
import { laneCombos, weatherForRound } from './weather-and-combos.js';

export const LANE_NAMES = ['Harbour Breeze', 'Trade Wind', 'Storm Sky'];
export const MAX_ROUNDS = 8;
export const LANE_CAP = 4;
export const HAND_CAP = 7;

export const CAPTAINS_3 = {
  sari: { id: 'sari', name: 'Captain Sari', life: 20, style: 'Balanced reader of lanes', weaken: 2 },
  bram: { id: 'bram', name: 'Captain Bram', life: 22, style: 'Flies his heaviest kites first', weaken: 2 },
  lila: { id: 'lila', name: 'Captain Lila', life: 19, style: 'Weaken kites bite for -3', weaken: 3 },
};

export function windForRound(round) { return Math.min(2 + round, 8); }

function makeSide(deck, life) {
  return { life, shield: 0, deck, hand: deck.splice(0, 5),
           lanes: [[], [], []], wind: 0 };
}

export function newMatch(random, captainId = 'sari') {
  const captain = CAPTAINS_3[captainId] || CAPTAINS_3.sari;
  const match = {
    phase: 'title', round: 1, captain, random,
    you: makeSide(shuffledDeckOf36(random), 20),
    foe: makeSide(shuffledDeckOf36(random), captain.life),
    weakenOnYou: [0, 0, 0], weakenOnFoe: [0, 0, 0],
    intent: null, winner: null, banner: '', log: [],
    selected: -1, laneFocus: 1, lastPlayedUid: '',
    stats: { combos: 0, tornByYou: 0, tornByFoe: 0, damageDealt: 0 },
  };
  match.you.wind = windForRound(1);
  match.foe.wind = windForRound(1);
  return match;
}

export function laneScore(match, side, lane) {
  const mine = match[side].lanes[lane];
  const other = side === 'you' ? 'foe' : 'you';
  const front = weatherForRound(match.round);
  let total = 0;
  for (const kite of mine) {
    total += kite.power;
    if (kite.suit === front.suit) total += 1;
    if (kite.effect === 'boost' && mine.length > 1) total += 2;
  }
  const combos = laneCombos(mine);
  for (const combo of combos) total += combo.bonus;
  const weaken = side === 'you' ? match.weakenOnYou[lane] : match.weakenOnFoe[lane];
  total -= weaken;
  // Surge is judged against the other side before surge is added.
  const rivalBase = rawLaneTotal(match, other, lane);
  const surges = mine.filter((k) => k.effect === 'surge').length;
  if (surges && total < rivalBase) total += 3 * surges;
  return { total: Math.max(0, total), combos };
}

function rawLaneTotal(match, side, lane) {
  const mine = match[side].lanes[lane];
  const front = weatherForRound(match.round);
  let total = 0;
  for (const kite of mine) {
    total += kite.power + (kite.suit === front.suit ? 1 : 0);
    if (kite.effect === 'boost' && mine.length > 1) total += 2;
  }
  for (const combo of laneCombos(mine)) total += combo.bonus;
  total -= side === 'you' ? match.weakenOnYou[lane] : match.weakenOnFoe[lane];
  return Math.max(0, total);
}

// Half the margin, capped at 5 a lane, so one runaway lane cannot end
// the duel in a single round — comebacks stay possible to round 8.
export function laneDamage(margin) {
  return Math.min(5, Math.ceil(Math.abs(margin) / 2));
}

export function previewRoundDamage(match) {
  let toFoe = 0, toYou = 0;
  for (let lane = 0; lane < 3; lane++) {
    const margin = laneScore(match, 'you', lane).total
                 - laneScore(match, 'foe', lane).total;
    if (margin > 0) toFoe += laneDamage(margin);
    if (margin < 0) toYou += laneDamage(margin);
  }
  return { toFoe, toYou };
}

function drawCards(side, count) {
  while (count-- > 0 && side.deck.length && side.hand.length < HAND_CAP) {
    side.hand.push(side.deck.pop());
  }
}

// Fly one kite from a hand into a lane; returns a log line or '' if illegal.
export function flyKite(match, side, handIndex, lane) {
  const me = match[side];
  const kite = me.hand[handIndex];
  if (!kite || kite.cost > me.wind || me.lanes[lane].length >= LANE_CAP) return '';
  me.hand.splice(handIndex, 1);
  me.wind -= kite.cost;
  me.lanes[lane].push(kite);
  match.lastPlayedUid = kite.uid;
  const who = side === 'you' ? 'You fly' : match.captain.name + ' flies';
  let note = who + ' ' + kite.name + ' into ' + LANE_NAMES[lane] + '.';
  if (kite.effect === 'shield') { me.shield += 3; note += ' +3 shield.'; }
  if (kite.effect === 'mend') { me.life = Math.min(24, me.life + 2); note += ' +2 life.'; }
  if (kite.effect === 'draw') { drawCards(me, 1); note += ' Draws a kite.'; }
  if (kite.effect === 'gust') { me.wind += 1; note += ' +1 wind.'; }
  if (kite.effect === 'weaken') {
    const bite = side === 'foe' ? match.captain.weaken : 2;
    if (side === 'you') match.weakenOnFoe[lane] += bite;
    else match.weakenOnYou[lane] += bite;
    note += ' Enemy lane -' + bite + '.';
  }
  const combos = laneScore(match, side, lane).combos;
  if (combos.length) {
    match.banner = combos.map((c) => c.name + ' +' + c.bonus).join('  ·  ')
      + ' — ' + LANE_NAMES[lane] + '!';
    if (side === 'you') match.stats.combos = Math.max(match.stats.combos, combos.length);
  }
  match.log.unshift(note);
  match.log = match.log.slice(0, 5);
  return note;
}

function cutLife(match, side, damage) {
  const me = match[side];
  const throughShield = Math.max(0, damage - me.shield);
  me.shield = Math.max(0, me.shield - damage);
  me.life -= throughShield;
  if (side === 'foe') match.stats.damageDealt += throughShield;
  return throughShield;
}

function tearWeakestKite(match, side, lane) {
  const kites = match[side].lanes[lane];
  const tearable = kites.filter((k) => k.effect !== 'anchor');
  if (!tearable.length) return '';
  const weakest = tearable.reduce((a, b) => (b.power < a.power ? b : a));
  match[side].lanes[lane] = kites.filter((k) => k !== weakest);
  if (side === 'foe') match.stats.tornByYou++; else match.stats.tornByFoe++;
  return weakest.name + ' is torn from the sky!';
}

// Resolve all three lanes after both sides have flown.
export function resolveRound(match) {
  const events = [];
  for (let lane = 0; lane < 3; lane++) {
    const yours = laneScore(match, 'you', lane).total;
    const foes = laneScore(match, 'foe', lane).total;
    const margin = yours - foes;
    if (margin === 0) continue;
    const loser = margin > 0 ? 'foe' : 'you';
    const dealt = cutLife(match, loser, laneDamage(margin));
    events.push(LANE_NAMES[lane] + ' cuts '
      + (loser === 'foe' ? match.captain.name : 'you') + ' for ' + dealt + '.');
    if (Math.abs(margin) >= 4) {
      const torn = tearWeakestKite(match, loser, lane);
      if (torn) events.push(torn);
    }
  }
  match.weakenOnYou = [0, 0, 0];
  match.weakenOnFoe = [0, 0, 0];
  match.log = events.concat(match.log).slice(0, 5);
  if (match.foe.life <= 0 || match.you.life <= 0 || match.round >= MAX_ROUNDS) {
    match.phase = 'over';
    match.winner = decideWinner(match);
  } else {
    match.round++;
    match.you.wind = windForRound(match.round);
    match.foe.wind = windForRound(match.round);
    drawCards(match.you, 2);
    drawCards(match.foe, 2);
    match.banner = weatherForRound(match.round).name + ' — '
      + weatherForRound(match.round).note + ' this round.';
  }
  return events;
}

export function decideWinner(match) {
  if (match.foe.life <= 0 && match.you.life > 0) return 'you';
  if (match.you.life <= 0 && match.foe.life > 0) return 'foe';
  if (match.you.life !== match.foe.life) return match.you.life > match.foe.life ? 'you' : 'foe';
  if (match.you.shield !== match.foe.shield) return match.you.shield > match.foe.shield ? 'you' : 'foe';
  const laneTotal = (side) => [0, 1, 2].reduce(
    (sum, lane) => sum + laneScore(match, side, lane).total, 0);
  return laneTotal('you') >= laneTotal('foe') ? 'you' : 'foe';
}
