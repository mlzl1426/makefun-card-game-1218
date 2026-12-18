// cards.js — the 36-card PYRECHAIN deck: 4 suits x 9 cards.
// Suits differ by colour AND shape so they read at thumbnail size.
export const SUITS = [
  { id: 'ember', name: 'Ember', glyph: '▲', color: '#ff5a3c', dark: '#7a1e10', glow: '#ffb199' },
  { id: 'tide',  name: 'Tide',  glyph: '●', color: '#2ea6ff', dark: '#0d3f66', glow: '#a5dcff' },
  { id: 'thorn', name: 'Thorn', glyph: '◆', color: '#3fd96b', dark: '#14532a', glow: '#a9f2bd' },
  { id: 'star',  name: 'Star',  glyph: '★', color: '#ffc53c', dark: '#6e4a05', glow: '#ffe9a8' },
];

// kind: strike (damage) | guard (block) | surge (draw+energy) | mend (heal) | pierce (ignores shield)
const ARCHETYPES = [
  { kind: 'spark',  label: 'Spark',   cost: 0, value: 3,  text: 'Deal 3' },
  { kind: 'strike', label: 'Strike',  cost: 1, value: 5,  text: 'Deal 5' },
  { kind: 'strike', label: 'Strike+', cost: 1, value: 7,  text: 'Deal 7' },
  { kind: 'strike', label: 'Heavy',   cost: 2, value: 10, text: 'Deal 10' },
  { kind: 'guard',  label: 'Guard',   cost: 1, value: 6,  text: 'Block 6' },
  { kind: 'guard',  label: 'Aegis',   cost: 2, value: 11, text: 'Block 11' },
  { kind: 'surge',  label: 'Surge',   cost: 1, value: 2,  text: 'Draw 2, +1 energy' },
  { kind: 'mend',   label: 'Mend',    cost: 1, value: 6,  text: 'Heal 6' },
  { kind: 'pierce', label: 'Pierce',  cost: 3, value: 13, text: 'Deal 13, ignores shield' },
];

const FLAVOR = {
  ember: ['Cinder', 'Flare', 'Pyre', 'Magma', 'Ashwall', 'Bastion', 'Updraft', 'Warmth', 'Lance'],
  tide:  ['Droplet', 'Wave', 'Surge', 'Maelstrom', 'Shell', 'Reef', 'Current', 'Spring', 'Harpoon'],
  thorn: ['Prickle', 'Bramble', 'Vine', 'Oakfall', 'Bark', 'Canopy', 'Pollen', 'Sap', 'Stinger'],
  star:  ['Glimmer', 'Comet', 'Nova', 'Supernova', 'Halo', 'Orbit', 'Zenith', 'Dawn', 'Meteor'],
};

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    ARCHETYPES.forEach((a, i) => {
      deck.push({
        uid: suit.id + '-' + i,
        suit: suit.id,
        kind: a.kind,
        name: FLAVOR[suit.id][i] + ' ' + a.label,
        cost: a.cost,
        value: a.value,
        text: a.text,
      });
    });
  }
  return deck; // 36 cards
}

export function suitOf(card) {
  return SUITS.find((s) => s.id === card.suit);
}

// The 3-rival ladder. Each rival telegraphs its intent every turn.
export const RIVALS = [
  { name: 'BRAMBLE IMP',  title: 'Rival 1 of 3', hp: 42, atk: [6, 9],   hue: '#3fd96b', face: '◆', pattern: ['attack', 'attack', 'shield', 'attack'] },
  { name: 'TIDE WITCH',   title: 'Rival 2 of 3', hp: 58, atk: [9, 13],  hue: '#2ea6ff', face: '●', pattern: ['attack', 'heal', 'attack', 'shield', 'attack'] },
  { name: 'PYRE TYRANT',  title: 'Rival 3 of 3', hp: 80, atk: [12, 17], hue: '#ff5a3c', face: '▲', pattern: ['attack', 'shield', 'attack', 'attack', 'heal'] },
];
