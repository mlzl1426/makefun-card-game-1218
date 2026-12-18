// engine.js — PYRECHAIN rules. Pure state transitions, no DOM.
// Signature mechanic: burn a card from hand and your NEXT card counts double.
// Playing cards of the same suit in a row builds a chain multiplier x2..x8.
import { buildDeck, RIVALS } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function newGame(seed) {
  const rng = makeRng(seed);
  const g = {
    rng,
    screen: 'title', // title | battle | rivalDown | win | loss
    rivalIndex: 0,
    playerHp: 40,
    playerMaxHp: 40,
    block: 0,
    score: 0,
    turn: 1,
    energy: 3,
    maxEnergy: 3,
    deck: shuffle(rng, buildDeck()),
    hand: [],
    discard: [],
    burned: [],
    playedThisTurn: [], // cards resolved this turn, for the chain strip
    chainSuit: null,
    chain: 1, // current multiplier for the next same-suit card
    doubleNext: 1, // 2 after a burn, stacks to 4, 8...
    rival: null,
    intent: null,
    rivalHand: [],
    log: [],
    lastEvent: null, // {type, amount, card} for floating numbers
    bestChain: 1,
    totalBurned: 0,
  };
  startRival(g, 0);
  return g;
}

export function startRival(g, index) {
  const def = RIVALS[index];
  g.rivalIndex = index;
  g.rival = { ...def, maxHp: def.hp, shield: 0, step: 0 };
  g.rivalHand = shuffle(g.rng, buildDeck()).slice(0, 5);
  g.turn = 1;
  beginPlayerTurn(g);
  rollIntent(g);
}

function drawCards(g, n) {
  for (let i = 0; i < n; i++) {
    if (g.deck.length === 0) {
      g.deck = shuffle(g.rng, g.discard.splice(0));
      if (g.deck.length === 0) return;
    }
    if (g.hand.length < 8) g.hand.push(g.deck.pop());
  }
}

export function beginPlayerTurn(g) {
  g.energy = g.maxEnergy;
  g.block = 0;
  g.playedThisTurn = [];
  g.chainSuit = null;
  g.chain = 1;
  g.doubleNext = 1;
  drawCards(g, 5 - Math.min(g.hand.length, 2));
  if (g.hand.length < 5) drawCards(g, 5 - g.hand.length);
}

export function rollIntent(g) {
  const r = g.rival;
  const kind = r.pattern[r.step % r.pattern.length];
  r.step += 1;
  const [lo, hi] = r.atk;
  const amount = kind === 'attack'
    ? lo + Math.floor(g.rng() * (hi - lo + 1))
    : kind === 'shield' ? 8 + g.rivalIndex * 3
    : 7 + g.rivalIndex * 2;
  g.intent = { kind, amount };
}

// Multiplier that WOULD apply if this card were played right now.
export function previewMultiplier(g, card) {
  const chainPart = card.suit === g.chainSuit ? Math.min(g.chain, 8) : 1;
  return chainPart * g.doubleNext;
}

export function canPlay(g, card) {
  return g.screen === 'battle' && card.cost <= g.energy;
}

// Burn a hand card: it leaves the game, next card counts double (stacks).
export function burnCard(g, uid) {
  const i = g.hand.findIndex((c) => c.uid === uid);
  if (i < 0 || g.screen !== 'battle') return null;
  const [card] = g.hand.splice(i, 1);
  g.burned.push(card);
  g.totalBurned += 1;
  g.doubleNext = Math.min(g.doubleNext * 2, 8);
  g.lastEvent = { type: 'burn', card, amount: g.doubleNext };
  g.log.unshift(`Burned ${card.name} — next card x${g.doubleNext}`);
  return card;
}

export function playCard(g, uid) {
  const i = g.hand.findIndex((c) => c.uid === uid);
  if (i < 0) return null;
  const card = g.hand[i];
  if (!canPlay(g, card)) return null;
  g.hand.splice(i, 1);
  g.energy -= card.cost;

  const mult = previewMultiplier(g, card);
  if (card.suit === g.chainSuit) {
    g.chain = Math.min(g.chain + 1, 8);
  } else {
    g.chainSuit = card.suit;
    g.chain = 2; // next same-suit card will be x2
  }
  g.bestChain = Math.max(g.bestChain, mult);
  g.doubleNext = 1;
  g.playedThisTurn.push({ card, mult });

  const amount = card.value * mult;
  let dealt = 0;
  if (card.kind === 'strike' || card.kind === 'spark' || card.kind === 'pierce') {
    let dmg = amount;
    if (card.kind !== 'pierce' && g.rival.shield > 0) {
      const absorbed = Math.min(g.rival.shield, dmg);
      g.rival.shield -= absorbed;
      dmg -= absorbed;
    }
    dealt = dmg;
    g.rival.hp -= dmg;
    g.score += dmg * 10 + (mult - 1) * 25;
  } else if (card.kind === 'guard') {
    g.block += amount;
    g.score += amount * 4;
  } else if (card.kind === 'mend') {
    g.playerHp = Math.min(g.playerMaxHp, g.playerHp + amount);
    g.score += amount * 4;
  } else if (card.kind === 'surge') {
    drawCards(g, card.value);
    g.energy += mult;
    g.score += 30 * mult;
  }
  g.discard.push(card);
  g.lastEvent = { type: card.kind, card, amount, dealt, mult };

  if (g.rival.hp <= 0) {
    g.rival.hp = 0;
    g.score += 500 + g.playerHp * 10;
    g.screen = g.rivalIndex >= RIVALS.length - 1 ? 'win' : 'rivalDown';
  }
  return g.lastEvent;
}

// End turn: rival executes its telegraphed intent, then a new turn begins.
export function endTurn(g) {
  if (g.screen !== 'battle') return null;
  const intent = g.intent;
  let event = { type: 'rival-' + intent.kind, amount: intent.amount, dealt: 0 };
  if (intent.kind === 'attack') {
    const absorbed = Math.min(g.block, intent.amount);
    g.block -= absorbed;
    event.dealt = intent.amount - absorbed;
    g.playerHp -= event.dealt;
    g.log.unshift(`${g.rival.name} hits for ${event.dealt}${absorbed ? ` (${absorbed} blocked)` : ''}`);
  } else if (intent.kind === 'shield') {
    g.rival.shield += intent.amount;
    g.log.unshift(`${g.rival.name} raises a shield of ${intent.amount}`);
  } else {
    g.rival.hp = Math.min(g.rival.maxHp, g.rival.hp + intent.amount);
    g.log.unshift(`${g.rival.name} mends ${intent.amount} HP`);
  }
  // Rival visibly plays a card from its hand, then draws back up.
  if (g.rivalHand.length) g.rivalHand.splice(Math.floor(g.rng() * g.rivalHand.length), 1);
  g.rivalHand.push(...shuffle(g.rng, buildDeck()).slice(0, 5 - g.rivalHand.length));
  g.lastEvent = event;

  if (g.playerHp <= 0) {
    g.playerHp = 0;
    g.screen = 'loss';
    return event;
  }
  g.turn += 1;
  g.discard.push(...g.hand.splice(0));
  beginPlayerTurn(g);
  rollIntent(g);
  return event;
}

export function nextRival(g) {
  g.playerHp = Math.min(g.playerMaxHp, g.playerHp + 8);
  g.screen = 'battle';
  startRival(g, g.rivalIndex + 1);
}
