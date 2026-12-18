// table-render.js — draws the whole harbour table as DOM: scoreboard,
// the captain's face-up intent, three sky lanes with live totals, your
// hand, and the title / win / loss overlays. Cards carry a big cost, a
// big power, and a suit told apart by shape and colour, never text alone.
import { SUITS } from './kite-cards.js';
import { LANE_NAMES, MAX_ROUNDS, CAPTAINS_3, laneScore, previewRoundDamage } from './match-rules.js';
import { weatherForRound, COMBO_NAMES_6 } from './weather-and-combos.js';
import { isMuted } from './kite-sounds.js';

export function suitShapeSvg(suit, size) {
  const c = SUITS[suit].colour;
  const inner = {
    spiral: '<path d="M50 18 a32 32 0 1 1 -32 32 a24 24 0 1 0 24 -24 a15 15 0 1 1 -15 15" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>',
    drop: '<path d="M50 14 C62 34 74 48 74 64 a24 22 0 1 1 -48 0 C26 48 38 34 50 14Z" fill="#fff" stroke="' + SUITS[suit].deep + '" stroke-width="4"/>',
    sun: '<circle cx="50" cy="50" r="19" fill="#fff"/>' + Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return '<line x1="' + (50 + 26 * Math.cos(a)).toFixed(1) + '" y1="' + (50 + 26 * Math.sin(a)).toFixed(1)
        + '" x2="' + (50 + 40 * Math.cos(a)).toFixed(1) + '" y2="' + (50 + 40 * Math.sin(a)).toFixed(1)
        + '" stroke="#fff" stroke-width="8" stroke-linecap="round"/>';
    }).join(''),
    leaf: '<path d="M78 20 C40 24 22 48 24 82 C58 80 80 56 78 20Z" fill="#fff"/><path d="M28 78 C44 56 58 40 74 26" stroke="' + c + '" stroke-width="6" fill="none" stroke-linecap="round"/>',
  }[SUITS[suit].shape];
  return '<svg class="suit-art" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true">'
    + '<path d="M50 2 L96 50 L50 98 L4 50Z" fill="' + c + '"/>' + inner + '</svg>';
}

function kiteCard(kite, opts = {}) {
  const suit = SUITS[kite.suit];
  const cls = ['kite', opts.big ? 'kite-big' : 'kite-lane',
    opts.selected ? 'kite-selected' : '', opts.unaffordable ? 'kite-dim' : '',
    opts.justPlayed ? 'kite-just-played' : ''].join(' ');
  return '<button type="button" class="' + cls + '" data-action="' + (opts.action || 'none')
    + '" data-index="' + (opts.index ?? -1) + '" style="--suit:' + suit.colour
    + ';--deep:' + suit.deep + '" aria-label="' + kite.name + ', cost ' + kite.cost
    + ', power ' + kite.power + ', ' + kite.text + '">'
    + '<span class="kite-cost">' + kite.cost + '</span>'
    + '<span class="kite-name">' + kite.name + '</span>'
    + suitShapeSvg(kite.suit, opts.big ? 54 : 40)
    + '<span class="kite-text">' + kite.text + '</span>'
    + '<span class="kite-suit">' + suit.label + '</span>'
    + '<span class="kite-power">' + kite.power + '</span></button>';
}

function lifePlate(label, side, foe) {
  const pct = Math.max(0, Math.min(100, side.life / 24 * 100));
  return '<div class="life-plate' + (foe ? ' life-foe' : '') + '"><span class="life-label">'
    + label + '</span><span class="life-num">' + Math.max(0, side.life)
    + '<small> life</small></span><span class="life-bar"><i style="width:' + pct
    + '%"></i></span><span class="life-sub">shield ' + side.shield + ' · deck '
    + side.deck.length + '</span></div>';
}

function laneHtml(match, lane) {
  const yours = laneScore(match, 'you', lane);
  const foes = laneScore(match, 'foe', lane);
  const lead = yours.total === foes.total ? 'TIED'
    : yours.total > foes.total ? 'YOU LEAD +' + (yours.total - foes.total)
    : match.captain.name.split(' ')[1].toUpperCase() + ' LEADS +' + (foes.total - yours.total);
  const comboLine = [...yours.combos.map((c) => 'You: ' + c.name + ' +' + c.bonus),
    ...foes.combos.map((c) => 'Foe: ' + c.name + ' +' + c.bonus)].join(' · ');
  const strike = match.intent && match.intent.lane === lane
    ? '<span class="strike-tag">intent lands here</span>' : '';
  const row = (kites) => kites.length
    ? kites.map((k) => kiteCard(k, { justPlayed: k.uid === match.lastPlayedUid })).join('')
    : '<span class="open-sky">open sky</span>';
  return '<section class="lane' + (match.laneFocus === lane ? ' lane-focus' : '')
    + '" data-action="lane" data-index="' + lane + '">'
    + '<header><span class="lane-key">' + 'QWE'[lane] + '</span><h2>' + LANE_NAMES[lane]
    + '</h2>' + strike + '</header>'
    + '<div class="lane-row lane-foe">' + row(match.foe.lanes[lane]) + '</div>'
    + '<div class="lane-score ' + (yours.total >= foes.total ? 'score-you' : 'score-foe') + '">'
    + '<b>' + yours.total + '</b><span>' + lead + '</span><b>' + foes.total + '</b></div>'
    + '<div class="lane-combos">' + (comboLine || 'no combo yet — pair a suit, ladder costs') + '</div>'
    + '<div class="lane-row lane-you">' + row(match.you.lanes[lane]) + '</div></section>';
}

function titleOverlay(match) {
  const captains = Object.values(CAPTAINS_3).map((c) =>
    '<button type="button" class="captain' + (match.captain.id === c.id ? ' captain-on' : '')
    + '" data-action="captain" data-index="' + c.id + '"><b>' + c.name + '</b>'
    + '<span>' + c.life + ' life · ' + c.style + '</span></button>').join('');
  return '<div class="overlay"><div class="title-kites">'
    + suitShapeSvg('wind', 74) + suitShapeSvg('sun', 74) + suitShapeSvg('bamboo', 74) + '</div>'
    + '<h1>MONSOON KITES</h1><p class="tagline">A kite-duel card game over a monsoon harbour'
    + ' — read the captain\'s face-up intent, build combos in three sky lanes,'
    + ' and cut her string before she cuts yours.</p>'
    + '<div class="depth-strip">48 kites · 4 suits · 8 effects · 6 combos · '
    + '6 weather fronts · 3 captains · 3 lanes · 8 rounds</div>'
    + '<div class="how-row">'
    + '<div><b>Fly kites</b><span>Click a card, then a lane (or 1-7, Q/W/E, Enter). Wind grows every round.</span></div>'
    + '<div><b>Read her intent</b><span>Her next kite and lane are face-up. Counter it, weaken it, or concede it.</span></div>'
    + '<div><b>Combine</b><span>' + COMBO_NAMES_6.join(' · ') + '.</span></div>'
    + '<div><b>Win the duel</b><span>Lane margins cut life, shield first; margin 4+ tears a kite. Rival to 0, or lead after round 8.</span></div>'
    + '</div><div class="captain-row">' + captains + '</div>'
    + '<button type="button" class="start-btn" data-action="start">START THE DUEL</button>'
    + '<p class="controls-line">Mouse + keyboard · Space ends turn · R restarts · M sound · ?seed=7 replays a duel</p></div>';
}

function overOverlay(match) {
  const won = match.winner === 'you';
  const s = match.stats;
  return '<div class="overlay overlay-over"><div class="title-kites">'
    + suitShapeSvg(won ? 'sun' : 'rain', 74) + suitShapeSvg('wind', 74)
    + suitShapeSvg(won ? 'bamboo' : 'rain', 74) + '</div>'
    + '<h1 class="' + (won ? 'win-word' : 'loss-word') + '">'
    + (won ? 'YOU CUT HER STRING!' : 'YOUR STRING IS CUT') + '</h1>'
    + '<p class="tagline">' + (won
      ? match.captain.name + '\'s last kite spins down into the harbour. The monsoon sky is yours.'
      : match.captain.name + ' reels in the harbour sky. Read her intent and fly again.')
    + '</p><div class="depth-strip">Final life — You ' + Math.max(0, match.you.life)
    + ' · ' + match.captain.name + ' ' + Math.max(0, match.foe.life)
    + ' · kites torn by you ' + s.tornByYou + ' · damage dealt ' + s.damageDealt + '</div>'
    + '<button type="button" class="start-btn" data-action="restart">FLY AGAIN (R)</button></div>';
}

export function renderTable(root, match) {
  const front = weatherForRound(match.round);
  const preview = previewRoundDamage(match);
  const intent = match.intent
    ? '<div class="intent"><span class="intent-head">HER NEXT KITE — counter it!</span>'
      + kiteCard(match.intent.kite, {})
      + '<span class="intent-lane">flies into<br><b>' + LANE_NAMES[match.intent.lane] + '</b></span></div>'
    : '<div class="intent intent-wait">The captain watches the wind…</div>';
  const backs = match.foe.hand.map(() =>
    '<span class="card-back">' + suitShapeSvg('rain', 30) + '</span>').join('');
  const hand = match.you.hand.map((kite, i) => kiteCard(kite, {
    big: true, action: 'card', index: i,
    selected: match.selected === i, unaffordable: kite.cost > match.you.wind,
  })).join('') || '<span class="open-sky">hand empty — end the turn</span>';
  const windPips = Array.from({ length: 8 }, (_, i) =>
    '<i class="' + (i < match.you.wind ? 'pip-on' : '') + '"></i>').join('');
  root.innerHTML =
    '<header class="topbar"><div class="brand">MONSOON KITES<small>duel layang-layang</small></div>'
    + lifePlate(match.captain.name.toUpperCase(), match.foe, true)
    + '<div class="round-plate">ROUND ' + match.round + ' / ' + MAX_ROUNDS
    + '<span>' + front.name + ' — ' + front.note + '</span>'
    + '<span class="preview">if the round ended now: her -' + preview.toFoe
    + ' life · you -' + preview.toYou + ' life</span></div>'
    + lifePlate('YOU', match.you, false) + '</header>'
    + '<div class="foe-row"><span class="foe-label">' + match.captain.name
    + '<small>' + match.foe.hand.length + ' kites in hand</small></span>'
    + '<div class="backs">' + backs + '</div>' + intent + '</div>'
    + (match.banner ? '<div class="banner">' + match.banner + '</div>' : '')
    + '<main class="lanes">' + [0, 1, 2].map((lane) => laneHtml(match, lane)).join('') + '</main>'
    + '<footer class="hand-row"><div class="hand-side"><b>YOUR HAND</b>'
    + '<span>click card → lane · keys 1-7 + Q/W/E</span>'
    + '<span class="wind-pips">' + windPips + '</span><span>' + match.you.wind + ' wind</span>'
    + '<span class="log-line">' + (match.log[0] || 'The monsoon is rising.') + '</span>'
    + '<span class="side-btns"><button type="button" data-action="restart">Restart</button>'
    + '<button type="button" data-action="mute">Sound ' + (isMuted() ? 'off' : 'on') + '</button></span></div>'
    + '<div class="hand">' + hand + '</div>'
    + '<button type="button" class="end-turn" data-action="end">END<br>TURN<span>Space · she flies, lanes resolve</span></button></footer>'
    + (match.phase === 'title' ? titleOverlay(match) : '')
    + (match.phase === 'over' ? overOverlay(match) : '');
}
