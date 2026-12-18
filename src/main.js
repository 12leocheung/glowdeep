// GLOWDEEP — UI, input, presentation. Rules live in engine.js.
import * as E from './engine.js';
import * as D from './data.js';
import { glowlingSvg, crystalSvg, lampSvg, rockSvg, charmSvg, stampSvg, avatarSvg, UI_ICONS, HeroScene } from './art.js';
import { GlowAudio } from './audio.js';
import { BoardFx } from './fx.js';

const SAVE_KEY = 'glowdeep.v1';
const DEFAULT_SETTINGS = {
  juice: 1, speed: 'normal', reduceMotion: false, flash: true, hitstop: true, shake: true, muted: false,
  volMusic: 55, volSfx: 70, volAmb: 45, volUi: 50,
};

function prefersReduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
function defaultSave() {
  return { meta: { best: 0, wins: 0, nightUnlocked: 1, stamps: [] }, settings: { ...DEFAULT_SETTINGS, reduceMotion: prefersReduced() } };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const p = JSON.parse(raw);
    const d = defaultSave();
    const out = { meta: { ...d.meta, ...(p && p.meta ? p.meta : {}) }, settings: { ...d.settings, ...(p && p.settings ? p.settings : {}) } };
    out.meta.stamps = Array.isArray(out.meta.stamps) ? out.meta.stamps.filter((s) => D.STAMPS.some((x) => x.id === s)) : [];
    out.meta.nightUnlocked = Math.max(1, Math.min(D.MAX_NIGHT, Math.floor(Number(out.meta.nightUnlocked)) || 1));
    out.meta.best = Math.max(0, Math.floor(Number(out.meta.best)) || 0);
    out.meta.wins = Math.max(0, Math.min(D.MAX_NIGHT, Math.floor(Number(out.meta.wins)) || 0));
    const s = out.settings;
    s.juice = Math.max(0, Math.min(3, Math.round(Number(s.juice)) || 0));
    s.speed = ['normal', 'fast', 'instant'].includes(s.speed) ? s.speed : 'normal';
    for (const k of ['reduceMotion', 'flash', 'hitstop', 'shake', 'muted']) s[k] = !!s[k];
    for (const k of ['volMusic', 'volSfx', 'volAmb', 'volUi']) s[k] = Math.max(0, Math.min(100, Math.round(Number(s[k])) || 0));
    return out;
  } catch { return defaultSave(); }
}

let save = loadSave();
let settings = save.settings;
let run = null;
let selectedType = null;
let focusCell = { r: 3, c: 3 };
let animating = false;
let overlay = null;
let screen = 'landing';
let selectedNight = save.meta.nightUnlocked;
let audio = null;
let fx = null;
let hero = null;
let els = {};
let cellEls = [];
let pres = null;
let bannerTimer = 0;
let pendingBanner = null;
let suppressClickUntil = 0;
let dragState = null;
let saveTimer = 0;
let toastTimer = 0;
let tipEl = null;

// ---------------------------------------------------------------------------
// Save + settings
// ---------------------------------------------------------------------------
function saveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} }, 120);
}
function saveNow() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
}
function applySettings() {
  const s = settings;
  document.body.dataset.juice = String(s.juice);
  document.body.dataset.reduceMotion = s.reduceMotion ? '1' : '0';
  document.body.dataset.flash = s.flash ? '1' : '0';
  document.body.dataset.shake = s.shake ? '1' : '0';
  document.body.dataset.hitstop = s.hitstop ? '1' : '0';
  if (audio) { audio.setVolumes({ music: s.volMusic, sfx: s.volSfx, amb: s.volAmb, ui: s.volUi }); audio.setMuted(s.muted); }
  if (fx) fx.setMode({ reduceMotion: s.reduceMotion, juice: s.juice });
  if (hero) hero.setMode({ reduceMotion: s.reduceMotion, juice: s.juice });
  updateSoundBtn();
}
function updateSoundBtn() {
  const b = els['btn-sound'];
  if (!b) return;
  b.innerHTML = settings.muted ? UI_ICONS.soundOff : UI_ICONS.soundOn;
  b.setAttribute('aria-label', settings.muted ? 'Unmute sound' : 'Mute sound');
  b.setAttribute('aria-pressed', settings.muted ? 'true' : 'false');
}

// ---------------------------------------------------------------------------
// Small UI helpers
// ---------------------------------------------------------------------------
function toast(msg, ms = 2200) {
  const root = els['toast-root'];
  if (!root) return;
  root.innerHTML = `<div class="toast">${msg}</div>`;
  root.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { root.classList.remove('show'); }, ms);
}
function floater(r, c, text, kind = 'wake') {
  if (!els['board']) return;
  const rect = els['board'].getBoundingClientRect();
  if (!rect.width) return;
  const el = document.createElement('div');
  el.className = `floater floater-${kind}`;
  el.textContent = text;
  el.style.left = `${rect.left + ((c + 0.5) / D.COLS) * rect.width}px`;
  el.style.top = `${rect.top + ((r + 0.5) / D.ROWS) * rect.height}px`;
  els['float-root'].appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
function flashScreen(color = 'rgba(160,240,255,.28)') {
  if (!settings.flash || settings.reduceMotion) return;
  const f = els['flash'];
  f.style.background = color;
  f.classList.remove('on');
  void f.offsetWidth;
  f.classList.add('on');
}
function shakeBoard(power = 5) {
  if (!settings.shake || settings.reduceMotion || settings.juice === 0) return;
  const w = els['board-wrap'];
  w.style.setProperty('--shake', `${power}px`);
  w.classList.remove('shake');
  void w.offsetWidth;
  w.classList.add('shake');
}
function showTip(target, text) {
  const tip = els['tooltip'];
  if (!tip || !text) return;
  tip.textContent = text;
  tip.classList.remove('hidden');
  const r = target.getBoundingClientRect();
  const tr = tip.getBoundingClientRect();
  const x = Math.max(8, Math.min(window.innerWidth - tr.width - 8, r.left + r.width / 2 - tr.width / 2));
  const y = r.top - tr.height - 8 < 8 ? r.bottom + 8 : r.top - tr.height - 8;
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
  tipEl = target;
}
function hideTip() {
  if (els['tooltip']) els['tooltip'].classList.add('hidden');
  tipEl = null;
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------
function showScreen(name) {
  screen = name;
  els['landing'].classList.toggle('hidden', name !== 'landing');
  els['game'].classList.toggle('hidden', name !== 'game');
  document.body.classList.toggle('in-game', name === 'game');
  if (hero) { if (name === 'landing') hero.start(); else hero.stop(); }
  if (audio) audio.setScene(name === 'game' ? 'game' : 'landing');
  if (name === 'landing') renderLanding();
}

function renderLanding() {
  const unlocked = save.meta.nightUnlocked;
  if (selectedNight > unlocked) selectedNight = unlocked;
  els['night-pick'].innerHTML = [1, 2, 3].map((n) => {
    const locked = n > unlocked;
    const on = selectedNight === n;
    return `<button type="button" role="tab" aria-selected="${on}" class="night-btn ${on ? 'on' : ''} ${locked ? 'locked' : ''}" data-night="${n}">
      <span class="night-num">Night ${n}</span>
      <span class="night-sub">${locked ? 'Locked' : D.TIDES[n - 1].short}</span>
    </button>`;
  }).join('');
  const tide = D.TIDES[selectedNight - 1];
  els['night-note'].textContent = `Night ${selectedNight} · ${tide.name} — 12 visitors, 4 critics`;
  els['best-score'].textContent = E.fmtNum(save.meta.best);
  els['best-wins'].textContent = `${save.meta.wins} / ${D.MAX_NIGHT}`;
  els['stamp-count'].textContent = `${save.meta.stamps.length} / ${D.STAMPS.length}`;
  els['stamp-shelf'].innerHTML = D.STAMPS.map((st) => {
    const owned = save.meta.stamps.includes(st.id);
    return `<div class="stamp ${owned ? 'owned' : 'locked'}" data-tip="${st.name}: ${st.desc}" tabindex="0" aria-label="${st.name}${owned ? ', earned' : ', locked'}: ${st.desc}">
      ${stampSvg(st.id, owned)}<span class="stamp-name">${st.name}</span>
    </div>`;
  }).join('');
}

function startRun(night) {
  closeOverlay();
  if (pres) { cancelAnimationFrame(pres.raf); pres = null; }
  clearTimeout(bannerTimer);
  pendingBanner = null;
  animating = false;
  selectedType = null;
  focusCell = { r: 3, c: 3 };
  run = E.createRun({ night });
  fx.clear();
  hideBanner();
  els['btn-skip'].classList.add('hidden');
  showScreen('game');
  renderAll();
  if (run.phase === 'critic') showCriticIntro();
}

function toTitle() {
  closeOverlay();
  if (pres) { cancelAnimationFrame(pres.raf); pres = null; }
  clearTimeout(bannerTimer);
  pendingBanner = null;
  animating = false;
  run = null;
  hideBanner();
  els['btn-skip'].classList.add('hidden');
  els['beam-svg'].innerHTML = '';
  fx.clear();
  showScreen('landing');
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function renderAll() {
  if (!run) return;
  renderHud();
  renderTicket();
  renderBoard();
  renderKit();
  renderPreview();
  renderCoach();
}

function renderHud() {
  const o = run.order;
  const tideIdx = Math.floor(run.orderIndex / D.VISITORS_PER_TIDE);
  const dots = [];
  for (let t = 0; t < D.TIDES_PER_NIGHT; t++) {
    const ds = [];
    for (let s = 0; s < D.VISITORS_PER_TIDE; s++) {
      const idx = t * D.VISITORS_PER_TIDE + s;
      const cls = idx < run.orderIndex ? 'done' : idx === run.orderIndex ? 'now' : '';
      const critic = s === 2 ? ' critic' : '';
      ds.push(`<span class="v-dot ${cls}${critic}" title="${s === 2 ? D.CRITICS[D.CRITIC_ORDER[t]].name : 'Visitor ' + (idx + 1)}"></span>`);
    }
    dots.push(`<div class="tide-group ${t === tideIdx ? 'on' : ''}"><span class="tide-name">${D.TIDES[t].short}</span><span class="tide-dots">${ds.join('')}</span></div>`);
  }
  els['hud-tide'].innerHTML = `<span class="hud-night">Night ${run.night}</span><div class="tide-track">${dots.join('')}</div>`;
  els['hud-score'].textContent = E.fmtNum(run.totalScore);
}

function glowlingInfo(g) {
  const col = D.COLORS[g.color];
  if (g.awake) return `${col.name} glowling — awake.`;
  if (g.veiled && !g.revealed) {
    const names = (g.possible || []).map((c) => D.COLORS[c].name).join(' or ');
    return `Veiled bud — it is ${names}. Touch it with any beam to reveal it; only its true color wakes it.`;
  }
  return `${col.name} glowling — sleeping. Wake it with a ${col.name === 'Pearl' ? 'white' : col.name.toLowerCase()} beam.`;
}

function renderTicket() {
  const o = run.order;
  const v = run.visitor;
  const critic = o.critic ? D.CRITICS[o.critic] : null;
  const tone = critic ? critic.tone : '#5fe3ff';
  els['visitor-art'].innerHTML = `<div class="visitor-bubble" style="--tone:${tone}">${avatarSvg(v.art)}</div>`;
  els['visitor-name'].textContent = v.name;
  els['visitor-text'].textContent = v.text;
  const sum = E.glowSummary(o);
  els['goal-count'].textContent = `${sum.awake} / ${sum.total}`;
  els['goal-dots'].innerHTML = o.glowlings.map((g) => {
    const col = D.COLORS[g.color];
    if (g.veiled && !g.revealed && !g.awake) {
      const p = g.possible || ['pearl', 'rose'];
      return `<span class="goal-dot veiled" style="--c1:${D.COLORS[p[0]].hex};--c2:${D.COLORS[p[1]].hex}" title="Veiled bud: ${p.map((c) => D.COLORS[c].name).join(' or ')}">?</span>`;
    }
    return `<span class="goal-dot ${g.awake ? 'on' : ''}" style="--c:${col.hex}" title="${col.name} glowling${g.awake ? ' — awake' : ' — sleeping'}"></span>`;
  }).join('');
  const notes = [];
  if (sum.dark === 0) notes.push('All awake!');
  else notes.push(`${sum.dark} still dark`);
  if (sum.veiled > 0) notes.push(`${sum.veiled} veiled`);
  if (o.maxShots === 1) notes.push(`Shots left: ${Math.max(0, o.maxShots - o.shots)}`);
  els['goal-note'].textContent = notes.join(' · ');
  if (critic) {
    els['critic-strip'].classList.remove('hidden');
    els['critic-strip'].innerHTML = `<span class="critic-tag" style="--tone:${critic.tone}">${critic.title}</span><span class="critic-rule">${critic.rule(run.night)}</span>`;
  } else {
    els['critic-strip'].classList.add('hidden');
    els['critic-strip'].innerHTML = '';
  }
  els['charms-row'].innerHTML = run.charms.length
    ? run.charms.map((id) => { const ch = D.CHARM_BY_ID[id]; return `<span class="charm-chip" data-tip="${ch.name}: ${ch.desc}" tabindex="0" aria-label="${ch.name}: ${ch.desc}">${charmSvg(id)}</span>`; }).join('')
    : '<span class="charms-empty">No charms yet</span>';
  const kitLeft = E.sumCounts(o.kit) + o.placed.length;
  els['ticket-stats'].innerHTML = `<span><b>${kitLeft}</b> crystals left</span><span><b>${o.shots}</b> shot${o.shots === 1 ? '' : 's'}</span><span><b>${E.fmtNum(o.score)}</b> order score</span>`;
}

function cellMarkup(r, c, preview) {
  const o = run.order;
  const k = E.keyOf(r, c);
  let cls = 'cell';
  let html = '';
  let label = `Row ${r + 1}, column ${c + 1}`;
  if (k === E.keyOf(o.lamp.r, o.lamp.c)) {
    cls += ' cell-lamp';
    html = `<span class="lamp">${lampSvg(o.lamp.dir)}</span>`;
    label += ', lamp';
  } else if (o.rocks.includes(k)) {
    cls += ' cell-rock' + (preview && preview.willHit.has(k) ? ' will-hit' : '');
    html = `<span class="rock">${rockSvg()}</span>`;
    label += ', rock';
  } else {
    const gi = o.glowlings.findIndex((g) => g.r === r && g.c === c);
    const ci = o.placed.findIndex((p) => p.r === r && p.c === c);
    if (gi >= 0) {
      const g = o.glowlings[gi];
      cls += ' cell-glow' + (g.awake ? ' awake' : ' asleep') + (g.veiled && !g.revealed ? ' veiled' : '');
      if (preview && preview.willWake.has(gi)) cls += ' will-wake';
      if (preview && preview.willReveal.has(gi)) cls += ' will-reveal';
      html = `<span class="glowling color-${g.color}">${glowlingSvg(g)}</span>`;
      label += `, ${g.awake ? 'awake' : 'sleeping'} ${D.COLORS[g.color].name} glowling${g.veiled && !g.revealed ? ' (veiled)' : ''}`;
    } else if (ci >= 0) {
      const p = o.placed[ci];
      cls += ' cell-crystal' + (preview && preview.willSpend.has(ci) ? ' will-spend' : '');
      html = `<span class="crystal crystal-${p.type}">${crystalSvg(p.type, p.rot)}</span>`;
      label += `, ${D.CRYSTALS[p.type].name} crystal`;
    } else {
      cls += ' cell-empty';
      if (preview && preview.canPlace) cls += ' can-place';
    }
  }
  return { cls, html, label };
}

function previewInfo() {
  if (!run || run.phase !== 'cook' || animating) return null;
  const res = E.previewShot(run);
  const willWake = new Set(res.wakes);
  for (const e of res.echoWakes) willWake.add(e.gi);
  const willReveal = new Set(res.reveals);
  const willSpend = new Set(res.used);
  const willHit = new Set();
  for (const b of res.beams) for (const cell of b.cells) if (cell.ev === 'rock') willHit.add(E.keyOf(cell.r, cell.c));
  return { res, willWake, willReveal, willSpend, willHit, canPlace: !!selectedType };
}

function renderBoard() {
  if (!run) return;
  const preview = previewInfo();
  for (let r = 0; r < D.ROWS; r++) for (let c = 0; c < D.COLS; c++) {
    const el = cellEls[r * D.COLS + c];
    const m = cellMarkup(r, c, preview);
    el.className = m.cls;
    el.innerHTML = m.html;
    el.setAttribute('aria-label', m.label);
    el.tabIndex = (focusCell.r === r && focusCell.c === c) ? 0 : -1;
  }
}
function renderCell(r, c) {
  if (!run) return;
  const el = cellEls[r * D.COLS + c];
  if (!el) return;
  const m = cellMarkup(r, c, null);
  el.className = m.cls;
  el.innerHTML = m.html;
  el.setAttribute('aria-label', m.label);
}

function availableTypes() {
  if (!run) return [];
  return D.CRYSTAL_ORDER.filter((t) => (run.order.kit[t] || 0) > 0);
}

function renderKit() {
  if (!run) return;
  const o = run.order;
  const types = availableTypes();
  if (selectedType && !types.includes(selectedType)) selectedType = null;
  els['kit'].innerHTML = types.map((t, i) => `<button type="button" class="kit-item ${selectedType === t ? 'selected' : ''}" data-type="${t}" aria-pressed="${selectedType === t}" data-tip="${D.CRYSTALS[t].name}: ${D.CRYSTALS[t].desc}">
      <span class="kit-key">${i + 1}</span>
      <span class="kit-ico">${crystalSvg(t, 0)}</span>
      <span class="kit-name">${D.CRYSTALS[t].short}</span>
      <span class="kit-count">×${o.kit[t]}</span>
    </button>`).join('') || '<span class="kit-empty">Kit empty</span>';
}

function beamPoints(beam, count) {
  const pts = [[beam.startC * 100 + 50, beam.startR * 100 + 50]];
  const n = Math.min(count, beam.cells.length);
  for (let i = 0; i < n; i++) pts.push([beam.cells[i].c * 100 + 50, beam.cells[i].r * 100 + 50]);
  return pts;
}
function drawBeams(beams, progress) {
  const svg = els['beam-svg'];
  if (!svg) return;
  let html = '';
  for (const b of beams) {
    const col = D.BEAM_COLORS[b.color] || D.BEAM_COLORS.white;
    const n = progress ? progress(b) : b.cells.length;
    if (n <= 0) continue;
    const pts = beamPoints(b, n);
    if (pts.length < 2) continue;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
    html += `<path d="${d}" class="beam-glow" stroke="${col.glow}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".2"/>`;
    html += `<path d="${d}" class="beam-core" stroke="${col.hex}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  }
  svg.innerHTML = html;
}

function renderPreview() {
  if (!run) return;
  const o = run.order;
  const cooking = run.phase === 'cook' && !animating;
  const info = cooking ? previewInfo() : null;
  if (!animating) drawBeams(info ? info.res.beams : [], null);
  const pill = els['preview-pill'], formula = els['preview-formula'], score = els['preview-score'];
  pill.className = 'preview-pill';
  if (!cooking) {
    pill.textContent = run.phase === 'served' ? 'Order served' : run.phase === 'lost' ? 'The lamp goes dark' : 'Watch the light';
    formula.textContent = '';
    score.textContent = '';
  } else {
    const res = info.res;
    const wakes = res.wakes.length + res.echoWakes.length;
    const reveals = res.reveals.length;
    const veiledWoken = [...res.wakes, ...res.echoWakes.map((e) => e.gi)].filter((gi) => o.glowlings[gi].veiled).length;
    const spent = res.used.length;
    const refund = run.charms.includes('thrifty') && !o.refundUsed && spent > 0;
    const gained = wakes * D.SCORE.glowling + Math.max(0, wakes - 1) * D.SCORE.combo + veiledWoken * D.SCORE.veiled;
    let f = '';
    if (res.allAwake) {
      pill.textContent = 'All glowlings will wake!';
      pill.classList.add('good');
      f = `${wakes} glowling${wakes === 1 ? '' : 's'} × ${D.SCORE.glowling}`;
      if (wakes > 1) f += ` + combo ${(wakes - 1) * D.SCORE.combo}`;
      if (veiledWoken > 0) f += ` + veiled ${veiledWoken * D.SCORE.veiled}`;
      f += ` + clear ${D.SCORE.clear}`;
      score.textContent = `+${gained + D.SCORE.clear}`;
    } else if (wakes > 0) {
      pill.textContent = `Will wake ${wakes} glowling${wakes === 1 ? '' : 's'}`;
      pill.classList.add('ok');
      f = `${wakes} × ${D.SCORE.glowling}`;
      if (wakes > 1) f += ` + combo ${(wakes - 1) * D.SCORE.combo}`;
      if (veiledWoken > 0) f += ` + veiled ${veiledWoken * D.SCORE.veiled}`;
      score.textContent = `+${gained}`;
    } else if (reveals > 0) {
      pill.textContent = `Will reveal ${reveals} veiled bud${reveals === 1 ? '' : 's'}`;
      pill.classList.add('info');
      f = 'No wake yet — check the color';
      score.textContent = '+0';
    } else if (o.placed.length > 0) {
      pill.textContent = 'No glowlings on this path';
      pill.classList.add('warn');
      f = spent > 0 ? `${spent} crystal${spent === 1 ? '' : 's'} would be spent` : 'Move or flip a crystal';
      score.textContent = '+0';
    } else {
      pill.textContent = 'Place a crystal';
      f = 'The lamp fires straight';
      score.textContent = '';
    }
    if (spent > 0) f += ` · spends ${refund ? Math.max(0, spent - 1) : spent}`;
    if (refund && spent > 0) f += ' (Thrifty returns 1)';
    formula.textContent = f;
  }
  const canFire = cooking && info && info.res.effective;
  els['btn-fire'].disabled = !canFire;
  els['btn-clear'].disabled = !cooking || o.placed.length === 0;
}

function coachTip() {
  if (!run || run.phase !== 'cook' || animating) return '';
  const o = run.order;
  const res = E.previewShot(run);
  const wakes = res.wakes.length + res.echoWakes.length;
  const dark = o.glowlings.filter((g) => !g.awake).length;
  const veiledLeft = o.glowlings.filter((g) => g.veiled && !g.revealed && !g.awake).length;
  const kitLeft = E.sumCounts(o.kit) + o.placed.length;
  if (res.allAwake) return 'Every glowling is on the beam. Press Fire!';
  if (o.critic === 'snob' && o.shots === 0) return 'Puff allows one shot. Make the preview wake every glowling before you fire.';
  if (run.orderIndex === 0 && run.night === 1 && o.placed.length === 0 && wakes === 0) return 'Pick a crystal from your kit, then tap a seabed cell to place it. The pale line shows where the beam will go.';
  if (veiledLeft > 0 && res.reveals.length === 0 && wakes === 0) return 'Veiled buds hide their color. Touch one with any beam to reveal it.';
  if (kitLeft <= 1 && dark > 0) return 'Last crystal! Check the preview before you fire.';
  if (o.placed.length === 0 && wakes === 0 && run.stats.shotsFired === 0) return 'The lamp fires straight. Place a Mirror to bend the beam toward a glowling.';
  if (selectedType && o.placed.length === 0) return 'Tap an empty cell to place it. Tap a placed Mirror to flip it. Right-click to take it back.';
  if (o.placed.length > 0 && wakes === 0 && res.reveals.length === 0) return 'No glowling on this path yet. Flip a Mirror or try another cell.';
  return '';
}
function renderCoach() {
  const tip = coachTip();
  const el = els['coach'];
  if (!tip) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  el.classList.remove('hidden');
  el.classList.toggle('coach-dup', tip.startsWith('Every glowling is on the beam'));
  el.innerHTML = `<span class="coach-ico">${UI_ICONS.lamp}</span><span>${tip}</span>`;
}

// ---------------------------------------------------------------------------
// Player actions
// ---------------------------------------------------------------------------
function selectType(type) {
  if (!run || run.phase !== 'cook' || animating) return;
  if ((run.order.kit[type] || 0) <= 0) { audio.invalid(); return; }
  selectedType = selectedType === type ? null : type;
  audio.select();
  renderKit(); renderBoard(); renderCoach();
}

function onCellClick(r, c) {
  if (performance.now() < suppressClickUntil) return;
  if (animating || !run || run.phase !== 'cook') return;
  const o = run.order;
  const k = E.keyOf(r, c);
  focusCell = { r, c };
  if (k === E.keyOf(o.lamp.r, o.lamp.c)) { toast('The lamp fires in the direction of its arrow.'); audio.uiClick(); return; }
  const p = o.placed.find((x) => x.r === r && x.c === c);
  if (p) {
    if (p.type === 'mirror') {
      E.rotateCrystal(run, r, c);
      audio.flip();
      renderBoard(); renderPreview(); renderCoach();
    } else {
      toast(`${D.CRYSTALS[p.type].name}: ${D.CRYSTALS[p.type].desc}`);
      audio.uiClick();
    }
    return;
  }
  const g = o.glowlings.find((x) => x.r === r && x.c === c);
  if (g) { toast(glowlingInfo(g)); audio.uiClick(); return; }
  if (o.rocks.includes(k)) { toast('A rock blocks the beam. Route around it, or draft Tunneler.'); audio.uiClick(); return; }
  if (!selectedType) {
    const first = availableTypes()[0];
    if (!first) { toast('Your kit is empty.'); audio.invalid(); return; }
    selectedType = first;
  }
  const res = E.placeCrystal(run, selectedType, r, c);
  if (!res.ok) { toast(res.why); audio.invalid(); return; }
  audio.place();
  if ((o.kit[selectedType] || 0) <= 0) selectedType = null;
  renderBoard(); renderKit(); renderPreview(); renderCoach();
}

function removeAt(r, c) {
  if (!run || run.phase !== 'cook' || animating) return false;
  const res = E.removeCrystal(run, r, c);
  if (!res.ok) return false;
  audio.remove();
  renderBoard(); renderKit(); renderPreview(); renderCoach();
  return true;
}

function clearPlaced() {
  if (!run || run.phase !== 'cook' || animating) return;
  const res = E.clearPlaced(run);
  if (!res.ok || res.count === 0) return;
  audio.clear();
  renderBoard(); renderKit(); renderPreview(); renderCoach();
}

function checkStamps(r, victory) {
  const owned = new Set(save.meta.stamps);
  const add = [];
  const has = (id) => { if (!owned.has(id)) { owned.add(id); add.push(id); } };
  if (r.stats.oneShots >= 1) has('oneshot');
  if (r.stats.bestShot >= 3) has('combo');
  if (r.stats.veiledWoken >= 3) has('veiled');
  if (r.totalScore >= D.BIG_NIGHT_SCORE) has('big_night');
  if (victory && r.night === 1) has('first_night');
  if (victory && r.night === 3) has('abyss');
  if (add.length) { save.meta.stamps = [...owned]; saveSoon(); }
  return add;
}

function onFire() {
  if (!run || run.phase !== 'cook' || animating) return;
  const res = E.previewShot(run);
  if (!res.effective) { toast('Nothing on this path yet. Place a crystal or flip a mirror.'); audio.invalid(); shakeBoard(3); return; }
  const placedBefore = run.order.placed.map((p) => ({ ...p }));
  const out = E.applyShot(run);
  if (out.noop) return;
  const newStamps = checkStamps(run, false);
  if (newStamps.length) {
    const st = D.STAMPS.find((s) => s.id === newStamps[0]);
    toast(`Stamp earned: ${st.name}`, 2600);
    audio.stamp();
  }
  playShot(out, placedBefore);
}

// ---------------------------------------------------------------------------
// Shot presentation
// ---------------------------------------------------------------------------
function playShot(out, placedBefore) {
  const res = out.res;
  const order = run.order;
  const speed = settings.speed === 'instant' ? 0 : settings.speed === 'fast' ? 0.42 : 1;
  const rm = settings.reduceMotion ? 0.5 : 1;
  const cellMs = 46 * speed * rm;
  animating = true;
  selectedType = null;
  renderKit(); renderPreview(); renderCoach();
  els['btn-skip'].classList.remove('hidden');
  audio.fire();
  if (settings.speed === 'instant' || cellMs <= 0) { finishPresentation(out, true); return; }
  flashScreen('rgba(160,240,255,.16)');
  const events = [];
  const beamStart = new Map(), beamSplit = new Map(), beamEnd = new Map();
  let wakeIdx = 0;
  let maxT = 0;
  for (const b of res.beams) {
    const st = b.parent >= 0 ? (beamSplit.get(b.parent) ?? beamEnd.get(b.parent) ?? 0) : 0;
    beamStart.set(b.id, st);
    const en = st + b.cells.length * cellMs;
    beamEnd.set(b.id, en);
    maxT = Math.max(maxT, en);
    let splitT = en;
    b.cells.forEach((cell, i) => {
      const t = st + (i + 1) * cellMs;
      if (cell.ev === 'split') splitT = t;
      const fxX = (cell.c + 0.5) / D.COLS, fxY = (cell.r + 0.5) / D.ROWS;
      if (cell.ev === 'wake') {
        const combo = wakeIdx++;
        events.push({ t, hit: true, fn: () => {
          renderCell(cell.r, cell.c);
          audio.wake(combo);
          const g = order.glowlings[cell.glow];
          const col = D.COLORS[g.color];
          fx.burst(fxX, fxY, [col.hex, col.glow, '#ffffff'], 14);
          fx.ring(fxX, fxY, col.glow, 0.1);
          floater(cell.r, cell.c, `+${D.SCORE.glowling + (combo > 0 ? D.SCORE.combo : 0)}`, combo > 0 ? 'combo' : 'wake');
        } });
      } else if (cell.ev === 'reveal') {
        events.push({ t, fn: () => { renderCell(cell.r, cell.c); audio.reveal(); fx.ring(fxX, fxY, '#c9d8ff', 0.08); floater(cell.r, cell.c, 'Revealed', 'info'); } });
      } else if (cell.ev === 'mismatch') {
        events.push({ t, fn: () => { renderCell(cell.r, cell.c); audio.mismatch(); floater(cell.r, cell.c, 'Wrong color', 'bad'); } });
      } else if (cell.ev === 'rock') {
        events.push({ t, fn: () => { audio.rock(); fx.dust(fxX, fxY, '#7fa8c4', 8); floater(cell.r, cell.c, 'Blocked', 'bad'); shakeBoard(4); } });
      } else if (cell.ev === 'tunnel') {
        events.push({ t, fn: () => { audio.tunnel(); fx.dust(fxX, fxY, '#bff3ff', 6); floater(cell.r, cell.c, 'Tunnel', 'info'); } });
      } else if (cell.ev === 'split') {
        events.push({ t, fn: () => { audio.split(); fx.ring(fxX, fxY, '#bff3ff', 0.09); } });
      }
      if (i > 0 && i % 3 === 0) events.push({ t, fn: () => audio.beamTick(i) });
    });
    if (b.end === 'fade') {
      const last = b.cells[b.cells.length - 1];
      if (last) events.push({ t: en, fn: () => { audio.fade(); floater(last.r, last.c, 'Faded', 'info'); } });
    }
    beamSplit.set(b.id, splitT);
  }
  let echoT = maxT + 80;
  for (const e of res.echoWakes) {
    const g = order.glowlings[e.gi];
    const combo = wakeIdx++;
    const t = echoT; echoT += 70;
    const fxX = (g.c + 0.5) / D.COLS, fxY = (g.r + 0.5) / D.ROWS;
    events.push({ t, hit: true, fn: () => {
      renderCell(g.r, g.c); audio.wake(combo);
      const col = D.COLORS[g.color];
      fx.burst(fxX, fxY, [col.hex, col.glow, '#ffffff'], 12);
      fx.ring(fxX, fxY, col.glow, 0.1);
      floater(g.r, g.c, `+${D.SCORE.glowling + D.SCORE.combo}`, 'combo');
    } });
  }
  const refundIdx = out.refunded ? res.used[0] : -1;
  const spendT = Math.max(maxT, echoT) + 40;
  res.used.forEach((ui, n) => {
    const item = placedBefore[ui];
    if (!item) return;
    const fxX = (item.c + 0.5) / D.COLS, fxY = (item.r + 0.5) / D.ROWS;
    if (ui === refundIdx) {
      events.push({ t: spendT + 60, fn: () => { renderCell(item.r, item.c); audio.refund(); fx.ring(fxX, fxY, '#ffd166', 0.09); floater(item.r, item.c, 'Returned', 'info'); renderKit(); } });
    } else {
      events.push({ t: spendT + n * 45, fn: () => { renderCell(item.r, item.c); audio.spend(); fx.shards(fxX, fxY, ['#bff3ff', '#5fe3ff', '#ffffff'], 10); } });
    }
  });
  const endT = spendT + res.used.length * 45 + 260;
  events.sort((a, b) => a.t - b.t);
  pres = { events, idx: 0, t0: performance.now(), endT, out, res, beamStart, cellMs };
  pres.raf = requestAnimationFrame(presTick);
}

function presTick(now) {
  if (!pres) return;
  const hitstop = settings.hitstop && !settings.reduceMotion && settings.juice > 0;
  let elapsed = now - pres.t0;
  while (pres.idx < pres.events.length && pres.events[pres.idx].t <= elapsed) {
    const ev = pres.events[pres.idx++];
    try { ev.fn(); } catch {}
    if (ev.hit && hitstop) { pres.t0 += 42; break; }
  }
  elapsed = now - pres.t0;
  const { res, beamStart, cellMs } = pres;
  drawBeams(res.beams, (b) => {
    const st = beamStart.get(b.id) || 0;
    if (elapsed <= st) return 0;
    return Math.min(b.cells.length, Math.floor((elapsed - st) / cellMs) + 1);
  });
  if (elapsed >= pres.endT) { finishPresentation(pres.out, false); return; }
  pres.raf = requestAnimationFrame(presTick);
}

function skipPresentation() {
  if (pendingBanner) { const fn = pendingBanner; pendingBanner = null; clearTimeout(bannerTimer); fn(); return; }
  if (pres) { const out = pres.out; finishPresentation(out, true); }
}

function finishPresentation(out, skipped) {
  if (pres) { cancelAnimationFrame(pres.raf); pres = null; }
  els['btn-skip'].classList.add('hidden');
  animating = false;
  renderAll();
  if (out.served) {
    const p = out.payout;
    const bits = [`Clear +${p.clear}`];
    if (p.unused > 0) bits.push(`Unused ×${p.unused} +${p.unusedBonus}`);
    if (p.oneShot > 0) bits.push(`One shot +${p.oneShot}`);
    if (p.critic > 0) bits.push(`Critic +${p.critic}`);
    showBanner(`<span class="banner-title">Order served!</span><span class="banner-score">+${p.total}</span><span class="banner-sub">${bits.join(' · ')}</span>`, 'good');
    audio.serve();
    flashScreen('rgba(255,209,102,.2)');
    animating = true;
    els['btn-skip'].classList.remove('hidden');
    pendingBanner = () => { pendingBanner = null; hideBanner(); proceedAfterServed(); };
    bannerTimer = setTimeout(() => { if (pendingBanner) { const fn = pendingBanner; pendingBanner = null; fn(); } }, skipped ? 750 : 1150);
    return;
  }
  if (out.lost) { showDefeat(); return; }
  hideBanner();
  renderAll();
}

function proceedAfterServed() {
  animating = false;
  els['btn-skip'].classList.add('hidden');
  hideBanner();
  if (run.orderIndex >= D.ORDERS_PER_NIGHT - 1) {
    E.advanceOrder(run);
    showVictory();
    return;
  }
  const picks = E.makeDraft(run);
  audio.draft();
  showDraft(picks);
}

function pickCharmFlow(id) {
  if (!run || run.phase !== 'draft') return;
  const res = E.pickCharm(run, id);
  if (!res.ok) return;
  audio.charmPick();
  closeOverlay();
  E.advanceOrder(run);
  renderAll();
  if (run.phase === 'critic') showCriticIntro();
}

function doConcede() {
  if (!run) return;
  E.concede(run);
  showDefeat();
}

// ---------------------------------------------------------------------------
// Banners + overlays
// ---------------------------------------------------------------------------
function showBanner(html, cls = '') {
  const b = els['board-banner'];
  b.innerHTML = html;
  b.className = `board-banner ${cls}`;
  b.classList.remove('hidden');
}
function hideBanner() {
  const b = els['board-banner'];
  b.classList.add('hidden');
  b.innerHTML = '';
}

function setBackgroundInert(on) {
  for (const id of ['landing', 'game']) { const el = document.getElementById(id); if (el) el.inert = on; }
}
function openOverlay(html, opts = {}) {
  overlay = opts.name || 'overlay';
  els['overlay-root'].innerHTML = `<div class="overlay-backdrop" data-ov-backdrop></div><div class="overlay-panel ${opts.cls || ''}" role="dialog" aria-modal="true" aria-label="${opts.label || 'Dialog'}">${html}</div>`;
  els['overlay-root'].classList.add('open');
  setBackgroundInert(true);
  const first = els['overlay-root'].querySelector('[data-autofocus]') || els['overlay-root'].querySelector('button, input');
  if (first) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch {} }, 40);
}
function closeOverlay() {
  overlay = null;
  els['overlay-root'].innerHTML = '';
  els['overlay-root'].classList.remove('open');
  setBackgroundInert(false);
}

function showDefeat() {
  const lessons = E.defeatLessons(run);
  const ls = run.lastShot || {};
  const reason = ls.reason === 'shots' ? 'Puff allows only one shot, and glowlings are still dark.' : ls.reason === 'concede' ? 'You conceded the night. The lamp waits for your return.' : 'You ran out of crystals with glowlings still dark.';
  audio.lose();
  const html = `<div class="ov-card ov-defeat">
    <div class="ov-kicker">The lamp goes dark</div>
    <h2 class="ov-title">${run.visitor.name} leaves in the dark</h2>
    <p class="ov-text">${reason}</p>
    <div class="ov-lessons"><h3>What to try next time</h3><ul>${lessons.map((l) => `<li>${l}</li>`).join('')}</ul></div>
    <div class="ov-stats">
      <div><span>Night</span><b>${run.night}</b></div>
      <div><span>Visitor</span><b>${run.orderIndex + 1} / ${D.ORDERS_PER_NIGHT}</b></div>
      <div><span>Score</span><b>${E.fmtNum(run.totalScore)}</b></div>
      <div><span>Best shot</span><b>${run.stats.bestShot}</b></div>
    </div>
    <div class="ov-actions">
      <button type="button" class="btn btn-primary" data-act="retry" data-autofocus>Try Again <kbd>Enter</kbd></button>
      <button type="button" class="btn btn-ghost" data-act="title">Back to Title <kbd>Esc</kbd></button>
    </div>
  </div>`;
  openOverlay(html, { name: 'defeat', label: 'Defeat' });
}

function showVictory() {
  const night = run.night;
  const score = run.totalScore;
  const prevBest = save.meta.best;
  const newBest = score > prevBest;
  save.meta.best = Math.max(prevBest, score);
  save.meta.wins = Math.max(save.meta.wins, night);
  save.meta.nightUnlocked = Math.max(save.meta.nightUnlocked, Math.min(D.MAX_NIGHT, night + 1));
  const newStamps = checkStamps(run, true);
  saveNow();
  audio.win();
  flashScreen('rgba(255,209,102,.22)');
  const nextNight = night < D.MAX_NIGHT ? night + 1 : 0;
  const stampHtml = newStamps.length ? `<div class="ov-stamps"><h3>New stamps</h3><div class="ov-stamp-row">${newStamps.map((id) => { const st = D.STAMPS.find((s) => s.id === id); return `<div class="ov-stamp">${stampSvg(id, true)}<span>${st.name}</span></div>`; }).join('')}</div></div>` : '';
  const html = `<div class="ov-card ov-victory">
    <div class="ov-kicker">Night ${night} cleared</div>
    <h2 class="ov-title">The deep is glowing</h2>
    <div class="ov-bigscore"><span>Night score</span><b>${E.fmtNum(score)}</b>${newBest ? '<em>New best!</em>' : `<small>Best ${E.fmtNum(save.meta.best)}</small>`}</div>
    <div class="ov-stats">
      <div><span>Glowlings woken</span><b>${run.stats.glowlingsWoken}</b></div>
      <div><span>Best shot</span><b>${run.stats.bestShot}</b></div>
      <div><span>One-shot orders</span><b>${run.stats.oneShots}</b></div>
      <div><span>Crystals spent</span><b>${run.stats.crystalsSpent}</b></div>
    </div>
    ${stampHtml}
    <div class="ov-actions">
      ${nextNight ? `<button type="button" class="btn btn-primary" data-act="next-night" data-autofocus>Next night: Night ${nextNight} <kbd>Enter</kbd></button>` : `<button type="button" class="btn btn-primary" data-act="retry" data-autofocus>Play Night ${night} again <kbd>Enter</kbd></button>`}
      ${nextNight ? `<button type="button" class="btn btn-ghost" data-act="retry">Replay Night ${night}</button>` : ''}
      <button type="button" class="btn btn-ghost" data-act="title">Back to Title <kbd>Esc</kbd></button>
    </div>
  </div>`;
  openOverlay(html, { name: 'victory', label: 'Night cleared' });
}

function showDraft(picks) {
  const cards = picks.map((id, i) => {
    const ch = D.CHARM_BY_ID[id];
    return `<button type="button" class="charm-card rarity-${ch.rarity}" data-act="pick-charm" data-id="${id}" ${i === 0 ? 'data-autofocus' : ''}>
      <span class="charm-card-key">${i + 1}</span>
      <span class="charm-card-ico">${charmSvg(id)}</span>
      <span class="charm-card-name">${ch.name}</span>
      <span class="charm-card-desc">${ch.desc}</span>
      <span class="charm-card-rarity"><i></i>${ch.rarity}</span>
    </button>`;
  }).join('');
  const html = `<div class="ov-card ov-draft">
    <div class="ov-kicker">Order served</div>
    <h2 class="ov-title">The tide leaves a gift</h2>
    <p class="ov-text">Pick one charm. It stays with you for the rest of this night.</p>
    <div class="draft-row">${cards}</div>
    <p class="ov-hint">Press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> or tap a charm.</p>
  </div>`;
  openOverlay(html, { name: 'draft', label: 'Choose a charm' });
}

function showCriticIntro() {
  const c = D.CRITICS[run.order.critic];
  audio.criticSting();
  const hints = c.hints(run.night);
  const html = `<div class="ov-card ov-critic" style="--tone:${c.tone}">
    <div class="critic-portrait">${avatarSvg(c.art)}</div>
    <div class="ov-kicker">Critic visitor</div>
    <h2 class="ov-title">${c.name}</h2>
    <p class="ov-quote">“${c.taunt}”</p>
    <div class="critic-rule-box"><span>Tonight's rule</span><b>${c.rule(run.night)}</b></div>
    <ul class="critic-hints">${hints.map((h) => `<li>${h}</li>`).join('')}</ul>
    <div class="ov-actions"><button type="button" class="btn btn-primary" data-act="face-critic" data-autofocus>Face the critic <kbd>Enter</kbd></button></div>
  </div>`;
  openOverlay(html, { name: 'critic', label: c.name });
}

function openHow() {
  const crystals = D.CRYSTAL_ORDER.map((t) => `<div class="how-crystal"><span class="how-crystal-ico">${crystalSvg(t, 0)}</span><div><b>${D.CRYSTALS[t].name}</b><p>${D.CRYSTALS[t].desc}</p></div></div>`).join('');
  const critics = D.CRITIC_ORDER.map((id) => { const c = D.CRITICS[id]; return `<div class="how-critic"><span class="how-critic-ico">${avatarSvg(c.art)}</span><div><b>${c.name}</b><p>${c.rule(1).replace(/\d+/, 'N')} ${c.hints(1)[0]}</p></div></div>`; }).join('');
  const html = `<div class="ov-card ov-how">
    <button type="button" class="ov-close" data-act="close" aria-label="Close">${UI_ICONS.close}</button>
    <div class="ov-kicker">How to play</div>
    <h2 class="ov-title">Wake the deep</h2>
    <div class="how-grid">
      <section><h3>The goal</h3><p>Every visitor brings sleeping <b>glowlings</b>. Wake them all before your crystals run out. Place light crystals on the seabed, then <b>Fire</b> the lamp. The preview line shows exactly where the beam will go.</p></section>
      <section><h3>Light and color</h3><p><b>Pearl</b> glowlings wake to a white beam. <b>Rose</b> and <b>Aqua</b> glowlings wake only to their own color. A <b>veiled</b> bud hides its color: touch it with any beam to reveal it. White light splits into Rose and Aqua at a Prism.</p></section>
      <section><h3>Crystals are spent</h3><p>Any crystal the beam touches is spent for the order. Crystals the beam misses stay in your kit. Waking all glowlings in one shot, and keeping crystals unused, earns bonus score.</p></section>
      <section><h3>Critics</h3><p>Every third visitor is a critic with one extra rule. You see the rule before you start.</p><div class="how-critics">${critics}</div></section>
    </div>
    <h3 class="how-h">Crystals</h3>
    <div class="how-crystals">${crystals}</div>
    <h3 class="how-h">Controls</h3>
    <div class="how-controls">
      <span><kbd>1</kbd>–<kbd>5</kbd> pick a crystal</span><span><kbd>Click</kbd> / <kbd>Tap</kbd> place or flip</span><span><kbd>Right-click</kbd> / long press take back</span><span><kbd>Drag</kbd> move a crystal</span><span><kbd>F</kbd> fire</span><span><kbd>C</kbd> clear</span><span><kbd>Arrows</kbd> move focus</span><span><kbd>Enter</kbd> / <kbd>Space</kbd> act or skip</span><span><kbd>Esc</kbd> deselect</span>
    </div>
    <div class="ov-actions"><button type="button" class="btn btn-primary" data-act="close" data-autofocus>Got it <kbd>Esc</kbd></button></div>
  </div>`;
  openOverlay(html, { name: 'how', label: 'How to play', cls: 'ov-wide' });
}

function openSettings() {
  const s = settings;
  const seg = (key, opts) => `<div class="seg" role="group" aria-label="${key}">${opts.map(([v, label]) => `<button type="button" class="seg-btn ${String(s[key]) === String(v) ? 'on' : ''}" data-set="${key}" data-val="${v}" aria-pressed="${String(s[key]) === String(v)}">${label}</button>`).join('')}</div>`;
  const toggle = (key, label) => `<div class="set-row"><span>${label}</span><button type="button" class="toggle ${s[key] ? 'on' : ''}" data-set="${key}" data-val="toggle" aria-pressed="${s[key]}">${s[key] ? 'On' : 'Off'}</button></div>`;
  const slider = (key, label) => `<div class="set-row"><span>${label}</span><div class="slider-wrap"><input type="range" min="0" max="100" step="5" value="${s[key]}" data-set="${key}" aria-label="${label}"><span class="set-val" id="set-val-${key}">${s[key]}</span></div></div>`;
  const html = `<div class="ov-card ov-settings">
    <button type="button" class="ov-close" data-act="close" aria-label="Close">${UI_ICONS.close}</button>
    <div class="ov-kicker">Settings</div>
    <h2 class="ov-title">Tune the light</h2>
    <div class="set-group"><h3>Feel</h3>
      <div class="set-row"><span>Juice</span>${seg('juice', [[0, 'Off'], [1, 'Low'], [2, 'Normal'], [3, 'High']])}</div>
      <div class="set-row"><span>Animation speed</span>${seg('speed', [['normal', 'Normal'], ['fast', 'Fast'], ['instant', 'Instant']])}</div>
      ${toggle('reduceMotion', 'Reduce motion')}
      ${toggle('flash', 'Screen flash')}
      ${toggle('shake', 'Board shake')}
      ${toggle('hitstop', 'Hit-stop')}
    </div>
    <div class="set-group"><h3>Sound</h3>
      ${slider('volMusic', 'Music')}
      ${slider('volSfx', 'Effects')}
      ${slider('volAmb', 'Ambience')}
      ${slider('volUi', 'Interface')}
      <div class="set-row"><span>Mute all</span><button type="button" class="toggle ${s.muted ? 'on' : ''}" data-set="muted" data-val="toggle" aria-pressed="${s.muted}">${s.muted ? 'On' : 'Off'}</button></div>
    </div>
    <p class="ov-hint">Progress saves on this device. Reduce motion also slows animation and removes shake and flash.</p>
    <div class="ov-actions"><button type="button" class="btn btn-primary" data-act="close" data-autofocus>Done <kbd>Esc</kbd></button></div>
  </div>`;
  openOverlay(html, { name: 'settings', label: 'Settings' });
}

function openConfirm({ name, title, text, yesLabel, yesAct, noLabel = 'Keep playing' }) {
  const html = `<div class="ov-card ov-confirm">
    <div class="ov-kicker">Are you sure?</div>
    <h2 class="ov-title">${title}</h2>
    <p class="ov-text">${text}</p>
    <div class="ov-actions">
      <button type="button" class="btn btn-primary" data-act="keep-playing" data-autofocus>${noLabel} <kbd>Esc</kbd></button>
      <button type="button" class="btn btn-ghost" data-act="${yesAct}">${yesLabel}</button>
    </div>
  </div>`;
  openOverlay(html, { name, label: title });
}

function onOverlayChange(e) {
  const t = e.target;
  if (!t || !t.dataset || !t.dataset.set) return;
  const key = t.dataset.set;
  if (!(key in settings)) return;
  if (t.dataset.val === 'toggle') settings[key] = !settings[key];
  else if (t.dataset.val !== undefined) settings[key] = key === 'juice' ? Number(t.dataset.val) : t.dataset.val;
  else settings[key] = Number(t.value);
  applySettings();
  saveSoon();
  if (t.dataset.val === 'toggle') {
    t.classList.toggle('on', !!settings[key]);
    t.setAttribute('aria-pressed', String(!!settings[key]));
    t.textContent = settings[key] ? 'On' : 'Off';
  } else if (t.dataset.val !== undefined) {
    const group = t.parentElement;
    if (group) for (const b of group.querySelectorAll(`[data-set="${key}"]`)) { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  } else {
    const v = document.getElementById(`set-val-${key}`);
    if (v) v.textContent = String(settings[key]);
  }
  if (key === 'muted') updateSoundBtn();
}

function onOverlayClick(e) {
  const setBtn = e.target.closest('[data-set]');
  if (setBtn && setBtn.tagName === 'BUTTON') { onOverlayChange({ target: setBtn }); return; }
  const actEl = e.target.closest('[data-act]');
  if (!actEl) return;
  const act = actEl.dataset.act;
  if (act === 'close') { closeOverlay(); audio.uiBack(); }
  else if (act === 'face-critic') { closeOverlay(); E.faceCritic(run); audio.uiClick(); renderAll(); }
  else if (act === 'pick-charm') { pickCharmFlow(actEl.dataset.id); }
  else if (act === 'retry') { audio.uiClick(); startRun(run ? run.night : selectedNight); }
  else if (act === 'next-night') { audio.uiClick(); startRun(Math.min(D.MAX_NIGHT, (run ? run.night : 0) + 1)); }
  else if (act === 'title') { audio.uiBack(); toTitle(); }
  else if (act === 'keep-playing') { closeOverlay(); audio.uiBack(); }
  else if (act === 'leave-yes') { closeOverlay(); toTitle(); }
  else if (act === 'concede-yes') { closeOverlay(); doConcede(); }
}

// ---------------------------------------------------------------------------
// Board pointer: drag to move, long press to take back
// ---------------------------------------------------------------------------
function onBoardPointerDown(e) {
  if (e.button !== 0) return;
  if (!run || run.phase !== 'cook' || animating) return;
  const cell = e.target.closest('.cell');
  if (!cell) return;
  const r = +cell.dataset.r, c = +cell.dataset.c;
  const p = run.order.placed.find((x) => x.r === r && x.c === c);
  if (!p) return;
  dragState = { r, c, type: p.type, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, timer: 0 };
  dragState.timer = setTimeout(() => {
    if (!dragState || dragState.moved) return;
    const ok = removeAt(dragState.r, dragState.c);
    if (ok) { suppressClickUntil = performance.now() + 450; if (navigator.vibrate) { try { navigator.vibrate(8); } catch {} } }
    dragState = null;
  }, 520);
}
function onBoardPointerMove(e) {
  if (!dragState) return;
  const dx = e.clientX - dragState.x0, dy = e.clientY - dragState.y0;
  if (!dragState.moved && Math.hypot(dx, dy) > 9) {
    dragState.moved = true;
    clearTimeout(dragState.timer);
    const g = document.createElement('div');
    g.className = 'drag-ghost';
    g.innerHTML = crystalSvg(dragState.type, 0);
    document.body.appendChild(g);
    dragState.ghost = g;
  }
  if (dragState.ghost) {
    dragState.ghost.style.left = `${e.clientX}px`;
    dragState.ghost.style.top = `${e.clientY}px`;
  }
}
function onBoardPointerUp(e) {
  if (!dragState) return;
  clearTimeout(dragState.timer);
  const ds = dragState;
  dragState = null;
  if (ds.ghost) ds.ghost.remove();
  if (!ds.moved) return;
  suppressClickUntil = performance.now() + 450;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const cell = el && el.closest ? el.closest('.cell') : null;
  if (!cell) return;
  const nr = +cell.dataset.r, nc = +cell.dataset.c;
  if (nr === ds.r && nc === ds.c) return;
  const rem = E.removeCrystal(run, ds.r, ds.c);
  if (!rem.ok) return;
  const pl = E.placeCrystal(run, rem.type, nr, nc);
  if (!pl.ok) { E.placeCrystal(run, rem.type, ds.r, ds.c); toast(pl.why); audio.invalid(); }
  else { audio.place(); focusCell = { r: nr, c: nc }; }
  renderBoard(); renderKit(); renderPreview(); renderCoach();
}

// ---------------------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------------------
function onKeyDown(e) {
  const key = e.key;
  if (overlay) {
    const onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (key === 'Escape') {
      if (['how', 'settings', 'confirm-leave', 'confirm-concede'].includes(overlay)) { e.preventDefault(); closeOverlay(); audio.uiBack(); }
      else if (overlay === 'defeat' || overlay === 'victory') { e.preventDefault(); toTitle(); }
      return;
    }
    if (overlay === 'draft' && ['1', '2', '3'].includes(key)) {
      e.preventDefault();
      const b = els['overlay-root'].querySelectorAll('.charm-card')[Number(key) - 1];
      if (b) b.click();
      return;
    }
    if (key === 'Enter' || key === ' ') {
      if (onBtn) return;
      let sel = null;
      if (overlay === 'critic') sel = '[data-act="face-critic"]';
      else if (overlay === 'defeat') sel = '[data-act="retry"]';
      else if (overlay === 'victory') sel = '[data-autofocus]';
      else if (overlay === 'confirm-leave' || overlay === 'confirm-concede') sel = '[data-autofocus]';
      if (sel) { e.preventDefault(); const b = els['overlay-root'].querySelector(sel); if (b) b.click(); }
    }
    return;
  }
  if (animating) {
    if (key === ' ' || key === 'Enter' || key === 'Escape') { e.preventDefault(); skipPresentation(); }
    return;
  }
  if (screen === 'landing') {
    if (key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button'))) { e.preventDefault(); startRun(selectedNight); }
    return;
  }
  if (screen !== 'game' || !run || run.phase !== 'cook') return;
  if (key === 'f' || key === 'F') { e.preventDefault(); onFire(); return; }
  if (key === 'c' || key === 'C') { e.preventDefault(); clearPlaced(); return; }
  if (key === 'Escape') {
    e.preventDefault();
    if (selectedType) { selectedType = null; audio.deselect(); renderKit(); renderBoard(); renderCoach(); }
    else openConfirm({ name: 'confirm-leave', title: 'Leave the night?', text: 'Your progress in this night will be lost.', yesLabel: 'Leave', yesAct: 'leave-yes' });
    return;
  }
  if (/^[1-5]$/.test(key)) {
    const types = availableTypes();
    const t = types[Number(key) - 1];
    if (t) { e.preventDefault(); selectedType = t; audio.select(); renderKit(); renderBoard(); renderCoach(); }
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
    e.preventDefault();
    let { r, c } = focusCell;
    if (key === 'ArrowUp') r = Math.max(0, r - 1);
    if (key === 'ArrowDown') r = Math.min(D.ROWS - 1, r + 1);
    if (key === 'ArrowLeft') c = Math.max(0, c - 1);
    if (key === 'ArrowRight') c = Math.min(D.COLS - 1, c + 1);
    focusCell = { r, c };
    renderBoard();
    const el = cellEls[r * D.COLS + c];
    if (el) el.focus({ preventScroll: true });
    return;
  }
  if (key === 'Backspace' || key === 'Delete') { e.preventDefault(); removeAt(focusCell.r, focusCell.c); }
}

// ---------------------------------------------------------------------------
// Wiring + init
// ---------------------------------------------------------------------------
function buildBoard() {
  const board = els['board'];
  board.innerHTML = '';
  cellEls = [];
  for (let r = 0; r < D.ROWS; r++) for (let c = 0; c < D.COLS; c++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell cell-empty';
    b.dataset.r = String(r); b.dataset.c = String(c);
    b.setAttribute('role', 'gridcell');
    b.tabIndex = (r === 3 && c === 3) ? 0 : -1;
    board.appendChild(b);
    cellEls.push(b);
  }
}

function bindEvents() {
  els['night-pick'].addEventListener('click', (e) => {
    const b = e.target.closest('[data-night]'); if (!b) return;
    const n = Number(b.dataset.night);
    if (n > save.meta.nightUnlocked) { toast(`Clear Night ${n - 1} to unlock Night ${n}.`); audio.invalid(); return; }
    selectedNight = n; audio.uiClick(); renderLanding();
  });
  els['btn-open'].addEventListener('click', () => { audio.uiClick(); startRun(selectedNight); });
  els['btn-how'].addEventListener('click', () => { audio.uiClick(); openHow(); });
  els['btn-settings'].addEventListener('click', () => { audio.uiClick(); openSettings(); });
  els['btn-home'].addEventListener('click', () => {
    audio.uiClick();
    if (run && run.phase === 'cook' && !animating) openConfirm({ name: 'confirm-leave', title: 'Leave the night?', text: 'Your progress in this night will be lost.', yesLabel: 'Leave', yesAct: 'leave-yes' });
    else toTitle();
  });
  els['btn-concede'].addEventListener('click', () => {
    audio.uiClick();
    if (run && !animating) openConfirm({ name: 'confirm-concede', title: 'Concede this night?', text: 'The night ends now. You will see what to try next time.', yesLabel: 'Concede', yesAct: 'concede-yes' });
  });
  els['btn-sound'].addEventListener('click', () => { settings.muted = !settings.muted; applySettings(); saveSoon(); audio.uiClick(); });
  els['btn-game-settings'].addEventListener('click', () => { audio.uiClick(); openSettings(); });
  els['btn-game-help'].addEventListener('click', () => { audio.uiClick(); openHow(); });
  els['btn-fire'].addEventListener('click', () => { audio.uiClick(); onFire(); });
  els['btn-clear'].addEventListener('click', () => { clearPlaced(); });
  els['btn-skip'].addEventListener('click', (e) => { e.stopPropagation(); skipPresentation(); });
  els['board-banner'].addEventListener('click', () => { if (pendingBanner) skipPresentation(); });
  els['kit'].addEventListener('click', (e) => { const b = e.target.closest('[data-type]'); if (b) selectType(b.dataset.type); });
  els['board'].addEventListener('click', (e) => { const cell = e.target.closest('.cell'); if (cell) onCellClick(+cell.dataset.r, +cell.dataset.c); });
  els['board'].addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const cell = e.target.closest('.cell');
    if (cell) { suppressClickUntil = performance.now() + 300; removeAt(+cell.dataset.r, +cell.dataset.c); }
  });
  els['board'].addEventListener('pointerdown', onBoardPointerDown);
  window.addEventListener('pointermove', onBoardPointerMove);
  window.addEventListener('pointerup', onBoardPointerUp);
  window.addEventListener('pointercancel', onBoardPointerUp);
  els['overlay-root'].addEventListener('click', onOverlayClick);
  els['overlay-root'].addEventListener('input', (e) => { if (e.target && e.target.matches && e.target.matches('input[type=range][data-set]')) onOverlayChange(e); });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', () => { if (fx) fx.resize(); });
  document.addEventListener('pointerover', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) showTip(t, t.dataset.tip); });
  document.addEventListener('pointerout', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && tipEl === t) hideTip(); });
  document.addEventListener('focusin', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) showTip(t, t.dataset.tip); });
  document.addEventListener('focusout', () => hideTip());
  document.addEventListener('visibilitychange', () => { if (!hero) return; if (document.hidden) hero.stop(); else if (screen === 'landing') hero.start(); });
}

function init() {
  const ids = ['landing', 'hero-canvas', 'night-pick', 'night-note', 'btn-open', 'best-score', 'best-wins', 'stamp-count', 'btn-how', 'btn-settings', 'stamp-shelf',
    'game', 'btn-home', 'hud-tide', 'hud-score', 'btn-sound', 'btn-game-settings', 'btn-game-help', 'ticket', 'visitor-art', 'visitor-name', 'visitor-text', 'goal-count', 'goal-dots', 'goal-note', 'critic-strip', 'charms-row', 'ticket-stats', 'coach', 'board-wrap', 'board', 'beam-svg', 'fx-canvas', 'board-banner', 'btn-skip', 'preview', 'preview-pill', 'preview-formula', 'preview-score', 'kit', 'btn-fire', 'btn-clear', 'btn-concede',
    'flash', 'overlay-root', 'float-root', 'toast-root', 'tooltip'];
  for (const id of ids) els[id] = document.getElementById(id);
  audio = new GlowAudio();
  fx = new BoardFx(els['fx-canvas']);
  hero = new HeroScene(els['hero-canvas']);
  hero.resize();
  applySettings();
  buildBoard();
  bindEvents();
  showScreen('landing');
  const unlock = () => {
    audio.unlock();
    audio.setScene(screen === 'game' ? 'game' : 'landing');
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  requestAnimationFrame(() => { hero.resize(); fx.resize(); });
}
init();
