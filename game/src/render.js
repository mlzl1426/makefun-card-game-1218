// render.js — draws every screen of PYRECHAIN as DOM. No game rules here.
import { SUITS, RIVALS, suitOf } from './cards.js';
import { previewMultiplier, canPlay } from './engine.js';

function hpBar(hp, max, cls) {
  const pct = Math.max(0, Math.round((hp / max) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>` +
    `<span class="hptext">${hp} / ${max} HP</span></div>`;
}

function cardHtml(g, card, opts) {
  const suit = suitOf(card);
  const mult = opts.preview ? previewMultiplier(g, card) : 1;
  const playable = !opts.mini && canPlay(g, card);
  const classes = ['card', opts.mini ? 'mini' : '', playable ? 'playable' : '',
    opts.burnMode ? 'burnable' : '', opts.selected ? 'selected' : ''].join(' ');
  return `<div class="${classes}" data-action="${opts.mini ? '' : 'card'}" data-uid="${card.uid}"
      style="--suit:${suit.color};--suit-dark:${suit.dark};--suit-glow:${suit.glow}">
    <div class="cost">${card.cost}</div>
    ${mult > 1 ? `<div class="multbadge">x${mult}!</div>` : ''}
    <div class="suitglyph">${suit.glyph}</div>
    <div class="cardname">${card.name}</div>
    <div class="cardvalue">${card.value * mult}</div>
    <div class="cardtext">${card.text}${mult > 1 ? ` <b>x${mult}</b>` : ''}</div>
    <div class="cardsuit">${suit.name.toUpperCase()}</div>
  </div>`;
}

function ladderHtml(g) {
  return '<div class="ladder">' + RIVALS.map((r, i) => {
    const state = i < g.rivalIndex || g.screen === 'win' ? 'done' : i === g.rivalIndex ? 'now' : 'todo';
    return `<div class="rung ${state}" style="--rung:${r.hue}"><span class="rungface">${r.face}</span>` +
      `<span class="rungname">${r.name}</span><span class="rungstate">${state === 'done' ? 'BEATEN' : state === 'now' ? 'FIGHTING' : 'AHEAD'}</span></div>`;
  }).join('<div class="rungarrow">›</div>') + '</div>';
}

function intentHtml(g) {
  const it = g.intent;
  if (!it) return '';
  const label = it.kind === 'attack' ? `ATTACKS FOR ${it.amount}`
    : it.kind === 'shield' ? `SHIELD +${it.amount}` : `MENDS ${it.amount} HP`;
  const icon = it.kind === 'attack' ? '⚔' : it.kind === 'shield' ? '⛨' : '✚';
  return `<div class="intent intent-${it.kind}"><span class="intenticon">${icon}</span>` +
    `<span class="intentlabel">NEXT: ${label}</span></div>`;
}

function chainStripHtml(g) {
  const played = g.playedThisTurn.map(({ card, mult }) => {
    const suit = suitOf(card);
    return `<div class="chaincard" style="--suit:${suit.color}"><span>${suit.glyph}</span>` +
      `<b>${card.value * mult}</b>${mult > 1 ? `<i>x${mult}</i>` : ''}</div>`;
  }).join('');
  const chainNow = g.chainSuit ? Math.min(g.chain, 8) : 1;
  const suit = g.chainSuit ? SUITS.find((s) => s.id === g.chainSuit) : null;
  return `<div class="chainstrip">
    <div class="chainlabel">CHAIN</div>
    <div class="chaincards">${played || '<div class="chainempty">play cards of one suit in a row</div>'}</div>
    <div class="chainbig" style="--suit:${suit ? suit.color : '#888'}">${suit ? suit.glyph : ''} x${chainNow}</div>
    ${g.doubleNext > 1 ? `<div class="burnnext">🔥 NEXT CARD x${g.doubleNext}</div>` : ''}
  </div>`;
}

export function renderBattle(g, ui) {
  const r = g.rival;
  const orbs = Array.from({ length: Math.max(g.maxEnergy, g.energy) }, (_, i) =>
    `<span class="orb ${i < g.energy ? 'full' : ''}"></span>`).join('');
  return `
  <div class="topbar">
    ${ladderHtml(g)}
    <div class="topstats">
      <div class="stat"><label>SCORE</label><b>${g.score}</b></div>
      <div class="stat"><label>TURN</label><b>${g.turn}</b></div>
      <div class="stat"><label>DECK</label><b>${g.deck.length}/36</b></div>
      <div class="stat"><label>BURNED</label><b>${g.totalBurned}</b></div>
    </div>
  </div>
  <div class="rivalzone" style="--rival:${r.hue}">
    <div class="rivalmain">
      <div class="avatar" style="--rival:${r.hue}">${r.face}</div>
      <div class="rivalinfo">
        <div class="rivalname">${r.name} <span>${r.title}</span></div>
        ${hpBar(r.hp, r.maxHp, 'rivalhp')}
        <div class="rivalmeta">${r.shield > 0 ? `<span class="shieldchip">⛨ SHIELD ${r.shield}</span>` : '<span class="shieldchip dim">no shield</span>'}
        ${intentHtml(g)}</div>
      </div>
    </div>
    <div class="rivalhand"><label>${r.name}'S HAND</label><div class="minicards">
      ${g.rivalHand.map((c) => cardHtml(g, c, { mini: true })).join('')}
    </div></div>
  </div>
  ${chainStripHtml(g)}
  <div class="piles">
    <div class="pile"><div class="pilecard deckpile">▲●<br>◆★</div><label>DECK ${g.deck.length}</label></div>
    <div class="pile"><div class="pilecard discardpile">${g.discard.length}</div><label>DISCARD</label></div>
    <div class="pile"><div class="pilecard burnpile">🔥 ${g.totalBurned}</div><label>BURNED</label></div>
    <div class="pilehint">${ui.burnMode
      ? '🔥 BURN MODE — click a card to burn it: your next card counts double'
      : 'same suit in a row = chain x2 x3 … x8 · burn a card = next card double'}</div>
  </div>
  ${ui.banner ? `<div class="banner"><div class="bannerbig">${ui.banner.big}</div><div class="bannersub">${ui.banner.sub}</div></div>` : ''}
  <div class="playerzone">
    <div class="playerinfo">
      <div class="playername">YOU ${g.block > 0 ? `<span class="shieldchip">⛨ BLOCK ${g.block}</span>` : ''}</div>
      ${hpBar(g.playerHp, g.playerMaxHp, 'playerhp')}
      <div class="energyrow"><label>ENERGY</label>${orbs}<b>${g.energy}</b></div>
      <div class="log">${g.log.slice(0, 2).map((l) => `<div>${l}</div>`).join('')}</div>
    </div>
    <div class="hand ${ui.burnMode ? 'burnmode' : ''}">
      ${g.hand.map((c) => cardHtml(g, c, { preview: true, burnMode: ui.burnMode, selected: ui.selectedUid === c.uid })).join('')}
    </div>
    <div class="actions">
      <button class="btn burnbtn ${ui.burnMode ? 'on' : ''}" data-action="burnmode">🔥 BURN A CARD<br><small>next card counts double</small></button>
      <button class="btn endbtn" data-action="endturn">END TURN ›</button>
      <div class="hint">click card = play · 1-8 keys<br>right-click = burn · space = end turn</div>
    </div>
  </div>`;
}

export function renderTitle(g) {
  const sample = SUITS.map((s, i) => {
    const card = { uid: 's' + i, suit: s.id, kind: 'strike', name: ['Pyre Heavy', 'Wave Strike+', 'Vine Strike+', 'Nova Strike+'][i], cost: [2, 1, 1, 1][i], value: [10, 7, 7, 7][i], text: 'Deal ' + [10, 7, 7, 7][i] };
    return cardHtml(g, card, {});
  }).join('');
  return `<div class="titlescreen">
    <div class="titleflames">▲ ● ◆ ★</div>
    <h1>PYRE<span>CHAIN</span></h1>
    <div class="tagline">Burn a card to double the next. Chain one suit to x8.</div>
    <div class="titlecards">${sample}</div>
    <div class="howto">
      <div><b>🔥 BURN</b> a hand card — your next card counts <b>double</b> (stacks to x8)</div>
      <div><b>⛓ CHAIN</b> same-suit cards in a row — x2, x3 … up to <b>x8</b></div>
      <div><b>⚔ READ</b> the rival's telegraphed intent — block, mend, or race it</div>
    </div>
    <button class="btn startbtn" data-action="start">▶ START THE LADDER</button>
    <div class="titlefoot">36-card deck · 4 suits · 3 rivals: BRAMBLE IMP › TIDE WITCH › PYRE TYRANT</div>
  </div>`;
}

export function renderEnd(g) {
  if (g.screen === 'rivalDown') {
    const next = RIVALS[g.rivalIndex + 1];
    return `<div class="endscreen rivaldown">
      <div class="endglyph" style="color:${g.rival.hue}">${g.rival.face}</div>
      <h2>${g.rival.name} DOWN!</h2>
      <div class="endstats">SCORE <b>${g.score}</b> · BEST CHAIN <b>x${g.bestChain}</b> · BURNED <b>${g.totalBurned}</b></div>
      <div class="endnote">You mend 8 HP. Next: <b style="color:${next.hue}">${next.face} ${next.name}</b> (${next.hp} HP)</div>
      <button class="btn startbtn" data-action="next">FACE ${next.name} ›</button>
      ${ladderHtml(g)}
    </div>`;
  }
  const won = g.screen === 'win';
  return `<div class="endscreen ${won ? 'win' : 'loss'}">
    <div class="endglyph">${won ? '★' : '✕'}</div>
    <h2>${won ? 'LADDER CLEARED!' : 'THE CHAIN BREAKS…'}</h2>
    <div class="endnote">${won
      ? 'The PYRE TYRANT falls. Every burn, every chain — worth it.'
      : `${g.rival.name} stands over the ashes on turn ${g.turn}. Burn earlier, chain harder.`}</div>
    <div class="endstats">FINAL SCORE <b>${g.score}</b> · BEST CHAIN <b>x${g.bestChain}</b> · CARDS BURNED <b>${g.totalBurned}</b> · HP LEFT <b>${g.playerHp}</b></div>
    ${ladderHtml(g)}
    <button class="btn startbtn" data-action="restart">${won ? '▶ PLAY AGAIN' : '↻ TRY AGAIN'}</button>
  </div>`;
}

export function render(g, ui) {
  if (g.screen === 'title') return renderTitle(g);
  if (g.screen === 'battle') return renderBattle(g, ui);
  return renderEnd(g);
}
