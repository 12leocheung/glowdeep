// GLOWDEEP — SVG art: glowlings, crystals, lamp, rocks, charms, stamps, visitor avatars.
import { COLORS, CRYSTALS, CHARMS, STAMPS } from './data.js';

const C = {
  cyan: '#5fe3ff', rose: '#ff7ab8', pearl: '#fff1cf', gold: '#ffd166',
  ink: '#071a2b', deep: '#0b2a40', teal: '#1b6b7a', white: '#f2fbff',
};

// ---------------------------------------------------------------------------
// Glowlings
// ---------------------------------------------------------------------------
export function glowlingSvg(g, opts = {}) {
  const col = COLORS[g.color] || COLORS.pearl;
  const hidden = g.veiled && !g.revealed && !g.awake;
  const awake = g.awake || opts.forceAwake;
  const hex = hidden ? '#9fb6d8' : col.hex;
  const glow = hidden ? '#7f9cc4' : col.glow;
  if (awake) {
    const petals = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 60;
      petals.push(`<ellipse cx="50" cy="24" rx="12" ry="20" fill="${hex}" opacity="${i % 2 ? 0.82 : 0.95}" transform="rotate(${a} 50 50)"/>`);
    }
    return `<svg viewBox="0 0 100 100" class="gl-svg gl-awake" aria-hidden="true">
      <circle cx="50" cy="50" r="40" fill="${glow}" opacity=".22" class="gl-halo"/>
      <g class="gl-petals">${petals.join('')}</g>
      <circle cx="50" cy="50" r="19" fill="#fffdf4"/>
      <circle cx="50" cy="50" r="13" fill="${hex}"/>
      <path d="M42 49q3 -4 6 0M52 49q3 -4 6 0" stroke="#0a2233" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M45 56q5 4 10 0" stroke="#0a2233" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="24" cy="26" r="3" fill="#fff" opacity=".9" class="gl-spark"/>
      <circle cx="78" cy="70" r="2.2" fill="#fff" opacity=".8" class="gl-spark"/>
    </svg>`;
  }
  // Sleeping bud (or veiled bud)
  const pips = hidden && Array.isArray(g.possible)
    ? g.possible.map((c, i) => `<circle cx="${50 + (i - (g.possible.length - 1) / 2) * 16}" cy="90" r="5" fill="${COLORS[c].hex}" stroke="#071a2b" stroke-width="1.6"/>`).join('')
    : '';
  const veil = hidden
    ? `<path d="M22 58q28 -26 56 0q-6 26 -28 30q-22 -4 -28 -30z" fill="rgba(180,205,240,.22)" stroke="rgba(210,230,255,.55)" stroke-width="2" stroke-dasharray="4 4"/>
       <text x="50" y="62" text-anchor="middle" font-size="30" font-weight="800" fill="#dbe9ff" font-family="Outfit, sans-serif">?</text>`
    : `<path d="M50 22c14 10 22 24 22 38a22 22 0 0 1 -44 0c0 -14 8 -28 22 -38z" fill="${hex}" opacity=".92"/>
       <path d="M50 22c14 10 22 24 22 38a22 22 0 0 1 -22 22z" fill="#071a2b" opacity=".14"/>
       <path d="M36 56q5 5 10 0M54 56q5 5 10 0" stroke="#0a2233" stroke-width="2.8" fill="none" stroke-linecap="round"/>
       <path d="M46 68q4 3 8 0" stroke="#0a2233" stroke-width="2.2" fill="none" stroke-linecap="round"/>
       <path d="M64 20l4 -6M70 26l6 -4" stroke="#dff4ff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
  return `<svg viewBox="0 0 100 100" class="gl-svg ${hidden ? 'gl-veiled' : 'gl-asleep'}" aria-hidden="true">
    <circle cx="50" cy="54" r="34" fill="${glow}" opacity="${hidden ? 0.12 : 0.2}" class="gl-halo"/>
    ${veil}
    ${pips}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Crystals
// ---------------------------------------------------------------------------
function arrowHead(x, y, ang, color, size = 7) {
  const a = (ang * Math.PI) / 180;
  const x1 = x - Math.cos(a - 0.5) * size, y1 = y - Math.sin(a - 0.5) * size;
  const x2 = x - Math.cos(a + 0.5) * size, y2 = y - Math.sin(a + 0.5) * size;
  return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x} ${y}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function crystalSvg(type, rot = 0) {
  if (type === 'mirror') {
    return `<svg viewBox="0 0 100 100" class="cr-svg cr-mirror" aria-hidden="true">
      <rect x="13" y="13" width="74" height="74" rx="22" fill="rgba(95,227,255,.10)" stroke="rgba(160,240,255,.55)" stroke-width="3"/>
      <g transform="rotate(${rot * 90} 50 50)">
        <line x1="27" y1="73" x2="73" y2="27" stroke="#eaffff" stroke-width="10" stroke-linecap="round"/>
        <line x1="27" y1="73" x2="73" y2="27" stroke="#5fe3ff" stroke-width="3.5" stroke-linecap="round" opacity=".85"/>
        <circle cx="73" cy="27" r="5" fill="#fff"/>
        <circle cx="27" cy="73" r="3.5" fill="#bff3ff"/>
      </g>
    </svg>`;
  }
  if (type === 'splitter') {
    return `<svg viewBox="0 0 100 100" class="cr-svg cr-splitter" aria-hidden="true">
      <rect x="13" y="13" width="74" height="74" rx="22" fill="rgba(95,227,255,.08)" stroke="rgba(160,240,255,.45)" stroke-width="3"/>
      <path d="M12 50H50" stroke="#f2fbff" stroke-width="6" stroke-linecap="round"/>
      <path d="M50 50H86" stroke="#f2fbff" stroke-width="6" stroke-linecap="round"/>
      <path d="M50 50V84" stroke="#5fe3ff" stroke-width="6" stroke-linecap="round"/>
      ${arrowHead(88, 50, 0, '#f2fbff')}${arrowHead(50, 86, 90, '#5fe3ff')}
      <path d="M50 34l14 16l-14 16l-14 -16z" fill="#bff3ff" stroke="#fff" stroke-width="2.5"/>
    </svg>`;
  }
  if (type === 'trident') {
    return `<svg viewBox="0 0 100 100" class="cr-svg cr-trident" aria-hidden="true">
      <rect x="13" y="13" width="74" height="74" rx="22" fill="rgba(255,209,102,.08)" stroke="rgba(255,224,150,.5)" stroke-width="3"/>
      <path d="M12 50H50" stroke="#f2fbff" stroke-width="6" stroke-linecap="round"/>
      <path d="M50 50H86M50 50L50 16M50 50L50 84" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>
      ${arrowHead(88, 50, 0, '#ffd166')}${arrowHead(50, 14, -90, '#ffd166')}${arrowHead(50, 86, 90, '#ffd166')}
      <path d="M50 36l12 14l-12 14l-12 -14z" fill="#ffe6a8" stroke="#fff" stroke-width="2.5"/>
    </svg>`;
  }
  if (type === 'prism') {
    return `<svg viewBox="0 0 100 100" class="cr-svg cr-prism" aria-hidden="true">
      <rect x="13" y="13" width="74" height="74" rx="22" fill="rgba(255,122,184,.08)" stroke="rgba(255,170,215,.5)" stroke-width="3"/>
      <path d="M10 50H40" stroke="#f2fbff" stroke-width="6" stroke-linecap="round"/>
      <path d="M50 24L78 72H22z" fill="rgba(242,251,255,.22)" stroke="#f2fbff" stroke-width="4" stroke-linejoin="round"/>
      <path d="M62 46L88 26" stroke="#ff7ab8" stroke-width="6" stroke-linecap="round"/>
      <path d="M62 54L88 74" stroke="#5fe3ff" stroke-width="6" stroke-linecap="round"/>
      ${arrowHead(90, 24, -35, '#ff7ab8')}${arrowHead(90, 76, 35, '#5fe3ff')}
    </svg>`;
  }
  if (type === 'kaleido') {
    return `<svg viewBox="0 0 100 100" class="cr-svg cr-kaleido" aria-hidden="true">
      <rect x="13" y="13" width="74" height="74" rx="22" fill="rgba(201,168,255,.10)" stroke="rgba(220,195,255,.55)" stroke-width="3"/>
      <path d="M10 50H36" stroke="#f2fbff" stroke-width="6" stroke-linecap="round"/>
      <path d="M50 22l24 14v28L50 78L26 64V36z" fill="rgba(242,251,255,.18)" stroke="#f2fbff" stroke-width="4" stroke-linejoin="round"/>
      <path d="M50 50H88" stroke="#f2fbff" stroke-width="6" stroke-linecap="round"/>
      <path d="M58 44L86 24" stroke="#ff7ab8" stroke-width="6" stroke-linecap="round"/>
      <path d="M58 56L86 76" stroke="#5fe3ff" stroke-width="6" stroke-linecap="round"/>
      ${arrowHead(90, 50, 0, '#f2fbff')}${arrowHead(88, 22, -35, '#ff7ab8')}${arrowHead(88, 78, 35, '#5fe3ff')}
    </svg>`;
  }
  return '';
}

export function lampSvg(dir = 1) {
  const deg = (dir - 1) * 90;
  return `<svg viewBox="0 0 100 100" class="lamp-svg" aria-hidden="true">
    <g transform="rotate(${deg} 50 50)">
      <circle cx="50" cy="50" r="40" fill="#5fe3ff" opacity=".14"/>
      <rect x="30" y="30" width="40" height="40" rx="14" fill="#123a52" stroke="#ffd166" stroke-width="4"/>
      <circle cx="50" cy="50" r="13" fill="#fff6d8"/>
      <circle cx="50" cy="50" r="8" fill="#ffd166"/>
      <path d="M64 50H92" stroke="#fff1cf" stroke-width="6" stroke-linecap="round"/>
      <path d="M84 42L94 50L84 58" stroke="#fff1cf" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="30" cy="30" r="4" fill="#ffd166"/><circle cx="70" cy="30" r="4" fill="#ffd166"/>
      <circle cx="30" cy="70" r="4" fill="#ffd166"/><circle cx="70" cy="70" r="4" fill="#ffd166"/>
    </g>
  </svg>`;
}

export function rockSvg() {
  return `<svg viewBox="0 0 100 100" class="rock-svg" aria-hidden="true">
    <path d="M18 76L26 42L44 24L68 28L84 50L80 76z" fill="#1d3b55" stroke="#3f6f8f" stroke-width="3" stroke-linejoin="round"/>
    <path d="M44 24L50 48L26 42z" fill="#2c5675" opacity=".9"/>
    <path d="M50 48L68 28L84 50L62 60z" fill="#16324a" opacity=".8"/>
    <path d="M50 48L62 60L58 76L40 76L34 58z" fill="#24486a" opacity=".7"/>
    <circle cx="38" cy="64" r="3" fill="#5fe3ff" opacity=".5"/><circle cx="70" cy="66" r="2.4" fill="#ffd166" opacity=".5"/>
  </svg>`;
}

// ---------------------------------------------------------------------------
// Charms and stamps
// ---------------------------------------------------------------------------
const CHARM_GLYPH = {
  'mirror+': (c) => `<g transform="rotate(-35 32 32)"><line x1="16" y1="48" x2="48" y2="16" stroke="#eaffff" stroke-width="8" stroke-linecap="round"/><line x1="16" y1="48" x2="48" y2="16" stroke="#5fe3ff" stroke-width="3" stroke-linecap="round"/></g><circle cx="48" cy="48" r="12" fill="#0b2a40" stroke="#ffd166" stroke-width="3"/><path d="M48 42v12M42 48h12" stroke="#ffd166" stroke-width="3.4" stroke-linecap="round"/>`,
  'splitter+': () => `<path d="M8 32H30M30 32H56M30 32V54" stroke="#f2fbff" stroke-width="5" stroke-linecap="round"/><path d="M30 20l10 12l-10 12l-10 -12z" fill="#bff3ff" stroke="#fff" stroke-width="2"/><circle cx="50" cy="50" r="10" fill="#0b2a40" stroke="#ffd166" stroke-width="3"/><path d="M50 45v10M45 50h10" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>`,
  'prism+': () => `<path d="M8 32H22" stroke="#f2fbff" stroke-width="5" stroke-linecap="round"/><path d="M32 14L52 48H12z" fill="rgba(242,251,255,.22)" stroke="#f2fbff" stroke-width="3.4" stroke-linejoin="round"/><path d="M40 30L56 18" stroke="#ff7ab8" stroke-width="5" stroke-linecap="round"/><path d="M40 36L56 48" stroke="#5fe3ff" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="52" r="9" fill="#0b2a40" stroke="#ffd166" stroke-width="3"/><path d="M52 47v10M47 52h10" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>`,
  'trident': () => `<path d="M8 32H30M30 32H56M30 32V10M30 32V54" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/><path d="M30 20l9 12l-9 12l-9 -12z" fill="#ffe6a8" stroke="#fff" stroke-width="2"/>`,
  'kaleido': () => `<path d="M8 32H24" stroke="#f2fbff" stroke-width="5" stroke-linecap="round"/><path d="M32 12l16 10v20L32 52L16 42V22z" fill="rgba(242,251,255,.18)" stroke="#f2fbff" stroke-width="3.4" stroke-linejoin="round"/><path d="M36 32H56M38 26L54 14M38 38L54 50" stroke="#ff7ab8" stroke-width="4.4" stroke-linecap="round"/><path d="M38 38L54 50" stroke="#5fe3ff" stroke-width="4.4" stroke-linecap="round"/>`,
  'twinfork': () => `<path d="M8 32H30M30 32H56M30 32V10M30 32V54" stroke="#5fe3ff" stroke-width="5" stroke-linecap="round"/><path d="M30 20l9 12l-9 12l-9 -12z" fill="#bff3ff" stroke="#fff" stroke-width="2"/><path d="M48 12l8 8M48 52l8 -8" stroke="#ffd166" stroke-width="3.4" stroke-linecap="round"/>`,
  'prismheart': () => `<path d="M32 14L52 48H12z" fill="rgba(255,122,184,.25)" stroke="#ff9ad0" stroke-width="3.4" stroke-linejoin="round"/><path d="M32 30c-4 -6 -12 -2 -8 5l8 8l8 -8c4 -7 -4 -11 -8 -5z" fill="#ff7ab8"/><path d="M40 30L56 18M40 36L56 48" stroke="#ff9ad0" stroke-width="4.4" stroke-linecap="round"/>`,
  'tunneler': () => `<path d="M8 32H56" stroke="#f2fbff" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 5"/><path d="M22 46L28 20L42 14L52 28L48 48z" fill="#1d3b55" stroke="#3f6f8f" stroke-width="3" stroke-linejoin="round"/><path d="M8 32H56" stroke="#5fe3ff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
  'echo': () => `<circle cx="32" cy="32" r="10" fill="#fff1cf"/><circle cx="32" cy="32" r="5" fill="#ffd166"/><circle cx="32" cy="32" r="18" fill="none" stroke="#5fe3ff" stroke-width="3" opacity=".8"/><circle cx="32" cy="32" r="26" fill="none" stroke="#5fe3ff" stroke-width="2.4" opacity=".45"/>`,
  'thrifty': () => `<path d="M32 10l14 12l-6 26H24l-6 -26z" fill="#bff3ff" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><path d="M46 40a16 16 0 1 1 -6 -22" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/><path d="M40 12l8 6l-9 5" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  'scout': () => `<path d="M6 32q26 -24 52 0q-26 24 -52 0z" fill="rgba(95,227,255,.14)" stroke="#5fe3ff" stroke-width="3.4"/><circle cx="32" cy="32" r="10" fill="#fff1cf"/><circle cx="32" cy="32" r="5" fill="#0b2a40"/><circle cx="35" cy="29" r="2" fill="#fff"/>`,
};

export function charmSvg(id) {
  const ch = CHARMS.find((c) => c.id === id);
  const fn = CHARM_GLYPH[id];
  const ring = ch ? { common: '#8fe0ff', uncommon: '#ffd166', rare: '#ff9ad0' }[ch.rarity] : '#8fe0ff';
  return `<svg viewBox="0 0 64 64" class="charm-svg" aria-hidden="true">
    <circle cx="32" cy="32" r="29" fill="rgba(8,32,50,.85)" stroke="${ring}" stroke-width="2.6"/>
    ${fn ? fn() : ''}
  </svg>`;
}

const STAMP_GLYPH = {
  shell: `<path d="M32 50c-12 0 -20 -8 -20 -18c0 -10 9 -18 20 -18s20 8 20 18c0 10 -8 18 -20 18z" fill="#ffe6c4" stroke="#ffd166" stroke-width="3"/><path d="M32 16v34M22 20l6 30M42 20l-6 30" stroke="#e0a04a" stroke-width="2.6" stroke-linecap="round"/>`,
  bolt: `<path d="M36 8L16 36h12l-4 20l20 -28H32z" fill="#ffd166" stroke="#fff1cf" stroke-width="2.4" stroke-linejoin="round"/>`,
  star: `<path d="M32 8l7 15l16 2l-12 11l3 16l-14 -8l-14 8l3 -16l-12 -11l16 -2z" fill="#fff1cf" stroke="#ffd166" stroke-width="2.6" stroke-linejoin="round"/>`,
  eye: `<path d="M8 32q24 -22 48 0q-24 22 -48 0z" fill="rgba(95,227,255,.2)" stroke="#5fe3ff" stroke-width="3"/><circle cx="32" cy="32" r="9" fill="#fff1cf"/><circle cx="32" cy="32" r="4.4" fill="#0b2a40"/>`,
  pearl: `<circle cx="32" cy="32" r="18" fill="#fff1cf" stroke="#ffd166" stroke-width="3"/><circle cx="26" cy="26" r="5" fill="#fff"/><path d="M14 46q18 10 36 0" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>`,
  wave: `<path d="M8 26q8 -10 16 0t16 0t16 0M8 38q8 -10 16 0t16 0t16 0" fill="none" stroke="#5fe3ff" stroke-width="4" stroke-linecap="round"/>`,
};

export function stampSvg(id, owned = true) {
  const st = STAMPS.find((s) => s.id === id);
  return `<svg viewBox="0 0 64 64" class="stamp-svg ${owned ? 'owned' : 'locked'}" aria-hidden="true">
    <circle cx="32" cy="32" r="29" fill="${owned ? 'rgba(12,44,66,.95)' : 'rgba(10,26,42,.7)'}" stroke="${owned ? '#ffd166' : '#2a4a63'}" stroke-width="3"/>
    <circle cx="32" cy="32" r="24" fill="none" stroke="${owned ? 'rgba(255,209,102,.4)' : 'rgba(60,90,115,.4)'}" stroke-width="1.6" stroke-dasharray="2 4"/>
    <g opacity="${owned ? 1 : 0.28}">${st ? STAMP_GLYPH[st.glyph] || '' : ''}</g>
  </svg>`;
}

// ---------------------------------------------------------------------------
// Visitor avatars (parametric creatures, 120 x 120)
// ---------------------------------------------------------------------------
function eyes(cx, cy, gap, r = 5, color = '#0a2233') {
  return `<circle cx="${cx - gap}" cy="${cy}" r="${r}" fill="${color}"/><circle cx="${cx + gap}" cy="${cy}" r="${r}" fill="${color}"/>
    <circle cx="${cx - gap + 1.6}" cy="${cy - 1.6}" r="${r * 0.36}" fill="#fff"/><circle cx="${cx + gap + 1.6}" cy="${cy - 1.6}" r="${r * 0.36}" fill="#fff"/>`;
}
function smile(cx, cy, w = 8, color = '#0a2233') {
  return `<path d="M${cx - w} ${cy}q${w} ${w * 0.8} ${w * 2} 0" stroke="${color}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
}

export function avatarSvg(art) {
  const b = art.body || '#7fc8ff', l = art.belly || '#e0f4ff', f = art.fin || '#4a9fe0';
  const shape = art.shape;
  let inner = '';
  if (shape === 'fish') {
    inner = `
      <path d="M18 62L4 44v36z" fill="${f}"/>
      <path d="M50 34q10 -18 24 -6q-8 8 -8 16z" fill="${f}"/>
      <ellipse cx="62" cy="64" rx="40" ry="26" fill="${b}"/>
      <path d="M40 82q22 10 46 0q-8 10 -24 10t-22 -10z" fill="${l}" opacity=".85"/>
      ${art.stripes ? `<path d="M48 40v46M62 38v50M76 42v42" stroke="#fff" stroke-width="6" opacity=".75" stroke-linecap="round"/>` : ''}
      ${art.lure ? `<path d="M56 38q-4 -24 14 -26" fill="none" stroke="${f}" stroke-width="4" stroke-linecap="round"/><circle cx="72" cy="12" r="8" fill="#fff1cf"/><circle cx="72" cy="12" r="14" fill="#ffd166" opacity=".3"/>` : ''}
      ${eyes(76, 60, 8, 5.4)}${smile(80, 72, 7)}`;
  } else if (shape === 'puffer') {
    const spikes = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; spikes.push(`<path d="M${60 + Math.cos(a) * 34} ${62 + Math.sin(a) * 34}L${60 + Math.cos(a) * 46} ${62 + Math.sin(a) * 46}" stroke="${f}" stroke-width="6" stroke-linecap="round"/>`); }
    inner = `${spikes.join('')}
      <circle cx="60" cy="62" r="36" fill="${b}"/>
      <ellipse cx="60" cy="74" rx="24" ry="18" fill="${l}" opacity=".8"/>
      <path d="M30 58q-14 -4 -16 8q10 2 18 0z" fill="${f}"/><path d="M90 58q14 -4 16 8q-10 2 -18 0z" fill="${f}"/>
      ${eyes(60, 56, 12, 6)}${smile(60, 68, 6)}
      ${art.monocle ? `<circle cx="72" cy="56" r="12" fill="rgba(255,255,255,.16)" stroke="#ffd166" stroke-width="3"/><path d="M82 64q10 8 6 20" fill="none" stroke="#ffd166" stroke-width="2.4"/>` : ''}
      ${art.bow ? `<path d="M60 88l-12 -7v14zM60 88l12 -7v14z" fill="#ff7ab8" stroke="#ffd166" stroke-width="2"/><circle cx="60" cy="88" r="4" fill="#ffd166"/>` : ''}`;
  } else if (shape === 'crab') {
    inner = `
      <path d="M28 70l-14 10M28 78l-12 14M92 70l14 10M92 78l12 14" stroke="${f}" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="60" cy="70" rx="34" ry="24" fill="${b}"/>
      <ellipse cx="60" cy="78" rx="22" ry="12" fill="${l}" opacity=".8"/>
      <path d="M26 58q-18 -14 -22 4q8 12 22 6z" fill="${f}"/><path d="M94 58q18 -14 22 4q-8 12 -22 6z" fill="${f}"/>
      <path d="M44 48v-12M76 48v-12" stroke="${f}" stroke-width="5" stroke-linecap="round"/>
      ${eyes(60, 36, 16, 6)}${smile(60, 72, 8)}
      ${art.shell ? `<path d="M40 44q20 -30 40 0q-20 10 -40 0z" fill="#ffd166" stroke="#e0a04a" stroke-width="3"/><path d="M50 40q10 -14 20 0" fill="none" stroke="#e0a04a" stroke-width="2.6"/>` : ''}`;
  } else if (shape === 'otter') {
    inner = `
      <ellipse cx="60" cy="88" rx="30" ry="24" fill="${b}"/>
      <ellipse cx="60" cy="94" rx="18" ry="14" fill="${l}" opacity=".85"/>
      <circle cx="60" cy="48" r="30" fill="${b}"/>
      <circle cx="34" cy="28" r="10" fill="${b}"/><circle cx="86" cy="28" r="10" fill="${b}"/>
      <circle cx="34" cy="28" r="5" fill="${l}"/><circle cx="86" cy="28" r="5" fill="${l}"/>
      <ellipse cx="60" cy="58" rx="16" ry="12" fill="${l}"/>
      <ellipse cx="60" cy="52" rx="6" ry="4.4" fill="#0a2233"/>
      ${eyes(60, 42, 12, 5)}${smile(60, 62, 6)}
      ${art.whiskers ? `<path d="M40 58l-14 -4M40 64l-14 4M80 58l14 -4M80 64l14 4" stroke="#fff" stroke-width="2" opacity=".7" stroke-linecap="round"/>` : ''}
      <circle cx="46" cy="96" r="7" fill="${f}"/><circle cx="74" cy="96" r="7" fill="${f}"/>`;
  } else if (shape === 'coral') {
    inner = `
      <path d="M60 104V64M60 76L40 56V34M60 70L82 50V28M40 56L28 48M82 50L94 42M60 64V40" stroke="${b}" stroke-width="12" stroke-linecap="round" fill="none"/>
      <path d="M60 104V64M60 76L40 56V34M60 70L82 50V28" stroke="${f}" stroke-width="4" stroke-linecap="round" fill="none" opacity=".5"/>
      <circle cx="40" cy="30" r="9" fill="${b}"/><circle cx="82" cy="24" r="9" fill="${b}"/><circle cx="60" cy="36" r="9" fill="${b}"/>
      <circle cx="28" cy="46" r="7" fill="${l}"/><circle cx="94" cy="40" r="7" fill="${l}"/>
      ${eyes(60, 72, 10, 5)}${smile(60, 82, 6)}
      ${art.glasses ? `<circle cx="50" cy="72" r="10" fill="rgba(255,255,255,.18)" stroke="#ffd166" stroke-width="2.6"/><circle cx="70" cy="72" r="10" fill="rgba(255,255,255,.18)" stroke="#ffd166" stroke-width="2.6"/><path d="M60 72h0" stroke="#ffd166" stroke-width="2.6"/>` : ''}`;
  } else if (shape === 'squid') {
    inner = `
      <path d="M60 10q30 14 26 46q-4 16 -26 16q-22 0 -26 -16q-4 -32 26 -46z" fill="${b}"/>
      <path d="M36 72q-8 14 2 26M50 74q-6 14 2 24M70 74q6 14 -2 24M84 72q8 14 -2 26" stroke="${f}" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M40 30q20 -10 40 0" stroke="${l}" stroke-width="5" fill="none" opacity=".5" stroke-linecap="round"/>
      ${eyes(60, 54, 13, 7)}${smile(60, 66, 6)}`;
  } else if (shape === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 22 : 46; pts.push(`${(60 + Math.cos(a) * r).toFixed(1)},${(62 + Math.sin(a) * r).toFixed(1)}`); }
    inner = `<polygon points="${pts.join(' ')}" fill="${b}" stroke="${f}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="60" cy="62" r="20" fill="${l}" opacity=".35"/>
      ${eyes(60, 58, 10, 5.4)}${smile(60, 68, 6)}`;
  } else if (shape === 'oyster') {
    inner = `
      <path d="M14 74q46 -58 92 0q-46 26 -92 0z" fill="${b}" stroke="${f}" stroke-width="4"/>
      <path d="M30 72q30 -34 60 0" fill="none" stroke="${f}" stroke-width="3" opacity=".6"/>
      <path d="M14 74q46 26 92 0q-10 20 -46 20t-46 -20z" fill="${l}"/>
      <circle cx="60" cy="70" r="14" fill="#fff6e6" stroke="#ffd166" stroke-width="3"/>
      <circle cx="55" cy="65" r="4" fill="#fff"/>
      ${eyes(60, 44, 9, 4.6)}${smile(60, 52, 5)}`;
  } else if (shape === 'dolphin') {
    inner = `
      <path d="M14 66q18 -36 56 -34q22 2 34 18q-16 26 -48 28q-28 2 -42 -12z" fill="${b}"/>
      <path d="M56 34q6 -20 22 -22q-2 14 -8 22z" fill="${f}"/>
      <path d="M28 74q-14 8 -22 4q10 -10 22 -12z" fill="${f}"/>
      <path d="M34 76q26 12 56 -2q-12 16 -34 16t-22 -14z" fill="${l}" opacity=".85"/>
      <path d="M96 50q8 2 10 8q-8 2 -14 0z" fill="${f}"/>
      ${eyes(74, 50, 8, 5)}${smile(82, 60, 6)}`;
  } else if (shape === 'seahorse') {
    inner = `
      <path d="M64 14q22 4 22 26q0 18 -14 30q-8 8 -2 18q6 10 -4 16q-12 6 -18 -4q-4 -8 2 -14" fill="none" stroke="${b}" stroke-width="18" stroke-linecap="round"/>
      <path d="M64 14q22 4 22 26q0 18 -14 30" fill="none" stroke="${f}" stroke-width="5" stroke-linecap="round" opacity=".5"/>
      <path d="M64 14l-10 -8l4 12l-12 -2l8 10z" fill="${f}"/>
      <path d="M46 46q-16 2 -18 10q12 4 22 0z" fill="${b}"/>
      <path d="M62 34q10 -10 18 0" fill="none" stroke="${f}" stroke-width="5" stroke-linecap="round"/>
      ${eyes(68, 34, 7, 4.6)}${smile(72, 42, 4)}`;
  } else if (shape === 'turtle') {
    inner = `
      <ellipse cx="60" cy="66" rx="42" ry="30" fill="${f}"/>
      <ellipse cx="60" cy="62" rx="34" ry="24" fill="${b}"/>
      <path d="M60 38v48M30 56h60M38 46l44 32M82 46l-44 32" stroke="${f}" stroke-width="3" opacity=".55"/>
      <circle cx="60" cy="26" r="16" fill="${b}"/>
      <ellipse cx="60" cy="30" rx="9" ry="7" fill="${l}"/>
      ${eyes(60, 24, 8, 4.6)}${smile(60, 32, 4)}
      <ellipse cx="22" cy="82" rx="12" ry="7" fill="${f}" transform="rotate(-20 22 82)"/>
      <ellipse cx="98" cy="82" rx="12" ry="7" fill="${f}" transform="rotate(20 98 82)"/>
      ${art.glasses ? `<circle cx="52" cy="24" r="8" fill="rgba(255,255,255,.2)" stroke="#ffd166" stroke-width="2.4"/><circle cx="68" cy="24" r="8" fill="rgba(255,255,255,.2)" stroke="#ffd166" stroke-width="2.4"/><path d="M60 24h0" stroke="#ffd166" stroke-width="2.4"/>` : ''}`;
  } else if (shape === 'jelly') {
    inner = `
      <path d="M18 62q0 -44 42 -44t42 44q-42 14 -84 0z" fill="${b}"/>
      <path d="M30 58q30 -30 60 0" fill="none" stroke="${l}" stroke-width="4" opacity=".5"/>
      <path d="M34 68q-6 16 2 28M48 72q-4 14 2 24M62 72q4 14 -2 24M76 68q6 16 -2 28" stroke="${f}" stroke-width="6" stroke-linecap="round" fill="none"/>
      ${eyes(60, 46, 12, 6)}${smile(60, 56, 6)}
      <circle cx="36" cy="54" r="5" fill="#ff7ab8" opacity=".5"/><circle cx="84" cy="54" r="5" fill="#ff7ab8" opacity=".5"/>`;
  } else if (shape === 'whale') {
    inner = `
      <path d="M12 66q10 -38 52 -36q34 2 40 26q-4 24 -40 28q-40 4 -52 -18z" fill="${b}"/>
      <path d="M16 72q30 18 66 6q-14 18 -40 18t-26 -24z" fill="${l}" opacity=".85"/>
      <path d="M96 54q10 -14 18 -10q-4 12 -10 18q8 6 10 16q-12 0 -20 -10z" fill="${f}"/>
      <path d="M44 76q10 6 22 4M40 82q12 6 26 4" stroke="${f}" stroke-width="2.6" fill="none" opacity=".6" stroke-linecap="round"/>
      <path d="M44 30q-2 -14 6 -18M44 30q6 -12 14 -12" stroke="#bff3ff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
      ${eyes(72, 56, 8, 5)}${smile(80, 66, 6)}`;
  } else {
    inner = `<circle cx="60" cy="62" r="36" fill="${b}"/>${eyes(60, 56, 12, 6)}${smile(60, 68, 7)}`;
  }
  return `<svg viewBox="0 0 120 120" class="avatar-svg" aria-hidden="true">${inner}</svg>`;
}

// ---------------------------------------------------------------------------
// Small UI icons
// ---------------------------------------------------------------------------
export const UI_ICONS = {
  soundOn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0 -7zM12 2.5l1.4 2.6l2.9 -0.6l0.6 2.9l2.6 1.4l-1.4 2.6l1.4 2.6l-2.6 1.4l-0.6 2.9l-2.9 -0.6L12 21.5l-1.4 -2.6l-2.9 0.6l-0.6 -2.9l-2.6 -1.4l1.4 -2.6l-1.4 -2.6l2.6 -1.4l0.6 -2.9l2.9 0.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  help: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.2 9.4a2.9 2.9 0 1 1 4.4 2.5c-1 .6 -1.6 1.1 -1.6 2.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.2" fill="currentColor"/></svg>`,
  lamp: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.4" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  fire: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 5 6 6.5 6 12a6 6 0 0 1 -12 0c0 -2.4 1.2 -4 2.8 -5.2c0.1 2.2 1 3.4 2.4 3.8c-0.4 -4 -0.6 -7.2 0.8 -10.6z" fill="currentColor"/></svg>`,
  home: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8 -7l8 7v9h-6v-6h-4v6H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
};

// ---------------------------------------------------------------------------
// Landing hero scene: a living deep-sea canvas
// ---------------------------------------------------------------------------
export class HeroScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 0; this.h = 0; this.dpr = 1;
    this.running = false;
    this.raf = 0;
    this.last = 0;
    this.time = 0;
    this.mode = { reduceMotion: false, juice: 1 };
    this.rnd = (() => { let s = 20261218; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    this.plankton = Array.from({ length: 70 }, () => ({ x: this.rnd(), y: this.rnd(), r: 0.6 + this.rnd() * 1.8, sp: 0.008 + this.rnd() * 0.02, ph: this.rnd() * 6.3, hue: this.rnd() }));
    this.bubbles = Array.from({ length: 16 }, () => ({ x: this.rnd(), y: this.rnd(), r: 2 + this.rnd() * 5, sp: 0.03 + this.rnd() * 0.05, ph: this.rnd() * 6.3 }));
    this.jellies = [
      { x: 0.16, y: 0.34, s: 1.0, ph: 0.2, col: '#c9a8ff' },
      { x: 0.78, y: 0.24, s: 0.72, ph: 2.1, col: '#ff9ad0' },
      { x: 0.6, y: 0.52, s: 0.55, ph: 4.0, col: '#7fe8ff' },
    ];
    this.fish = [
      { x: 0.1, y: 0.46, s: 1.0, sp: 0.022, dir: 1, col: '#2f6f9a', lure: '#ffd166' },
      { x: 0.86, y: 0.62, s: 0.7, sp: 0.016, dir: -1, col: '#3a7f8f', lure: '#5fe3ff' },
    ];
    this.glowlings = [
      { x: 0.14, y: 0.86, col: '#fff1cf', glow: '#ffd98a', ph: 0.4 },
      { x: 0.3, y: 0.9, col: '#ff8ac6', glow: '#ff5aa8', ph: 1.8 },
      { x: 0.47, y: 0.87, col: '#74e9ff', glow: '#2fd0ff', ph: 3.1 },
      { x: 0.66, y: 0.91, col: '#fff1cf', glow: '#ffd98a', ph: 4.4 },
      { x: 0.83, y: 0.87, col: '#ff8ac6', glow: '#ff5aa8', ph: 5.2 },
    ];
    this.kelp = Array.from({ length: 9 }, (_, i) => ({ x: 0.04 + i * 0.115 + (this.rnd() - 0.5) * 0.04, h: 0.16 + this.rnd() * 0.2, ph: this.rnd() * 6.3, w: 5 + this.rnd() * 5 }));
    this.obs = new ResizeObserver(() => this.resize());
    this.obs.observe(canvas);
    this._tick = this._tick.bind(this);
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this.running) this.draw(0);
  }
  setMode(m) { this.mode = { ...this.mode, ...m }; }
  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this._tick);
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  _tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const sp = this.mode.reduceMotion ? 0.25 : 1;
    this.time += dt * sp;
    this.draw(dt * sp);
    this.raf = requestAnimationFrame(this._tick);
  }
  draw(dt) {
    const { ctx, w, h } = this;
    if (!w || !h) return;
    const t = this.time;
    const j = this.mode.juice;
    // background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#04121f'); bg.addColorStop(0.45, '#072a3d'); bg.addColorStop(1, '#0a3a4a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // light shafts
    for (let i = 0; i < 5; i++) {
      const x = w * (0.08 + i * 0.2) + Math.sin(t * 0.2 + i * 1.7) * w * 0.03;
      const a = 0.05 + 0.035 * Math.sin(t * 0.35 + i * 2.1);
      const g = ctx.createLinearGradient(x, 0, x + w * 0.16, h * 0.9);
      g.addColorStop(0, `rgba(140,235,255,${Math.max(0, a)})`); g.addColorStop(1, 'rgba(140,235,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w * 0.07, 0); ctx.lineTo(x + w * 0.24, h * 0.92); ctx.lineTo(x + w * 0.08, h * 0.92); ctx.closePath(); ctx.fill();
    }
    // plankton
    const pn = Math.round(this.plankton.length * (j === 0 ? 0.4 : 1));
    for (let i = 0; i < pn; i++) {
      const p = this.plankton[i];
      const x = ((p.x + t * p.sp * 0.4) % 1) * w;
      const y = ((p.y - t * p.sp + Math.sin(t * 0.6 + p.ph) * 0.01 + 1) % 1) * h;
      const tw = 0.35 + 0.35 * Math.sin(t * 1.4 + p.ph);
      ctx.fillStyle = p.hue < 0.5 ? `rgba(95,227,255,${tw})` : p.hue < 0.8 ? `rgba(255,241,207,${tw})` : `rgba(255,122,184,${tw})`;
      ctx.beginPath(); ctx.arc(x, y, p.r * (0.8 + 0.3 * Math.sin(t + p.ph)), 0, 6.3); ctx.fill();
    }
    // jellyfish
    for (const jf of this.jellies) {
      const x = w * jf.x + Math.sin(t * 0.22 + jf.ph) * w * 0.035;
      const y = h * jf.y + Math.sin(t * 0.4 + jf.ph) * h * 0.03;
      const s = Math.min(w, h) * 0.085 * jf.s;
      const pulse = 1 + 0.08 * Math.sin(t * 1.6 + jf.ph);
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = jf.col; ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.ellipse(0, 0, s * pulse, s * 0.8 / pulse, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.strokeStyle = jf.col; ctx.lineWidth = Math.max(1.2, s * 0.06); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(0, 0, s * pulse, s * 0.8 / pulse, 0, Math.PI, 0); ctx.stroke();
      for (let k = 0; k < 5; k++) {
        const tx = (k - 2) * s * 0.36;
        ctx.beginPath(); ctx.moveTo(tx, 0);
        ctx.bezierCurveTo(tx + Math.sin(t * 1.8 + k + jf.ph) * s * 0.3, s * 0.5, tx - Math.sin(t * 1.5 + k) * s * 0.3, s * 0.9, tx + Math.sin(t * 1.7 + k * 2) * s * 0.25, s * 1.35);
        ctx.globalAlpha = 0.38; ctx.stroke();
      }
      ctx.restore();
    }
    // lanternfish
    for (const f of this.fish) {
      const x = (((f.x + t * f.sp * f.dir) % 1.2) + 1.2) % 1.2 * w - w * 0.1;
      const y = h * f.y + Math.sin(t * 0.8 + f.x * 9) * h * 0.02;
      const s = Math.min(w, h) * 0.05 * f.s;
      ctx.save(); ctx.translate(x, y); ctx.scale(f.dir, 1);
      ctx.fillStyle = f.col;
      ctx.beginPath(); ctx.ellipse(0, 0, s * 1.5, s * 0.8, 0, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-s * 1.3, 0); ctx.lineTo(-s * 2.2, -s * 0.7); ctx.lineTo(-s * 2.2, s * 0.7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eafcff'; ctx.beginPath(); ctx.arc(s * 0.7, -s * 0.15, s * 0.2, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#071a2b'; ctx.beginPath(); ctx.arc(s * 0.75, -s * 0.15, s * 0.1, 0, 6.3); ctx.fill();
      ctx.strokeStyle = f.col; ctx.lineWidth = Math.max(1, s * 0.12); ctx.beginPath(); ctx.moveTo(s * 0.9, -s * 0.5); ctx.quadraticCurveTo(s * 1.9, -s * 1.5, s * 2.3, -s * 0.9); ctx.stroke();
      const lg = ctx.createRadialGradient(s * 2.3, -s * 0.85, 0, s * 2.3, -s * 0.85, s * 1.1);
      lg.addColorStop(0, f.lure); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 2 + f.x * 5); ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(s * 2.3, -s * 0.85, s * 1.1, 0, 6.3); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(s * 2.3, -s * 0.85, s * 0.22, 0, 6.3); ctx.fill();
      ctx.restore();
    }
    // seabed
    const base = h * 0.84;
    ctx.fillStyle = '#0a2c3c';
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, base + h * 0.03);
    ctx.bezierCurveTo(w * 0.25, base - h * 0.04, w * 0.5, base + h * 0.05, w * 0.75, base - h * 0.01);
    ctx.bezierCurveTo(w * 0.88, base - h * 0.03, w * 0.96, base + h * 0.02, w, base + h * 0.01);
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(95,227,255,.06)';
    ctx.beginPath(); ctx.ellipse(w * 0.5, base + h * 0.04, w * 0.5, h * 0.05, 0, 0, 6.3); ctx.fill();
    // kelp
    for (const k of this.kelp) {
      const x = k.x * w, hh = k.h * h;
      ctx.strokeStyle = 'rgba(30,120,110,.55)'; ctx.lineWidth = k.w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, base + h * 0.03);
      ctx.bezierCurveTo(x + Math.sin(t * 0.9 + k.ph) * w * 0.03, base - hh * 0.4, x - Math.sin(t * 0.8 + k.ph) * w * 0.03, base - hh * 0.7, x + Math.sin(t * 0.9 + k.ph + 1) * w * 0.035, base - hh);
      ctx.stroke();
    }
    // rocks
    ctx.fillStyle = '#12374c';
    for (const [rx, rw, rh] of [[0.06, 0.09, 0.06], [0.56, 0.07, 0.045], [0.93, 0.1, 0.07]]) {
      ctx.beginPath(); ctx.moveTo(w * (rx - rw / 2), base + h * 0.035); ctx.lineTo(w * (rx - rw * 0.3), base - h * rh); ctx.lineTo(w * (rx + rw * 0.15), base - h * rh * 0.8); ctx.lineTo(w * (rx + rw / 2), base + h * 0.035); ctx.closePath(); ctx.fill();
    }
    // glowlings on the seabed
    for (const g of this.glowlings) {
      const x = w * g.x, y = h * g.y + Math.sin(t * 1.1 + g.ph) * 3;
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.7 + g.ph);
      const R = Math.min(w, h) * 0.055 * (0.85 + 0.15 * pulse);
      const gr = ctx.createRadialGradient(x, y, 0, x, y, R * 2.6);
      gr.addColorStop(0, g.glow); gr.addColorStop(0.35, g.glow + '66'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.55 * pulse; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R * 2.6, 0, 6.3); ctx.fill();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t * 0.25;
        ctx.fillStyle = g.col; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * R * 0.9, y + Math.sin(a) * R * 0.9, R * 0.55, R * 0.32, a, 0, 6.3); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#fffdf4'; ctx.beginPath(); ctx.arc(x, y, R * 0.55, 0, 6.3); ctx.fill();
      ctx.fillStyle = g.col; ctx.beginPath(); ctx.arc(x, y, R * 0.34, 0, 6.3); ctx.fill();
    }
    // bubbles
    for (const b of this.bubbles) {
      const y = ((b.y - t * b.sp + 1) % 1) * h;
      const x = b.x * w + Math.sin(t * 1.2 + b.ph) * 10;
      ctx.strokeStyle = 'rgba(180,240,255,.35)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.3); ctx.stroke();
      ctx.fillStyle = 'rgba(180,240,255,.12)'; ctx.fill();
    }
    // vignette
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,8,16,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  }
}
