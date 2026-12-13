// Emberfall Reliquary — pure game engine (no DOM), shared by the browser UI and Node tests.
// A roguelike deckbuilder: climb a branching map of rooms, fight turn-based card battles
// against foes whose next move (intent) is shown, draft 1 of 3 cards after each victory,
// rest, shop, gamble at events, and face the Warden at the top. All randomness comes from
// one seeded stream, so ?seed=N replays the same run.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Card definitions. dmg/block/etc are base values; upgraded (+) adds the `up` bonus.
// target: 'enemy' needs a chosen foe, 'all' hits every foe, 'self' needs no target.
export const CARDS = {
  jab:      { name: 'Ember Jab',    cost: 1, type: 'ATTACK', target: 'enemy', dmg: 6,  up: 3, hue: 18,  text: 'Deal {d} damage.' },
  guard:    { name: 'Ash Guard',    cost: 1, type: 'SKILL',  target: 'self',  block: 5, up: 3, hue: 210, text: 'Gain {b} Block.' },
  maul:     { name: 'Cinder Maul',  cost: 2, type: 'ATTACK', target: 'enemy', dmg: 14, up: 5, hue: 8,   text: 'Deal {d} damage.' },
  twin:     { name: 'Twin Sparks',  cost: 1, type: 'ATTACK', target: 'enemy', dmg: 4, hits: 2, up: 2, hue: 36, text: 'Deal {d} damage twice.' },
  sweep:    { name: 'Ashen Sweep',  cost: 2, type: 'ATTACK', target: 'all',   dmg: 7,  up: 3, hue: 24,  text: 'Deal {d} damage to ALL foes.' },
  needle:   { name: 'Glass Needle', cost: 1, type: 'ATTACK', target: 'enemy', dmg: 5, cracked: 2, up: 3, hue: 190, text: 'Deal {d} damage. Apply {c} Cracked.' },
  kindling: { name: 'Kindling',     cost: 1, type: 'SKILL',  target: 'enemy', burn: 4, up: 3, hue: 28,  text: 'Apply {u} Burn.' },
  flare:    { name: 'Flare Burst',  cost: 2, type: 'ATTACK', target: 'enemy', dmg: 10, burn: 3, up: 4, hue: 14, text: 'Deal {d} damage. Apply {u} Burn.' },
  mantle:   { name: 'Stone Mantle', cost: 2, type: 'SKILL',  target: 'self',  block: 12, up: 4, hue: 220, text: 'Gain {b} Block.' },
  veil:     { name: 'Sidestep Veil',cost: 1, type: 'SKILL',  target: 'self',  block: 4, draw: 1, up: 3, hue: 200, text: 'Gain {b} Block. Draw 1 card.' },
  breath:   { name: 'Deep Breath',  cost: 0, type: 'SKILL',  target: 'self',  draw: 2, exhaust: true, up: 1, hue: 160, text: 'Draw {w} cards. Exhaust.' },
  surge:    { name: 'Ember Surge',  cost: 0, type: 'SKILL',  target: 'self',  energy: 2, exhaust: true, up: 1, hue: 44, text: 'Gain {e} Energy. Exhaust.' },
  forge:    { name: 'Forge Heart',  cost: 1, type: 'POWER',  target: 'self',  might: 2, up: 1, hue: 340, text: 'Gain {m} Might (attacks +{m}).' },
  ironroot: { name: 'Ironroot',     cost: 2, type: 'POWER',  target: 'self',  ward: 4, up: 2, hue: 120, text: 'Gain {b} Block at each turn start.' },
  broth:    { name: 'Warm Broth',   cost: 1, type: 'SKILL',  target: 'self',  heal: 6, exhaust: true, up: 4, hue: 90, text: 'Heal {h} HP. Exhaust.' },
  leech:    { name: 'Leech Sigil',  cost: 1, type: 'ATTACK', target: 'enemy', dmg: 6, heal: 3, up: 3, hue: 280, text: 'Deal {d} damage. Heal {h} HP.' },
  bell:     { name: 'Final Bell',   cost: 2, type: 'ATTACK', target: 'enemy', dmg: 18, exhaust: true, up: 6, hue: 260, text: 'Deal {d} damage. Exhaust.' },
  shatter:  { name: 'Shatterglass', cost: 1, type: 'ATTACK', target: 'enemy', dmg: 8, bonusCracked: 6, up: 3, hue: 175, text: 'Deal {d} damage. +{x} if foe is Cracked.' },
  banner:   { name: 'Banner Call',  cost: 1, type: 'SKILL',  target: 'self',  draw: 1, energy: 1, up: 1, hue: 50, text: 'Draw {w} card. Gain 1 Energy.' },
  ward:     { name: 'Ward Sigil',   cost: 1, type: 'SKILL',  target: 'self',  block: 8, up: 3, hue: 230, text: 'Gain {b} Block.' },
  storm:    { name: 'Cinder Storm', cost: 3, type: 'ATTACK', target: 'all',   dmg: 12, burnAll: 2, up: 4, hue: 4, text: 'Deal {d} damage and {u} Burn to ALL foes.' },
  patience: { name: 'Patient Guard',cost: 1, type: 'SKILL',  target: 'self',  block: 3, draw: 2, up: 2, hue: 205, text: 'Gain {b} Block. Draw 2 cards.' },
  riposte:  { name: 'Riposte',      cost: 1, type: 'ATTACK', target: 'enemy', dmg: 5, block: 5, up: 3, hue: 150, text: 'Deal {d} damage. Gain {b} Block.' },
  offering: { name: 'Blood Offering',cost: 0, type: 'SKILL', target: 'self',  selfDmg: 3, energy: 2, draw: 1, exhaust: true, up: 1, hue: 350, text: 'Lose 3 HP. Gain {e} Energy, draw 1. Exhaust.' },
};
export const REWARD_POOL = ['maul', 'twin', 'sweep', 'needle', 'kindling', 'flare', 'mantle', 'veil', 'breath', 'surge', 'forge', 'ironroot', 'broth', 'leech', 'bell', 'shatter', 'banner', 'ward', 'storm', 'patience', 'riposte', 'offering'];

export const RELICS = {
  heart:   { name: 'Ember Heart',   icon: '♥', text: '+10 Max HP, heal 10.' },
  gloves:  { name: 'Thick Gloves',  icon: '✋', text: 'Start each fight with 6 Block.' },
  coin:    { name: 'Lucky Coin',    icon: '◉', text: '+1 Energy on turn 1 of each fight.' },
  compass: { name: 'Brass Compass', icon: '✦', text: 'Gain 50% more gold.' },
  whet:    { name: 'Whetstone',     icon: '◆', text: 'Your attacks deal +1 damage.' },
  lantern: { name: 'Bright Lantern',icon: '☀', text: 'Draw 6 cards on turn 1.' },
};

// Enemy kinds: hp range, intent cycle (attack/block/buff/debuff with values), draw shape key.
export const FOES = {
  slime:   { name: 'Cinder Slime',   hp: [22, 28], shape: 'slime',  hue: 95,  moves: [['attack', 6], ['attack', 8], ['block', 6]] },
  bat:     { name: 'Ash Bat',        hp: [16, 20], shape: 'bat',    hue: 270, moves: [['attack', 5], ['attack', 5], ['buff', 2]] },
  shroom:  { name: 'Gloomcap',       hp: [26, 32], shape: 'shroom', hue: 320, moves: [['debuff', 2], ['attack', 7], ['block', 8]] },
  imp:     { name: 'Spark Imp',      hp: [18, 24], shape: 'imp',    hue: 20,  moves: [['attack', 7], ['attack', 4], ['attack', 9]] },
  skeleton:{ name: 'Relic Skeleton', hp: [30, 38], shape: 'skeleton', hue: 45, moves: [['attack', 9], ['block', 10], ['attack', 11]] },
  knight:  { name: 'Rust Knight',    hp: [40, 48], shape: 'knight', hue: 215, moves: [['block', 12], ['attack', 12], ['buff', 2], ['attack', 14]] },
  golem:   { name: 'Kiln Golem',     hp: [52, 62], shape: 'golem',  hue: 30,  moves: [['attack', 13], ['block', 14], ['attack', 16]] },
  warden:  { name: 'The Kiln Warden',hp: [120, 120], shape: 'warden', hue: 0, moves: [['attack', 14], ['debuff', 2], ['block', 16], ['attack', 18], ['buff', 3], ['attack', 10]] },
};

let uidCounter = 1;
export function cardInstance(id, up = false) { return { uid: uidCounter++, id, up }; }
export function cardDef(inst) { return CARDS[inst.id]; }
export function cardValue(inst, key) {
  const d = CARDS[inst.id];
  let v = d[key] || 0;
  if (inst.up && v) v += d.up || 0;
  if (inst.up && key === 'draw' && d.id === 'breath') v += 0;
  return v;
}
export function cardText(inst) {
  const d = CARDS[inst.id];
  return d.text
    .replaceAll('{d}', cardValue(inst, 'dmg')).replaceAll('{b}', cardValue(inst, 'block') || cardValue(inst, 'ward'))
    .replaceAll('{c}', cardValue(inst, 'cracked')).replaceAll('{u}', cardValue(inst, 'burn') || cardValue(inst, 'burnAll'))
    .replaceAll('{w}', cardValue(inst, 'draw')).replaceAll('{e}', cardValue(inst, 'energy'))
    .replaceAll('{m}', cardValue(inst, 'might')).replaceAll('{h}', cardValue(inst, 'heal'))
    .replaceAll('{x}', cardValue(inst, 'bonusCracked'));
}

function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

// ---- Map: 8 floors; floor 7 is the boss alone. Edges only go one floor up, and every
// node is guaranteed a path: each node links to the nearest node(s) above, then extra
// links are added, then any orphan above gets a link from below.
export function buildMap(rng) {
  const rows = [];
  const typePlan = [
    ['combat', 'combat', 'combat'],
    ['combat', 'event', 'combat', 'shop'],
    ['combat', 'elite', 'rest', 'combat'],
    ['event', 'combat', 'shop', 'combat'],
    ['elite', 'combat', 'event', 'rest'],
    ['combat', 'shop', 'elite', 'combat'],
    ['rest', 'rest', 'rest'],
    ['boss'],
  ];
  typePlan.forEach((types, r) => {
    const shuffled = r === 0 || r >= 6 ? types.slice() : shuffle(rng, types.slice());
    rows.push(shuffled.map((type, i) => ({
      id: `${r}-${i}`, row: r, col: i, type,
      x: (i + 1) / (shuffled.length + 1) + (rng() - 0.5) * 0.05,
      next: [], done: false,
    })));
  });
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      const above = rows[r + 1].slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(above[0].id);
      if (above[1] && rng() < 0.55) node.next.push(above[1].id);
    }
    for (const up of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(up.id))) {
        const below = rows[r].slice().sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        below.next.push(up.id);
      }
    }
    for (const node of rows[r]) node.next = [...new Set(node.next)];
  }
  return rows;
}

export function createRun(seed) {
  const rng = makeRng(seed);
  const deck = [
    ...Array.from({ length: 5 }, () => cardInstance('jab')),
    ...Array.from({ length: 4 }, () => cardInstance('guard')),
    cardInstance('twin'),
  ];
  return {
    seed, rng, screen: 'title',
    hp: 72, maxHp: 72, gold: 60,
    deck, relics: [],
    map: buildMap(rng), at: null, // node id the player stands on (null = before floor 0)
    floor: 0, kills: 0, fights: 0, cardsPlayed: 0, goldEarned: 0, turns: 0,
    combat: null, reward: null, shop: null, event: null, message: '',
    over: null, // 'win' | 'lose'
  };
}

export function nodeById(state, id) {
  for (const row of state.map) for (const n of row) if (n.id === id) return n;
  return null;
}
export function availableNodes(state) {
  if (!state.at) return state.map[0];
  const cur = nodeById(state, state.at);
  return cur.next.map((id) => nodeById(state, id));
}

function gainGold(state, amount) {
  const total = state.relics.includes('compass') ? Math.round(amount * 1.5) : amount;
  state.gold += total; state.goldEarned += total;
  return total;
}
export function grantRelic(state, id) {
  if (state.relics.includes(id)) { gainGold(state, 40); return 'gold'; }
  state.relics.push(id);
  if (id === 'heart') { state.maxHp += 10; state.hp = Math.min(state.maxHp, state.hp + 10); }
  return id;
}
function randomRelic(state) {
  const missing = Object.keys(RELICS).filter((r) => !state.relics.includes(r));
  return missing.length ? pick(state.rng, missing) : null;
}

// ---- Combat ----
function makeFoe(state, kind, hpScale = 1) {
  const def = FOES[kind];
  const hp = Math.round((def.hp[0] + state.rng() * (def.hp[1] - def.hp[0])) * hpScale);
  return {
    kind, name: def.name, shape: def.shape, hue: def.hue,
    hp, maxHp: hp, block: 0, might: 0, burn: 0, cracked: 0,
    moveIndex: Math.floor(state.rng() * def.moves.length), intent: null,
  };
}
function rollIntent(state, foe) {
  const def = FOES[foe.kind];
  const [kind, value] = def.moves[foe.moveIndex % def.moves.length];
  foe.moveIndex++;
  foe.intent = { kind, value: kind === 'attack' ? value + foe.might : value };
}
export function intentLabel(foe) {
  if (!foe.intent) return '';
  const { kind, value } = foe.intent;
  if (kind === 'attack') return `ATTACK ${value}`;
  if (kind === 'block') return `GUARD ${value}`;
  if (kind === 'buff') return `POWER +${value}`;
  return `HEX ${value}`;
}

function foeGroup(state, nodeType, floor) {
  const early = ['slime', 'bat', 'imp'];
  const mid = ['slime', 'shroom', 'imp', 'skeleton', 'bat'];
  const late = ['skeleton', 'knight', 'shroom', 'imp', 'golem'];
  if (nodeType === 'boss') return [makeFoe(state, 'warden')];
  if (nodeType === 'elite') return [makeFoe(state, floor < 4 ? 'knight' : 'golem', 1.15)];
  const pool = floor <= 1 ? early : floor <= 4 ? mid : late;
  const count = floor === 0 ? 2 : 1 + Math.floor(state.rng() * 3); // 1-3
  return Array.from({ length: count }, () => makeFoe(state, pick(state.rng, pool)));
}

export function startCombat(state, nodeType) {
  const foes = foeGroup(state, nodeType, state.floor);
  state.combat = {
    nodeType, foes, turn: 0,
    drawPile: shuffle(state.rng, state.deck.slice()),
    hand: [], discard: [], exhausted: [],
    energy: 0, maxEnergy: 3, block: 0, might: 0, ward: 0, frail: 0,
    log: [], selected: -1, target: 0,
  };
  state.fights++;
  if (state.relics.includes('gloves')) state.combat.block += 6;
  for (const foe of foes) rollIntent(state, foe);
  beginPlayerTurn(state, true);
  state.screen = 'combat';
}

function drawCards(state, n) {
  const c = state.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(state.rng, c.discard.splice(0));
    }
    c.hand.push(c.drawPile.pop());
  }
}
function beginPlayerTurn(state, first = false) {
  const c = state.combat;
  c.turn++; state.turns++;
  if (!first) c.block = 0;
  c.block += c.ward;
  c.energy = c.maxEnergy + (first && state.relics.includes('coin') ? 1 : 0);
  drawCards(state, first && state.relics.includes('lantern') ? 6 : 5);
}

function damageFoe(state, foe, amount) {
  let dmg = amount;
  if (foe.cracked > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked;
  foe.hp -= dmg - blocked;
  return dmg - blocked;
}
function damagePlayer(state, amount) {
  const c = state.combat;
  const blocked = Math.min(c.block, amount);
  c.block -= blocked;
  state.hp -= amount - blocked;
  return amount - blocked;
}

export function canPlay(state, handIndex) {
  const c = state.combat;
  if (!c || state.screen !== 'combat') return false;
  const inst = c.hand[handIndex];
  if (!inst) return false;
  return CARDS[inst.id].cost <= c.energy;
}

// Returns {ok, events:[...]} — events let the UI animate/sound what happened.
export function playCard(state, handIndex, targetIndex = 0) {
  const c = state.combat;
  const events = [];
  if (!canPlay(state, handIndex)) return { ok: false, events };
  const inst = c.hand[handIndex];
  const def = CARDS[inst.id];
  const living = c.foes.filter((f) => f.hp > 0);
  if (def.target === 'enemy') {
    const t = c.foes[targetIndex];
    if (!t || t.hp <= 0) return { ok: false, events };
  }
  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  state.cardsPlayed++;
  const whet = state.relics.includes('whet') && def.type === 'ATTACK' ? 1 : 0;
  const frailCut = c.frail > 0 && def.type === 'ATTACK' ? 0.75 : 1;
  const hit = (foe, base) => {
    const dealt = damageFoe(state, foe, Math.floor((base + c.might + whet) * frailCut));
    events.push({ kind: 'hit', foe, amount: dealt });
    if (foe.hp <= 0 && !foe.counted) { foe.counted = true; state.kills++; events.push({ kind: 'kill', foe }); }
  };
  if (def.dmg) {
    const hits = def.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (def.target === 'all') living.forEach((f) => { if (f.hp > 0) hit(f, cardValue(inst, 'dmg')); });
      else {
        let base = cardValue(inst, 'dmg');
        const t = c.foes[targetIndex];
        if (def.bonusCracked && t.cracked > 0) base += cardValue(inst, 'bonusCracked');
        hit(t, base);
      }
    }
  }
  const target = c.foes[targetIndex];
  if (def.burn && target) target.burn += cardValue(inst, 'burn');
  if (def.burnAll) living.forEach((f) => { f.burn += cardValue(inst, 'burnAll'); });
  if (def.cracked && target) target.cracked += cardValue(inst, 'cracked');
  if (def.block) { c.block += cardValue(inst, 'block'); events.push({ kind: 'block', amount: cardValue(inst, 'block') }); }
  if (def.ward) c.ward += cardValue(inst, 'ward');
  if (def.might) c.might += cardValue(inst, 'might');
  if (def.heal) { state.hp = Math.min(state.maxHp, state.hp + cardValue(inst, 'heal')); events.push({ kind: 'heal', amount: cardValue(inst, 'heal') }); }
  if (def.selfDmg) { state.hp -= def.selfDmg; events.push({ kind: 'selfhit', amount: def.selfDmg }); }
  if (def.energy) c.energy += cardValue(inst, 'energy');
  if (def.draw) drawCards(state, cardValue(inst, 'draw'));
  if (def.exhaust || def.type === 'POWER') c.exhausted.push(inst); else c.discard.push(inst);
  events.push({ kind: 'play', card: inst });
  if (state.hp <= 0) { finishRun(state, false); events.push({ kind: 'lose' }); }
  else if (c.foes.every((f) => f.hp <= 0)) { winCombat(state); events.push({ kind: 'win' }); }
  return { ok: true, events };
}

export function endTurn(state) {
  const c = state.combat;
  const events = [];
  if (!c || state.screen !== 'combat') return { ok: false, events };
  c.discard.push(...c.hand.splice(0));
  c.selected = -1;
  for (const foe of c.foes) {
    if (foe.hp <= 0) continue;
    if (foe.burn > 0) {
      foe.hp -= foe.burn;
      events.push({ kind: 'burn', foe, amount: foe.burn });
      foe.burn = Math.max(0, foe.burn - 1);
      if (foe.hp <= 0) {
        if (!foe.counted) { foe.counted = true; state.kills++; }
        events.push({ kind: 'kill', foe });
        continue;
      }
    }
    foe.block = 0;
    const { kind, value } = foe.intent;
    if (kind === 'attack') {
      const dealt = damagePlayer(state, value);
      events.push({ kind: 'foehit', foe, amount: dealt });
    } else if (kind === 'block') { foe.block += value; events.push({ kind: 'foeblock', foe, amount: value }); }
    else if (kind === 'buff') { foe.might += value; events.push({ kind: 'foebuff', foe, amount: value }); }
    else if (kind === 'debuff') { c.frail += value; events.push({ kind: 'foedebuff', foe, amount: value }); }
    if (foe.cracked > 0) foe.cracked--;
    rollIntent(state, foe);
    if (state.hp <= 0) { finishRun(state, false); events.push({ kind: 'lose' }); return { ok: true, events }; }
  }
  if (c.frail > 0) c.frail--;
  if (c.foes.every((f) => f.hp <= 0)) { winCombat(state); events.push({ kind: 'win' }); return { ok: true, events }; }
  beginPlayerTurn(state);
  return { ok: true, events };
}

function winCombat(state) {
  const nodeType = state.combat.nodeType;
  state.combat = null;
  if (nodeType === 'boss') { finishRun(state, true); return; }
  const gold = gainGold(state, nodeType === 'elite' ? 45 + Math.floor(state.rng() * 25) : 14 + Math.floor(state.rng() * 14));
  const choices = shuffle(state.rng, REWARD_POOL.slice()).slice(0, 3).map((id) => cardInstance(id));
  let relic = null;
  if (nodeType === 'elite') { relic = randomRelic(state); if (relic) grantRelic(state, relic); }
  state.reward = { choices, gold, relic, elite: nodeType === 'elite' };
  state.screen = 'reward';
}

export function chooseReward(state, index) {
  if (state.screen !== 'reward') return false;
  if (index >= 0 && state.reward.choices[index]) state.deck.push(state.reward.choices[index]);
  state.reward = null;
  state.screen = 'map';
  return true;
}

function finishRun(state, won) {
  state.over = won ? 'win' : 'lose';
  state.screen = 'end';
  state.combat = null;
}
export function score(state) {
  return state.floor * 120 + state.kills * 35 + state.deck.length * 12 +
    state.relics.length * 90 + state.gold + (state.over === 'win' ? 600 : 0) + Math.max(0, state.hp) * 2;
}

// ---- Rooms ----
const EVENTS = [
  { title: 'A Singing Well', body: 'Coins glint at the bottom. The song promises luck to the generous.', choices: [
    { label: 'Toss 20 gold', apply: (s) => { if (s.gold < 20) return 'Not enough gold.'; s.gold -= 20; const r = randomRelic(s); if (r) { grantRelic(s, r); return `The well hums. You gain ${RELICS[r].name}!`; } gainGold(s, 60); return 'The well returns 60 gold.'; } },
    { label: 'Drink deeply', apply: (s) => { s.hp = Math.min(s.maxHp, s.hp + 14); return 'Cool water. Heal 14 HP.'; } },
    { label: 'Walk away', apply: () => 'The song fades behind you.' } ] },
  { title: 'The Ember Shrine', body: 'A brazier of blue flame. It trades warmth for blood, fairly.', choices: [
    { label: 'Offer 8 HP', apply: (s) => { s.hp -= 8; const c = pick(s.rng, s.deck.filter((d) => !d.up)) || null; if (c) { c.up = true; return `${CARDS[c.id].name} is upgraded!`; } gainGold(s, 50); return 'The flame pays 50 gold.'; } },
    { label: 'Warm your hands', apply: (s) => { s.hp = Math.min(s.maxHp, s.hp + 8); return 'Heal 8 HP.'; } },
    { label: 'Leave it be', apply: () => 'Some fires are best unlit.' } ] },
  { title: 'A Fallen Keeper', body: 'A previous keeper rests here, pack still full, lantern still lit.', choices: [
    { label: 'Take the pack', apply: (s) => { const id = pick(s.rng, REWARD_POOL); s.deck.push(cardInstance(id, true)); return `You gain ${CARDS[id].name}+.`; } },
    { label: 'Take the gold', apply: (s) => `You gain ${gainGold(s, 55)} gold.` },
    { label: 'Say a prayer', apply: (s) => { s.maxHp += 4; s.hp += 4; return '+4 Max HP.'; } } ] },
];

export function enterNode(state, node) {
  if (!availableNodes(state).includes(node)) return false;
  node.done = true;
  state.at = node.id;
  state.floor = node.row + 1;
  state.message = '';
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') startCombat(state, node.type);
  else if (node.type === 'rest') state.screen = 'rest';
  else if (node.type === 'shop') {
    const cards = shuffle(state.rng, REWARD_POOL.slice()).slice(0, 3)
      .map((id) => ({ inst: cardInstance(id), price: 45 + Math.floor(state.rng() * 40), sold: false }));
    const relicId = randomRelic(state);
    state.shop = { cards, relic: relicId ? { id: relicId, price: 130, sold: false } : null, healPrice: 40, healed: false };
    state.screen = 'shop';
  } else if (node.type === 'event') {
    state.event = pick(state.rng, EVENTS);
    state.screen = 'event';
  }
  return true;
}

export function restHeal(state) {
  const amount = Math.round(state.maxHp * 0.3);
  state.hp = Math.min(state.maxHp, state.hp + amount);
  state.screen = 'map';
  return amount;
}
export function restUpgrade(state, deckIndex) {
  const inst = state.deck[deckIndex];
  if (!inst || inst.up) return false;
  inst.up = true;
  state.screen = 'map';
  return true;
}
export function buyShopCard(state, i) {
  const item = state.shop?.cards[i];
  if (!item || item.sold || state.gold < item.price) return false;
  state.gold -= item.price; item.sold = true;
  state.deck.push(item.inst);
  return true;
}
export function buyShopRelic(state) {
  const item = state.shop?.relic;
  if (!item || item.sold || state.gold < item.price) return false;
  state.gold -= item.price; item.sold = true;
  grantRelic(state, item.id);
  return true;
}
export function buyShopHeal(state) {
  if (!state.shop || state.shop.healed || state.gold < state.shop.healPrice) return false;
  state.gold -= state.shop.healPrice; state.shop.healed = true;
  state.hp = Math.min(state.maxHp, state.hp + 25);
  return true;
}
export function leaveRoom(state) {
  if (['shop', 'event'].includes(state.screen)) { state.screen = 'map'; return true; }
  return false;
}
export function chooseEvent(state, i) {
  if (state.screen !== 'event' || !state.event.choices[i]) return null;
  const result = state.event.choices[i].apply(state);
  state.message = result;
  if (state.hp <= 0) { finishRun(state, false); return result; }
  state.screen = 'map';
  return result;
}
