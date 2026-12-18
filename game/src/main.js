// main.js — boot, mouse/keyboard input, turn flow, and the deterministic
// ?shot= scenes the screenshots are taken from (real renders of this
// game's own code: cover table, title, win and loss).
import { kiteById } from './kite-cards.js';
import { newMatch, flyKite, resolveRound } from './match-rules.js';
import { chooseCaptainIntent, captainTakesTurn } from './captain-ai.js';
import { renderTable } from './table-render.js';
import { toggleMute, playFlySound, playComboSound, playCutSound,
         playWinSound, playLossSound } from './kite-sounds.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) >>> 0;

function seededRandom(start) {
  let state = start || 1;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const root = document.getElementById('app');
let match = newMatch(seededRandom(seed), params.get('captain') || 'sari');
chooseCaptainIntent(match);

function draw() { renderTable(root, match); }

function startDuel() {
  match.phase = 'play';
  match.banner = 'Round 1 — fly kites, then END TURN. Her intent is face-up!';
  draw();
}

function restartDuel() {
  const captainId = match.captain.id;
  match = newMatch(seededRandom(seed + Math.floor(Math.random() * 100000)), captainId);
  match.phase = 'play';
  chooseCaptainIntent(match);
  match.banner = 'A fresh monsoon duel — good wind!';
  draw();
}

function endTurn() {
  if (match.phase !== 'play') return;
  match.selected = -1;
  captainTakesTurn(match);
  const before = match.foe.life;
  resolveRound(match);
  if (match.phase === 'over') {
    if (match.winner === 'you') playWinSound(); else playLossSound();
  } else if (match.foe.life < before) playCutSound();
  if (match.phase === 'play') chooseCaptainIntent(match);
  draw();
}

function pickCard(index) {
  if (match.phase !== 'play') return;
  match.selected = match.selected === index ? -1 : index;
  draw();
}

function flySelectedInto(lane) {
  match.laneFocus = lane;
  if (match.phase !== 'play' || match.selected < 0) { draw(); return; }
  const kite = match.you.hand[match.selected];
  if (kite && flyKite(match, 'you', match.selected, lane)) {
    if (match.banner) playComboSound(); else playFlySound();
    match.selected = -1;
  } else {
    match.banner = kite && kite.cost > match.you.wind
      ? kite.name + ' needs ' + kite.cost + ' wind — you have ' + match.you.wind + '.'
      : 'That lane is full (4 kites). Pick another sky.';
  }
  draw();
}

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'start') startDuel();
  else if (action === 'restart') restartDuel();
  else if (action === 'end') endTurn();
  else if (action === 'mute') { toggleMute(); draw(); }
  else if (action === 'card') pickCard(Number(el.dataset.index));
  else if (action === 'lane') flySelectedInto(Number(el.dataset.index));
  else if (action === 'captain') {
    match = newMatch(seededRandom(seed), el.dataset.index);
    chooseCaptainIntent(match);
    draw();
  }
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (match.phase === 'title' && (key === 'enter' || key === ' ')) { startDuel(); return; }
  if (key === 'r') { restartDuel(); return; }
  if (key === 'm') { toggleMute(); draw(); return; }
  if (match.phase !== 'play') return;
  if (key >= '1' && key <= '7') pickCard(Number(key) - 1);
  else if (key === 'q') flySelectedInto(0);
  else if (key === 'w') flySelectedInto(1);
  else if (key === 'e') flySelectedInto(2);
  else if (key === 'arrowleft') { match.laneFocus = Math.max(0, match.laneFocus - 1); draw(); }
  else if (key === 'arrowright') { match.laneFocus = Math.min(2, match.laneFocus + 1); draw(); }
  else if (key === 'enter') flySelectedInto(match.laneFocus);
  else if (key === ' ') { event.preventDefault(); endTurn(); }
});

// --- deterministic screenshot scenes: same rules, arranged mid-duel ---
function place(side, lane, ids) {
  for (const id of ids) match[side].lanes[lane].push(kiteById(id));
}
function setHand(side, ids) { match[side].hand = ids.map(kiteById); }

function shotCover() {
  match.phase = 'play';
  match.round = 5;
  match.you.life = 16; match.you.shield = 3;
  match.foe.life = 13; match.foe.shield = 0;
  match.you.wind = 4; match.you.deck = match.you.deck.slice(0, 14);
  match.foe.deck = match.foe.deck.slice(0, 13);
  place('foe', 0, ['squall-heron', 'drizzle-finch']);
  place('you', 0, ['trade-wind', 'harbour-gull', 'bamboo-sprite']);
  place('foe', 1, ['downpour-whale', 'canopy-tiger']);
  place('you', 1, ['dawn-sparrow', 'golden-rooster', 'noon-kite']);
  place('foe', 2, ['tempest-manta']);
  place('you', 2, ['grove-turtle', 'elder-panda']);
  setHand('you', ['crosswind-fox', 'solar-phoenix', 'jade-serpent', 'paper-sparrow', 'eclipse-owl']);
  setHand('foe', ['monsoon-dragon', 'mist-umbrella', 'flare-tiger', 'reed-archer']);
  match.intent = { handIndex: 0, lane: 2, kite: match.foe.hand[0] };
  match.selected = 0;
  match.laneFocus = 2;
  match.banner = 'Suit Trio +5 · Tailwind Sequence +4 — Trade Wind!';
  match.log = ['Crosswind Fox in hand can weaken Storm Sky by 2 before her dragon lands.'];
}

function shotOver(won) {
  shotCover();
  match.phase = 'over';
  match.winner = won ? 'you' : 'foe';
  match.round = 8;
  match.you.life = won ? 9 : 0;
  match.foe.life = won ? 0 : 7;
  match.intent = null;
  match.selected = -1;
  match.stats = { combos: 3, tornByYou: won ? 4 : 1, tornByFoe: won ? 1 : 4, damageDealt: won ? 21 : 12 };
  match.banner = '';
}

const shot = params.get('shot');
if (shot === 'cover') shotCover();
else if (shot === 'win') shotOver(true);
else if (shot === 'loss') shotOver(false);
draw();

// Exposed for automated play-testing; harmless in normal play.
window.__monsoon = { get match() { return match; }, startDuel, endTurn, restartDuel };
