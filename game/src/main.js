// main.js — boot, input (mouse + keyboard), turn flow, screenshot staging.
import { newGame, playCard, burnCard, endTurn, nextRival } from './engine.js';
import { render } from './render.js';
import { floatNumber, burst, shake } from './fx.js';
import { suitOf } from './cards.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1218', 10);
let g = newGame(seed);
const ui = { burnMode: false, selectedUid: null, banner: null };
let bannerTimer = null;

function draw() {
  stage.innerHTML = render(g, ui);
  stage.dataset.screen = g.screen;
}

function showBanner(big, sub, holdMs) {
  ui.banner = { big, sub };
  clearTimeout(bannerTimer);
  if (holdMs) bannerTimer = setTimeout(() => { ui.banner = null; draw(); }, holdMs);
}

function rivalCenter() {
  const el = stage.querySelector('.avatar');
  if (!el) return { x: 300, y: 200 };
  const r = el.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
}

function onPlay(uid) {
  const ev = playCard(g, uid);
  if (!ev) { shake(stage, false); return; }
  ui.burnMode = false;
  draw();
  const c = rivalCenter();
  const suit = suitOf(ev.card);
  if (ev.dealt > 0 || ev.type === 'strike' || ev.type === 'spark' || ev.type === 'pierce') {
    floatNumber(stage, c.x, c.y - 30, '-' + ev.dealt, ev.mult >= 3 ? 'huge' : 'dmg');
    burst(stage, c.x, c.y, suit.color, ev.mult >= 3 ? 34 : 16);
    if (ev.mult >= 3) shake(stage, ev.mult >= 5);
  } else if (ev.type === 'guard') {
    floatNumber(stage, 220, 560, '⛨ +' + ev.amount, 'block');
  } else if (ev.type === 'mend') {
    floatNumber(stage, 220, 560, '✚ +' + ev.amount, 'heal');
  } else if (ev.type === 'surge') {
    floatNumber(stage, 220, 560, 'DRAW 2', 'draw');
  }
  if (ev.mult >= 4) {
    showBanner(`CHAIN x${ev.mult}!`, `${ev.card.name} lands for ${ev.dealt || ev.amount}`, 1400);
    draw();
  }
}

function onBurn(uid) {
  const card = burnCard(g, uid);
  if (!card) return;
  ui.burnMode = false;
  draw();
  floatNumber(stage, 640, 430, `🔥 NEXT x${g.doubleNext}`, 'burnfloat');
  burst(stage, 640, 460, '#ff7a3c', 22);
}

function onEndTurn() {
  const ev = endTurn(g);
  ui.burnMode = false;
  ui.banner = null;
  draw();
  if (ev && ev.type === 'rival-attack' && ev.dealt > 0) {
    floatNumber(stage, 220, 560, '-' + ev.dealt, 'dmg');
    shake(stage, ev.dealt >= 9);
  }
}

stage.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'start') { g.screen = 'battle'; draw(); }
  else if (action === 'restart') { g = newGame(seed + Math.floor(Math.random() * 9999)); g.screen = 'battle'; draw(); }
  else if (action === 'next') { nextRival(g); draw(); }
  else if (action === 'burnmode') { ui.burnMode = !ui.burnMode; draw(); }
  else if (action === 'endturn') onEndTurn();
  else if (action === 'card') {
    if (ui.burnMode) onBurn(el.dataset.uid);
    else onPlay(el.dataset.uid);
  }
});

stage.addEventListener('contextmenu', (e) => {
  const el = e.target.closest('[data-action="card"]');
  if (el) { e.preventDefault(); onBurn(el.dataset.uid); }
});

document.addEventListener('keydown', (e) => {
  if (g.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { g.screen = 'battle'; draw(); return; }
  if (g.screen !== 'battle') {
    if (e.key === 'Enter') {
      if (g.screen === 'rivalDown') nextRival(g);
      else { g = newGame(seed + 7); g.screen = 'battle'; }
      draw();
    }
    return;
  }
  if (e.key === ' ') { e.preventDefault(); onEndTurn(); }
  else if (e.key === 'b' || e.key === 'B') { ui.burnMode = !ui.burnMode; draw(); }
  else if (/^[1-8]$/.test(e.key)) {
    const card = g.hand[parseInt(e.key, 10) - 1];
    if (card) (ui.burnMode ? onBurn : onPlay)(card.uid);
  }
});

// --- Screenshot staging (?shot=cover|title|witch|win|loss) -----------------
// Deterministic tableaus of real game states, rendered by the same code.
function stageShot(name) {
  if (name === 'title') { g.screen = 'title'; draw(); return; }
  g.screen = 'battle';
  if (name === 'cover') {
    // Mid-chain resolution vs the PYRE TYRANT: burned card, x4 chain, big hit.
    g.rivalIndex = 2;
    g.rival = { name: 'PYRE TYRANT', title: 'Rival 3 of 3', hp: 28, maxHp: 80, shield: 0, hue: '#ff5a3c', face: '▲', atk: [12, 17], pattern: ['attack'], step: 1 };
    g.intent = { kind: 'attack', amount: 15 };
    g.turn = 6; g.score = 1840; g.playerHp = 27; g.block = 6; g.energy = 1;
    g.totalBurned = 3; g.bestChain = 8;
    g.deck = g.deck.slice(0, 12); g.discard = new Array(14).fill(null);
    g.playedThisTurn = [
      { card: { uid: 'e1', suit: 'ember', kind: 'strike', name: 'Flare Strike+', cost: 1, value: 7, text: 'Deal 7' }, mult: 1 },
      { card: { uid: 'e3', suit: 'ember', kind: 'strike', name: 'Pyre Heavy', cost: 2, value: 10, text: 'Deal 10' }, mult: 2 },
      { card: { uid: 'e8', suit: 'ember', kind: 'pierce', name: 'Lance Pierce', cost: 3, value: 13, text: 'Deal 13, ignores shield' }, mult: 4 },
    ];
    g.chainSuit = 'ember'; g.chain = 4; g.doubleNext = 2;
    g.hand = [
      { uid: 'h1', suit: 'ember', kind: 'strike', name: 'Cinder Spark', cost: 0, value: 3, text: 'Deal 3' },
      { uid: 'h2', suit: 'tide', kind: 'guard', name: 'Reef Aegis', cost: 2, value: 11, text: 'Block 11' },
      { uid: 'h3', suit: 'star', kind: 'mend', name: 'Dawn Mend', cost: 1, value: 6, text: 'Heal 6' },
      { uid: 'h4', suit: 'thorn', kind: 'surge', name: 'Pollen Surge', cost: 1, value: 2, text: 'Draw 2, +1 energy' },
      { uid: 'h5', suit: 'ember', kind: 'guard', name: 'Ashwall Guard', cost: 1, value: 6, text: 'Block 6' },
    ];
    g.log = ['Burned Meteor Pierce — next card x2', 'PYRE TYRANT hits for 4 (6 blocked)'];
    showBanner('CHAIN x4 — 52 DAMAGE!', 'Lance Pierce: suit chain x2 × burned-card double', 0);
    draw();
    const c = rivalCenter();
    floatNumber(stage, c.x + 320, c.y - 6, '-52', 'huge');
    burst(stage, c.x, c.y, '#ff5a3c', 30);
    return;
  }
  if (name === 'witch') {
    // Rival 2, burn mode armed, intent to mend — different palette and state.
    g.rivalIndex = 1;
    g.rival = { name: 'TIDE WITCH', title: 'Rival 2 of 3', hp: 37, maxHp: 58, shield: 11, hue: '#2ea6ff', face: '●', atk: [9, 13], pattern: ['heal'], step: 2 };
    g.intent = { kind: 'heal', amount: 11 };
    g.turn = 4; g.score = 960; g.playerHp = 35; g.block = 0; g.energy = 3;
    g.totalBurned = 1; g.bestChain = 4;
    g.deck = g.deck.slice(0, 17); g.discard = new Array(10).fill(null);
    g.playedThisTurn = [
      { card: { uid: 't1', suit: 'tide', kind: 'strike', name: 'Wave Strike+', cost: 1, value: 7, text: 'Deal 7' }, mult: 1 },
      { card: { uid: 't2', suit: 'tide', kind: 'strike', name: 'Maelstrom Heavy', cost: 2, value: 10, text: 'Deal 10' }, mult: 2 },
    ];
    g.chainSuit = 'tide'; g.chain = 3; g.doubleNext = 1;
    g.hand = [
      { uid: 'w1', suit: 'tide', kind: 'pierce', name: 'Harpoon Pierce', cost: 3, value: 13, text: 'Deal 13, ignores shield' },
      { uid: 'w2', suit: 'star', kind: 'strike', name: 'Nova Strike+', cost: 1, value: 7, text: 'Deal 7' },
      { uid: 'w3', suit: 'thorn', kind: 'guard', name: 'Canopy Aegis', cost: 2, value: 11, text: 'Block 11' },
      { uid: 'w4', suit: 'ember', kind: 'mend', name: 'Warmth Mend', cost: 1, value: 6, text: 'Heal 6' },
      { uid: 'w5', suit: 'tide', kind: 'spark', name: 'Droplet Spark', cost: 0, value: 3, text: 'Deal 3' },
      { uid: 'w6', suit: 'star', kind: 'surge', name: 'Zenith Surge', cost: 1, value: 2, text: 'Draw 2, +1 energy' },
    ];
    g.log = ['TIDE WITCH raises a shield of 11'];
    ui.burnMode = true;
    draw();
    return;
  }
  if (name === 'win') {
    g.rivalIndex = 2; g.screen = 'win';
    g.rival = { name: 'PYRE TYRANT', title: 'Rival 3 of 3', hp: 0, maxHp: 80, shield: 0, hue: '#ff5a3c', face: '▲' };
    g.score = 3260; g.bestChain = 8; g.totalBurned = 5; g.playerHp = 19;
    draw();
    return;
  }
  if (name === 'loss') {
    g.rivalIndex = 1; g.screen = 'loss'; g.turn = 9;
    g.rival = { name: 'TIDE WITCH', title: 'Rival 2 of 3', hp: 14, maxHp: 58, shield: 0, hue: '#2ea6ff', face: '●' };
    g.score = 1180; g.bestChain = 4; g.totalBurned = 2; g.playerHp = 0;
    draw();
  }
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else draw();
