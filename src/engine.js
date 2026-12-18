// GLOWDEEP — pure rules engine. No DOM, no timers. Runs in the browser and in Node.
import {
  COLS, ROWS, DIRS, COLOR_ORDER, CRYSTALS, CRYSTAL_ORDER, BASE_POOL, CHARMS, CHARM_BY_ID,
  CRITICS, CRITIC_ORDER, CRITIC_ROCKS, TIDES, VISITORS, MAX_NIGHT, ORDERS_PER_NIGHT,
  TIDES_PER_NIGHT, VISITORS_PER_TIDE, RARITY_WEIGHT, SCORE, criticKitCap, criticRange,
} from './data.js';

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
export const keyOf = (r, c) => r * COLS + c;
export const inBounds = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
export function sumCounts(obj) { let n = 0; for (const k in obj) n += obj[k] || 0; return n; }
export function fmtNum(n) { return Math.round(n).toLocaleString('en-US'); }
export function shuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

export function poolFor(charms) {
  const p = { ...BASE_POOL };
  for (const id of charms) { const ch = CHARM_BY_ID[id]; if (ch && ch.kind === 'crystal') p[ch.crystal] = (p[ch.crystal] || 0) + 1; }
  return p;
}

// A pearl glowling wakes to a white beam; rose and aqua wake to their own color.
export function beamMatches(glowColor, beamColor) {
  return glowColor === beamColor || (glowColor === 'pearl' && beamColor === 'white');
}

// Mirror: rot even = '/', rot odd = '\'.
export function reflect(dir, rot) {
  return (rot % 2 === 0) ? (1 - dir + 4) % 4 : (3 - dir + 4) % 4;
}

// Shared crystal effect. flags = { twinfork, prismheart }.
export function crystalEffect(type, rot, dir, color, flags = {}) {
  if (type === 'mirror') return { dir: reflect(dir, rot), color, branches: [], stop: false };
  if (type === 'splitter') {
    const branches = [{ dir: (dir + 1) % 4, color }];
    if (flags.twinfork) branches.push({ dir: (dir + 3) % 4, color });
    return { dir, color, branches, stop: false };
  }
  if (type === 'trident') return { dir, color, branches: [{ dir: (dir + 1) % 4, color }, { dir: (dir + 3) % 4, color }], stop: false };
  if (type === 'prism') {
    if (color === 'white') return { dir, color, branches: [{ dir: (dir + 3) % 4, color: 'rose' }, { dir: (dir + 1) % 4, color: 'aqua' }], stop: true };
    if (flags.prismheart) return { dir, color, branches: [{ dir: (dir + 3) % 4, color }, { dir: (dir + 1) % 4, color }], stop: true };
    return { dir, color, branches: [], stop: false };
  }
  if (type === 'kaleido') {
    if (color === 'white') return { dir, color, branches: [{ dir: (dir + 3) % 4, color: 'rose' }, { dir: (dir + 1) % 4, color: 'aqua' }], stop: false };
    return { dir, color, branches: [], stop: false };
  }
  return { dir, color, branches: [], stop: false };
}

// ---------------------------------------------------------------------------
// Beam resolution (pure). Works on the current board state.
// ---------------------------------------------------------------------------
export function resolveBeams(order, charms) {
  const { lamp, rocks, glowlings, placed } = order;
  const rockSet = new Set(rocks);
  const glowAt = new Map();
  glowlings.forEach((g, i) => glowAt.set(keyOf(g.r, g.c), i));
  const cryAt = new Map();
  placed.forEach((p, i) => cryAt.set(keyOf(p.r, p.c), i));
  const lampKey = keyOf(lamp.r, lamp.c);
  const range = order.range || 0;
  const flags = { twinfork: charms.includes('twinfork'), prismheart: charms.includes('prismheart') };
  const echo = charms.includes('echo');
  const tun = charms.includes('tunneler');

  const beams = [];
  const queue = [];
  const used = [], usedSet = new Set();
  const wakes = [], reveals = [], echoWakes = [];
  const awakeAfter = new Set();
  glowlings.forEach((g, i) => { if (g.awake) awakeAfter.add(i); });
  const revealSet = new Set();
  const MAX_BEAMS = 24;

  queue.push({ r: lamp.r + DIRS[lamp.dir][0], c: lamp.c + DIRS[lamp.dir][1], dir: lamp.dir, color: 'white', parent: -1, startR: lamp.r, startC: lamp.c, anc: null });
  while (queue.length) {
    const task = queue.shift();
    if (beams.length >= MAX_BEAMS) break;
    const beam = { id: beams.length, parent: task.parent, color: task.color, startR: task.startR, startC: task.startC, cells: [], end: 'exit', children: [] };
    beams.push(beam);
    if (task.parent >= 0) beams[task.parent].children.push(beam.id);
    let r = task.r, c = task.c, dir = task.dir, color = task.color;
    let tunnelLeft = tun ? 1 : 0;
    // Inherit the parent's path so a branch that rejoins its own ancestry is a loop.
    const visited = task.anc ? new Set(task.anc) : new Set();
    let steps = 0;
    while (true) {
      if (!inBounds(r, c)) { beam.end = 'exit'; break; }
      const key = keyOf(r, c);
      if (key === lampKey) { beam.end = 'lamp'; break; }
      if (range && steps >= range) { beam.end = 'fade'; break; }
      const sk = `${key}:${dir}:${color}`;
      if (visited.has(sk)) { beam.end = 'loop'; break; }
      visited.add(sk);
      steps++;
      const cell = { r, c, dir, ev: null };
      beam.cells.push(cell);
      if (rockSet.has(key)) {
        if (tunnelLeft > 0) { tunnelLeft--; cell.ev = 'tunnel'; }
        else { cell.ev = 'rock'; beam.end = 'rock'; break; }
      } else if (glowAt.has(key)) {
        const gi = glowAt.get(key); const g = glowlings[gi];
        cell.glow = gi;
        if (g.veiled && !g.revealed && !revealSet.has(gi)) {
          revealSet.add(gi); reveals.push(gi); cell.ev = 'reveal';
          if (beamMatches(g.color, color)) {
            if (!awakeAfter.has(gi)) { awakeAfter.add(gi); wakes.push(gi); cell.ev = 'wake'; }
          } else cell.ev = 'mismatch';
        } else if (!awakeAfter.has(gi) && beamMatches(g.color, color)) {
          awakeAfter.add(gi); wakes.push(gi); cell.ev = 'wake';
        }
      } else if (cryAt.has(key)) {
        const ci = cryAt.get(key); const p = placed[ci];
        cell.cry = ci;
        if (!usedSet.has(ci)) { usedSet.add(ci); used.push(ci); }
        const eff = crystalEffect(p.type, p.rot, dir, color, flags);
        const anc = eff.branches.length ? new Set(visited) : null;
        for (const br of eff.branches) queue.push({ r: r + DIRS[br.dir][0], c: c + DIRS[br.dir][1], dir: br.dir, color: br.color, parent: beam.id, startR: r, startC: c, anc });
        if (eff.branches.length) cell.ev = 'split';
        if (eff.stop) { beam.end = 'split'; break; }
        dir = eff.dir; color = eff.color;
      }
      r += DIRS[dir][0]; c += DIRS[dir][1];
      if (beam.cells.length > 80) { beam.end = 'cap'; break; }
    }
  }

  if (echo) {
    const q = wakes.slice();
    while (q.length) {
      const gi = q.shift(); const g = glowlings[gi];
      for (const [dr, dc] of DIRS) {
        const nr = g.r + dr, nc = g.c + dc;
        if (!inBounds(nr, nc)) continue;
        const nk = keyOf(nr, nc);
        if (!glowAt.has(nk)) continue;
        const ni = glowAt.get(nk); const ng = glowlings[ni];
        if (!awakeAfter.has(ni) && ng.color === g.color) {
          awakeAfter.add(ni); echoWakes.push({ gi: ni, from: gi }); q.push(ni);
        }
      }
    }
  }

  const allAwake = glowlings.length > 0 && awakeAfter.size === glowlings.length;
  const effective = used.length > 0 || wakes.length > 0 || reveals.length > 0;
  return { beams, used, wakes, reveals, echoWakes, awakeAfter, allAwake, effective };
}

export function previewShot(run) {
  if (!run || !run.order) return null;
  return resolveBeams(run.order, run.charms);
}

// ---------------------------------------------------------------------------
// Order generation (constructive: a solution always exists)
// ---------------------------------------------------------------------------
export function planParams(night, seating, slot, critic) {
  const G = Math.min(6, 2 + seating + (slot === 2 ? 1 : 0) + (night - 1));
  const nRocks = Math.min(9, 2 + seating + (night - 1) + (slot === 2 ? 1 : 0));
  const nVeiled = critic === 'snob' ? 0 : Math.min(G - 1, (seating === 0 ? 0 : (seating === 3 ? 2 : 1)) + (night >= 3 && seating >= 2 ? 1 : 0));
  const maxShots = critic === 'snob' ? 1 : 99;
  const range = critic === 'fading' ? criticRange(night) : 0;
  const kitCap = critic === 'minimalist' ? criticKitCap(night) : 0;
  const extras = [3, 3, 2, 2][seating] + (night === 1 ? 1 : 0) + (slot === 0 ? 1 : 0) + (critic ? 1 : 0);
  const extraRocks = critic === 'heavy' ? CRITIC_ROCKS : 0;
  return { G, nRocks, nVeiled, maxShots, range, kitCap, extras, extraRocks, seating };
}

function chooseCrystal(ctx) {
  const { r, c, dir, color, avail, need, flags, visited, lampKey, range, steps, rng } = ctx;
  const opts = [];
  const add = (type, rot, weight) => { if ((avail[type] || 0) > 0 && weight > 0) opts.push({ type, rot, weight }); };
  if (need[color] > 0) {
    add('mirror', 0, 2.4); add('mirror', 1, 2.4);
    if (need[color] >= 2) { add('splitter', 0, 4.5); add('trident', 0, 4.5); }
    else { add('splitter', 0, 1.0); add('trident', 0, 1.0); }
  }
  if (color === 'white' && (need.rose + need.aqua) > 0) { add('prism', 0, 7); add('kaleido', 0, 6); }
  const valid = [];
  for (const o of opts) {
    const eff = crystalEffect(o.type, o.rot, dir, color, flags);
    const outs = eff.stop ? eff.branches.slice() : [{ dir: eff.dir, color: eff.color }, ...eff.branches];
    let ok = 0;
    for (const out of outs) {
      const nr = r + DIRS[out.dir][0], nc = c + DIRS[out.dir][1];
      if (!inBounds(nr, nc)) continue;
      const nk = keyOf(nr, nc);
      if (nk === lampKey) continue;
      if (visited.has(`${nk}:${out.dir}:${out.color}`)) continue;
      if (range && steps + 1 >= range) continue;
      ok++;
    }
    if (ok > 0) valid.push({ type: o.type, rot: o.rot, w: o.weight * (0.4 + ok) });
  }
  if (!valid.length) return null;
  let total = 0; for (const v of valid) total += v.w;
  let x = rng() * total;
  for (const v of valid) { x -= v.w; if (x <= 0) return v; }
  return valid[valid.length - 1];
}

export function buildPlan(P, pool, charms, rng = Math.random) {
  const { G, maxShots, range, kitCap } = P;
  const flags = { twinfork: charms.includes('twinfork'), prismheart: charms.includes('prismheart') };
  const hasColor = (pool.prism || 0) + (pool.kaleido || 0) > 0;
  const colorShare = hasColor ? [0, 0.34, 0.5, 0.6][P.seating] : 0;
  const nColored = Math.min(G, Math.round(G * colorShare));
  // Keys are beam colors: a white beam wakes a pearl glowling.
  const need = { white: G - nColored, rose: Math.ceil(nColored / 2), aqua: Math.floor(nColored / 2) };
  const avail = { ...pool };
  const budget = Math.min(kitCap || 99, sumCounts(pool));
  const side = Math.floor(rng() * 4), idx = Math.floor(rng() * COLS);
  let lamp;
  if (side === 0) lamp = { r: idx, c: 0, dir: 1 };
  else if (side === 1) lamp = { r: idx, c: COLS - 1, dir: 3 };
  else if (side === 2) lamp = { r: 0, c: idx, dir: 2 };
  else lamp = { r: ROWS - 1, c: idx, dir: 0 };
  const lampKey = keyOf(lamp.r, lamp.c);
  const occupied = new Set([lampKey]);
  const crystalCells = new Set(); // cells used by any shot's crystal: never a glowling cell
  const glowAt = new Map();
  const glowlings = [];
  const crystals = [];
  const shots = [];
  const visitedAll = new Set([lampKey]);
  const needLeft = () => need.white + need.rose + need.aqua;
  const maxShotsN = Math.min(maxShots, 4);

  for (let shot = 0; shot < maxShotsN && needLeft() > 0; shot++) {
    const shotCrystals = new Map();
    const shotList = [];
    const glowBefore = glowlings.length;
    const queue = [{ r: lamp.r + DIRS[lamp.dir][0], c: lamp.c + DIRS[lamp.dir][1], dir: lamp.dir, color: 'white' }];
    let guard = 0;
    while (queue.length && guard++ < 180) {
      const task = queue.shift();
      let r = task.r, c = task.c, dir = task.dir, color = task.color, steps = 0;
      const visited = new Set();
      while (true) {
        if (!inBounds(r, c)) break;
        const key = keyOf(r, c);
        if (key === lampKey) break;
        if (range && steps >= range) break;
        const sk = `${key}:${dir}:${color}`;
        if (visited.has(sk)) break;
        visited.add(sk); steps++;
        visitedAll.add(key);
        if (shotCrystals.has(key)) {
          const cr = crystals[shotCrystals.get(key)];
          const eff = crystalEffect(cr.type, cr.rot, dir, color, flags);
          for (const br of eff.branches) queue.push({ r: r + DIRS[br.dir][0], c: c + DIRS[br.dir][1], dir: br.dir, color: br.color });
          if (eff.stop) break;
          dir = eff.dir; color = eff.color;
        } else if (glowAt.has(key)) {
          // pass through
        } else if (occupied.has(key)) {
          break;
        } else {
          const useful = need[color] > 0 || (color === 'white' && (need.rose + need.aqua) > 0);
          if (useful) {
            if (need[color] > 0 && !crystalCells.has(key) && rng() < 0.42) {
              const gi = glowlings.length;
              glowlings.push({ r, c, color: color === 'white' ? 'pearl' : color, veiled: false, revealed: false, awake: false });
              glowAt.set(key, gi); occupied.add(key); need[color]--;
            } else if (crystals.length < budget && rng() < 0.3) {
              const choice = chooseCrystal({ r, c, dir, color, avail, need, flags, visited, lampKey, range, steps, rng });
              if (choice) {
                const ci = crystals.length;
                crystals.push({ type: choice.type, r, c, rot: choice.rot });
                avail[choice.type]--; shotCrystals.set(key, ci); shotList.push(ci); occupied.add(key); crystalCells.add(key);
                const eff = crystalEffect(choice.type, choice.rot, dir, color, flags);
                for (const br of eff.branches) queue.push({ r: r + DIRS[br.dir][0], c: c + DIRS[br.dir][1], dir: br.dir, color: br.color });
                if (eff.stop) break;
                dir = eff.dir; color = eff.color;
              }
            }
          }
        }
        r += DIRS[dir][0]; c += DIRS[dir][1];
      }
    }
    if (shotList.length || glowlings.length > glowBefore) shots.push(shotList);
    for (const ci of shotList) occupied.delete(keyOf(crystals[ci].r, crystals[ci].c));
  }
  if (needLeft() > 0) return null;
  return { lamp, crystals, glowlings, shots, visitedAll };
}

export function generateOrder({ night, seating, slot, pool, charms, rng = Math.random, critic = null }) {
  const base = planParams(night, seating, slot, critic);
  for (let relax = 0; relax < 4; relax++) {
    const P = {
      ...base,
      G: Math.max(2, base.G - relax),
      nVeiled: relax >= 1 ? 0 : base.nVeiled,
      nRocks: relax >= 1 ? Math.min(base.nRocks, 3) : base.nRocks,
      extras: base.extras + relax * 2,
    };
    for (let attempt = 0; attempt < 70; attempt++) {
      const plan = buildPlan(P, pool, charms, rng);
      if (!plan) continue;
      if (P.kitCap && plan.crystals.length > P.kitCap) continue;
      const occupied = new Set([keyOf(plan.lamp.r, plan.lamp.c)]);
      for (const g of plan.glowlings) occupied.add(keyOf(g.r, g.c));
      const free = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const k = keyOf(r, c);
        if (!plan.visitedAll.has(k) && !occupied.has(k)) free.push(k);
      }
      shuffle(free, rng);
      const rocks = free.slice(0, Math.min(P.nRocks + P.extraRocks, free.length));
      const glowlings = plan.glowlings.map((g) => ({ ...g }));
      const nVeiled = Math.min(P.nVeiled, glowlings.length - 1);
      const orderIdx = glowlings.map((_, i) => i);
      shuffle(orderIdx, rng);
      for (let i = 0; i < nVeiled; i++) {
        const g = glowlings[orderIdx[i]];
        const others = COLOR_ORDER.filter((x) => x !== g.color);
        const decoy = others[Math.floor(rng() * others.length)];
        g.veiled = true;
        g.possible = COLOR_ORDER.filter((x) => x === g.color || x === decoy);
      }
      const kit = { mirror: 0, splitter: 0, prism: 0, trident: 0, kaleido: 0 };
      for (const cr of plan.crystals) kit[cr.type]++;
      const remain = { ...pool };
      for (const cr of plan.crystals) remain[cr.type]--;
      let extraCount = P.extras;
      if (P.kitCap) extraCount = Math.min(extraCount, P.kitCap - plan.crystals.length);
      const extraTypes = [];
      for (const t of CRYSTAL_ORDER) for (let i = 0; i < remain[t]; i++) extraTypes.push(t);
      shuffle(extraTypes, rng);
      for (let i = 0; i < extraCount && i < extraTypes.length; i++) kit[extraTypes[i]]++;
      if (sumCounts(kit) === 0) continue;
      const order = {
        lamp: plan.lamp, rocks, glowlings, kit, placed: [],
        shots: 0, maxShots: P.maxShots, range: P.range, critic,
        spent: 0, refundUsed: false, score: 0, payout: null,
      };
      const planOut = { crystals: plan.crystals, shots: plan.shots, glowlings: plan.glowlings };
      // Guarantee: the plan must solve the order under the real rules.
      if (!verifyPlan(order, planOut, charms).ok) continue;
      return { order, plan: planOut, params: P };
    }
  }
  return null;
}

// Replay a plan on a copy of the order with the real rules. Used by the generator and tests.
export function verifyPlan(order, plan, charms) {
  const copy = JSON.parse(JSON.stringify(order));
  const run = {
    night: 1, orderIndex: 0, phase: 'cook', charms, totalScore: 0, order: copy,
    stats: { ordersServed: 0, glowlingsWoken: 0, bestShot: 0, shotsFired: 0, crystalsSpent: 0, veiledWoken: 0, oneShots: 0 },
  };
  for (const shot of plan.shots) {
    if (run.phase !== 'cook') break;
    for (const ci of shot) {
      const cr = plan.crystals[ci];
      const r = placeCrystal(run, cr.type, cr.r, cr.c);
      if (!r.ok) return { ok: false, why: r.why };
      copy.placed[copy.placed.length - 1].rot = cr.rot;
    }
    const res = applyShot(run);
    if (res.noop) return { ok: false, why: 'noop' };
    if (res.lost) return { ok: false, why: 'lost:' + res.reason };
  }
  return { ok: run.phase === 'served', why: run.phase };
}

// ---------------------------------------------------------------------------
// Run state and actions
// ---------------------------------------------------------------------------
export function createRun({ night = 1, rng = Math.random } = {}) {
  const run = {
    night, orderIndex: 0, seating: 0, slot: 0, phase: 'cook', charms: [], totalScore: 0,
    stats: { ordersServed: 0, glowlingsWoken: 0, bestShot: 0, shotsFired: 0, crystalsSpent: 0, veiledWoken: 0, oneShots: 0 },
    visitorBag: shuffle(VISITORS.map((_, i) => i), rng),
    order: null, visitor: null, draft: null, lastResult: null, lastShot: null,
  };
  beginOrder(run, rng);
  return run;
}

export function beginOrder(run, rng = Math.random) {
  const idx = run.orderIndex;
  const seating = Math.floor(idx / VISITORS_PER_TIDE);
  const slot = idx % VISITORS_PER_TIDE;
  const critic = slot === 2 ? CRITIC_ORDER[seating] : null;
  let visitor;
  if (critic) {
    const c = CRITICS[critic];
    visitor = { name: c.name, text: c.taunt, art: c.art, critic };
  } else {
    if (!run.visitorBag || !run.visitorBag.length) run.visitorBag = shuffle(VISITORS.map((_, i) => i), rng);
    visitor = { ...VISITORS[run.visitorBag.pop()] };
  }
  const pool = poolFor(run.charms);
  const gen = generateOrder({ night: run.night, seating, slot, pool, charms: run.charms, rng, critic });
  if (!gen) throw new Error('Order generation failed');
  const order = gen.order;
  if (run.charms.includes('scout')) for (const g of order.glowlings) if (g.veiled) g.revealed = true;
  run.order = order;
  run.visitor = visitor;
  run.seating = seating;
  run.slot = slot;
  run.phase = critic ? 'critic' : 'cook';
  return order;
}

export function faceCritic(run) {
  if (run && run.phase === 'critic') { run.phase = 'cook'; return { ok: true }; }
  return { ok: false };
}

export function placeCrystal(run, type, r, c) {
  if (!run || run.phase !== 'cook') return { ok: false, why: 'Not now.' };
  const o = run.order;
  if (!CRYSTALS[type]) return { ok: false, why: 'Unknown crystal.' };
  if ((o.kit[type] || 0) <= 0) return { ok: false, why: `No ${CRYSTALS[type].name} left in your kit.` };
  if (!inBounds(r, c)) return { ok: false, why: 'Out of bounds.' };
  const k = keyOf(r, c);
  if (k === keyOf(o.lamp.r, o.lamp.c)) return { ok: false, why: 'The lamp sits here.' };
  if (o.rocks.includes(k)) return { ok: false, why: 'A rock blocks this cell.' };
  if (o.glowlings.some((g) => g.r === r && g.c === c)) return { ok: false, why: 'A glowling sits here.' };
  if (o.placed.some((p) => p.r === r && p.c === c)) return { ok: false, why: 'A crystal is already here.' };
  o.kit[type]--;
  o.placed.push({ type, r, c, rot: 0 });
  return { ok: true, type };
}

export function removeCrystal(run, r, c) {
  if (!run || run.phase !== 'cook') return { ok: false };
  const o = run.order;
  const i = o.placed.findIndex((p) => p.r === r && p.c === c);
  if (i < 0) return { ok: false };
  const [p] = o.placed.splice(i, 1);
  o.kit[p.type] = (o.kit[p.type] || 0) + 1;
  return { ok: true, type: p.type };
}

export function rotateCrystal(run, r, c) {
  if (!run || run.phase !== 'cook') return { ok: false, changed: false };
  const o = run.order;
  const p = o.placed.find((x) => x.r === r && x.c === c);
  if (!p) return { ok: false, changed: false };
  if (p.type === 'mirror') { p.rot = (p.rot + 1) % 4; return { ok: true, changed: true, type: p.type }; }
  return { ok: true, changed: false, type: p.type };
}

export function clearPlaced(run) {
  if (!run || run.phase !== 'cook') return { ok: false, count: 0 };
  const o = run.order;
  const n = o.placed.length;
  for (const p of o.placed) o.kit[p.type] = (o.kit[p.type] || 0) + 1;
  o.placed = [];
  return { ok: true, count: n };
}

export function applyShot(run, rng = Math.random) {
  if (!run || run.phase !== 'cook') return { ok: false, noop: true };
  const order = run.order;
  const res = resolveBeams(order, run.charms);
  if (!res.effective) return { ok: true, noop: true, res };
  const charms = run.charms;
  for (const gi of res.reveals) order.glowlings[gi].revealed = true;
  const woken = [];
  for (const gi of res.wakes) { const g = order.glowlings[gi]; if (!g.awake) { g.awake = true; g.revealed = true; woken.push(gi); } }
  for (const e of res.echoWakes) { const g = order.glowlings[e.gi]; if (!g.awake) { g.awake = true; g.revealed = true; woken.push(e.gi); } }

  const usedItems = res.used.map((i) => order.placed[i]);
  const refundPos = (charms.includes('thrifty') && !order.refundUsed && res.used.length) ? 0 : -1;
  const refundItem = refundPos >= 0 ? usedItems[refundPos] : null;
  const spentCount = res.used.length - (refundItem ? 1 : 0);
  for (const i of [...res.used].sort((a, b) => b - a)) order.placed.splice(i, 1);
  if (refundItem) { order.kit[refundItem.type] = (order.kit[refundItem.type] || 0) + 1; order.refundUsed = true; }

  const totalWakes = res.wakes.length + res.echoWakes.length;
  const veiledWoken = woken.filter((gi) => order.glowlings[gi].veiled).length;
  const gained = totalWakes * SCORE.glowling + Math.max(0, totalWakes - 1) * SCORE.combo + veiledWoken * SCORE.veiled;
  order.shots += 1;
  order.spent += spentCount;
  order.score += gained;
  run.totalScore += gained;
  run.stats.glowlingsWoken += totalWakes;
  run.stats.bestShot = Math.max(run.stats.bestShot, totalWakes);
  run.stats.shotsFired += 1;
  run.stats.crystalsSpent += spentCount;
  run.stats.veiledWoken += veiledWoken;

  const out = {
    ok: true, noop: false, res, gained, totalWakes, veiledWoken, spent: spentCount,
    refunded: refundItem ? refundItem.type : null, served: false, lost: false, reason: null, payout: null,
  };
  if (res.allAwake) {
    const unused = sumCounts(order.kit) + order.placed.length;
    const payout = {
      clear: SCORE.clear, unused, unusedBonus: unused * SCORE.unused,
      oneShot: order.shots === 1 ? SCORE.oneShot : 0,
      critic: order.critic ? SCORE.critic : 0,
    };
    payout.total = payout.clear + payout.unusedBonus + payout.oneShot + payout.critic;
    order.score += payout.total;
    run.totalScore += payout.total;
    order.payout = payout;
    run.stats.ordersServed += 1;
    if (order.shots === 1) run.stats.oneShots += 1;
    run.phase = 'served';
    out.served = true; out.payout = payout;
  } else {
    const remaining = sumCounts(order.kit) + order.placed.length;
    if (remaining === 0) { run.phase = 'lost'; out.lost = true; out.reason = 'crystals'; }
    else if (order.shots >= order.maxShots) { run.phase = 'lost'; out.lost = true; out.reason = 'shots'; }
  }
  run.lastShot = { totalWakes, spent: spentCount, reason: out.reason, gained, served: out.served };
  return out;
}

export function makeDraft(run, rng = Math.random) {
  const owned = new Set(run.charms);
  const cands = CHARMS.filter((ch) => ch.stack || !owned.has(ch.id));
  const pool = cands.slice();
  const weights = cands.map((ch) => RARITY_WEIGHT[ch.rarity] * (ch.kind === 'crystal' ? 1.15 : 1));
  const picks = [];
  while (picks.length < 3 && pool.length) {
    let total = 0; for (const w of weights) total += w;
    let x = rng() * total, idx = 0;
    for (; idx < pool.length - 1; idx++) { x -= weights[idx]; if (x <= 0) break; }
    picks.push(pool[idx].id);
    pool.splice(idx, 1); weights.splice(idx, 1);
  }
  run.draft = picks;
  run.phase = 'draft';
  return picks;
}

export function pickCharm(run, id) {
  if (!run || run.phase !== 'draft' || !run.draft || !run.draft.includes(id)) return { ok: false };
  run.charms.push(id);
  run.draft = null;
  return { ok: true, id };
}

export function advanceOrder(run, rng = Math.random) {
  if (run.orderIndex >= ORDERS_PER_NIGHT - 1) { run.phase = 'won'; return { won: true }; }
  run.orderIndex += 1;
  beginOrder(run, rng);
  return { won: false, phase: run.phase };
}

export function concede(run) {
  if (!run || run.phase !== 'cook') return { ok: false };
  run.phase = 'lost';
  run.lastShot = { totalWakes: 0, spent: 0, reason: 'concede', gained: 0, served: false };
  return { ok: true };
}

export function glowSummary(order) {
  const total = order.glowlings.length;
  const awake = order.glowlings.filter((g) => g.awake).length;
  const veiled = order.glowlings.filter((g) => g.veiled && !g.revealed && !g.awake).length;
  return { total, awake, dark: total - awake, veiled };
}

export function defeatLessons(run) {
  const o = run.order; const out = [];
  const dark = o.glowlings.filter((g) => !g.awake).length;
  const ls = run.lastShot || { totalWakes: 0, spent: 0, reason: null };
  if (ls.reason === 'concede') {
    out.push(`You conceded with ${dark} glowling${dark === 1 ? '' : 's'} still dark.`);
    out.push('Check the preview before you fire: it shows every glowling the beam will wake.');
    if (!run.charms.some((c) => ['splitter+', 'prism+', 'trident', 'kaleido'].includes(c))) out.push('Draft Splitters and Prisms. They do more with fewer crystals.');
    return out.slice(0, 3);
  }
  if (ls.reason === 'shots') out.push('Puff allows one shot. Check the preview before you fire.');
  if (ls.reason === 'crystals') out.push(`You ran out of crystals with ${dark} glowling${dark === 1 ? '' : 's'} still dark. Keep one spare for the last glowling.`);
  if (ls.spent >= 2 && ls.totalWakes <= 1) out.push(`You spent ${ls.spent} crystals and woke ${ls.totalWakes}. Splitters and Prisms wake several glowlings with one crystal.`);
  if (o.glowlings.some((g) => g.veiled && !g.awake)) out.push('Veiled buds hide their color. Touch one with a cheap beam to reveal it first.');
  if (run.stats.shotsFired >= 2 && ls.totalWakes === 0) out.push('Your last shot woke nothing new. Follow the preview line before you fire.');
  if (!run.charms.some((c) => ['splitter+', 'prism+', 'trident', 'kaleido'].includes(c))) out.push('Draft Splitters and Prisms. They do more with fewer crystals.');
  if (out.length < 2) out.push('Line glowlings up along one beam. A single beam can wake a whole row.');
  if (out.length < 2) out.push('Mirrors flip when you tap them. Check the preview after every change.');
  return out.slice(0, 3);
}

export { TIDES, CRITICS, CRYSTALS, CRYSTAL_ORDER, CHARMS, CHARM_BY_ID, MAX_NIGHT, ORDERS_PER_NIGHT, TIDES_PER_NIGHT, VISITORS_PER_TIDE, COLOR_ORDER, COLS, ROWS, DIRS };
