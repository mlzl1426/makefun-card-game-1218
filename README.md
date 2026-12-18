# PYRECHAIN — burn a card to double the next, suit chains to x8, 36-card deck, 3-rival ladder

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/mlzl1426/makefun-card-game-1218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/mlzl1426/makefun-card-game-1218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete card battler in the browser. One signature mechanic, readable in a
single frame: **burn a card from your hand and your next card counts double**
(stacks to x8). Play cards of the **same suit in a row** to build a chain
multiplier — x2, x3, all the way to **x8** — and the two multiply together, so
a burned setup into a chained Pierce can land for 100+.

## How to play

- **36-card deck**, 4 suits told apart by colour *and* shape:
  ▲ Ember (red), ● Tide (blue), ◆ Thorn (green), ★ Star (gold).
  Each suit has sparks, strikes, guards, a surge, a mend and a shield-piercing lance.
- You have 3 energy a turn and a 5-card hand. Click a card to play it
  (or keys 1–8), right-click / BURN mode to burn it, Space to end the turn.
- **3-rival ladder**: BRAMBLE IMP (42 HP) › TIDE WITCH (58 HP) › PYRE TYRANT (80 HP).
  Every rival **telegraphs its intent** — attack, shield or mend, with the exact
  number — and shows its hand face-up, so every turn is a decision: race it,
  block it, or burn a card to set up the kill.
- Win screen, loss screen, score, best chain and cards burned are tracked;
  restart is one click.

## Structure

- `game/index.html` + `game/style.css` — static page, no network requests.
- `game/src/cards.js` — the 36-card deck, suits and the rival ladder.
- `game/src/engine.js` — pure rules: chain multiplier, burn-doubling, intents.
- `game/src/render.js` — title screen, table, win/loss screens as DOM.
- `game/src/fx.js` — floating damage numbers, particles, screen shake.
- `game/src/main.js` — input (mouse + keyboard) and turn flow.
- `main.ts` — copies `game/` and `screenshots/` out and writes `dossier.json`
  with the kit's `buildDossier` from `vendor/makefun-game.ts`.

Run it: serve `game/` with any static server and open `index.html`
(`?seed=1218` makes the shuffle reproducible).
