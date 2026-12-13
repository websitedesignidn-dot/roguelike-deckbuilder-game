// Emberfall Reliquary — browser shell: input, animation loop, deterministic shot setups.
import {
  CARDS, createRun, enterNode, nodeById, playCard, endTurn, chooseReward,
  restHeal, restUpgrade, buyShopCard, buyShopRelic, buyShopHeal, leaveRoom,
  chooseEvent, cardInstance, grantRelic,
} from './engine.js';
import { draw, W, H } from './render.js';
import { sfx, setMuted, isMuted } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261212;
const shot = params.get('shot');

let state = createRun(seed);
const ui = { t: 0, selected: -1, target: 0, hoverCard: -1, hoverFoe: -1, paused: false, floats: [], restMode: null };
let boxes = [];

function foeXs() {
  const living = state.combat ? state.combat.foes.filter((f) => f.hp > 0).length : 0;
  return living === 1 ? [850] : living === 2 ? [720, 990] : [600, 820, 1040];
}
function float(text, x, y, color) { ui.floats.push({ text, x, y, color, age: 0 }); }
function announce() {
  const el = document.getElementById('status');
  if (el) el.textContent = `${state.screen}, HP ${state.hp}/${state.maxHp}, floor ${state.floor}, deck ${state.deck.length}`;
}
function handleEvents(events) {
  const xs = foeXs();
  const livingIdx = state.combat ? state.combat.foes.map((f, i) => [f, i]).filter(([f]) => f.hp > 0).map(([, i]) => i) : [];
  for (const e of events) {
    if (e.kind === 'hit' || e.kind === 'burn') {
      const k = Math.max(0, livingIdx.indexOf(state.combat?.foes.indexOf(e.foe)));
      float(`-${e.amount}`, xs[k] ?? 850, 330, e.kind === 'burn' ? '#ff9a3c' : '#ffd98a');
      sfx.hit();
    } else if (e.kind === 'foehit') { float(`-${e.amount}`, 205, 300, '#ff8a5e'); sfx.hurt(); }
    else if (e.kind === 'block') { float(`🛡 +${e.amount}`, 205, 330, '#a8d8ff'); sfx.block(); }
    else if (e.kind === 'heal') { float(`♥ +${e.amount}`, 205, 330, '#7fc97f'); sfx.heal(); }
    else if (e.kind === 'win') sfx.win();
    else if (e.kind === 'lose') sfx.lose();
    else if (e.kind === 'play') sfx.card();
  }
  announce();
}
function tryPlay(handIndex, targetIndex) {
  const inst = state.combat?.hand[handIndex];
  if (!inst) return;
  const def = CARDS[inst.id];
  if (def.target === 'enemy' && targetIndex === undefined) {
    if (def.cost > state.combat.energy) { float('Not enough energy!', 640, 470, '#ff8a5e'); return; }
    ui.selected = handIndex;
    const first = state.combat.foes.findIndex((f) => f.hp > 0);
    ui.target = first;
    sfx.click();
    return;
  }
  const res = playCard(state, handIndex, targetIndex ?? ui.target);
  ui.selected = -1;
  if (res.ok) handleEvents(res.events);
  else float('Cannot play that', 640, 470, '#ff8a5e');
}
function act(box) {
  if (!box) return;
  const { act: a, data } = box;
  if (a === 'start') { state.screen = 'map'; sfx.win(); }
  else if (a === 'restart') { state = createRun(seed + Math.floor(Math.random() * 1e6)); state.screen = 'map'; ui.restMode = null; sfx.click(); }
  else if (a === 'node') { if (enterNode(state, nodeById(state, data))) sfx.click(); }
  else if (a === 'card') tryPlay(data);
  else if (a === 'foe') {
    ui.target = data;
    if (ui.selected >= 0) tryPlay(ui.selected, data);
  } else if (a === 'endturn') { const r = endTurn(state); ui.selected = -1; sfx.turn(); handleEvents(r.events); }
  else if (a === 'reward') { chooseReward(state, data); sfx.gold(); }
  else if (a === 'restheal') { restHeal(state); sfx.heal(); }
  else if (a === 'restupgrade') { ui.restMode = 'upgrade'; sfx.click(); }
  else if (a === 'restback') { ui.restMode = null; }
  else if (a === 'upgrade') { if (restUpgrade(state, data)) { ui.restMode = null; sfx.gold(); } }
  else if (a === 'buycard') { if (buyShopCard(state, data)) sfx.gold(); }
  else if (a === 'buyrelic') { if (buyShopRelic(state)) sfx.win(); }
  else if (a === 'buyheal') { if (buyShopHeal(state)) sfx.heal(); }
  else if (a === 'leave') { leaveRoom(state); sfx.click(); }
  else if (a === 'event') { chooseEvent(state, data); sfx.click(); }
  announce();
}
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
function boxAt(x, y) {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}
canvas.addEventListener('pointermove', (ev) => {
  const p = toGame(ev); const b = boxAt(p.x, p.y);
  ui.hoverCard = b && (b.act === 'card' || b.act === 'reward') ? b.data : -1;
  ui.hoverFoe = b && b.act === 'foe' ? b.data : -1;
});
canvas.addEventListener('pointerdown', (ev) => {
  if (ui.paused) { ui.paused = false; return; }
  const p = toGame(ev);
  act(boxAt(p.x, p.y));
});
window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (k === 'm' || k === 'M') { setMuted(!isMuted()); float(isMuted() ? 'Muted' : 'Sound on', 640, 120, '#f2c14e'); return; }
  if (k === 'p' || k === 'P') { ui.paused = !ui.paused; return; }
  if (k === 'Escape') {
    if (ui.selected >= 0) ui.selected = -1;
    else ui.paused = !ui.paused;
    return;
  }
  if (ui.paused) return;
  if ((k === 'r' || k === 'R') && state.screen === 'end') { act({ act: 'restart' }); return; }
  if (state.screen === 'title' && (k === 'Enter' || k === ' ')) { act({ act: 'start' }); return; }
  if (state.screen === 'combat') {
    if (k >= '1' && k <= '9') { tryPlay(Number(k) - 1, ui.selected >= 0 ? undefined : undefined); return; }
    if (k === 'Enter') { act({ act: 'endturn' }); return; }
    if (k === 'Tab' || k === 'ArrowRight' || k === 'ArrowLeft') {
      ev.preventDefault();
      const living = state.combat.foes.map((f, i) => [f, i]).filter(([f]) => f.hp > 0).map(([, i]) => i);
      const dir = k === 'ArrowLeft' ? -1 : 1;
      const at = living.indexOf(ui.target);
      ui.target = living[(at + dir + living.length) % living.length];
      if (ui.selected >= 0) tryPlay(ui.selected, ui.target);
    }
  } else if (state.screen === 'reward' && k >= '1' && k <= '3') {
    act({ act: 'reward', data: Number(k) - 1 });
  }
});

// ---- Deterministic screenshot setups (?shot=cover|map|reward|end) ----
function setupShot(name) {
  state = createRun(seed);
  if (name === 'cover') {
    // Mid-fight vs two foes: hand, energy, intents, deck/discard, HP + block all on show.
    state.deck.push(cardInstance('flare'), cardInstance('forge'), cardInstance('veil'), cardInstance('needle'));
    grantRelic(state, 'gloves'); grantRelic(state, 'whet');
    state.gold = 87;
    enterNode(state, state.map[0][0]); // opening fight, then dressed as a floor-3 board
    state.floor = 3;
    const c = state.combat;
    // Force a readable, dramatic board.
    c.foes = c.foes.slice(0, 2);
    while (c.foes.length < 2) c.foes.push({ ...c.foes[0] });
    c.foes[0].hp = Math.round(c.foes[0].maxHp * 0.62); c.foes[0].burn = 3; c.foes[0].cracked = 1;
    c.foes[0].intent = { kind: 'attack', value: 11 };
    c.foes[1].hp = Math.round(c.foes[1].maxHp * 0.85);
    c.foes[1].intent = { kind: 'buff', value: 2 };
    c.hand = [cardInstance('flare'), cardInstance('jab', true), cardInstance('veil'), cardInstance('twin'), cardInstance('guard')];
    c.drawPile = state.deck.slice(0, 6); c.discard = state.deck.slice(6, 9);
    c.energy = 3; c.block = 8; c.might = 2; c.turn = 3;
    state.hp = 54;
  } else if (name === 'map') {
    state.screen = 'map';
    state.deck.push(cardInstance('maul'), cardInstance('veil'), cardInstance('kindling'));
    grantRelic(state, 'compass');
    state.gold = 112; state.hp = 61; state.floor = 3;
    state.map[0][1].done = true; state.map[1][2].done = true; state.map[2][0].done = true;
    state.at = state.map[2][0].id;
    // make sure the standing node actually links onward in view
    if (!state.map[2][0].next.length) state.map[2][0].next = [state.map[3][0].id, state.map[3][1].id];
  } else if (name === 'reward') {
    state.screen = 'reward';
    state.deck.push(cardInstance('twin'), cardInstance('veil'));
    grantRelic(state, 'gloves');
    state.gold = 96; state.hp = 58; state.floor = 2;
    state.reward = {
      choices: [cardInstance('storm'), cardInstance('forge'), cardInstance('shatter')],
      gold: 24, relic: null, elite: false,
    };
  } else if (name === 'end') {
    state.screen = 'end'; state.over = 'win';
    state.floor = 8; state.kills = 17; state.gold = 143; state.goldEarned = 486;
    state.hp = 31; state.cardsPlayed = 96;
    state.deck.push(...['maul', 'flare', 'forge', 'storm', 'veil', 'needle', 'mantle', 'banner'].map((id) => cardInstance(id)));
    grantRelic(state, 'gloves'); grantRelic(state, 'whet'); grantRelic(state, 'heart');
    state.hp = 31;
  }
  ui.t = 2.4; // frozen, flattering animation phase
}
if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!ui.paused && !shot) ui.t += dt;
  for (const f of ui.floats) f.age += dt;
  ui.floats = ui.floats.filter((f) => f.age < 1.1);
  boxes = draw(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();
// Exposed for automated playtests (read-only state snapshot + box list).
window.__game = () => ({ screen: state.screen, hp: state.hp, floor: state.floor, deck: state.deck.length, boxes: boxes.map((b) => ({ ...b })) });
