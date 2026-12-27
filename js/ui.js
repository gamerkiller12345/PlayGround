(function () {
  'use strict';
  const D = window.GameData, E = window.Engine, I = window.Icons;
  const icon = I.icon;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const SAVE_KEY = 'tiny-crown-save-v1';
  const MUTE_KEY = 'tiny-crown-muted';
  const SIZE = 10;

  let state = null;
  let landed = false;
  let ui = { modal: null, muted: false, aiThinking: false, rightScroll: 0, leftScroll: 0, mapCtx: null, autoScroll: false };
  try { ui.muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const num = n => (n > 0 ? '+' + n : String(n));
  const pct = (a, b) => Math.max(0, Math.min(100, b > 0 ? (a / b) * 100 : 0));
  const plural = (n, s, p) => n + ' ' + (n === 1 ? s : (p || s + 's'));

  // ---------- Sound ----------
  const Sound = {
    ctx: null,
    ensure() {
      if (ui.muted) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    tone(freq, dur, type, vol, delay, endFreq) {
      const ctx = this.ensure(); if (!ctx) return;
      const t0 = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.04, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.03);
    },
    noise(dur, vol, delay, freq) {
      const ctx = this.ensure(); if (!ctx) return;
      const t0 = ctx.currentTime + (delay || 0), len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
      const g = ctx.createGain(); g.gain.value = vol || 0.05;
      src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(t0);
    },
    play(name) {
      if (ui.muted) return;
      try {
        switch (name) {
          case 'click': this.tone(520, 0.045, 'sine', 0.025, 0, 420); break;
          case 'select': this.tone(440, 0.07, 'triangle', 0.04, 0, 560); this.tone(660, 0.08, 'sine', 0.03, 0.05); break;
          case 'move': this.tone(190, 0.07, 'sine', 0.05, 0, 140); this.noise(0.06, 0.025, 0, 700); break;
          case 'error': this.tone(150, 0.14, 'sawtooth', 0.025, 0, 110); break;
          case 'open': this.tone(380, 0.06, 'sine', 0.03, 0, 500); break;
          case 'found': [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.045, i * 0.085)); this.noise(0.15, 0.03, 0, 600); break;
          case 'ruin': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.26, 'sine', 0.04, i * 0.07)); break;
          case 'tech': [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.045, i * 0.09)); break;
          case 'attack': this.noise(0.16, 0.09, 0, 1200); this.tone(120, 0.16, 'triangle', 0.08, 0, 62); break;
          case 'kill': this.noise(0.2, 0.09, 0, 900); this.tone(140, 0.24, 'triangle', 0.07, 0, 70); this.tone(330, 0.2, 'sine', 0.035, 0.1); break;
          case 'capture': [262, 330, 392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.05, i * 0.1)); break;
          case 'end': this.tone(262, 0.22, 'sine', 0.035, 0, 196); this.noise(0.18, 0.025, 0, 500); break;
          case 'turn': this.tone(392, 0.28, 'sine', 0.035, 0, 440); this.tone(587, 0.3, 'sine', 0.028, 0.1); break;
          case 'war': this.tone(164, 0.36, 'sawtooth', 0.035, 0, 110); this.tone(123, 0.5, 'sine', 0.05, 0.08, 82); break;
          case 'buy': this.tone(880, 0.07, 'triangle', 0.04); this.tone(1175, 0.16, 'triangle', 0.04, 0.06); break;
          case 'victory': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.055, i * 0.13)); break;
          case 'defeat': [392, 349, 294, 233, 175].forEach((f, i) => this.tone(f, 0.55, 'sine', 0.055, i * 0.16)); break;
        }
      } catch (e) {}
    }
  };

  // ---------- Tile art ----------
  function tileArt(t) {
    const v = (t.x * 7 + t.y * 11) % 4;
    const wrap = inner => '<svg viewBox="0 0 64 64" preserveAspectRatio="none" aria-hidden="true">' + inner + '</svg>';
    switch (t.terrain) {
      case 'ocean': {
        const y = 15 + v * 4;
        return wrap(
          '<path d="M-8 ' + y + 'c8-5 16-5 24 0s16 5 24 0 16-5 24 0" fill="none" stroke="#A7DCE8" stroke-width="1.3" opacity=".34"/>' +
          '<path d="M-10 ' + (y + 23) + 'c8-5 16-5 24 0s16 5 24 0 16-5 24 0" fill="none" stroke="#76C1D4" stroke-width="1.2" opacity=".42"/>' +
          '<path d="M' + (15 + v * 6) + ' 50h7M' + (40 - v * 4) + ' ' + (9 + v * 2) + 'h5" stroke="#C5E9F0" stroke-width="1.2" opacity=".28" stroke-linecap="round"/>' +
          '<circle cx="' + (52 - v * 5) + '" cy="' + (34 + v * 3) + '" r="1" fill="#D6F0F4" opacity=".32"/>'
        );
      }
      case 'coast': {
        return wrap(
          '<path d="M-4 43C10 32 22 48 36 38s22-5 32 3" fill="none" stroke="#DDF3F4" stroke-width="8" opacity=".16"/>' +
          '<path d="M2 19c5-3.5 11-3.5 16 0M34 51c5-3.5 11-3.5 16 0M42 12c4-2.5 8-2.5 12 0" fill="none" stroke="#F1FBFC" stroke-width="1.5" opacity=".55" stroke-linecap="round"/>' +
          '<path d="M0 48c8-4 14-4 22 0" fill="none" stroke="#BFE7EE" stroke-width="1.2" opacity=".5" stroke-linecap="round"/>' +
          '<circle cx="' + (12 + v * 8) + '" cy="' + (8 + v * 3) + '" r="1.1" fill="#F4FCFD" opacity=".5"/>'
        );
      }
      case 'lake': {
        return wrap(
          '<path d="M-4 22c8-4 15-4 23 0s15 4 23 0 15-4 23 0" fill="none" stroke="#DDF5F8" stroke-width="1.4" opacity=".45"/>' +
          '<path d="M-4 45c8-4 15-4 23 0s15 4 23 0 15-4 23 0" fill="none" stroke="#C9EDF1" stroke-width="1.2" opacity=".38"/>' +
          '<ellipse cx="' + (18 + v * 9) + '" cy="' + (34 + (v % 2) * 10) + '" rx="6.5" ry="3.4" fill="#4E9A76" opacity=".88"/>' +
          '<path d="M' + (18 + v * 9) + ' ' + (34 + (v % 2) * 10) + 'l5-2" stroke="#7FC09A" stroke-width="1"/>' +
          '<circle cx="' + (21 + v * 9) + '" cy="' + (31 + (v % 2) * 10) + '" r="1.9" fill="#FBEFE3"/><circle cx="' + (21 + v * 9) + '" cy="' + (31 + (v % 2) * 10) + '" r=".85" fill="#E9B2A0"/>' +
          '<path d="M42 15l2-6M46 15l-1-5M44 15v-6" stroke="#5A9A72" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>'
        );
      }
      case 'grass': {
        const bx = 9 + v * 9, by = 45 - (v % 2) * 12;
        const tuft = (x, y, s) => '<path d="M' + x + ' ' + y + 'c0-' + (4 * s) + ' 1.5-' + (6 * s) + ' 2-' + (9 * s) + 'M' + (x + 2) + ' ' + y + 'c0-' + (3 * s) + ' 2-' + (5 * s) + ' 4-' + (6 * s) + 'M' + (x + 2) + ' ' + y + 'c-1-' + (3 * s) + ' -3-' + (4 * s) + ' -5-' + (5 * s) + '" fill="none" stroke="#6B9454" stroke-width="1.25" stroke-linecap="round" opacity=".8"/>';
        return wrap(
          '<path d="M0 58c14-5 28-3 40-6s18-1 24 1v11H0z" fill="#7CA266" opacity=".36"/>' +
          tuft(bx, by, 1) + tuft(bx + 25, by - 14 + v * 2, .85) + tuft(bx - 3, by - 23, .75) +
          '<circle cx="' + (bx + 12) + '" cy="' + (by - 12) + '" r="1.5" fill="#FBF2D6"/><circle cx="' + (bx + 34) + '" cy="' + (by - 2) + '" r="1.3" fill="#F7DFAE"/><circle cx="' + (bx - 1) + '" cy="' + (by - 5) + '" r="1.1" fill="#FBF2D6"/>' +
          '<path d="M4 8h4M50 50h5M57 19h3" stroke="#CDE0AC" stroke-width="1.1" stroke-linecap="round" opacity=".5"/>'
        );
      }
      case 'plains': {
        const ox = v * 5;
        const stalk = (x, y, h) => '<path d="M' + x + ' ' + y + 'v-' + h + 'M' + x + ' ' + (y - h * .55) + 'l3-2M' + x + ' ' + (y - h * .75) + 'l-3-2M' + x + ' ' + (y - h) + 'l2-3M' + x + ' ' + (y - h) + 'l-2-2" fill="none" stroke="#A88C42" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>';
        return wrap(
          '<path d="M-4 24c18-9 34-8 68-1M-4 35c22-9 42-8 72 1M-4 47c20-9 40-8 72 0" fill="none" stroke="#C3AA5E" stroke-width="1.1" opacity=".42"/>' +
          '<path d="M0 58h64v6H0z" fill="#B99F57" opacity=".28"/>' +
          stalk(12 + ox, 49, 17) + stalk(20 + ox, 45, 12) + stalk(43 - ox * .5, 51, 19) + stalk(52 - ox * .5, 46, 13) + stalk(32 + ox * .4, 39, 13) +
          '<circle cx="' + (24 + ox) + '" cy="30" r="1.2" fill="#F7E9BA" opacity=".8"/>'
        );
      }
      case 'forest': {
        const pine = (x, y, s, c1, c2) => '<rect x="' + (x - 1.15 * s) + '" y="' + (y - 3 * s) + '" width="' + (2.3 * s) + '" height="' + (6 * s) + '" rx="1" fill="#6A4A34"/>' +
          '<path d="M' + x + ' ' + (y - 23 * s) + 'L' + (x + 8 * s) + ' ' + (y - 8 * s) + 'h-2.5l6.2 ' + (8.5 * s) + 'h-4l6 ' + (8.5 * s) + 'H' + (x - 7.7 * s) + 'l6-8.5h-4l6.2-8.5H' + (x - 5.2 * s) + 'z" fill="' + (c1 || '#2E6550') + '"/>' +
          '<path d="M' + x + ' ' + (y - 23 * s) + 'l3.2 ' + (6.2 * s) + 'h-1.8l4 ' + (6.5 * s) + 'h-5.4z" fill="' + (c2 || '#4A8367') + '" opacity=".85"/>';
        const roundTree = (x, y, s, c) => '<rect x="' + (x - 1.2 * s) + '" y="' + (y - 5 * s) + '" width="' + (2.4 * s) + '" height="' + (7 * s) + '" rx="1" fill="#6A4A34"/><circle cx="' + x + '" cy="' + (y - 13 * s) + '" r="' + (7.5 * s) + '" fill="' + c + '"/><circle cx="' + (x - 3 * s) + '" cy="' + (y - 16 * s) + '" r="' + (4.4 * s) + '" fill="#6FA079" opacity=".75"/>';
        if (v % 2 === 0) {
          return wrap(
            '<path d="M0 55c16-5 34-5 64 0v9H0z" fill="#5E8C5B" opacity=".35"/>' +
            roundTree(46, 51, 1.05, '#C7983D') + pine(14, 49, .92) + pine(31, 52, 1.12) + pine(49, 53, .72, '#356E58') +
            '<path d="M6 57c4-2 9-2 14 0M36 59c4-2 8-2 13 0" stroke="#5A8659" stroke-width="1.3" fill="none" opacity=".5" stroke-linecap="round"/>'
          );
        }
        return wrap(
          '<path d="M0 55c16-5 34-5 64 0v9H0z" fill="#5E8C5B" opacity=".35"/>' +
          pine(47, 50, 1.04) + roundTree(15, 50, .9, '#3D7861') + pine(31, 53, 1.05, '#336B55') +
          '<path d="M5 58c4-2 9-2 13 0M36 60c4-2 8-2 13 0" stroke="#5A8659" stroke-width="1.3" fill="none" opacity=".5" stroke-linecap="round"/>'
        );
      }
      case 'hills': {
        return wrap(
          (v % 2 === 0
            ? '<path d="M-6 58C4 30 20 22 34 36c7 7 11 13 15 22z" fill="#8DAB75"/><path d="M30 58c8-22 22-31 40-20v20z" fill="#7F9E69"/>' +
              '<path d="M-2 57C8 36 20 29 31 39" fill="none" stroke="#D3E0B3" stroke-width="1.6" opacity=".7" stroke-linecap="round"/><path d="M38 55c7-17 18-22 28-17" fill="none" stroke="#C6D7A6" stroke-width="1.4" opacity=".6" stroke-linecap="round"/>'
            : '<path d="M-8 58C2 34 15 24 30 34c10 7 14 14 19 24z" fill="#7F9E69"/><path d="M26 58c9-24 25-33 44-19v19z" fill="#8DAB75"/>' +
              '<path d="M4 56C10 38 19 31 28 37" fill="none" stroke="#C6D7A6" stroke-width="1.5" opacity=".65" stroke-linecap="round"/><path d="M34 56c8-18 20-23 31-15" fill="none" stroke="#D3E0B3" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>') +
          '<path d="M0 58h64v6H0z" fill="#7B9A66" opacity=".55"/>' +
          '<path d="M10 51l1-4 1 3 2-2M48 48l1-3 1 2 2-2" stroke="#E4EDCB" stroke-width="1" fill="none" opacity=".55" stroke-linecap="round"/>'
        );
      }
      case 'mountain': {
        const flip = v % 2 === 1;
        return wrap(
          '<path d="M-4 64L14 27l10 14L37 15l20 30 10 19z" fill="#9C978E"/>' +
          (flip
            ? '<path d="M40 15L62 64H22z" fill="#6F7077"/><path d="M40 15l8 16-6-4-4 6-5-5z" fill="#F8F4EA"/><path d="M14 27l9 21-7-5-5 5z" fill="#7F8088"/><path d="M14 27l4 9-3-2-3 3z" fill="#F3EFE4"/>'
            : '<path d="M22 34L36 64H2z" fill="#777981"/><path d="M22 34l6 12-4-2-3 4-4-4z" fill="#F6F1E6"/><path d="M40 15l14 30-9-9-6 6z" fill="#6F7077"/><path d="M40 15l6 12-4-3-3 5-4-4z" fill="#FAF6ED"/>') +
          '<path d="M0 61c14-4 26-2 38-5s18-2 26 0v8H0z" fill="#9A9387" opacity=".55"/>'
        );
      }
      default: return '';
    }
  }

  function townSvg(isCapital) {
    return '<svg viewBox="0 0 64 48" aria-hidden="true">' +
      '<ellipse cx="32" cy="43" rx="26" ry="5" fill="rgba(12,28,22,.32)"/>' +
      '<rect x="6" y="25" width="16" height="17" rx="1" fill="#F2E5CD"/><polygon points="4,26 14,15 24,26" fill="var(--civ)"/><polygon points="14,15 24,26 17,26" fill="rgba(0,0,0,.16)"/>' +
      '<rect x="21" y="17" width="17" height="25" rx="1" fill="#FBF2DF"/><polygon points="18,18 29.5,6 41,18" fill="var(--civ)"/><polygon points="29.5,6 41,18 33,18" fill="rgba(0,0,0,.16)"/>' +
      '<rect x="39" y="27" width="17" height="15" rx="1" fill="#EBDCC2"/><polygon points="37,28 47.5,18 58,28" fill="var(--civ)"/><polygon points="47.5,18 58,28 51,28" fill="rgba(0,0,0,.16)"/>' +
      '<rect x="27" y="31" width="5" height="11" rx="2" fill="#5D4433"/><rect x="11" y="30" width="3.5" height="4.5" rx=".6" fill="#86A4AA"/><rect x="45" y="32" width="3.5" height="4" rx=".6" fill="#86A4AA"/>' +
      (isCapital ? '<path d="M29.5 6V1.5h7l-2 2 2 2h-7" fill="var(--gold-bright)" stroke="rgba(0,0,0,.25)" stroke-width=".5"/><circle cx="29.5" cy="6" r="1.5" fill="var(--gold-bright)"/>' : '') +
      '</svg>';
  }

  // ---------- Map context & rendering ----------
  function getMapContext() {
    const ctx = { reach: null, attacks: new Map(), attackList: [], found: null, selUnit: null, selCity: null };
    if (!state) return ctx;
    const sel = state.selected;
    if (sel && sel.type === 'unit') {
      const u = E.unitById(state, sel.id);
      if (u && u.civ === 'player') {
        ctx.selUnit = u;
        if (u.mp > 0) {
          ctx.reach = E.reachableTiles(state, u);
          ctx.attackList = E.attackTargets(state, u);
          for (const a of ctx.attackList) ctx.attacks.set(E.key(a.x, a.y), a);
        }
        if (u.type === 'settler') {
          ctx.found = new Set(E.validFoundTiles(state, u).map(t => E.key(t.x, t.y)));
        }
      }
    } else if (sel && sel.type === 'city') {
      const c = E.cityById(state, sel.id);
      if (c) ctx.selCity = c;
    }
    return ctx;
  }

  function unitTokenHtml(u, mini, selectedId) {
    const def = D.UNITS[u.type];
    const hpPct = pct(u.hp, 12);
    const hpc = hpPct <= 25 ? 'low' : hpPct <= 55 ? 'mid' : '';
    const cls = ['unit-token', u.civ, selectedId === u.id ? 'selected' : '', !mini && u.civ === 'player' && u.mp === 0 && !u.fort ? 'spent' : ''].join(' ');
    return '<div class="' + cls + '"><div class="token-disc">' + icon(def.icon) + '</div>' +
      '<div class="token-hp"><i class="' + hpc + '" style="width:' + hpPct + '%"></i></div>' +
      (u.fort ? '<span class="token-badge">' + icon('shield') + '</span>' : '') + '</div>';
  }

  function tileHtml(t, ctx, mini) {
    if (!ctx) ctx = {};
    const k = E.key(t.x, t.y);
    const terrain = D.TERRAIN[t.terrain];
    const classes = ['tile'];
    const reachInfo = ctx.reach && ctx.reach.get(k);
    const attack = ctx.attacks && ctx.attacks.get(k);
    const reachable = !mini && ctx.reach && reachInfo && !(ctx.selUnit && ctx.selUnit.x === t.x && ctx.selUnit.y === t.y) && !attack;
    const foundValid = !mini && ctx.found && ctx.found.has(k) && !t.cityId;
    if (reachable) classes.push('reachable');
    if (attack) classes.push('attackable');
    if (foundValid) classes.push('found-valid');
    if (state.focusedTile && state.focusedTile.x === t.x && state.focusedTile.y === t.y && !mini) classes.push('focused');
    if (ctx.selCity && t.ownerCity === ctx.selCity.id && !mini) classes.push('in-city');
    const city = t.cityId ? E.cityById(state, t.cityId) : null;
    const unitHere = E.unitAt(state, t.x, t.y);
    let unit = null;
    if (unitHere) {
      if (mini) unit = unitHere;
      else if (unitHere.civ === 'player') unit = unitHere;
      else if (E.isVisibleToPlayer(state, t.x, t.y)) unit = unitHere;
    }
    if (city) classes.push('has-city');
    if (unit) classes.push('has-unit');
    let aria = terrain.name + ' at ' + String.fromCharCode(65 + t.x) + (t.y + 1);
    if (city) aria += ', city of ' + city.name;
    if (t.ruin) aria += ', ancient ruin';
    if (unit) aria += ', ' + D.CIVS[unit.civ].name + ' ' + D.UNITS[unit.type].name;
    if (reachable) aria += ', reachable in ' + reachInfo.cost + ' movement';
    if (attack) aria += ', attack target';
    if (foundValid) aria += ', valid city site';

    let html = '<div class="' + classes.join(' ') + '" data-action="tile" data-x="' + t.x + '" data-y="' + t.y + '" data-terrain="' + t.terrain + '" role="gridcell" aria-label="' + esc(aria) + '">';
    html += '<div class="tile-art">' + tileArt(t) + '</div>';
    // territory
    if (t.owner) {
      const e = { t: false, r: false, b: false, l: false };
      const chk = (dx, dy, edge) => { const n = E.getTile(state, t.x + dx, t.y + dy); if (!n || n.owner !== t.owner) e[edge] = true; };
      chk(0, -1, 't'); chk(1, 0, 'r'); chk(0, 1, 'b'); chk(-1, 0, 'l');
      const tcls = ['terr', t.owner];
      if (e.t) tcls.push('edge-t'); if (e.r) tcls.push('edge-r'); if (e.b) tcls.push('edge-b'); if (e.l) tcls.push('edge-l');
      html += '<div class="' + tcls.join(' ') + '"></div>';
    }
    html += '<div class="shade"></div>';
    // hints
    let hint = '';
    if (attack) hint += '<span class="attack-mark">' + icon('swords') + '</span>';
    if (reachable) hint += '<span class="move-dot' + (reachInfo.cost <= 1 ? ' single' : '') + '">' + (reachInfo.cost > 1 ? reachInfo.cost : '') + '</span>';
    if (foundValid) hint += '<span class="found-mark">' + icon('flag') + '</span>';
    if (hint) html += '<div class="hint">' + hint + '</div>';
    // ruin
    if (t.ruin) html += '<div class="ruin">' + icon('landmark') + '</div><span class="ruin-badge">?</span>';
    // city
    if (city) {
      const meta = D.CIVS[city.civ];
      const isCap = state.civs[city.civ].capitalId === city.id;
      const selCity = !mini && ctx.selCity && ctx.selCity.id === city.id;
      const maxHp = E.cityMaxHp(city);
      const hpPct = pct(city.hp, maxHp);
      const hpc = hpPct <= 25 ? 'crit' : hpPct <= 50 ? 'low' : '';
      html += '<div class="city-town" style="--civ:' + meta.color + '">' + townSvg(isCap) + '</div>' +
        '<div class="city-banner' + (selCity ? ' sel' : '') + '" data-action="city-banner" data-city="' + city.id + '" style="--civ:' + meta.color + ';--civ-dark:' + meta.dark + '">' +
        (isCap ? '<span class="city-star">' + icon('star') + '</span>' : '') +
        '<span class="city-name">' + esc(city.name) + '</span><span class="city-pop">' + city.pop + '</span></div>' +
        '<div class="city-hp"><i class="' + hpc + '" style="width:' + hpPct + '%"></i></div>';
    }
    if (unit) html += unitTokenHtml(unit, mini, !mini && ctx.selUnit ? ctx.selUnit.id : null);
    html += '</div>';
    return html;
  }

  function renderLandingMap() {
    const el = $('#landing-map');
    if (!el) return;
    const prev = state;
    state = E.createGame();
    let html = '';
    for (const t of state.tiles) html += tileHtml(t, {}, true);
    el.innerHTML = html;
    state = prev;
  }

  function renderMap() {
    const el = $('#map');
    if (!el) return;
    ui.mapCtx = getMapContext();
    let html = '';
    for (const t of state.tiles) html += tileHtml(t, ui.mapCtx, false);
    el.innerHTML = html;
  }
  // ---------- Economy helpers ----------
  function civIncome(civId) {
    let gold = 0, science = 0, food = 0, prod = 0;
    for (const c of state.cities.filter(c => c.civ === civId)) {
      const y = E.cityYields(state, c);
      gold += y.gold; science += y.science; food += y.foodSurplus; prod += y.prod;
    }
    return { gold, science, food, prod };
  }
  function cityCount(civId) { return state.cities.filter(c => c.civ === civId).length; }

  function getAdvisor() {
    const p = state.civs.player;
    const cities = state.cities.filter(c => c.civ === 'player');
    const settler = state.units.find(u => u.civ === 'player' && u.type === 'settler');
    if (cities.length === 1 && settler && state.turn <= 7) {
      const here = E.foundCityReason(state, 'player', settler.x, settler.y, settler.id) === null;
      const spots = E.validFoundTiles(state, settler);
      if (spots.length) {
        if (here) return { text: '<b>Your Settler can found a city right here.</b> Plant a second banner before Kaldor grows too comfortable.', label: 'Select Settler', action: 'select-settler' };
        return { text: '<b>Found a second city.</b> Select your Settler — glowing green flags mark every valid site.', label: 'Select Settler', action: 'select-settler' };
      }
    }
    if (!p.activeTech) return { text: '<b>Your scholars are idle.</b> Choose a new pursuit to keep your science moving.', label: 'Choose research', action: 'research-open' };
    const idleCity = cities.find(c => !c.producing);
    if (idleCity) return { text: '<b>' + esc(idleCity.name) + ' has no project.</b> Put its craftsmen to work on a unit, building or wonder.', label: 'Choose production', action: 'production-open-city', cityId: idleCity.id };
    const idleU = state.units.find(u => u.civ === 'player' && u.mp > 0 && !u.fort);
    if (idleU) {
      const def = D.UNITS[idleU.type];
      return { text: '<b>' + def.name + ' still has orders to give.</b> ' + (idleU.type === 'settler' ? 'Travel to a flagged site and found a city.' : 'Move to a highlighted tile, scout a ruin, or strike a red target.'), label: 'Select ' + def.name, action: 'select-unit-order', unitId: idleU.id };
    }
    if (p.atWar) return { text: '<b>Kaldor is at war with you.</b> Hold hills and cities, focus your attacks, and keep a garrison in Aurelia.' };
    return { text: '<b>All is quiet.</b> End the turn to gather yields, grow your cities and let Kaldor make their move.' };
  }

  // ---------- Left column ----------
  function renderLeft() {
    const p = state.civs.player;
    const inc = civIncome('player');
    const pb = E.legacyBreakdown(state, 'player'), rb = E.legacyBreakdown(state, 'rival');
    const maxLegacy = Math.max(pb.total, rb.total, 1);
    const pCities = cityCount('player'), pUnits = state.units.filter(u => u.civ === 'player').length;
    const techId = p.activeTech;
    const tech = techId ? D.TECHS[techId] : null;
    let researchHtml;
    if (tech) {
      const prog = p.techProgress[techId] || 0;
      const rem = Math.max(0, tech.cost - prog);
      const bank = p.scienceBank;
      const turns = Math.max(1, Math.ceil(Math.max(0, rem - bank) / Math.max(1, inc.science)));
      researchHtml = '<div class="card-head"><span class="eyebrow">' + icon('flask') + 'Research</span><span class="chip">' + (rem - bank <= 0 ? 'Ready' : plural(turns, 'turn') + ' left') + '</span></div>' +
        '<div class="research-main"><div class="research-icon">' + icon(tech.icon) + '</div><div class="research-info"><b>' + tech.name + '</b><span>' + esc(tech.effect) + '</span></div></div>' +
        '<div class="progress"><i style="width:' + pct(prog, tech.cost) + '%"></i></div>' +
        '<div class="research-meta"><span><b>' + prog + '</b> / ' + tech.cost + ' science</span><span>' + (bank > 0 ? bank + ' banked' : '') + '</span></div>' +
        '<div style="margin-top:9px"><button class="btn btn-soft btn-sm btn-block" data-action="research-open">' + icon('refresh') + ' Change pursuit</button></div>';
    } else {
      researchHtml = '<div class="card-head"><span class="eyebrow">' + icon('flask') + 'Research</span><span class="chip">Idle</span></div>' +
        '<div class="research-main"><div class="research-icon" style="background:rgba(28,46,42,.08);color:var(--ink-2);box-shadow:none">' + icon('sparkle') + '</div><div class="research-info"><b>Choose a pursuit</b><span>' + plural(p.scienceBank, 'science point') + ' waiting in your treasury of ideas.</span></div></div>' +
        '<div class="progress"><i style="width:0%"></i></div>' +
        '<div class="research-meta"><span>Every city contributes each turn.</span><span>+ ' + inc.science + ' / turn</span></div>' +
        '<div style="margin-top:9px"><button class="btn btn-primary btn-sm btn-block" data-action="research-open">' + icon('arrow') + ' Choose research</button></div>';
    }
    const goals = [
      { done: pCities >= 2, label: 'Found a second city' },
      { done: p.researched.length >= 1, label: 'Master a technology' },
      { done: p.ruinsFound >= 1, label: 'Claim an ancient ruin' },
      { done: state.cities.some(c => c.civ === 'player' && c.buildings.some(b => !D.BUILDINGS[b].wonder)) || state.cities.some(c => c.civ === 'player' && c.buildings.length > 0), label: 'Complete a building' },
      { done: state.cities.filter(c => c.civ === 'player').reduce((s, c) => s + c.pop, 0) >= 8, label: 'Grow to 8 citizens' }
    ];
    const goalDone = goals.filter(g => g.done).length;
    const adv = getAdvisor();
    let advBtn = '';
    if (adv.action) {
      let attrs = '';
      if (adv.cityId) attrs = ' data-city="' + adv.cityId + '"';
      if (adv.unitId) attrs = ' data-unit="' + adv.unitId + '"';
      advBtn = '<button class="btn btn-dark btn-sm btn-block advisor-cta" data-action="' + adv.action + '"' + attrs + '>' + adv.label + '</button>';
    }
    const html =
      '<section class="panel-card realm-card">' +
        '<div class="card-head"><span class="eyebrow">' + icon('crown') + 'Your Realm</span><span class="chip player">' + icon('crown') + 'Aurelia</span></div>' +
        '<div class="legacy-top"><div class="legacy-score"><b>' + pb.total + '</b><span>Legacy</span></div><div class="legacy-rival">Kaldor trails or leads<b>' + rb.total + '</b></div></div>' +
        '<div class="legacy-bars"><div class="legacy-bar"><i style="width:' + pct(pb.total, maxLegacy) + '%"></i></div><div class="legacy-bar rival"><i style="width:' + pct(rb.total, maxLegacy) + '%"></i></div></div>' +
        '<div class="legacy-legend"><span>You · ' + pb.total + '</span><span>Kaldor · ' + rb.total + '</span></div>' +
        '<div class="stat-grid" style="margin-top:12px">' +
          '<div class="stat"><span class="stat-ic gold">' + icon('coin') + '</span><div class="stat-txt"><b>' + p.gold + ' gold</b><span>+' + inc.gold + ' / turn</span></div></div>' +
          '<div class="stat"><span class="stat-ic science">' + icon('flask') + '</span><div class="stat-txt"><b>+' + inc.science + ' science</b><span>' + (p.scienceBank > 0 ? p.scienceBank + ' banked' : 'per turn') + '</span></div></div>' +
          '<div class="stat"><span class="stat-ic cities">' + icon('city') + '</span><div class="stat-txt"><b>' + plural(pCities, 'city', 'cities') + '</b><span>' + plural(pUnits, 'unit') + '</span></div></div>' +
          '<div class="stat"><span class="stat-ic tech">' + icon('book') + '</span><div class="stat-txt"><b>' + p.researched.length + ' / ' + Object.keys(D.TECHS).length + ' techs</b><span>' + (p.atWar ? 'At war' : 'At peace') + '</span></div></div>' +
        '</div>' +
      '</section>' +
      '<section class="panel-card research-card' + (tech ? '' : ' attention') + '">' + researchHtml + '</section>' +
      '<section class="panel-card goals-card"><div class="card-head"><span class="eyebrow">' + icon('star') + 'First Steps</span><span class="chip">' + goalDone + ' / ' + goals.length + '</span></div>' +
        '<div class="goals-list">' + goals.map(g => '<div class="goal' + (g.done ? ' done' : '') + '"><span class="goal-dot">' + icon('check') + '</span><span class="goal-label">' + g.label + '</span></div>').join('') + '</div>' +
      '</section>' +
      '<section class="panel-card advisor-card"><span class="eyebrow">' + icon('compass') + 'Royal Advisor</span><div class="advisor-row"><span class="advisor-seal">' + icon('crown') + '</span><p>' + adv.text + '</p></div>' + advBtn + '</section>';
    const col = $('#left-col');
    if (col) col.innerHTML = html;
  }

  function renderMobileHud() {
    const p = state.civs.player, inc = civIncome('player');
    const pt = E.legacyTotal(state, 'player'), rt = E.legacyTotal(state, 'rival');
    const techId = p.activeTech; const tech = techId ? D.TECHS[techId] : null;
    const prog = tech ? (p.techProgress[techId] || 0) : 0;
    const rHtml = tech
      ? '<button class="mh-card mh-research" data-action="research-open" aria-label="Research: ' + esc(tech.name) + '"><span class="mh-research-ic">' + icon(tech.icon) + '</span><span class="mh-research-txt"><b>' + tech.name + '</b><small>' + Math.round(pct(prog, tech.cost)) + '% studied</small></span><span class="mh-research-bar"><span class="progress" style="display:block"><i style="width:' + pct(prog, tech.cost) + '%"></i></span></span></button>'
      : '<button class="mh-card mh-research" data-action="research-open" aria-label="Choose research"><span class="mh-research-ic">' + icon('sparkle') + '</span><span class="mh-research-txt"><b>Choose research</b><small>Scholars idle</small></span></button>';
    const el = $('#mobile-hud');
    if (!el) return;
    el.innerHTML =
      '<div class="mh-card mh-legacy"><span class="mh-label">Legacy</span><span class="mh-scores"><b>' + pt + '</b><span>vs <em>' + rt + '</em></span></span></div>' +
      '<div class="mh-card mh-stat"><b>' + p.gold + '</b><span>Gold +' + inc.gold + '</span></div>' +
      '<div class="mh-card mh-stat"><b>+' + inc.science + '</b><span>Science</span></div>' + rHtml;
  }

  // ---------- Right column: unit panel ----------
  function unitPanelHtml(u) {
    const def = D.UNITS[u.type];
    const t = E.getTile(state, u.x, u.y);
    const terrain = D.TERRAIN[t.terrain];
    const city = E.cityAt(state, u.x, u.y);
    const attackList = def.str ? E.attackTargets(state, u) : [];
    const foundReason = u.type === 'settler' ? E.foundCityReason(state, 'player', u.x, u.y, u.id) : null;
    const inOwnCity = city && city.civ === 'player';
    const defBonus = terrain.def || 0, cityBonus = inOwnCity ? 2 : 0, fortBonus = u.fort ? 2 : 0;
    const hpP = pct(u.hp, 12), hpCls = hpP <= 25 ? 'low' : hpP <= 55 ? 'mid' : '';
    let status = '<b>' + terrain.name + '</b>' + (t.fresh ? ' · fresh water' : '') + (inOwnCity ? ' · in ' + esc(city.name) : '') + '. Defense ' + E.unitDefense(state, u) + (defBonus ? ' (+' + defBonus + ' terrain)' : '') + (cityBonus ? ' (+' + cityBonus + ' garrison)' : '') + (fortBonus ? ' (+' + fortBonus + ' fortified)' : '') + '. ';
    status += u.mp > 0 ? '<b>' + u.mp + '</b> of ' + def.move + ' movement left.' : 'No movement left this turn.';
    const canAct = state.phase === 'player' && !state.over;
    let actions = '';
    if (u.type === 'settler') {
      actions += '<button class="action-btn primary" data-action="found"' + (foundReason || !canAct ? ' disabled' : '') + '>' + icon('flag') + '<span class="action-text">Found City<small>' + (foundReason ? esc(foundReason) : 'Plant a new banner on this tile.') + '</small></span></button>';
    }
    if (def.str) {
      if (u.fort) actions += '<button class="action-btn" data-action="fortify"' + (!canAct || u.mp < 1 ? ' disabled' : '') + '>' + icon('shield') + '<span class="action-text">Wake Up<small>Stand ready to march again.</small></span></button>';
      else actions += '<button class="action-btn" data-action="fortify"' + (!canAct || u.mp < 1 ? ' disabled' : '') + '>' + icon('shield') + '<span class="action-text">Fortify<small>+2 defense. Ends movement and speeds recovery.</small></span></button>';
    }
    if (u.mp > 0) actions += '<button class="action-btn" data-action="skip"' + (!canAct ? ' disabled' : '') + '>' + icon('moon') + '<span class="action-text">Skip Turn<small>End this unit’s orders without digging in.</small></span></button>';
    if (inOwnCity) actions += '<button class="action-btn" data-action="city-view" data-city="' + city.id + '">' + icon('city') + '<span class="action-text">View ' + esc(city.name) + '<small>Open the city ledger and manage production.</small></span></button>';

    let attacksHtml = '';
    if (def.str) {
      attacksHtml = '<div class="rp-section"><div class="rp-section-title">Strikes in reach <span>' + (attackList.length ? plural(attackList.length, 'target') : 'range ' + (def.ranged || 1)) + '</span></div>';
      if (attackList.length) {
        attacksHtml += '<div class="attack-list">' + attackList.map(a => {
          const target = a.kind === 'city' ? E.cityById(state, a.id) : E.unitById(state, a.id);
          if (!target) return '';
          const p = a.preview;
          const subtitle = (a.kind === 'city' ? 'City' : D.UNITS[target.type].name) + ' · ' + target.hp + ' HP';
          let effect;
          if (p.capturesCity) effect = 'Capture city · you take ' + p.ret;
          else if (p.targetDies) effect = 'Destroy target · no retaliation';
          else if (p.ranged) effect = 'Deal ' + p.dmg + ' · no retaliation';
          else if (p.attackerDies) effect = 'Deal ' + p.dmg + ' · your unit would fall';
          else effect = 'Deal ' + p.dmg + ' · take ' + p.ret;
          const pill = p.capturesCity ? 'Capture' : p.targetDies ? 'Slay' : p.attackerDies ? 'Risk' : 'Strike';
          const danger = p.attackerDies;
          return '<button class="attack-card' + (danger ? ' danger' : '') + '" data-action="attack" data-kind="' + a.kind + '" data-id="' + a.id + '"' + (!canAct ? ' disabled' : '') + '>' +
            '<span class="attack-ic">' + icon(a.kind === 'city' ? 'city' : D.UNITS[target.type].icon) + '</span>' +
            '<span class="attack-txt"><b>' + esc(target.name || D.CIVS[target.civ].name + '’s ' + D.UNITS[target.type].name) + '</b><span>' + subtitle + ' — ' + effect + '</span></span><span class="attack-go">' + pill + '</span></button>';
        }).join('') + '</div>';
      } else {
        attacksHtml += '<div class="rp-desc" style="margin-top:0">' + (u.mp < 1 ? 'This unit has no movement left to strike with. New orders arrive next turn.' : 'No enemy in range. Move within ' + (def.ranged ? def.ranged + ' tiles' : 'an adjacent tile') + ' to strike' + (def.ranged ? ' from afar' : '') + '.') + '</div>';
      }
      attacksHtml += '</div>';
    } else if (u.type === 'settler') {
      attacksHtml = '<div class="rp-section"><div class="rp-section-title">Settler’s charter <span>city site</span></div><div class="rp-desc" style="margin-top:0">Cities must be at least 3 tiles apart (counting diagonals), on open land, and clear of ruins. Green flag markers show every valid site. Founding consumes the Settler.</div></div>';
    }

    return '<div class="rp-head"><div><span class="eyebrow">' + icon('flag') + 'Your Unit</span><h2 class="panel-title">' + def.name + '</h2></div><button class="rp-close" data-action="deselect" aria-label="Deselect unit">' + icon('x') + '</button></div>' +
      '<div class="unit-hero"><div class="unit-portrait">' + icon(def.icon) + '</div><div class="unit-hero-info"><h3>' + def.name + '</h3><span class="unit-role">' + def.role + '</span>' +
      '<div class="hp-row"><div class="progress"><i class="' + hpCls + '" style="width:' + hpP + '%"></i></div><span class="hp-num">' + u.hp + ' / 12 HP</span></div></div></div>' +
      '<div class="stat-pills"><div class="pill-stat">' + icon('swords') + '<div><b>' + (def.str || '—') + '</b><span>Strength</span></div></div><div class="pill-stat">' + icon('compass') + '<div><b>' + def.move + '</b><span>Movement</span></div></div><div class="pill-stat">' + icon('target') + '<div><b>' + (def.ranged || (def.str ? 1 : '—')) + '</b><span>Range</span></div></div></div>' +
      '<div class="rp-desc" style="margin-top:0;margin-bottom:11px">' + esc(def.blurb) + '</div>' +
      '<div class="unit-status' + (u.fort ? '' : '') + '">' + icon(u.fort ? 'shield' : 'map') + '<span>' + status + '</span></div>' +
      '<div class="action-stack">' + actions + '</div>' + attacksHtml;
  }

  // ---------- Right column: city panel ----------
  function productionBoxHtml(city, y) {
    const p = state.civs.player;
    const key = city.producing;
    if (!key) {
      return '<div class="production-box empty"><div class="prod-top"><span class="prod-ic" style="background:rgba(28,46,42,.08);color:var(--ink-2)">' + icon('hammer') + '</span><div class="prod-info"><b>Nothing under construction</b><span>The craftsmen are idle.</span></div></div>' +
        '<button class="btn btn-primary btn-sm btn-block" data-action="production-open" data-city="' + city.id + '">' + icon('hammer') + ' Choose production</button></div>';
    }
    const def = E.itemDef(key);
    const cost = E.costOfKey(key);
    const prog = city.progress[key] || 0;
    const rem = Math.max(0, cost - prog);
    const turns = Math.max(1, Math.ceil(rem / Math.max(1, y.prod)));
    const rush = E.rushCost(state, city);
    const canBuy = p.gold >= rush;
    const isWonder = def.wonder;
    return '<div class="production-box"><div class="prod-top"><span class="prod-ic"' + (isWonder ? '' : '') + '>' + icon(def.icon) + '</span><div class="prod-info"><b>' + def.name + '</b><span>' + (isWonder ? 'Wonder · ' : '') + (rem) + ' production left · ' + plural(turns, 'turn') + '</span></div></div>' +
      '<div class="progress' + (isWonder ? ' gold' : '') + '"><i style="width:' + pct(prog, cost) + '%"></i></div>' +
      '<div class="prod-meta"><span><b>' + Math.min(prog, cost) + '</b> / ' + cost + ' production</span><span>+' + y.prod + ' per turn</span></div>' +
      '<div class="prod-actions"><button class="btn btn-soft" data-action="production-open" data-city="' + city.id + '">' + icon('refresh') + ' Change</button>' +
      '<button class="btn btn-buy" data-action="buy" data-city="' + city.id + '"' + (!canBuy || state.over ? ' disabled' : '') + ' title="' + (canBuy ? 'Rush this project with gold' : 'Need ' + (rush - p.gold) + ' more gold') + '">' + icon('coin') + ' Buy · ' + rush + 'g</button></div></div>';
  }

  function cityPanelHtml(city) {
    const meta = D.CIVS[city.civ];
    const isPlayer = city.civ === 'player';
    const civ = state.civs[city.civ];
    const isCap = civ.capitalId === city.id;
    const y = E.cityYields(state, city);
    const maxHp = E.cityMaxHp(city), def = E.cityDefense(state, city);
    const hpP = pct(city.hp, maxHp), hpCls = hpP <= 25 ? 'low' : hpP <= 55 ? 'mid' : '';
    const need = E.growthNeed(city.pop);
    const growTurns = y.foodSurplus > 0 ? Math.max(1, Math.ceil(Math.max(0, need - city.food) / y.foodSurplus)) : null;
    const worked = E.workedTiles(state, city);
    const garrison = state.units.filter(u => u.x === city.x && u.y === city.y && (u.civ === 'player' || E.isVisibleToPlayer(state, u.x, u.y)));

    let html = '<div class="rp-head"><div><span class="eyebrow">' + icon('city') + (isPlayer ? 'Your City' : 'Rival City') + '</span><h2 class="panel-title">' + (isPlayer ? 'City Ledger' : 'City Intel') + '</h2></div><button class="rp-close" data-action="deselect" aria-label="Deselect city">' + icon('x') + '</button></div>';
    html += '<div class="city-hero"><div class="city-crest' + (isPlayer ? '' : ' rival') + '">' + icon(isCap ? 'crown' : 'city') + '</div><div class="city-hero-info"><h3>' + esc(city.name) + '</h3><div class="city-sub"><span class="chip ' + (isPlayer ? 'player' : 'rival') + '">' + meta.name + (isCap ? ' · capital' : '') + '</span><span>Pop ' + city.pop + '</span><span>·</span><span>Founded turn ' + city.foundedTurn + '</span></div>' +
      '<div class="hp-row"><div class="progress"><i class="' + hpCls + '" style="width:' + hpP + '%"></i></div><span class="hp-num">' + city.hp + ' / ' + maxHp + ' HP · Def ' + def + '</span></div></div></div>';

    if (isPlayer) {
      html += '<div class="yield-grid">' +
        '<div class="yield-cell food">' + icon('wheat') + '<b>' + y.food + '</b><span>Food</span><small>+' + y.foodSurplus + ' surplus</small></div>' +
        '<div class="yield-cell prod">' + icon('hammer') + '<b>' + y.prod + '</b><span>Prod</span><small>per turn</small></div>' +
        '<div class="yield-cell gold">' + icon('coin') + '<b>' + y.gold + '</b><span>Gold</span><small>per turn</small></div>' +
        '<div class="yield-cell science">' + icon('flask') + '<b>' + y.science + '</b><span>Science</span><small>per turn</small></div></div>';
      html += '<div class="growth-line">' + icon('wheat') + '<span>Growth</span><div class="progress green"><i style="width:' + pct(city.food, need) + '%"></i></div><b>' + Math.floor(city.food) + ' / ' + need + (city.pop >= 8 ? ' · max' : growTurns ? ' · ' + plural(growTurns, 'turn') : '') + '</b></div>';
      html += '<div class="rp-section-title" style="margin-top:2px">Production <span>Working ' + worked.length + ' of ' + Math.max(0, state.tiles.filter(t => t.ownerCity === city.id && t.cityId !== city.id).length) + ' tiles</span></div>' + productionBoxHtml(city, y);
      html += '<div class="rp-section"><div class="rp-section-title">Buildings <span>' + city.buildings.length + '</span></div>' + (city.buildings.length ? '<div class="building-chips">' + city.buildings.map(b => '<span class="building-chip">' + icon(D.BUILDINGS[b].icon) + D.BUILDINGS[b].name + '</span>').join('') + '</div>' : '<div class="rp-desc" style="margin-top:0">No buildings yet. A Monument is cheap and adds legacy; Granaries, Markets and Libraries compound your yields.</div>') + '</div>';
      html += '<div class="rp-section"><div class="rp-section-title">Garrison <span>' + (garrison.length ? plural(garrison.length, 'unit') + ' · +2 def' : 'empty') + '</span></div>';
      if (garrison.length) html += '<div class="unit-list-mini">' + garrison.map(u => { const d = D.UNITS[u.type]; return '<button class="mini-unit-row" data-action="select-unit" data-unit="' + u.id + '"><span class="mini-unit-disc ' + u.civ + '">' + icon(d.icon) + '</span><span class="mini-unit-name">' + d.name + '</span><small>' + u.hp + ' HP · ' + u.mp + '/' + d.move + ' MP</small></button>'; }).join('') + '</div>';
      else html += '<div class="rp-desc" style="margin-top:0">No unit is stationed here. Garrison a combat unit for +2 city defense. Units in a city also heal faster.</div>';
      html += '</div>';
    } else {
      html += '<div class="yield-grid">' +
        '<div class="yield-cell food">' + icon('city') + '<b>' + city.pop + '</b><span>People</span><small>population</small></div>' +
        '<div class="yield-cell prod">' + icon('shield') + '<b>' + def + '</b><span>Defense</span><small>city bonus</small></div>' +
        '<div class="yield-cell gold">' + icon('target') + '<b>' + city.hp + '</b><span>Health</span><small>of ' + maxHp + '</small></div>' +
        '<div class="yield-cell science">' + icon('hammer') + '<b>' + city.buildings.length + '</b><span>Works</span><small>buildings</small></div></div>';
      html += '<div class="rp-section-title" style="margin-top:2px">Buildings <span>' + city.buildings.length + '</span></div>' + (city.buildings.length ? '<div class="building-chips">' + city.buildings.map(b => '<span class="building-chip">' + icon(D.BUILDINGS[b].icon) + D.BUILDINGS[b].name + '</span>').join('') + '</div>' : '<div class="rp-desc" style="margin-top:0">No buildings stand here yet.</div>');
      html += '<div class="rp-section"><div class="rp-section-title">Visible garrison <span>' + (garrison.length ? plural(garrison.length, 'unit') : 'none seen') + '</span></div>';
      if (garrison.length) html += '<div class="unit-list-mini">' + garrison.map(u => { const d = D.UNITS[u.type]; return '<div class="mini-unit-row"><span class="mini-unit-disc rival">' + icon(d.icon) + '</span><span class="mini-unit-name">' + d.name + '</span><small>' + u.hp + ' HP</small></div>'; }).join('') + '</div>';
      else html += '<div class="rp-desc" style="margin-top:0">No garrison is visible on the walls.</div>';
      html += '</div>';
      html += '<div class="enemy-note">' + icon('swords') + '<span><b>' + esc(city.name) + '</b> is a ' + meta.adjective + (isCap ? ' capital' : ' city') + '. Defeat its garrison first, then reduce the city to 0 HP with melee units to capture it.' + (isCap ? ' Taking Kaldor’s capital wins the game at once.' : '') + '</span></div>';
    }
    return html;
  }

  // ---------- Right column: chronicle / default ----------
  function tileInspectorHtml(t) {
    const terrain = D.TERRAIN[t.terrain];
    let extra = [];
    if (t.owner && t.ownerCity) { const c = E.cityById(state, t.ownerCity); if (c) extra.push((t.cityId === c.id ? 'City centre of ' : 'Territory of ') + c.name); }
    else if (!E.isWater(t)) extra.push('Unclaimed land');
    if (t.fresh) extra.push('Fresh water (+1 food)');
    if (t.cityId) { const c = E.cityById(state, t.cityId); if (c) extra.push(c.name + ' · ' + c.hp + '/' + E.cityMaxHp(c) + ' HP'); }
    if (t.ruin) extra.push('Ancient ruin — step here to claim its cache');
    if (t.ruinClaimedBy) extra.push('Ruin already claimed by ' + D.CIVS[t.ruinClaimedBy].name);
    const visUnit = E.unitAt(state, t.x, t.y);
    if (visUnit && (visUnit.civ === 'player' || E.isVisibleToPlayer(state, t.x, t.y))) extra.push(D.CIVS[visUnit.civ].name + ' ' + D.UNITS[visUnit.type].name + ' · ' + visUnit.hp + ' HP');
    const showY = E.isLand(t);
    const y = showY ? E.tileYield(t) : null;
    const col = String.fromCharCode(65 + t.x) + (t.y + 1);
    return '<div class="rp-section" style="margin-top:13px;padding-top:13px"><div class="rp-section-title">Tile inspector <span>' + col + '</span></div>' +
      '<div class="tile-inspector" style="margin-top:0"><div class="ti-art"><div class="tile" data-terrain="' + t.terrain + '"><div class="tile-art">' + tileArt(t) + '</div></div></div>' +
      '<div class="ti-info"><b>' + terrain.name + '</b><span>' + esc(terrain.desc) + '</span></div>' +
      (showY ? '<div class="ti-yields"><span>+' + y.food + ' food</span><span>+' + y.prod + ' prod</span><span>+' + y.gold + ' gold</span></div>' : '') + '</div>' +
      (extra.length ? '<div class="ti-owner">' + icon('map') + '<span>' + esc(extra.join(' · ')) + '</span></div>' : '') + '</div>';
  }

  function chronicleHtml() {
    const t = state.focusedTile ? E.getTile(state, state.focusedTile.x, state.focusedTile.y) : null;
    const rivalCities = cityCount('rival');
    const rivalUnits = state.units.filter(u => u.civ === 'rival').length;
    const rivalLegacy = E.legacyTotal(state, 'rival');
    const logs = state.log.slice(-24).reverse();
    const labels = { good: 'Aurelia', rival: 'Kaldor', war: 'War', tech: 'Discovery', info: 'Chronicle' };
    let html = '<div class="rp-head"><div><span class="eyebrow">' + icon('scroll') + 'Dispatches</span><h2 class="panel-title">The Sovereign’s Desk</h2></div><span class="chip gold">Turn ' + state.turn + ' / ' + D.MAX_TURNS + '</span></div>' +
      '<p class="chronicle-lead">' + (state.over ? 'The chronicle is closed. Reopen the final tally from the button below, or review the map.' : 'Select any unit or city on the map to command it. Click a tile to inspect its yields and secrets.') + '</p>';
    if (t) html += tileInspectorHtml(t);
    html += '<div class="rp-section"><div class="rp-section-title">Kaldor at a glance <span>rival realm</span></div><div class="rival-snapshot"><div class="rs-cell"><b>' + rivalLegacy + '</b><span>Legacy</span></div><div class="rs-cell"><b>' + rivalCities + '</b><span>Cities</span></div><div class="rs-cell"><b>' + rivalUnits + '</b><span>Units</span></div></div></div>';
    html += '<div class="rp-section"><div class="rp-section-title">Chronicle <span>latest first</span></div><div class="log-list">' + logs.map(l => '<div class="log-item ' + l.kind + '"><span class="log-ic">' + icon(l.icon || 'scroll') + '</span><div class="log-body"><b>Turn ' + l.turn + ' · ' + (labels[l.kind] || 'Chronicle') + '</b>' + esc(l.text) + '</div></div>').join('') + '</div></div>';
    return html;
  }

  function endturnDockHtml() {
    const p = state.civs.player;
    const idle = state.units.filter(u => u.civ === 'player' && u.mp > 0 && !u.fort).length;
    const aiTurn = state.phase === 'ai' || ui.aiThinking;
    let note;
    if (state.over) note = '<span class="turn-note idle">' + icon('check') + 'Chronicle closed</span>';
    else if (p.atWar) note = '<span class="turn-note war">' + icon('swords') + 'At war' + (idle ? ' · ' + idle + ' ready' : '') + '</span>';
    else if (idle) note = '<span class="turn-note">' + icon('hourglass') + idle + ' unit' + (idle === 1 ? '' : 's') + ' ready</span>';
    else note = '<span class="turn-note idle">' + icon('check') + 'All orders given</span>';
    let segs = '';
    for (let i = 1; i <= D.MAX_TURNS; i++) segs += '<span class="turn-seg' + (i < state.turn || (state.over && i === state.turn) ? ' done' : '') + (i === state.turn && !state.over ? ' now' : '') + '"></span>';
    let btn;
    if (state.over) btn = '<button class="btn-end over" data-action="show-end">' + icon('crown') + ' View Final Tally</button>';
    else if (aiTurn) btn = '<button class="btn-end" disabled><span class="mini-spinner"></span> Kaldor is moving…</button>';
    else btn = '<button class="btn-end" data-action="end-turn">End Turn ' + icon('arrow') + '<span class="kbd-hint">Space</span></button>';
    return '<div class="turn-row"><span class="turn-text">Turn <b>' + state.turn + '</b> of ' + D.MAX_TURNS + '</span>' + note + '</div>' +
      '<div class="turn-track" aria-hidden="true">' + segs + '</div>' + btn;
  }

  function renderRight() {
    const col = $('#right-col');
    if (!col) return;
    let inner = '';
    const sel = state.selected;
    if (sel && sel.type === 'unit') {
      const u = E.unitById(state, sel.id);
      if (u) inner = unitPanelHtml(u);
    } else if (sel && sel.type === 'city') {
      const c = E.cityById(state, sel.id);
      if (c) inner = cityPanelHtml(c);
    }
    if (!inner) inner = chronicleHtml();
    col.innerHTML = '<div class="right-scroll thin-scroll" id="right-scroll">' + inner + '</div><div class="endturn-wrap" id="endturn-wrap">' + endturnDockHtml() + '</div>';
    const rs = $('#right-scroll'); if (rs) rs.scrollTop = ui.rightScroll || 0;
  }

  function renderBoardMeta() {
    const turnPill = $('#board-turn'); if (turnPill) turnPill.textContent = state.over ? 'Chronicle Closed' : 'Turn ' + state.turn;
    const foot = $('#board-foot');
    if (!foot) return;
    const sel = state.selected; let hint;
    if (state.over) hint = '<b>The chronicle is closed.</b> Review the map or begin a new expedition.';
    else if (state.phase === 'ai' || ui.aiThinking) hint = '<b>Kaldor is moving…</b> Their banners shift in the east.';
    else if (sel && sel.type === 'unit') {
      const u = E.unitById(state, sel.id);
      if (u) {
        const def = D.UNITS[u.type];
        if (u.type === 'settler') hint = '<b>Settler selected.</b> Green flags mark valid city sites. Move to one, then press Found City.';
        else if (u.mp < 1) hint = '<b>' + def.name + ' has no movement left.</b> End the turn or select another unit.';
        else if (ui.mapCtx && ui.mapCtx.attackList && ui.mapCtx.attackList.length) hint = '<b>' + def.name + ' selected.</b> Click a red target to strike, or a highlighted tile to move.';
        else hint = '<b>' + def.name + ' selected.</b> Click a highlighted tile to move.';
      }
    } else if (sel && sel.type === 'city') {
      hint = '<b>City selected.</b> Its territory is outlined. Manage production, growth and garrison on the right.';
    } else hint = '<b>Your move, Sovereign.</b> Select a unit or city — click any tile to inspect it.';
    foot.innerHTML = '<div class="board-hint">' + icon('compass') + '<span>' + hint + '</span></div>' +
      '<div class="board-legend"><span class="legend-item"><i class="legend-swatch player"></i>Aurelia</span><span class="legend-item"><i class="legend-swatch rival"></i>Kaldor</span></div>';
  }

  // ---------- Save / load ----------
  function readSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || s.version !== 1 || !Array.isArray(s.tiles) || s.tiles.length !== 100 || !Array.isArray(s.cities) || !Array.isArray(s.units) || !s.civs || !s.civs.player || !s.civs.rival) return null;
      if (s.phase === 'ai') s.phase = 'player';
      return s;
    } catch (e) { return null; }
  }
  function save() {
    if (!state) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }
  function hasSave() { return !!readSave(); }

  // ---------- Toasts ----------
  function toast(text, kind, ic) {
    const stack = $('#toast-stack');
    if (!stack) return;
    while (stack.children.length >= 3) stack.removeChild(stack.firstChild);
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info');
    el.innerHTML = '<span class="toast-ic">' + icon(ic || (kind === 'bad' ? 'warning' : kind === 'good' ? 'check' : 'scroll')) + '</span><span>' + text + '</span>';
    stack.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 260); }, 3600);
  }
  let mapToastTimer = null;
  function mapToast(text) {
    const el = $('#map-toast');
    if (!el) return;
    el.innerHTML = text;
    el.classList.add('show');
    clearTimeout(mapToastTimer);
    mapToastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  // ---------- Tooltip ----------
  function tileTooltipHtml(t) {
    const terrain = D.TERRAIN[t.terrain];
    const coord = String.fromCharCode(65 + t.x) + (t.y + 1);
    let h = '<div class="tip-title"><span>' + terrain.name + '</span><small>' + coord + '</small></div>';
    if (!E.isWater(t) && t.terrain !== 'mountain') {
      const y = E.tileYield(t);
      h += '<div class="tip-yields"><span class="tip-yield food">' + y.food + ' food</span><span class="tip-yield prod">' + y.prod + ' prod</span><span class="tip-yield gold">' + y.gold + ' gold</span></div>';
      if (t.fresh) h += '<div class="tip-line">Fresh water: +1 food</div>';
    } else if (t.terrain === 'lake') {
      h += '<div class="tip-line">Fresh water for neighbouring tiles</div>';
    } else if (t.terrain === 'mountain') {
      h += '<div class="tip-line">Impassable peaks</div>';
    }
    const city = t.cityId ? E.cityById(state, t.cityId) : null;
    if (city) h += '<div class="tip-line"><b>' + esc(city.name) + '</b> · ' + D.CIVS[city.civ].name + ' · pop ' + city.pop + ' · ' + city.hp + '/' + E.cityMaxHp(city) + ' HP</div>';
    const u = E.unitAt(state, t.x, t.y);
    if (u && (u.civ === 'player' || E.isVisibleToPlayer(state, t.x, t.y))) h += '<div class="tip-line"><b>' + D.CIVS[u.civ].name + ' ' + D.UNITS[u.type].name + '</b> · ' + u.hp + '/12 HP</div>';
    if (t.ruin) h += '<div class="tip-line tip-war">Ancient ruin — step here to claim its cache</div>';
    const ctx = ui.mapCtx;
    if (ctx) {
      const k = E.key(t.x, t.y);
      const attack = ctx.attacks && ctx.attacks.get(k);
      if (attack) {
        const p = attack.preview;
        h += '<div class="tip-line tip-war">Attack: deal ' + p.dmg + (p.capturesCity ? ' · capture the city!' : p.targetDies ? ' · destroy target' : p.ret > 0 ? ' · take ' + p.ret : ' · no retaliation') + '</div>';
      } else if (ctx.reach && ctx.reach.get(k) && ctx.selUnit && !(ctx.selUnit.x === t.x && ctx.selUnit.y === t.y)) {
        h += '<div class="tip-line"><b>Click to move</b> · ' + ctx.reach.get(k).cost + ' movement</div>';
      } else if (ctx.found && ctx.found.has(k) && !t.cityId && ctx.selUnit && ctx.selUnit.type === 'settler') {
        h += '<div class="tip-line"><b>Valid city site</b> for your Settler</div>';
      }
    }
    if (terrain.desc) h += '<div class="tip-line" style="opacity:.82">' + esc(terrain.desc) + '</div>';
    return h;
  }
  function moveTooltip(e) {
    const tip = $('#tooltip');
    if (!tip || tip.classList.contains('hidden')) return;
    const pad = 14, w = tip.offsetWidth, h = tip.offsetHeight;
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + w > window.innerWidth - 8) x = e.clientX - w - pad;
    if (y + h > window.innerHeight - 8) y = e.clientY - h - pad;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }
  function onMapOver(e) {
    if (!landed || !state) return;
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
    const el = e.target.closest('.tile');
    if (!el || !el.closest('#map')) return;
    if (el.closest('.mini-map')) return;
    const x = Number(el.getAttribute('data-x')), y = Number(el.getAttribute('data-y'));
    const t = E.getTile(state, x, y);
    const tip = $('#tooltip');
    if (!t || !tip) return;
    tip.innerHTML = tileTooltipHtml(t);
    tip.classList.remove('hidden');
    moveTooltip(e);
  }
  function onMapOut(e) {
    const el = e.target.closest('.tile');
    if (!el) return;
    const tip = $('#tooltip');
    if (tip) tip.classList.add('hidden');
  }
  function hideTooltip() { const tip = $('#tooltip'); if (tip) tip.classList.add('hidden'); }

  // ---------- Render orchestration ----------
  function captureScroll() {
    const rs = $('#right-scroll');
    if (rs) ui.rightScroll = rs.scrollTop;
  }
  function commit() {
    captureScroll();
    renderAll();
    save();
  }
  function renderAll() {
    if (!state) return;
    renderMap();
    renderLeft();
    renderMobileHud();
    renderRight();
    renderBoardMeta();
    const curtain = $('#ai-curtain');
    if (curtain) curtain.classList.toggle('show', !!(ui.aiThinking || state.phase === 'ai'));
    const soundBtn = $('#btn-sound');
    if (soundBtn) { soundBtn.innerHTML = icon(ui.muted ? 'mute' : 'volume'); soundBtn.setAttribute('aria-label', ui.muted ? 'Unmute sound' : 'Mute sound'); soundBtn.title = ui.muted ? 'Sound off' : 'Sound on'; }
    const rs = $('#right-scroll');
    if (rs) rs.addEventListener('scroll', () => { ui.rightScroll = rs.scrollTop; }, { passive: true });
  }

  // ---------- Selection ----------
  function selectUnit(id, silent) {
    const u = E.unitById(state, id);
    if (!u) return;
    state.selected = { type: 'unit', id };
    state.focusedTile = { x: u.x, y: u.y };
    if (!silent) Sound.play('select');
    commit();
  }
  function selectCity(id, silent) {
    const c = E.cityById(state, id);
    if (!c) return;
    state.selected = { type: 'city', id };
    state.focusedTile = { x: c.x, y: c.y };
    if (!silent) Sound.play('select');
    commit();
  }
  function deselect() {
    state.selected = null;
    Sound.play('click');
    commit();
  }

  // ---------- Gameplay handlers ----------
  function onTileClick(x, y) {
    if (!landed || !state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    hideTooltip();
    const ctx = ui.mapCtx || getMapContext();
    const k = E.key(x, y);
    const attack = ctx.attacks && ctx.attacks.get(k);
    if (attack) { doAttack(attack.kind, attack.id); return; }
    const selUnit = ctx.selUnit;
    const reachInfo = ctx.reach && ctx.reach.get(k);
    if (selUnit && reachInfo && !(selUnit.x === x && selUnit.y === y)) {
      const res = E.moveUnitTo(state, selUnit, x, y, ctx.reach);
      if (res.ok) {
        state.focusedTile = { x, y };
        if (res.ruin) {
          const r = res.ruin;
          Sound.play('ruin');
          toast('Found <b>' + esc(r.ruin.label) + '</b>: +' + r.ruin.amount + ' ' + r.ruin.reward + '.', 'good', r.ruin.reward === 'gold' ? 'coin' : 'flask');
          for (const tid of (r.completed || [])) {
            toast('Your scholars master <b>' + D.TECHS[tid].name + '</b>.', 'good', D.TECHS[tid].icon);
            Sound.play('tech');
          }
        } else {
          Sound.play('move');
        }
        commit();
        return;
      }
    }
    const u = E.unitAt(state, x, y);
    const c = E.cityAt(state, x, y);
    if (u && u.civ === 'player') { selectUnit(u.id); return; }
    if (c) { selectCity(c.id); return; }
    state.focusedTile = { x, y };
    state.selected = null;
    Sound.play('click');
    commit();
  }
  function onBannerClick(cityId) {
    if (!landed || !state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    hideTooltip();
    const c = E.cityById(state, cityId);
    if (!c) return;
    const ctx = ui.mapCtx || getMapContext();
    const attack = ctx.attacks && ctx.attacks.get(E.key(c.x, c.y));
    if (attack) { doAttack(attack.kind, attack.id); return; }
    selectCity(cityId);
  }

  function doAttack(kind, targetId) {
    if (!state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    const sel = state.selected;
    if (!sel || sel.type !== 'unit') return;
    const attacker = E.unitById(state, sel.id);
    if (!attacker) return;
    const defName = D.UNITS[attacker.type].name;
    const res = E.resolveAttack(state, attacker, kind, targetId);
    if (!res.ok) { toast(esc(res.reason), 'bad', 'warning'); Sound.play('error'); return; }
    hideTooltip();
    if (res.captured) {
      Sound.play('capture');
      toast('<b>' + esc(res.city.name) + '</b> falls to ' + defName + '!', 'good', 'crown');
    } else if (res.targetDied) {
      Sound.play('kill');
      toast(defName + ' destroys ' + esc(res.preview.targetName || 'the target') + '.', 'good', 'swords');
    } else if (res.attackerDied) {
      Sound.play('kill');
      toast('Your ' + defName + ' falls in the exchange.', 'bad', 'warning');
    } else {
      Sound.play('attack');
      toast(defName + ' strikes for ' + res.preview.dmg + '.', 'info', 'swords');
    }
    if (res.attackerDied && state.selected && state.selected.id === attacker.id) state.selected = null;
    if (res.over) {
      commit();
      setTimeout(() => { if (state && state.over) showEndModal(); }, 700);
    } else {
      commit();
    }
  }

  function doFound() {
    if (!state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    const sel = state.selected;
    if (!sel || sel.type !== 'unit') return;
    const u = E.unitById(state, sel.id);
    if (!u || u.type !== 'settler') return;
    const res = E.foundCity(state, u);
    if (!res.ok) { toast(esc(res.reason), 'bad', 'warning'); Sound.play('error'); return; }
    Sound.play('found');
    toast('<b>' + esc(res.city.name) + '</b> is founded!', 'good', 'flag');
    state.selected = { type: 'city', id: res.city.id };
    state.focusedTile = { x: res.city.x, y: res.city.y };
    commit();
  }
  function doFortify() {
    if (!state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    const sel = state.selected; if (!sel || sel.type !== 'unit') return;
    const u = E.unitById(state, sel.id); if (!u) return;
    const res = E.fortifyUnit(state, u);
    if (!res.ok) { toast(esc(res.reason), 'bad', 'warning'); Sound.play('error'); return; }
    Sound.play(res.fortified ? 'move' : 'click');
    commit();
  }
  function doSkip() {
    if (!state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    const sel = state.selected; if (!sel || sel.type !== 'unit') return;
    const u = E.unitById(state, sel.id); if (!u) return;
    E.skipUnit(state, u);
    Sound.play('click');
    commit();
  }
  function doBuy(cityId) {
    if (!state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    const res = E.buyProduction(state, cityId);
    if (!res.ok) { toast(esc(res.reason), 'bad', 'warning'); Sound.play('error'); return; }
    if (res.failedWonder) {
      toast(esc(res.reason || 'That wonder was already raised elsewhere.'), 'info', 'coin');
    } else {
      toast('<b>' + esc(res.name) + '</b> is ready at once!', 'good', 'hammer');
    }
    Sound.play('buy');
    commit();
  }
  function doResearch(techId) {
    if (!state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    const res = E.selectResearch(state, 'player', techId);
    if (!res.ok) { toast(esc(res.reason), 'bad', 'warning'); Sound.play('error'); return; }
    ui.modal = null; renderModal();
    Sound.play('tech');
    const t = D.TECHS[techId];
    if (res.completed && res.completed.length) {
      for (const id of res.completed) toast('Your scholars master <b>' + D.TECHS[id].name + '</b>.', 'good', D.TECHS[id].icon);
    } else {
      toast('Now studying <b>' + t.name + '</b>.', 'info', t.icon);
    }
    commit();
  }
  function doProduction(cityId, key) {
    if (!state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    const city = E.cityById(state, cityId);
    if (!city || city.civ !== 'player' || !key) return;
    city.producing = key;
    city.progress[key] = city.progress[key] || 0;
    ui.modal = null; renderModal();
    Sound.play('click');
    toast(esc(city.name) + ' begins work on <b>' + esc(E.itemName(key)) + '</b>.', 'info', E.itemIcon(key));
    commit();
  }

  // ---------- End turn ----------
  function collectNewLogs(prevLast, prevLen) {
    if (!prevLast) return state.log.slice();
    const idx = state.log.indexOf(prevLast);
    if (idx >= 0) return state.log.slice(idx + 1);
    const n = Math.max(1, state.log.length - Math.max(0, prevLen - 1));
    return state.log.slice(Math.max(0, state.log.length - Math.min(n, 8)));
  }
  function handleEndTurn() {
    if (!state || state.over || state.phase !== 'player' || ui.aiThinking) return;
    hideTooltip();
    Sound.play('end');
    captureScroll();
    const prevLast = state.log[state.log.length - 1] || null;
    const prevLen = state.log.length;
    ui.aiThinking = true;
    state.phase = 'ai';
    ui.rightScroll = 0;
    renderAll();
    const s = state;
    clearTimeout(ui.aiTimer);
    ui.aiTimer = setTimeout(() => {
      if (state !== s || !state) { ui.aiThinking = false; return; }
      const over = E.endTurn(state);
      ui.aiThinking = false;
      if (state.over) state.phase = 'over';
      const fresh = collectNewLogs(prevLast, prevLen);
      ui.rightScroll = 0;
      renderAll();
      save();
      const shown = fresh.filter(l => l.kind === 'good' || l.kind === 'tech' || l.kind === 'war');
      if (state.over) {
        setTimeout(() => { if (state && state.over) showEndModal(); }, 520);
        return;
      }
      shown.slice(0, 5).forEach((l, i) => {
        setTimeout(() => { toast(esc(l.text), l.kind === 'war' ? 'bad' : 'good', l.icon); }, 80 + i * 210);
      });
      if (shown.some(l => l.kind === 'war')) Sound.play('war');
      else if (shown.some(l => l.kind === 'tech')) setTimeout(() => Sound.play('tech'), 120);
      else Sound.play('turn');
    }, 950);
  }

  // ---------- Modal rendering ----------
  function techCardsHtml(ids) {
    const p = state.civs.player;
    return ids.map(id => {
      const t = D.TECHS[id];
      const done = E.hasTech(p, id);
      const active = p.activeTech === id;
      const avail = E.techAvailable(p, id);
      const locked = !done && !active && !avail;
      const prog = p.techProgress[id] || 0;
      const missingPrereq = t.prereq.filter(q => !E.hasTech(p, q)).map(q => D.TECHS[q].name).join(' and ');
      const cls = ['tech-card', done ? 'done' : '', active ? 'selected' : '', locked ? 'locked' : ''].filter(Boolean).join(' ');
      let tags = '';
      if (done) tags += '<span class="tech-status-tag good">Researched</span>';
      if (active) tags += '<span class="tech-status-tag now">Studying</span>';
      if (locked) tags += '<span class="tech-status-tag lock">Locked · needs ' + esc(missingPrereq) + '</span>';
      if (!done && !active && !locked) tags += '<span class="tech-status-tag">' + t.tag + '</span>';
      return '<button class="' + cls + '" data-action="research-select" data-tech="' + id + '"' + (done || active || locked ? ' disabled' : '') + '>' +
        '<span class="tech-icon">' + icon(t.icon) + '</span><span class="tech-info">' +
          '<span class="tech-top"><b>' + t.name + '</b><span class="tech-cost">' + (done ? 'Mastered' : t.cost + ' science') + '</span></span>' +
          '<small>' + esc(t.blurb) + '</small>' +
          '<span class="tech-effect">' + icon('sparkle') + '<span>' + esc(t.effect) + '</span></span>' +
          (prog > 0 && !done ? '<span class="tech-progress-mini"><span class="progress"><i style="width:' + pct(prog, t.cost) + '%"></i></span><span>' + prog + ' / ' + t.cost + '</span></span>' : '') +
          '<span class="tech-tags">' + tags + '</span>' +
        '</span></button>';
    }).join('');
  }
  function researchModalHtml() {
    const p = state.civs.player, inc = civIncome('player');
    const tier1 = Object.keys(D.TECHS).filter(id => D.TECHS[id].tier === 1);
    const tier2 = Object.keys(D.TECHS).filter(id => D.TECHS[id].tier === 2);
    const active = p.activeTech ? D.TECHS[p.activeTech].name : null;
    return '<div class="modal-card" role="dialog" aria-modal="true" aria-label="Choose research">' +
      '<div class="modal-head"><div><span class="eyebrow">' + icon('flask') + 'Hall of Pursuits</span><h2>Choose a Research</h2><p>Science gathers from every city each turn. Seven pursuits shape your realm — switch freely; progress on each pursuit is kept.</p></div><button class="modal-close" data-action="modal-close" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="research-bank"><span>' + (active ? 'Currently studying <b>' + active + '</b>. ' : 'No pursuit selected. ') + 'Each mastered pursuit adds <b>+8 legacy</b> to your final score.</span><span class="bank-num">' + icon('flask') + (p.scienceBank || 0) + ' banked · +' + inc.science + ' / turn</span></div>' +
        '<div class="tech-section-label">Foundations</div><div class="tech-grid">' + techCardsHtml(tier1) + '</div>' +
        '<div class="tech-section-label">Masteries <span style="text-transform:none;letter-spacing:0;font-weight:500;margin-left:4px">unlocked by a foundation</span></div><div class="tech-grid">' + techCardsHtml(tier2) + '</div>' +
      '</div>' +
      '<div class="modal-foot"><span class="prod-hint">' + icon('sparkle') + 'Mastering a pursuit also empowers every city with its passive bonus.</span><button class="btn btn-soft" data-action="modal-close">Close</button></div>' +
    '</div>';
  }

  function prodOptionHtml(city, key, def, kind, y) {
    const civ = state.civs.player;
    const selected = city.producing === key;
    const prog = city.progress[key] || 0;
    const rem = Math.max(0, def.cost - prog);
    const turns = Math.max(1, Math.ceil(rem / Math.max(1, y.prod)));
    let locked = false, lockTxt = '';
    if (def.tech && !E.hasTech(civ, def.tech)) { locked = true; lockTxt = 'Requires ' + D.TECHS[def.tech].name; }
    if (def.wonder && !locked) {
      const builtIn = state.cities.find(c => c.buildings.includes(kind === 'building' ? key.split(':')[1] : '') && c.id !== city.id);
      const builtAny = state.cities.find(c => c.buildings.includes(key.split(':')[1]));
      const otherProd = state.cities.find(c => c.id !== city.id && c.producing === key);
      if (builtAny) { locked = true; lockTxt = 'Already raised in ' + builtAny.name; }
      else if (otherProd) { locked = true; lockTxt = 'Under construction in ' + otherProd.name; }
    }
    const cls = ['prod-option', selected ? 'selected' : '', locked ? 'locked' : '', def.wonder ? 'wonder' : ''].filter(Boolean).join(' ');
    return '<button class="' + cls + '" data-action="production-select" data-city="' + city.id + '" data-key="' + key + '"' + (locked ? ' disabled' : '') + '>' +
      '<span class="opt-ic">' + icon(def.icon) + '</span>' +
      '<span class="opt-txt"><b>' + def.name + (def.wonder ? ' <span class="wonder-tag">Wonder</span>' : '') + '</b><span>' + esc(def.blurb) + '</span></span>' +
      '<span class="opt-stats">' +
        (locked ? '<span class="lock-txt">' + icon('lock') + ' ' + esc(lockTxt) + '</span>' :
          '<b>' + rem + ' prod</b><span>' + (selected ? 'Current project' : plural(turns, 'turn')) + '</span>' + (prog > 0 && !selected ? '<span class="saved">' + prog + ' saved</span>' : '')) +
      '</span></button>';
  }
  function productionModalHtml(cityId) {
    const city = E.cityById(state, cityId);
    if (!city || city.civ !== 'player') return '';
    const y = E.cityYields(state, city);
    let unitsHtml = '', buildingsHtml = '';
    for (const [id, def] of Object.entries(D.UNITS)) unitsHtml += prodOptionHtml(city, 'unit:' + id, def, 'unit', y);
    for (const [id, def] of Object.entries(D.BUILDINGS)) buildingsHtml += prodOptionHtml(city, 'building:' + id, def, 'building', y);
    const cur = city.producing ? E.itemName(city.producing) : null;
    return '<div class="modal-card" role="dialog" aria-modal="true" aria-label="Choose production in ' + esc(city.name) + '">' +
      '<div class="modal-head"><div><span class="eyebrow">' + icon('hammer') + 'Crafts &amp; Wonders</span><h2>' + esc(city.name) + '’s Works</h2><p>This city adds <b>+' + y.prod + ' production</b> each turn' + (cur ? ' and is currently building <b>' + esc(cur) + '</b>.' : '. Choose something to build.') + ' Wonders can be raised only once in the world.</p></div><button class="modal-close" data-action="modal-close" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="prod-grid">' +
        '<div><div class="prod-col-title">' + icon('flag') + 'Units</div><div class="prod-list">' + unitsHtml + '</div></div>' +
        '<div><div class="prod-col-title">' + icon('city') + 'Buildings &amp; Wonders</div><div class="prod-list">' + buildingsHtml + '</div></div>' +
      '</div></div>' +
      '<div class="modal-foot"><span class="prod-hint">' + icon('coin') + 'Projects can be rushed with gold from the city ledger. Saved production carries over if you switch.</span><button class="btn btn-soft" data-action="modal-close">Close</button></div>' +
    '</div>';
  }

  function helpModalHtml() {
    const steps = [
      ['Command your realm', 'Each turn you can move every unit and give every city a project. Nothing is mandatory — press <b>End Turn</b> whenever you are ready.'],
      ['Found and grow cities', 'Select your Settler and move to a tile marked with a green flag, then press <b>Found City</b>. Cities work nearby tiles, grow with food, and build units, buildings and wonders.'],
      ['Explore and research', 'Step onto golden <b>ruins</b> to claim gold or science. Choose a pursuit in the Hall of Pursuits — each mastered technology adds +8 legacy and strengthens every city.'],
      ['Out-score Kaldor', 'After 20 turns, the realm with the most <b>Legacy</b> wins. You also win at once by capturing Kaldor’s capital — or lose if they capture yours.']
    ];
    const rows = [
      ['Population', '4 × citizens'],
      ['Cities', '6 × cities'],
      ['Territory', '1 × owned tiles'],
      ['Research', '8 × technologies'],
      ['Buildings', '3 each · Monuments +2 · Wonders +12'],
      ['Treasury', '1 per 4 gold'],
      ['Army', '1 × units']
    ];
    return '<div class="modal-card" role="dialog" aria-modal="true" aria-label="How to play">' +
      '<div class="modal-head"><div><span class="eyebrow">' + icon('compass') + 'Field Manual</span><h2>How to Rule in Twenty Turns</h2><p>A pocket 4X: explore, expand, research, and out-build your rival on a hand-drawn 10 × 10 island.</p></div><button class="modal-close" data-action="modal-close" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="help-grid">' +
        '<div>' + steps.map((s, i) => '<div class="help-step"><span class="help-num">' + (i + 1) + '</span><div><b>' + s[0] + '</b><p>' + s[1] + '</p></div></div>').join('') + '</div>' +
        '<div>' +
          '<div class="help-box"><h4>Reading the Map</h4>' +
            '<div class="help-legend-row"><i class="swatch-dot" style="background:var(--player)"></i>Your units &amp; cities (Aurelia)</div>' +
            '<div class="help-legend-row"><i class="swatch-dot" style="background:var(--rival)"></i>Kaldor’s units &amp; cities</div>' +
            '<div class="help-legend-row"><span class="legend-swatch" style="background:#FFF7E6;box-shadow:0 0 0 1px rgba(28,46,42,.3)"></span>White outline — tile within reach (number = movement cost)</div>' +
            '<div class="help-legend-row"><span class="legend-swatch" style="background:#B43F2C"></span>Red pulse — enemy you can strike right now</div>' +
            '<div class="help-legend-row"><span class="legend-swatch" style="background:#3D7565"></span>Green flag — valid site for your Settler</div>' +
          '</div>' +
          '<div class="help-box"><h4>Legacy Score</h4><ul>' + rows.map(r => '<li><b>' + r[0] + '</b> — ' + r[1] + '</li>').join('') + '</ul></div>' +
          '<div class="help-box"><h4>Controls</h4><div class="help-keys">' +
            '<span class="kbd">Click</span><span>Select, move, attack, inspect</span>' +
            '<span class="kbd">Space</span><span>End turn</span>' +
            '<span class="kbd">Esc</span><span>Close panel or deselect</span>' +
          '</div></div>' +
        '</div>' +
      '</div></div>' +
      '<div class="modal-foot"><span class="prod-hint">' + icon('sparkle') + 'Tip: forest and hills cost 2 movement; Scouts ignore rough ground. Archers strike from 2 tiles without retaliation.</span><button class="btn btn-primary" data-action="modal-close">Begin</button></div>' +
    '</div>';
  }

  function confirmModalHtml() {
    const p = ui.modal.payload;
    return '<div class="modal-card narrow" role="dialog" aria-modal="true" aria-label="' + esc(p.title) + '">' +
      '<div class="modal-head"><div><span class="eyebrow">' + icon('warning') + 'Confirm</span><h2>' + esc(p.title) + '</h2></div><button class="modal-close" data-action="modal-close" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="confirm-body"><p>' + p.text + '</p><div class="confirm-actions"><button class="btn btn-soft" data-action="modal-close">Cancel</button><button class="btn btn-primary" data-action="confirm-yes">' + esc(p.confirmLabel || 'Confirm') + '</button></div></div>' +
    '</div>';
  }

  function endModalHtml() {
    const o = state.over;
    if (!o) return '';
    const pb = o.player || E.legacyBreakdown(state, 'player');
    const rb = o.rival || E.legacyBreakdown(state, 'rival');
    const win = o.winner === 'player';
    const dom = o.reason === 'domination';
    const pName = 'Aurelia', rName = 'Kaldor';
    const kicker = (win ? 'Victory' : 'Defeat') + ' · ' + (dom ? 'Domination' : 'Legacy');
    let headline, sub;
    if (dom) {
      if (win) { headline = o.captured === 'Kaldor' ? 'The Crown Is Yours' : 'The War Is Won'; sub = o.captured === 'Kaldor' ? 'Kaldor’s capital has fallen. Praetor Vex bends the knee, and the continent answers to Aurelia.' : 'Kaldor’s capital lies in Aurelian hands. The east is yours.'; }
      else { headline = 'The Banner Falls'; sub = 'Kaldor has taken ' + esc(o.captured || 'Aurelia') + '. The Aurelian banner is lowered — for now.'; }
    } else {
      if (win) { headline = o.tie ? 'A Narrow Crown' : 'Aurelia Ascendant'; sub = o.tie ? 'The chronicles end in perfect balance — and the elder realm keeps the crown.' : 'Twenty turns of careful stewardship have built a legacy none can match.'; }
      else { headline = 'Kaldor Ascendant'; sub = 'Twenty turns have passed, and Kaldor’s shadow falls across Vesper. Next expedition, the crown is yours.'; }
    }
    const rivalRows = new Map(rb.rows.map(r => [r.key, r]));
    const tableRows = pb.rows.map(r => {
      const rr = rivalRows.get(r.key) || { detail: '', value: 0 };
      return '<tr><td>' + r.label + '<small>' + esc(r.detail) + '</small></td><td class="pv">' + r.value + '</td><td class="rv">' + rr.value + '<small>' + esc(rr.detail) + '</small></td></tr>';
    }).join('');
    const side = win ? '' : ' lose';
    return '<div class="modal-card end-card" role="dialog" aria-modal="true" aria-label="Final chronicle">' +
      '<div class="end-hero' + side + '">' +
        '<span class="end-seal">' + icon(win ? 'crown' : 'shield') + '</span>' +
        '<div class="end-kicker">' + kicker + '</div><h2>' + headline + '</h2><p>' + sub + '</p>' +
      '</div>' +
      '<div class="end-body">' +
        '<div class="end-score-row">' +
          '<div class="end-score' + (win ? ' winner' : '') + '"><div class="es-name">' + pName + '</div><div class="es-num">' + pb.total + '</div><div class="es-sub">legacy</div></div>' +
          '<div class="end-vs">versus</div>' +
          '<div class="end-score rival' + (!win ? ' winner' : '') + '"><div class="es-name">' + rName + '</div><div class="es-num">' + rb.total + '</div><div class="es-sub">legacy</div></div>' +
        '</div>' +
        '<table class="score-table"><thead><tr><th>Legacy source</th><th>' + pName + '</th><th>' + rName + '</th></tr></thead><tbody>' +
          tableRows +
          '<tr class="total"><td>Total legacy</td><td>' + pb.total + '</td><td>' + rb.total + '</td></tr>' +
        '</tbody></table>' +
        '<div class="end-actions"><button class="btn btn-primary btn-xl" data-action="play-again">Play Again ' + icon('refresh') + '</button><button class="btn btn-outline btn-xl" data-action="review-map">Review the Map</button><button class="btn btn-quiet" data-action="return-title">Title Screen</button></div>' +
        '<div class="end-rival-note">' + (dom ? 'Conquest ends the match immediately — the legacy table is shown for posterity.' : 'Ties after Turn 20 favor Aurelia.') + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderModal() {
    const root = $('#modal-root');
    if (!root) return;
    if (!ui.modal) {
      root.innerHTML = '';
      document.body.classList.remove('modal-open');
      return;
    }
    let inner = '';
    switch (ui.modal.kind) {
      case 'research': inner = researchModalHtml(); break;
      case 'production': inner = productionModalHtml(ui.modal.payload.cityId); break;
      case 'help': inner = helpModalHtml(); break;
      case 'confirm': inner = confirmModalHtml(); break;
      case 'end': inner = endModalHtml(); break;
    }
    if (!inner) { ui.modal = null; root.innerHTML = ''; document.body.classList.remove('modal-open'); return; }
    root.innerHTML = '<div class="modal-overlay" data-action="modal-backdrop">' + inner + '</div>';
    document.body.classList.add('modal-open');
  }
  function openModal(kind, payload) {
    hideTooltip();
    ui.modal = { kind, payload: payload || {} };
    renderModal();
    Sound.play('open');
    const focus = $('#modal-root .modal-card button:not([disabled]), #modal-root .modal-card [tabindex]');
    if (focus) { try { focus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeModal() {
    if (!ui.modal) return;
    ui.modal = null;
    renderModal();
    Sound.play('click');
    if (state) { try { renderRight(); } catch (e) {} }
  }
  function showEndModal() {
    if (!state || !state.over) return;
    const wasOpen = ui.modal && ui.modal.kind === 'end';
    ui.modal = { kind: 'end', payload: {} };
    renderModal();
    if (!wasOpen) {
      const win = state.over.winner === 'player';
      Sound.play(win ? 'victory' : 'defeat');
    }
  }

  // ---------- Game lifecycle ----------
  function startNewGame() {
    clearTimeout(ui.aiTimer);
    ui.aiThinking = false;
    ui.rightScroll = 0;
    ui.modal = null;
    state = E.createGame();
    renderModal();
    enterApp();
    renderAll();
    save();
    Sound.play('turn');
    setTimeout(() => { if (state && state.turn === 1) toast('Welcome, Sovereign. Your <b>Settler</b> is ready — green flags mark city sites.', 'info', 'crown'); }, 300);
  }
  function continueGame() {
    if (state) {
      if (state.phase === 'ai') state.phase = 'player';
      enterApp();
      renderAll();
      if (state.over) setTimeout(showEndModal, 350);
    } else {
      const s = readSave();
      if (!s) { startNewGame(); return; }
      state = s;
      enterApp();
      renderAll();
      if (state.over) setTimeout(showEndModal, 350);
    }
  }
  function enterApp() {
    landed = true;
    $('#landing').classList.add('hidden');
    $('#app').classList.remove('hidden');
    hideTooltip();
    Sound.ensure();
  }
  function showLanding() {
    landed = false;
    hideTooltip();
    $('#app').classList.add('hidden');
    $('#landing').classList.remove('hidden');
    updateContinueBtn();
  }
  function updateContinueBtn() {
    const btn = $('#btn-continue');
    if (!btn) return;
    const saved = readSave();
    if (saved) {
      btn.classList.remove('hidden');
      const over = saved.over;
      btn.textContent = over ? 'Review Last Chronicle' : 'Continue Expedition · Turn ' + saved.turn;
    } else {
      btn.classList.add('hidden');
    }
  }
  function askNewGame() {
    const inProgress = state && !state.over;
    if (inProgress) {
      openModal('confirm', {
        title: 'Begin a new expedition?',
        text: 'Your current realm will be set aside and a fresh Turn 1 will begin.',
        confirmLabel: 'Start New Game',
        onConfirm: () => { startNewGame(); }
      });
    } else {
      startNewGame();
    }
  }

  // ---------- Event handlers ----------
  function handleAction(action, el, e) {
    switch (action) {
      case 'tile': onTileClick(Number(el.getAttribute('data-x')), Number(el.getAttribute('data-y'))); break;
      case 'city-banner': e.stopPropagation(); onBannerClick(el.getAttribute('data-city')); break;
      case 'deselect': deselect(); break;
      case 'found': doFound(); break;
      case 'fortify': doFortify(); break;
      case 'skip': doSkip(); break;
      case 'attack': doAttack(el.getAttribute('data-kind'), el.getAttribute('data-id')); break;
      case 'research-open': openModal('research'); break;
      case 'research-select': doResearch(el.getAttribute('data-tech')); break;
      case 'production-open':
      case 'production-open-city': if (!ui.aiThinking && state.phase === 'player' && !state.over) openModal('production', { cityId: el.getAttribute('data-city') }); break;
      case 'production-select': doProduction(el.getAttribute('data-city'), el.getAttribute('data-key')); break;
      case 'buy': if (!ui.aiThinking && state.phase === 'player' && !state.over) doBuy(el.getAttribute('data-city')); break;
      case 'select-unit': selectUnit(el.getAttribute('data-unit')); break;
      case 'select-unit-order': selectUnit(el.getAttribute('data-unit')); break;
      case 'select-settler': { const s = state.units.find(u => u.civ === 'player' && u.type === 'settler'); if (s) selectUnit(s.id); break; }
      case 'city-view': selectCity(el.getAttribute('data-city')); break;
      case 'end-turn': handleEndTurn(); break;
      case 'show-end': showEndModal(); break;
      case 'modal-close': closeModal(); break;
      case 'modal-backdrop': if (e.target === el) closeModal(); break;
      case 'confirm-yes': {
        const p = ui.modal && ui.modal.payload;
        ui.modal = null; renderModal();
        if (p && typeof p.onConfirm === 'function') p.onConfirm();
        break;
      }
      case 'play-again': startNewGame(); break;
      case 'review-map': closeModal(); break;
      case 'return-title': closeModal(); save(); showLanding(); break;
      case 'help-open': openModal('help'); break;
    }
  }
  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.getAttribute('data-action');
    if (action === 'modal-backdrop') {
      if (e.target === el) closeModal();
      return;
    }
    if (el.disabled) return;
    e.preventDefault();
    handleAction(action, el, e);
  }
  function onKeyDown(e) {
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.key === 'Escape') {
      if (ui.modal) { closeModal(); e.preventDefault(); }
      else if (landed && state && state.selected) { deselect(); e.preventDefault(); }
      else if (landed && landed) { /* on app with nothing selected: no-op */ }
      return;
    }
    if (e.key === ' ' || e.code === 'Space') {
      if (ui.modal || typing) return;
      if (!landed || !state || state.over || state.phase !== 'player' || ui.aiThinking) return;
      e.preventDefault();
      handleEndTurn();
    }
  }

  function bindEvents() {
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    const mapEl = $('#map');
    if (mapEl) {
      mapEl.addEventListener('mouseover', onMapOver);
      mapEl.addEventListener('mousemove', moveTooltip);
      mapEl.addEventListener('mouseleave', () => { const tip = $('#tooltip'); if (tip) tip.classList.add('hidden'); });
    }
    const bind = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    bind('#btn-start', () => { Sound.ensure(); if (!landed && hasSave()) askNewGame(); else if (state && !state.over && landed) askNewGame(); else { startNewGame(); } });
    bind('#btn-continue', () => { Sound.ensure(); continueGame(); });
    bind('#btn-landing-help', () => { Sound.ensure(); openModal('help'); });
    bind('#btn-help', () => { if (state) openModal('help'); });
    bind('#btn-sound', () => {
      ui.muted = !ui.muted;
      try { localStorage.setItem(MUTE_KEY, ui.muted ? '1' : '0'); } catch (e) {}
      if (!ui.muted) Sound.play('click');
      const btn = $('#btn-sound'); if (btn) { btn.innerHTML = icon(ui.muted ? 'mute' : 'volume'); btn.setAttribute('aria-label', ui.muted ? 'Unmute sound' : 'Mute sound'); }
    });
    bind('#btn-new', () => { Sound.ensure(); askNewGame(); });
    bind('#btn-home', () => {
      if (ui.aiThinking) { clearTimeout(ui.aiTimer); ui.aiThinking = false; if (state && state.phase === 'ai') state.phase = 'player'; }
      captureScroll(); save(); showLanding();
    });
  }

  function init() {
    // static icon slots
    const ls = $('#landing-seal'); if (ls) ls.innerHTML = icon('crown');
    const as = $('#app-seal'); if (as) as.innerHTML = icon('crown');
    const ns = $('#landing-note-seal'); if (ns) ns.innerHTML = icon('flag');
    const thi = $('#btn-help .top-help-ic'); if (thi) thi.innerHTML = icon('help');
    const bn = $('#btn-new'); if (bn) bn.innerHTML = icon('refresh');
    const bs = $('#btn-sound'); if (bs) bs.innerHTML = icon(ui.muted ? 'mute' : 'volume');
    renderLandingMap();
    bindEvents();
    const saved = readSave();
    if (saved) state = saved;
    showLanding();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
