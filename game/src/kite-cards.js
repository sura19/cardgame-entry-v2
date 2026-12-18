// kite-cards.js — the 48-kite pool: 4 suits x 12 kites, told apart by
// shape AND colour, every kite with a wind cost, a power and one effect.
// Effects: boost, shield, draw, weaken, surge, mend, gust, anchor.

export const SUITS = {
  wind:   { label: 'WIND',   colour: '#0b8f8c', deep: '#065f5e', shape: 'spiral' },
  rain:   { label: 'RAIN',   colour: '#2563eb', deep: '#173f8f', shape: 'drop' },
  sun:    { label: 'SUN',    colour: '#e07b00', deep: '#8a4b00', shape: 'sun' },
  bamboo: { label: 'BAMBOO', colour: '#2f9e2c', deep: '#1c641b', shape: 'leaf' },
};

export const EFFECT_TEXT = {
  boost: 'Neighbours +2', shield: 'Gain 3 shield', draw: 'Draw 1 card',
  weaken: 'Enemy lane -2', surge: '+3 while losing', mend: 'Restore 2 life',
  gust: 'Gain 1 wind', anchor: 'Cannot be torn', none: 'Steady in the sky',
};

// [id, name, suit, cost, power, effect] — 12 kites per suit, costs 1..6.
const ROWS = [
  ['paper-sparrow','Paper Sparrow','wind',1,2,'draw'],
  ['harbour-gull','Harbour Gull','wind',1,3,'none'],
  ['string-runner','String Runner','wind',2,3,'gust'],
  ['trade-wind','Trade Wind','wind',2,3,'boost'],
  ['crosswind-fox','Crosswind Fox','wind',3,4,'weaken'],
  ['kite-herald','Kite Herald','wind',3,4,'draw'],
  ['gale-dancer','Gale Dancer','wind',3,5,'surge'],
  ['sky-ledger','Sky Ledger','wind',4,5,'draw'],
  ['harbour-hawk','Harbour Hawk','wind',4,6,'none'],
  ['monsoon-dragon','Monsoon Dragon','wind',5,8,'boost'],
  ['cyclone-mare','Cyclone Mare','wind',5,7,'gust'],
  ['tempest-throne','Tempest Throne','wind',6,10,'boost'],
  ['drizzle-finch','Drizzle Finch','rain',1,2,'shield'],
  ['puddle-frog','Puddle Frog','rain',1,3,'none'],
  ['rain-lantern','Rain Lantern','rain',2,2,'draw'],
  ['squall-heron','Squall Heron','rain',2,4,'none'],
  ['mist-umbrella','Mist Umbrella','rain',3,4,'shield'],
  ['cloud-ferry','Cloud Ferry','rain',3,4,'draw'],
  ['downpour-whale','Downpour Whale','rain',4,6,'weaken'],
  ['flood-serpent','Flood Serpent','rain',4,6,'surge'],
  ['harbour-monsoon','Harbour Monsoon','rain',5,7,'weaken'],
  ['tempest-manta','Tempest Manta','rain',5,9,'none'],
  ['deep-current','Deep Current','rain',6,8,'anchor'],
  ['sky-ocean','Sky Ocean','rain',6,10,'shield'],
  ['dawn-sparrow','Dawn Sparrow','sun',1,2,'mend'],
  ['ember-moth','Ember Moth','sun',1,3,'none'],
  ['golden-rooster','Golden Rooster','sun',2,4,'surge'],
  ['sun-postman','Sun Postman','sun',2,3,'draw'],
  ['noon-kite','Noon Kite','sun',3,5,'none'],
  ['eclipse-owl','Eclipse Owl','sun',3,3,'weaken'],
  ['harvest-kite','Harvest Kite','sun',3,4,'mend'],
  ['solar-phoenix','Solar Phoenix','sun',4,7,'mend'],
  ['flare-tiger','Flare Tiger','sun',4,6,'surge'],
  ['dawn-banner','Dawn Banner','sun',5,7,'boost'],
  ['zenith-lion','Zenith Lion','sun',5,9,'none'],
  ['solstice-crown','Solstice Crown','sun',6,10,'mend'],
  ['bamboo-sprite','Bamboo Sprite','bamboo',1,3,'none'],
  ['leaf-postman','Leaf Postman','bamboo',1,2,'draw'],
  ['grove-turtle','Grove Turtle','bamboo',2,3,'shield'],
  ['reed-archer','Reed Archer','bamboo',2,4,'weaken'],
  ['elder-panda','Elder Panda','bamboo',3,4,'boost'],
  ['fern-keeper','Fern Keeper','bamboo',3,5,'anchor'],
  ['bamboo-bridge','Bamboo Bridge','bamboo',3,4,'gust'],
  ['canopy-tiger','Canopy Tiger','bamboo',4,7,'surge'],
  ['jade-watchman','Jade Watchman','bamboo',4,6,'shield'],
  ['jade-serpent','Jade Serpent','bamboo',5,8,'shield'],
  ['grove-elder','Grove Elder','bamboo',5,7,'boost'],
  ['bamboo-fortress','Bamboo Fortress','bamboo',6,9,'anchor'],
];

export const KITE_POOL_48 = ROWS.map(([id, name, suit, cost, power, effect]) =>
  ({ id, name, suit, cost, power, effect, text: EFFECT_TEXT[effect] }));

let placedCount = 0;
export function kiteById(id) {
  const kite = KITE_POOL_48.find((k) => k.id === id);
  if (!kite) throw new Error('unknown kite ' + id);
  return { ...kite, uid: id + '-placed-' + (++placedCount) };
}

export function shuffledDeckOf36(random) {
  const pool = KITE_POOL_48.map((k) => ({ ...k }));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 36).map((k, i) => ({ ...k, uid: k.id + '#' + i }));
}

export function poolCounts() {
  return {
    kites: KITE_POOL_48.length,
    suits: Object.keys(SUITS).length,
    effects: new Set(KITE_POOL_48.map((k) => k.effect)).size,
  };
}
