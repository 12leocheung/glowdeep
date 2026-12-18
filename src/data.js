// GLOWDEEP — content and tuning data. No DOM, no side effects.

export const COLS = 7;
export const ROWS = 7;
export const MAX_NIGHT = 3;
export const ORDERS_PER_NIGHT = 12;
export const TIDES_PER_NIGHT = 4;
export const VISITORS_PER_TIDE = 3;

// Directions: 0 up, 1 right, 2 down, 3 left.
export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

export const COLOR_ORDER = ['pearl', 'rose', 'aqua'];
export const COLORS = {
  pearl: { name: 'Pearl', hex: '#fff1cf', glow: '#ffd98a', deep: '#8a6a2a', soft: 'rgba(255, 217, 138, .16)' },
  rose:  { name: 'Rose',  hex: '#ff8ac6', glow: '#ff5aa8', deep: '#7a2450', soft: 'rgba(255, 122, 184, .16)' },
  aqua:  { name: 'Aqua',  hex: '#74e9ff', glow: '#2fd0ff', deep: '#0f4f6a', soft: 'rgba(95, 227, 255, .16)' },
};
export const BEAM_COLORS = {
  white: { name: 'White', hex: '#f2fbff', glow: '#bfefff' },
  rose:  { name: 'Rose',  hex: '#ff8ac6', glow: '#ff5aa8' },
  aqua:  { name: 'Aqua',  hex: '#74e9ff', glow: '#2fd0ff' },
};

export const CRYSTALS = {
  mirror:   { name: 'Mirror',   short: 'Mirror',   desc: 'Bends the beam 90°. Tap a placed Mirror to flip it.' },
  splitter: { name: 'Splitter', short: 'Splitter', desc: 'The beam goes straight and a branch turns right.' },
  prism:    { name: 'Prism',    short: 'Prism',    desc: 'White light splits into Rose (left) and Aqua (right). Colored light passes straight.' },
  trident:  { name: 'Trident',  short: 'Trident',  desc: 'The beam goes straight and branches left and right.' },
  kaleido:  { name: 'Kaleido',  short: 'Kaleido',  desc: 'White light goes straight and splits into Rose (left) and Aqua (right).' },
};
export const CRYSTAL_ORDER = ['mirror', 'splitter', 'prism', 'trident', 'kaleido'];
export const BASE_POOL = { mirror: 3, splitter: 2, prism: 1, trident: 0, kaleido: 0 };

export const RARITY_WEIGHT = { common: 3, uncommon: 2, rare: 1.2 };

export const CHARMS = [
  { id: 'mirror+',    name: 'Spare Mirror',   rarity: 'common',   kind: 'crystal', stack: true,  crystal: 'mirror',   desc: '+1 Mirror in every kit.' },
  { id: 'splitter+',  name: 'Spare Splitter', rarity: 'common',   kind: 'crystal', stack: true,  crystal: 'splitter', desc: '+1 Splitter in every kit.' },
  { id: 'prism+',     name: 'Spare Prism',    rarity: 'uncommon', kind: 'crystal', stack: true,  crystal: 'prism',    desc: '+1 Prism in every kit.' },
  { id: 'trident',    name: 'Trident',        rarity: 'uncommon', kind: 'crystal', stack: true,  crystal: 'trident',  desc: '+1 Trident in every kit. Forks the beam left, straight and right.' },
  { id: 'kaleido',    name: 'Kaleido',        rarity: 'rare',     kind: 'crystal', stack: true,  crystal: 'kaleido',  desc: '+1 Kaleido in every kit. White light keeps going and splits into Rose and Aqua.' },
  { id: 'twinfork',   name: 'Twin Fork',      rarity: 'rare',     kind: 'beam',    stack: false, desc: 'Splitters also branch to the left.' },
  { id: 'prismheart', name: 'Prism Heart',    rarity: 'rare',     kind: 'beam',    stack: false, desc: 'Prisms also split colored beams into two beams of the same color.' },
  { id: 'tunneler',   name: 'Tunneler',       rarity: 'uncommon', kind: 'beam',    stack: false, desc: 'Each beam passes through one rock.' },
  { id: 'echo',       name: 'Echo',           rarity: 'rare',     kind: 'beam',    stack: false, desc: 'A woken glowling wakes its same-color neighbors.' },
  { id: 'thrifty',    name: 'Thrifty',        rarity: 'uncommon', kind: 'kit',     stack: false, desc: 'The first crystal you spend each order returns to your kit.' },
  { id: 'scout',      name: 'Scout',          rarity: 'common',   kind: 'info',    stack: false, desc: 'Veiled buds show their color at the start of each order.' },
];
export const CHARM_BY_ID = Object.fromEntries(CHARMS.map((c) => [c.id, c]));

export const CRITIC_ORDER = ['snob', 'minimalist', 'fading', 'heavy'];
export function criticKitCap(night) { return 3 + night; }      // 4, 5, 6
export function criticRange(night) { return 8 - night; }       // 7, 6, 5
export const CRITIC_ROCKS = 3;

export const CRITICS = {
  snob: {
    id: 'snob', name: 'Puff the Snob', title: 'The Snob', tone: '#ff9a7a',
    art: { shape: 'puffer', body: '#ffb0a0', belly: '#ffe3d6', fin: '#ff7f6a', monocle: true, bow: true },
    taunt: 'One shot. Show me something worth my time.',
    rule: () => 'One shot only. Make it count.',
    hints: () => ['Splitters and Prisms let one shot reach many glowlings.', 'Check the preview before you fire.'],
  },
  minimalist: {
    id: 'minimalist', name: 'Tilda the Minimalist', title: 'The Minimalist', tone: '#8fe0a8',
    art: { shape: 'turtle', body: '#8fd18f', belly: '#e6f5c9', fin: '#5fa86a', glasses: true },
    taunt: 'I have seen it all, dear. Do more with less.',
    rule: (night) => `Your kit holds only ${criticKitCap(night)} crystals.`,
    hints: (night) => [`Prisms and Splitters do more with fewer crystals.`, `Line glowlings up along one beam.`],
  },
  fading: {
    id: 'fading', name: 'Jelli the Fading', title: 'The Fading', tone: '#c9a8ff',
    art: { shape: 'jelly', body: '#c9a8ff', belly: '#f0e6ff', fin: '#9a7ae0' },
    taunt: 'I am fading, dear. Hurry the light along.',
    rule: (night) => `Your beam fades after ${criticRange(night)} cells.`,
    hints: (night) => ['Place crystals close to the lamp.', 'Splitters branch before the beam fades.'],
  },
  heavy: {
    id: 'heavy', name: 'Boulder the Heavy', title: 'The Heavy', tone: '#8fb0ff',
    art: { shape: 'whale', body: '#6f8fd8', belly: '#c9d8ff', fin: '#4a6ab8' },
    taunt: 'Hmph. The seabed is crowded tonight.',
    rule: () => `${CRITIC_ROCKS} extra rocks block the seabed.`,
    hints: () => ['Rocks only block beams. Crystals can go around them.', 'Look for open lanes between the rocks.'],
  },
};

export const TIDES = [
  { name: 'Sunlit Shallows', short: 'Shallows' },
  { name: 'Kelp Meadow', short: 'Kelp' },
  { name: 'Coral Steps', short: 'Coral' },
  { name: 'The Blue Dark', short: 'Blue Dark' },
];

export const VISITORS = [
  { name: 'Pip the Hermit Crab', text: 'My little ones cannot sleep without their glow.', art: { shape: 'crab', body: '#ff9a6b', belly: '#ffe0cc', fin: '#e06a3a', shell: true } },
  { name: 'Nori the Sea Otter', text: 'Light up the reef! I am hosting tonight.', art: { shape: 'otter', body: '#c98a5a', belly: '#f5dfc4', fin: '#9a6238', whiskers: true } },
  { name: 'Bubbles the Clownfish', text: 'Bet you cannot wake them all in one go!', art: { shape: 'fish', body: '#ff8a4a', belly: '#fff0e0', fin: '#ff6a2a', stripes: true } },
  { name: 'Grandma Coral', text: 'Back in my day we had one mirror. And we liked it.', art: { shape: 'coral', body: '#ff7f9e', belly: '#ffd6e0', fin: '#d95a7a', glasses: true } },
  { name: 'Ink the Squid', text: 'I will be watching. Do not waste a crystal.', art: { shape: 'squid', body: '#b79bff', belly: '#e9e0ff', fin: '#8a6ae0' } },
  { name: 'Sandy the Starfish', text: 'Five arms, five glow-buds. Coincidence?', art: { shape: 'star', body: '#ffb86b', belly: '#ffe6c4', fin: '#e08a3a' } },
  { name: 'Mochi the Pufferfish', text: 'Hmph. Make it pretty.', art: { shape: 'puffer', body: '#ffe08a', belly: '#fff6d6', fin: '#e0b04a' } },
  { name: 'Lumen the Lanternfish', text: 'You are the second-best lamp I know.', art: { shape: 'fish', body: '#4a7fa8', belly: '#bfe6ff', fin: '#2f5f88', lure: true } },
  { name: 'Pearl the Oyster', text: 'Something shiny, if you please.', art: { shape: 'oyster', body: '#d9c7ff', belly: '#f6f0ff', fin: '#a890e0' } },
  { name: 'Fin the Dolphin', text: 'Quick, quick! The tide is turning!', art: { shape: 'dolphin', body: '#7fc8ff', belly: '#e0f4ff', fin: '#4a9fe0' } },
  { name: 'Crumb the Crab', text: 'I found a shiny thing. Can you light it?', art: { shape: 'crab', body: '#ff7a6b', belly: '#ffd6cc', fin: '#d04a3a' } },
  { name: 'Wisp the Seahorse', text: 'Gently now. The buds are shy.', art: { shape: 'seahorse', body: '#8ff0c8', belly: '#e0fff2', fin: '#4fc89a' } },
];

export const STAMPS = [
  { id: 'first_night', name: 'First Light',    glyph: 'shell', desc: 'Clear Night 1.' },
  { id: 'oneshot',     name: 'One Breath',     glyph: 'bolt',  desc: 'Clear an order in one shot.' },
  { id: 'combo',       name: 'Chain of Light', glyph: 'star',  desc: 'Wake 3 glowlings in one shot.' },
  { id: 'veiled',      name: 'Veilbreaker',    glyph: 'eye',   desc: 'Wake 3 veiled buds.' },
  { id: 'big_night',   name: 'Big Night',      glyph: 'pearl', desc: 'Score 1,500 in one night.' },
  { id: 'abyss',       name: 'Into the Abyss', glyph: 'wave',  desc: 'Clear Night 3.' },
];
export const BIG_NIGHT_SCORE = 1500;

// Scoring constants.
export const SCORE = {
  glowling: 10, combo: 5, veiled: 5, clear: 20, unused: 5, oneShot: 15, critic: 25,
};
