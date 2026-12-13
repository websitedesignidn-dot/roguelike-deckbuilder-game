// Canvas rendering for Emberfall Reliquary: every screen is drawn, nothing is an image.
// draw() returns the click boxes for the frame so input handling stays in main.js.
import { CARDS, RELICS, cardText, intentLabel, availableNodes, score } from './engine.js';

export const W = 1280, H = 720;
const INK = '#f3e9d2', DIM = '#c9b995', GOLD = '#f2c14e', RED = '#e4572e', GREEN = '#7fc97f';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, color = INK, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lineH) {
  ctx.font = `600 ${size}px Georgia, serif`; ctx.fillStyle = color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = s.split(' '); const lines = []; let line = '';
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  return lines.length;
}

function background(ctx, t, warm = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, warm ? '#2a1408' : '#191024');
  g.addColorStop(0.55, warm ? '#3d1d0c' : '#241733');
  g.addColorStop(1, '#120b18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // arched windows with ember glow
  for (let i = 0; i < 5; i++) {
    const x = 110 + i * 265;
    const glow = 0.5 + 0.12 * Math.sin(t * 1.7 + i * 2.1);
    ctx.fillStyle = `rgba(242,140,40,${0.10 + glow * 0.08})`;
    ctx.beginPath();
    ctx.moveTo(x - 52, 470); ctx.lineTo(x - 52, 190);
    ctx.quadraticCurveTo(x, 105, x + 52, 190); ctx.lineTo(x + 52, 470);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, 130); ctx.lineTo(x, 470); ctx.moveTo(x - 52, 300); ctx.lineTo(x + 52, 300); ctx.stroke();
  }
  // stone floor
  ctx.fillStyle = '#1d1426'; ctx.fillRect(0, 470, W, H - 470);
  ctx.strokeStyle = 'rgba(255,220,170,0.07)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160 - 60, H); ctx.lineTo(i * 160 + 40, 470); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 470); ctx.lineTo(W, 470); ctx.stroke();
  // drifting embers
  ctx.fillStyle = 'rgba(255,170,60,0.75)';
  for (let i = 0; i < 26; i++) {
    const ex = (i * 173 + t * (14 + (i % 5) * 6)) % W;
    const ey = 660 - ((i * 97 + t * (22 + (i % 4) * 9)) % 600);
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2 + i));
    ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function topBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,16,0.82)'; ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = 'rgba(242,193,78,0.5)'; ctx.fillRect(0, 54, W, 2);
  text(ctx, 'EMBERFALL RELIQUARY', 18, 28, 21, GOLD, 'left');
  // HP heart + bar
  text(ctx, '♥', 330, 28, 26, '#ff6b5e');
  ctx.fillStyle = '#3a1620'; rr(ctx, 352, 16, 190, 24, 12); ctx.fill();
  ctx.fillStyle = '#d63c2f'; rr(ctx, 352, 16, 190 * Math.max(0, state.hp) / state.maxHp, 24, 12); ctx.fill();
  text(ctx, `${Math.max(0, state.hp)} / ${state.maxHp}`, 447, 29, 19, '#fff');
  text(ctx, `◉ ${state.gold} gold`, 620, 28, 21, GOLD);
  text(ctx, `Floor ${state.floor} / 8`, 760, 28, 21, INK);
  text(ctx, `Deck ${state.deck.length}`, 880, 28, 21, INK);
  state.relics.forEach((r, i) => {
    const x = 985 + i * 46;
    ctx.fillStyle = '#33224a'; ctx.beginPath(); ctx.arc(x, 27, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, RELICS[r].icon, x, 28, 20, GOLD);
  });
  if (state.message) text(ctx, state.message, W / 2, 82, 22, GREEN);
}

export function drawCard(ctx, x, y, w, h, inst, opts = {}) {
  const def = CARDS[inst.id];
  const hue = def.hue;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.55;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = opts.lift ? 22 : 10; ctx.shadowOffsetY = opts.lift ? 10 : 4;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, `hsl(${hue},45%,26%)`); g.addColorStop(0.35, '#2b1d3a'); g.addColorStop(1, '#1c1229');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? GOLD : `hsl(${hue},70%,62%)`;
  ctx.lineWidth = opts.selected ? 5 : 3; rr(ctx, x, y, w, h, 14); ctx.stroke();
  // art panel: radial burst + simple emblem per type
  const ax = x + 10, ay = y + h * 0.20, aw = w - 20, ah = h * 0.34;
  const ag = ctx.createRadialGradient(x + w / 2, ay + ah / 2, 6, x + w / 2, ay + ah / 2, aw * 0.7);
  ag.addColorStop(0, `hsl(${hue},85%,62%)`); ag.addColorStop(1, `hsl(${hue},60%,20%)`);
  ctx.fillStyle = ag; rr(ctx, ax, ay, aw, ah, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 2; rr(ctx, ax, ay, aw, ah, 10); ctx.stroke();
  drawEmblem(ctx, def.type, x + w / 2, ay + ah / 2, Math.min(aw, ah) * 0.34, hue);
  // name + type
  text(ctx, def.name + (inst.up ? '+' : ''), x + w / 2, y + h * 0.105, Math.max(15, w * 0.115), '#fff3da');
  ctx.fillStyle = `hsl(${hue},65%,38%)`;
  const tw = w * 0.52; rr(ctx, x + (w - tw) / 2, y + h * 0.565, tw, h * 0.105, 8); ctx.fill();
  text(ctx, def.type, x + w / 2, y + h * 0.62, Math.max(13, w * 0.09), '#fff');
  wrap(ctx, cardText(inst), x + w / 2, y + h * 0.735, w - 22, Math.max(14, w * 0.105), INK, h * 0.105);
  if (opts.key) text(ctx, String(opts.key), x + w - 16, y + h - 15, 15, DIM);
  // cost orb
  const cx = x + 4, cy = y + 4, cr = w * 0.145;
  const cg = ctx.createRadialGradient(cx - 4, cy - 5, 3, cx, cy, cr);
  cg.addColorStop(0, '#ffe9a8'); cg.addColorStop(1, '#d98a1f');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4a08'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, String(def.cost), cx, cy + 1, cr * 1.25, '#3a2204');
  ctx.restore();
}
function drawEmblem(ctx, type, x, y, s, hue) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255,246,224,0.95)'; ctx.strokeStyle = 'rgba(255,246,224,0.95)';
  if (type === 'ATTACK') { // crossed blades
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.rotate(dir * 0.7);
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.16, -s * 0.2); ctx.lineTo(s * 0.07, s * 0.55);
      ctx.lineTo(-s * 0.07, s * 0.55); ctx.lineTo(-s * 0.16, -s * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillRect(-s * 0.34, s * 0.55, s * 0.68, s * 0.13);
      ctx.fillRect(-s * 0.07, s * 0.68, s * 0.14, s * 0.3);
      ctx.restore();
    }
  } else if (type === 'SKILL') { // shield
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.85, -s * 0.75, s * 0.8, -s * 0.1);
    ctx.quadraticCurveTo(s * 0.75, s * 0.6, 0, s);
    ctx.quadraticCurveTo(-s * 0.75, s * 0.6, -s * 0.8, -s * 0.1);
    ctx.quadraticCurveTo(-s * 0.85, -s * 0.75, 0, -s);
    ctx.fill();
    ctx.fillStyle = `hsl(${hue},70%,32%)`;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.62); ctx.quadraticCurveTo(s * 0.5, -s * 0.45, s * 0.47, -s * 0.05);
    ctx.quadraticCurveTo(s * 0.44, s * 0.38, 0, s * 0.64);
    ctx.quadraticCurveTo(-s * 0.44, s * 0.38, -s * 0.47, -s * 0.05);
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.45, 0, -s * 0.62);
    ctx.fill();
  } else { // power: flame
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.75, -s * 0.15, s * 0.55, s * 0.45);
    ctx.quadraticCurveTo(s * 0.35, s * 0.95, 0, s * 0.95);
    ctx.quadraticCurveTo(-s * 0.35, s * 0.95, -s * 0.55, s * 0.45);
    ctx.quadraticCurveTo(-s * 0.75, -s * 0.15, 0, -s);
    ctx.fill();
    ctx.fillStyle = `hsl(${hue},80%,45%)`;
    ctx.beginPath(); ctx.ellipse(0, s * 0.45, s * 0.24, s * 0.38, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, x, ground, t, block) {
  ctx.save(); ctx.translate(x, ground + Math.sin(t * 2.2) * 3);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 6, 62, 13, 0, 0, 7); ctx.fill();
  // cloak
  const g = ctx.createLinearGradient(0, -190, 0, 0);
  g.addColorStop(0, '#4a2c6d'); g.addColorStop(1, '#241238');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -196); ctx.quadraticCurveTo(52, -170, 46, -90);
  ctx.quadraticCurveTo(58, -30, 66, 0); ctx.lineTo(-66, 0);
  ctx.quadraticCurveTo(-58, -30, -46, -90); ctx.quadraticCurveTo(-52, -170, 0, -196);
  ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  // hood + face shadow + eyes
  ctx.fillStyle = '#180d28'; ctx.beginPath(); ctx.arc(0, -158, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(-11, -158, 4, 0, 7); ctx.arc(11, -158, 4, 0, 7); ctx.fill();
  // scarf
  ctx.fillStyle = RED; rr(ctx, -30, -128, 60, 16, 8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(24, -116); ctx.lineTo(58, -70); ctx.lineTo(36, -64); ctx.lineTo(14, -108); ctx.fill();
  // lantern arm
  ctx.strokeStyle = '#2c1a44'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(38, -105); ctx.lineTo(82, -78); ctx.stroke();
  const flick = 0.75 + 0.25 * Math.sin(t * 9);
  const lg = ctx.createRadialGradient(92, -62, 4, 92, -62, 66);
  lg.addColorStop(0, `rgba(255,200,90,${0.55 * flick})`); lg.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(92, -62, 66, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2a12'; rr(ctx, 80, -86, 24, 34, 5); ctx.fill();
  ctx.fillStyle = '#ffca6a'; rr(ctx, 85, -80, 14, 22, 4); ctx.fill();
  if (block > 0) {
    ctx.strokeStyle = 'rgba(120,190,255,0.85)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -100, 92, -2.4, 0.9); ctx.stroke();
  }
  ctx.restore();
}

function drawFoe(ctx, foe, x, ground, t, scale = 1) {
  const s = scale * (foe.shape === 'warden' ? 1.35 : 1);
  ctx.save(); ctx.translate(x, ground); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 6, 58, 12, 0, 0, 7); ctx.fill();
  const bob = Math.sin(t * 2.6 + x) * 4;
  ctx.translate(0, bob);
  const body = `hsl(${foe.hue},55%,42%)`, dark = `hsl(${foe.hue},60%,26%)`, light = `hsl(${foe.hue},75%,62%)`;
  ctx.fillStyle = body; ctx.strokeStyle = dark; ctx.lineWidth = 4;
  const eye = (ex, ey, r = 5) => { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill(); ctx.fillStyle = '#1a0d08'; ctx.beginPath(); ctx.arc(ex, ey, r * 0.45, 0, 7); ctx.fill(); };
  if (foe.shape === 'slime') {
    ctx.beginPath(); ctx.moveTo(-58, 0); ctx.quadraticCurveTo(-60, -78, 0, -92);
    ctx.quadraticCurveTo(60, -78, 58, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = light; ctx.beginPath(); ctx.ellipse(-20, -62, 16, 9, -0.5, 0, 7); ctx.fill();
    eye(-18, -48, 7); eye(18, -48, 7);
    ctx.strokeStyle = dark; ctx.beginPath(); ctx.arc(0, -26, 13, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, -104, 9 + Math.sin(t * 8) * 2, 0, 7); ctx.fill();
  } else if (foe.shape === 'bat') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(dir * 18, -95);
      ctx.quadraticCurveTo(dir * 88, -140, dir * 96, -84);
      ctx.quadraticCurveTo(dir * 66, -96, dir * 58, -62);
      ctx.quadraticCurveTo(dir * 38, -78, dir * 20, -58); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, -82, 34, 42, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, -112); ctx.lineTo(-14, -142); ctx.lineTo(-4, -114); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, -112); ctx.lineTo(14, -142); ctx.lineTo(4, -114); ctx.fill();
    eye(-12, -92, 6); eye(12, -92, 6);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-10, -68); ctx.lineTo(-4, -54); ctx.lineTo(2, -68); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -68); ctx.lineTo(4, -54); ctx.lineTo(-2, -68); ctx.fill();
  } else if (foe.shape === 'shroom') {
    ctx.fillStyle = '#e8dcc0'; rr(ctx, -24, -78, 48, 78, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-66, -72); ctx.quadraticCurveTo(-60, -140, 0, -146);
    ctx.quadraticCurveTo(60, -140, 66, -72); ctx.quadraticCurveTo(0, -56, -66, -72); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,220,0.85)';
    for (const [sx, sy, sr] of [[-34, -108, 11], [16, -126, 13], [40, -92, 8], [-8, -92, 7]]) {
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill();
    }
    eye(-12, -52, 6); eye(12, -52, 6);
  } else if (foe.shape === 'imp') {
    ctx.beginPath(); ctx.ellipse(0, -62, 38, 58, 0, 0, 7); ctx.fill(); ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(dir * 20, -112); ctx.quadraticCurveTo(dir * 52, -150, dir * 58, -112);
      ctx.quadraticCurveTo(dir * 36, -104, dir * 24, -96); ctx.fill();
      ctx.strokeStyle = body; ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(dir * 32, -72); ctx.lineTo(dir * 62, -38); ctx.stroke();
    }
    eye(-14, -92, 7); eye(14, -92, 7);
    ctx.strokeStyle = '#2a0d04'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -66, 16, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, -128, 10 + Math.sin(t * 10) * 2.5, 0, 7); ctx.fill();
  } else if (foe.shape === 'skeleton') {
    ctx.fillStyle = '#e9e0c8';
    rr(ctx, -30, -88, 60, 62, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -122, 36, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#241a10';
    ctx.beginPath(); ctx.arc(-14, -126, 9, 0, 7); ctx.arc(14, -126, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffca6a'; ctx.beginPath(); ctx.arc(-14, -126, 3.5, 0, 7); ctx.arc(14, -126, 3.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-26, -72 + i * 16); ctx.lineTo(26, -72 + i * 16); ctx.stroke(); }
    ctx.strokeStyle = '#e9e0c8'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(30, -78); ctx.lineTo(66, -112); ctx.stroke();
    ctx.strokeStyle = '#cfd6dd'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(66, -112); ctx.lineTo(88, -156); ctx.stroke();
  } else if (foe.shape === 'knight' || foe.shape === 'warden') {
    const armor = foe.shape === 'warden' ? '#4a2028' : '#5a6a7d';
    const trim = foe.shape === 'warden' ? '#ff7a3c' : '#c8a24a';
    ctx.fillStyle = armor;
    ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-40, -104); ctx.quadraticCurveTo(0, -126, 40, -104);
    ctx.lineTo(46, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = trim; rr(ctx, -40, -66, 80, 10, 5); ctx.fill();
    // helm
    ctx.fillStyle = armor; ctx.beginPath(); ctx.arc(0, -140, 36, Math.PI, 0); ctx.lineTo(36, -104); ctx.lineTo(-36, -104); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14090c'; rr(ctx, -26, -138, 52, 12, 6); ctx.fill();
    ctx.fillStyle = foe.shape === 'warden' ? '#ff5a2e' : '#ffd98a';
    ctx.beginPath(); ctx.arc(-12, -132, 4.5, 0, 7); ctx.arc(12, -132, 4.5, 0, 7); ctx.fill();
    // plume / horns
    ctx.fillStyle = trim;
    if (foe.shape === 'warden') {
      for (const dir of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(dir * 30, -162);
        ctx.quadraticCurveTo(dir * 78, -196, dir * 84, -140);
        ctx.quadraticCurveTo(dir * 52, -146, dir * 34, -132); ctx.fill();
      }
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, -46, 17 + Math.sin(t * 7) * 3, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.arc(0, -46, 9, 0, 7); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(0, -176); ctx.quadraticCurveTo(38, -168, 30, -128);
      ctx.quadraticCurveTo(12, -150, 0, -146); ctx.fill();
    }
    // shield + sword
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-78, -116); ctx.lineTo(-38, -116); ctx.lineTo(-40, -52);
    ctx.quadraticCurveTo(-58, -30, -76, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(-58, -84, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(52, -84); ctx.lineTo(92, -142); ctx.stroke();
  } else { // golem
    ctx.fillStyle = body;
    rr(ctx, -56, -128, 112, 128, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark; rr(ctx, -86, -112, 34, 92, 15); ctx.fill(); rr(ctx, 52, -112, 34, 92, 15); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(-20, -96, 7, 0, 7); ctx.arc(20, -96, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff8a3c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-30, -58); ctx.lineTo(-8, -38); ctx.lineTo(14, -56); ctx.lineTo(34, -34); ctx.stroke();
    ctx.fillStyle = light; ctx.beginPath(); ctx.arc(0, -140, 15, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function foeHud(ctx, foe, x, y) {
  // intent pill
  const label = intentLabel(foe);
  const colors = { attack: '#c73e1d', block: '#2e6da4', buff: '#7d3c98', debuff: '#1e8449' };
  const icons = { attack: '⚔', block: '🛡', buff: '▲', debuff: '✚' };
  ctx.font = '800 21px Georgia, serif';
  const w = ctx.measureText(label).width + 58;
  ctx.fillStyle = colors[foe.intent.kind];
  rr(ctx, x - w / 2, y - 212, w, 38, 19); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.8)'; ctx.lineWidth = 2.5; rr(ctx, x - w / 2, y - 212, w, 38, 19); ctx.stroke();
  text(ctx, `${icons[foe.intent.kind]} ${label}`, x, y - 192, 21, '#fff');
  text(ctx, foe.name, x, y - 232, 21, INK);
  // HP bar
  const bw = 150;
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; rr(ctx, x - bw / 2, y + 14, bw, 24, 12); ctx.fill();
  ctx.fillStyle = '#d63c2f';
  if (foe.hp > 0) { rr(ctx, x - bw / 2 + 2, y + 16, (bw - 4) * foe.hp / foe.maxHp, 20, 10); ctx.fill(); }
  text(ctx, `${Math.max(0, foe.hp)} / ${foe.maxHp}`, x, y + 27, 17, '#fff');
  const tags = [];
  if (foe.block > 0) tags.push(`🛡${foe.block}`);
  if (foe.burn > 0) tags.push(`🔥Burn ${foe.burn}`);
  if (foe.cracked > 0) tags.push(`Cracked ${foe.cracked}`);
  if (foe.might > 0) tags.push(`Might +${foe.might}`);
  if (tags.length) text(ctx, tags.join('   '), x, y + 54, 18, '#ffd98a');
}

function button(ctx, boxes, x, y, w, h, label, act, data, opts = {}) {
  ctx.fillStyle = opts.color || '#7a3b12';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = opts.edge || GOLD; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 24, opts.textColor || '#fff3da');
  boxes.push({ x, y, w, h, act, data });
}

function drawCombat(ctx, state, ui, boxes) {
  const c = state.combat;
  background(ctx, ui.t, c.nodeType === 'boss' ? 1 : 0);
  topBar(ctx, state);
  if (c.nodeType === 'elite') text(ctx, '★ ELITE FOE ★', W / 2, 88, 26, GOLD);
  if (c.nodeType === 'boss') text(ctx, '☠ THE KILN WARDEN ☠', W / 2, 88, 28, '#ff8a5e');
  // player
  drawPlayer(ctx, 205, 438, ui.t, c.block);
  text(ctx, 'THE KEEPER', 205, 218, 20, INK);
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; rr(ctx, 130, 448, 150, 24, 12); ctx.fill();
  ctx.fillStyle = '#d63c2f'; rr(ctx, 132, 450, 146 * Math.max(0, state.hp) / state.maxHp, 20, 10); ctx.fill();
  text(ctx, `♥ ${Math.max(0, state.hp)} / ${state.maxHp}`, 205, 461, 17, '#fff');
  const pTags = [];
  if (c.block > 0) pTags.push(`🛡 Block ${c.block}`);
  if (c.might > 0) pTags.push(`Might +${c.might}`);
  if (c.ward > 0) pTags.push(`Ward ${c.ward}`);
  if (c.frail > 0) pTags.push(`Hexed ${c.frail}`);
  if (pTags.length) text(ctx, pTags.join('   '), 205, 194, 19, '#a8d8ff');
  // foes
  const living = c.foes.map((f, i) => [f, i]).filter(([f]) => f.hp > 0);
  const xs = living.length === 1 ? [850] : living.length === 2 ? [720, 990] : [600, 820, 1040];
  living.forEach(([foe, i], k) => {
    const x = xs[k];
    const targeted = ui.selected >= 0 && ui.target === i;
    if (targeted || ui.hoverFoe === i) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(x, 438, 92, 20, 0, 0, 7); ctx.stroke();
      text(ctx, '▼', x, 168, 30, GOLD);
    }
    drawFoe(ctx, foe, x, 438, ui.t + k * 1.3, 1.12);
    foeHud(ctx, foe, x, 438);
    boxes.push({ x: x - 95, y: 185, w: 190, h: 290, act: 'foe', data: i });
  });
  // hand
  const n = c.hand.length;
  const cw = 148, ch = 196, gap = Math.min(156, (760) / Math.max(1, n));
  const startX = 640 - (gap * (n - 1) + cw) / 2;
  c.hand.forEach((inst, i) => {
    const x = startX + i * gap;
    const lift = ui.selected === i ? -34 : ui.hoverCard === i ? -16 : 0;
    const afford = CARDS[inst.id].cost <= c.energy;
    drawCard(ctx, x, 512 + lift, cw, ch, inst, { selected: ui.selected === i, lift: lift !== 0, dim: !afford, key: i + 1 });
    boxes.push({ x, y: 512 + lift, w: cw, h: ch, act: 'card', data: i });
  });
  if (ui.selected >= 0) text(ctx, 'Choose a target — click a foe (Esc to cancel)', W / 2, 492, 22, GOLD);
  // energy orb
  const ex = 168, ey = 612;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 52);
  eg.addColorStop(0, '#ffe9a8'); eg.addColorStop(0.6, '#f2991f'); eg.addColorStop(1, '#a3540a');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, 50, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4a08'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, ex, ey - 6, 34, '#3a2204');
  text(ctx, 'ENERGY', ex, ey + 24, 15, '#5a3806');
  // deck + discard piles
  const pile = (x, label, count, hue) => {
    ctx.fillStyle = `hsl(${hue},45%,24%)`; rr(ctx, x, 548, 78, 104, 10); ctx.fill();
    ctx.strokeStyle = `hsl(${hue},70%,60%)`; ctx.lineWidth = 3; rr(ctx, x, 548, 78, 104, 10); ctx.stroke();
    text(ctx, String(count), x + 39, 588, 36, '#fff');
    text(ctx, label, x + 39, 626, 16, INK);
  };
  pile(28, 'DECK', c.drawPile.length, 265);
  pile(1174, 'DISCARD', c.discard.length, 20);
  text(ctx, `Turn ${c.turn}`, 67, 528, 18, DIM);
  button(ctx, boxes, 1086, 356, 168, 66, 'END TURN ▸', 'endturn', null, { size: 25, color: '#8c2b12' });
  text(ctx, 'Keys 1-5 play · Enter ends turn · M mute', 67, 690, 15, DIM, 'left');
}

const NODE_STYLE = {
  combat: { icon: '⚔', label: 'Fight', color: '#8c4a2f' },
  elite: { icon: '★', label: 'Elite', color: '#b8860b' },
  event: { icon: '?', label: 'Event', color: '#2e7d6b' },
  rest: { icon: '☾', label: 'Rest', color: '#3a5a8c' },
  shop: { icon: '◉', label: 'Shop', color: '#7d3c98' },
  boss: { icon: '☠', label: 'WARDEN', color: '#a41e22' },
};
export function nodePos(node) {
  return { x: 110 + node.x * 1060, y: 618 - node.row * 62 - (node.row === 7 ? 6 : 0) };
}
function drawMap(ctx, state, ui, boxes) {
  background(ctx, ui.t);
  topBar(ctx, state);
  // The event-result message (topBar, y 82) replaces the title for that visit.
  if (!state.message) text(ctx, 'THE CLIMB — choose your next room', W / 2, 82, 25, GOLD);
  const avail = availableNodes(state);
  // paths
  for (const row of state.map) for (const node of row) {
    const a = nodePos(node);
    for (const nid of node.next) {
      const target = state.map.flat().find((n) => n.id === nid);
      const b = nodePos(target);
      const hot = state.at === node.id || (!state.at && node.row === 0);
      ctx.strokeStyle = node.done && target.done ? 'rgba(242,193,78,0.85)' : hot ? 'rgba(255,220,150,0.75)' : 'rgba(200,180,150,0.30)';
      ctx.lineWidth = hot ? 4 : 2.5;
      ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const row of state.map) for (const node of row) {
    const p = nodePos(node);
    const st = NODE_STYLE[node.type];
    const isAvail = avail.includes(node);
    const r = node.type === 'boss' ? 36 : 26;
    if (isAvail) {
      ctx.strokeStyle = `rgba(242,193,78,${0.6 + 0.4 * Math.sin(ui.t * 4)})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 9 + Math.sin(ui.t * 4) * 2, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = node.done ? '#3a2c4a' : st.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = state.at === node.id ? '#fff' : 'rgba(255,240,210,0.75)';
    ctx.lineWidth = state.at === node.id ? 5 : 3; ctx.stroke();
    text(ctx, node.done ? '✓' : st.icon, p.x, p.y + 1, node.type === 'boss' ? 34 : 24, '#fff');
    // Only the rooms you can pick (and the boss) carry a text label, in a pill clear of
    // every neighbouring node; the legend below names the rest by icon. Labelling all
    // 27 nodes put each label inside the node below it (62px floors, 52px nodes).
    if (isAvail || node.type === 'boss') {
      ctx.font = '700 16px Georgia, serif';
      const lw = ctx.measureText(st.label).width + 20;
      const lx = node.type === 'boss' ? p.x - lw / 2 : p.x + r + 8;
      const ly = node.type === 'boss' ? p.y - r - 32 : p.y - 12;
      ctx.fillStyle = 'rgba(12,7,20,0.88)'; rr(ctx, lx, ly, lw, 24, 12); ctx.fill();
      ctx.strokeStyle = node.type === 'boss' ? '#ff8a5e' : 'rgba(242,193,78,0.8)'; ctx.lineWidth = 1.5; rr(ctx, lx, ly, lw, 24, 12); ctx.stroke();
      text(ctx, st.label, lx + lw / 2, ly + 13, 16, node.type === 'boss' ? '#ffb59a' : GOLD);
    }
    if (isAvail) boxes.push({ x: p.x - r - 8, y: p.y - r - 8, w: (r + 8) * 2, h: (r + 8) * 2, act: 'node', data: node.id });
  }
  if (state.at) {
    const cur = state.map.flat().find((n) => n.id === state.at);
    const p = nodePos(cur);
    ctx.save();
    ctx.translate(p.x - 66, p.y + 36); ctx.scale(0.34, 0.34); ctx.translate(-(p.x - 66), -(p.y + 36));
    drawPlayer(ctx, p.x - 66, p.y + 36, ui.t, 0);
    ctx.restore();
  }
  text(ctx, '⚔ Fight    ★ Elite (relic)    ? Event    ☾ Rest    ◉ Shop    ☠ Boss — beat the Warden to win the run', W / 2, 700, 19, DIM);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,10,26,0.92)'; rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 22); ctx.stroke();
}
function drawReward(ctx, state, ui, boxes) {
  background(ctx, ui.t); topBar(ctx, state);
  text(ctx, state.reward.elite ? '★ ELITE SLAIN! ★' : 'VICTORY!', W / 2, 108, 44, GOLD);
  text(ctx, `You gain ${state.reward.gold} gold${state.reward.relic ? ` and the relic ${RELICS[state.reward.relic].name} (${RELICS[state.reward.relic].text})` : ''}. Choose 1 card for your deck:`,
    W / 2, 152, 23, INK);
  state.reward.choices.forEach((inst, i) => {
    const x = 250 + i * 275, y = 196;
    const lift = ui.hoverCard === i ? -12 : 0;
    drawCard(ctx, x, y + lift, 215, 286, inst, { lift: lift !== 0, key: i + 1 });
    boxes.push({ x, y: y + lift, w: 215, h: 286, act: 'reward', data: i });
  });
  button(ctx, boxes, 540, 528, 200, 58, 'Skip card', 'reward', -1, { color: '#3a2c4a' });
  text(ctx, `Deck now ${state.deck.length} cards · HP ${state.hp}/${state.maxHp}`, W / 2, 632, 21, DIM);
}
function drawRest(ctx, state, ui, boxes) {
  background(ctx, ui.t); topBar(ctx, state);
  text(ctx, '☾ A QUIET LANDING', W / 2, 110, 40, GOLD);
  if (ui.restMode === 'upgrade') {
    text(ctx, 'Choose a card to upgrade (+ stronger forever):', W / 2, 158, 24, INK);
    const list = state.deck.map((inst, i) => [inst, i]).filter(([inst]) => !inst.up).slice(0, 18);
    list.forEach(([inst, i], k) => {
      const x = 120 + (k % 6) * 178, y = 200 + Math.floor(k / 6) * 118;
      ctx.fillStyle = '#2b1d3a'; rr(ctx, x, y, 166, 104, 12); ctx.fill();
      ctx.strokeStyle = `hsl(${CARDS[inst.id].hue},70%,60%)`; ctx.lineWidth = 2.5; rr(ctx, x, y, 166, 104, 12); ctx.stroke();
      text(ctx, CARDS[inst.id].name, x + 83, y + 28, 18, '#fff3da');
      wrap(ctx, cardText({ ...inst, up: true }), x + 83, y + 58, 150, 15, GREEN, 19);
      boxes.push({ x, y, w: 166, h: 104, act: 'upgrade', data: i });
    });
    button(ctx, boxes, 540, 580, 200, 54, 'Back', 'restback', null, { color: '#3a2c4a' });
    return;
  }
  text(ctx, 'The ember brazier still burns. Rest, or hone a card?', W / 2, 162, 24, INK);
  panel(ctx, 240, 220, 360, 280); panel(ctx, 680, 220, 360, 280);
  text(ctx, '☾', 420, 292, 64, '#a8d8ff');
  text(ctx, 'REST', 420, 362, 32, INK);
  text(ctx, `Heal ${Math.round(state.maxHp * 0.3)} HP`, 420, 404, 23, GREEN);
  text(ctx, `(${state.hp} → ${Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.3))} HP)`, 420, 438, 20, DIM);
  boxes.push({ x: 240, y: 220, w: 360, h: 280, act: 'restheal', data: null });
  text(ctx, '⚒', 860, 292, 64, GOLD);
  text(ctx, 'HONE A CARD', 860, 362, 32, INK);
  text(ctx, 'Upgrade 1 card', 860, 404, 23, GREEN);
  text(ctx, 'in your deck', 860, 438, 20, DIM);
  boxes.push({ x: 680, y: 220, w: 360, h: 280, act: 'restupgrade', data: null });
}
function drawShop(ctx, state, ui, boxes) {
  background(ctx, ui.t); topBar(ctx, state);
  text(ctx, '◉ THE PEDDLER OF ASHES', W / 2, 104, 38, GOLD);
  text(ctx, `"Fine cards, keeper. You carry ${state.gold} gold."`, W / 2, 144, 22, DIM);
  state.shop.cards.forEach((item, i) => {
    const x = 150 + i * 252, y = 180;
    drawCard(ctx, x, y, 190, 252, item.inst, { dim: item.sold || state.gold < item.price });
    if (item.sold) text(ctx, 'SOLD', x + 95, y + 126, 34, RED);
    else button(ctx, boxes, x + 25, y + 264, 140, 48, `◉ ${item.price}`, 'buycard', i, { size: 23, color: state.gold >= item.price ? '#7a3b12' : '#3a2c4a' });
  });
  const rx = 930;
  panel(ctx, rx, 180, 220, 252);
  if (state.shop.relic) {
    const r = RELICS[state.shop.relic.id];
    text(ctx, r.icon, rx + 110, 240, 58, GOLD);
    text(ctx, r.name, rx + 110, 296, 23, INK);
    wrap(ctx, r.text, rx + 110, 336, 190, 18, DIM, 23);
    if (state.shop.relic.sold) text(ctx, 'SOLD', rx + 110, 392, 30, RED);
    else button(ctx, boxes, rx + 40, 444, 140, 48, `◉ ${state.shop.relic.price}`, 'buyrelic', null, { size: 23, color: state.gold >= state.shop.relic.price ? '#7a3b12' : '#3a2c4a' });
  } else text(ctx, 'No relic today', rx + 110, 300, 21, DIM);
  button(ctx, boxes, 150, 560, 300, 56, state.shop.healed ? 'Healed ✓' : `Heal 25 HP — ◉ ${state.shop.healPrice}`, 'buyheal', null, { size: 22, color: '#2e5a34' });
  button(ctx, boxes, 830, 560, 300, 56, 'Leave shop ▸', 'leave', null, { size: 24 });
}
function drawEvent(ctx, state, ui, boxes) {
  background(ctx, ui.t); topBar(ctx, state);
  panel(ctx, 290, 130, 700, 470);
  text(ctx, '?', W / 2, 196, 58, '#5ec9a7');
  text(ctx, state.event.title, W / 2, 258, 36, GOLD);
  wrap(ctx, state.event.body, W / 2, 312, 600, 23, INK, 30);
  state.event.choices.forEach((choice, i) => {
    button(ctx, boxes, 420, 386 + i * 72, 440, 56, choice.label, 'event', i, { size: 23, color: '#23483e' });
  });
}
function drawEnd(ctx, state, ui, boxes) {
  background(ctx, ui.t, state.over === 'win' ? 1 : 0);
  topBar(ctx, state);
  const won = state.over === 'win';
  text(ctx, won ? '🏆 THE WARDEN FALLS!' : '☠ THE EMBER DIES', W / 2, 128, 52, won ? GOLD : '#ff8a5e');
  text(ctx, won ? 'Run complete — the Reliquary is yours, keeper.' : `Your climb ended on floor ${state.floor}. The deck remembers.`, W / 2, 178, 24, INK);
  if (won) drawFoe(ctx, { shape: 'warden', hue: 0 }, 205, 470, ui.t);
  drawPlayer(ctx, won ? 1075 : W / 2, 472, ui.t, 0);
  panel(ctx, 390, 222, 500, 300);
  const rows = [
    ['Floors climbed', `${state.floor} / 8`],
    ['Foes defeated', String(state.kills)],
    ['Cards in deck', String(state.deck.length)],
    ['Relics held', String(state.relics.length)],
    ['Gold earned', String(state.goldEarned)],
    ['Cards played', String(state.cardsPlayed)],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 440, 262 + i * 40, 22, DIM, 'left');
    text(ctx, v, 840, 262 + i * 40, 24, INK, 'right');
  });
  text(ctx, `SCORE  ${score(state)}`, W / 2, 556, 36, GOLD);
  button(ctx, boxes, 490, 596, 300, 62, '↻ NEW RUN (R)', 'restart', null, { size: 26 });
}
function drawTitle(ctx, state, ui, boxes) {
  background(ctx, ui.t, 1);
  text(ctx, 'EMBERFALL', W / 2, 128, 84, GOLD);
  text(ctx, 'R E L I Q U A R Y', W / 2, 196, 44, INK);
  text(ctx, 'A roguelike deckbuilder — climb 8 floors, draft your deck, slay the Kiln Warden.', W / 2, 248, 23, DIM);
  drawPlayer(ctx, 250, 540, ui.t, 0);
  drawFoe(ctx, { shape: 'warden', hue: 0 }, 1030, 540, ui.t);
  const fan = ['bell', 'forge', 'storm'];
  fan.forEach((id, i) => {
    ctx.save();
    ctx.translate(640 + (i - 1) * 150, 452);
    ctx.rotate((i - 1) * 0.14);
    drawCard(ctx, -82, -118, 164, 218, { id, up: i === 1 }, {});
    ctx.restore();
  });
  button(ctx, boxes, 490, 586, 300, 64, '▶ START RUN', 'start', null, { size: 28 });
  text(ctx, 'Click cards & foes, or keys 1-5 · Enter ends turn · foes telegraph their next move', W / 2, 688, 19, DIM);
}

export function draw(ctx, state, ui) {
  const boxes = [];
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'title') drawTitle(ctx, state, ui, boxes);
  else if (state.screen === 'combat') drawCombat(ctx, state, ui, boxes);
  else if (state.screen === 'map') drawMap(ctx, state, ui, boxes);
  else if (state.screen === 'reward') drawReward(ctx, state, ui, boxes);
  else if (state.screen === 'rest') drawRest(ctx, state, ui, boxes);
  else if (state.screen === 'shop') drawShop(ctx, state, ui, boxes);
  else if (state.screen === 'event') drawEvent(ctx, state, ui, boxes);
  else if (state.screen === 'end') drawEnd(ctx, state, ui, boxes);
  // floating combat text
  for (const f of ui.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.1);
    text(ctx, f.text, f.x, f.y - f.age * 56, 30, f.color);
  }
  ctx.globalAlpha = 1;
  if (ui.paused) {
    ctx.fillStyle = 'rgba(8,4,14,0.72)'; ctx.fillRect(0, 0, W, H);
    text(ctx, '⏸ PAUSED', W / 2, 320, 54, GOLD);
    text(ctx, 'Press P or Esc to resume · R for a new run', W / 2, 380, 24, INK);
  }
  return boxes;
}
