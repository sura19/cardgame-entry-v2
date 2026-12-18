// captain-ai.js — a readable opponent: her next kite and its lane are
// always face-up (the intent), chosen by simulating every card+lane and
// scoring the margin swing. Each captain weights that choice her own way,
// so you can counter the intent, weaken its lane, or concede it.
import { flyKite, laneScore, LANE_CAP } from './match-rules.js';

function captainTaste(match, kite) {
  if (match.captain.id === 'bram') return kite.cost >= 4 ? 3 : -1;
  if (match.captain.id === 'lila') {
    return (kite.effect === 'weaken' || kite.effect === 'boost') ? 3 : 0;
  }
  return kite.effect === 'shield' || kite.effect === 'mend' ? 1 : 0;
}

export function chooseCaptainIntent(match) {
  let best = null;
  match.foe.hand.forEach((kite, handIndex) => {
    if (kite.cost > match.foe.wind) return;
    for (let lane = 0; lane < 3; lane++) {
      if (match.foe.lanes[lane].length >= LANE_CAP) continue;
      const before = laneScore(match, 'foe', lane).total
                   - laneScore(match, 'you', lane).total;
      match.foe.lanes[lane].push(kite);
      const after = laneScore(match, 'foe', lane).total
                  - laneScore(match, 'you', lane).total;
      match.foe.lanes[lane].pop();
      // Flipping a lane she loses is worth extra; so is pressing a lead.
      const flipBonus = before < 0 && after > 0 ? 4 : 0;
      const score = (after - before) + flipBonus + captainTaste(match, kite)
                  + match.random() * 0.6;
      if (!best || score > best.score) best = { handIndex, lane, score, kite };
    }
  });
  match.intent = best;
  return best;
}

// After you end your turn she flies the telegraphed kite, then spends any
// leftover wind on one more kite from round 3 on — never a surprise lane
// for the first card, which is the one you were shown.
export function captainTakesTurn(match) {
  const intent = match.intent;
  if (intent && match.foe.hand[intent.handIndex] === intent.kite) {
    flyKite(match, 'foe', intent.handIndex, intent.lane);
  } else if (match.foe.hand.length) {
    chooseCaptainIntent(match);
    if (match.intent) flyKite(match, 'foe', match.intent.handIndex, match.intent.lane);
  }
  if (match.round >= 3) {
    chooseCaptainIntent(match);
    if (match.intent && match.intent.kite.cost <= match.foe.wind) {
      flyKite(match, 'foe', match.intent.handIndex, match.intent.lane);
    }
  }
  match.intent = null;
}
