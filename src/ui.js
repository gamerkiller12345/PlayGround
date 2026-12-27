import { game, fmt, RES, RES_ICO, RES_NAME, BUILDINGS, BUILD_ORDER, TROOPS, DRAGONS, TROOP_ORDER, DRAGON_ORDER, UNIT_DEFS, unitPower, TECHS, TECH_ORDER, HEROES, HERO_ORDER, xpNeeded, MONSTERS, PLAYERS } from './state.js';
import { PORTRAITS } from './portraits.js';

const costHTML = cost => Object.entries(cost).filter(([, v]) => v > 0).map(([r, v]) => `<span>${RES_ICO[r]}<b>${fmt(v)}</b></span>`).join('');

export class UI {
  constructor() {
    this.scene = null; this.modalKind = null; this.selectedNode = null; this.selectedMonster = null;
    this.mount();
  }
  attach(scene) { this.scene = scene; this.bind(); this.refresh(); this.refreshLog(); }
  mount() {
    document.querySelector('#app').innerHTML = `
<canvas class="scene"></canvas>
<div class="topbar">
  <div class="profile" id="profile"><div class="avatar" id="avatar"></div><div class="profile-name"><b id="hero-name">Lord Aldric</b><div class="level">LV. <span id="hero-lv">18</span> <span class="pips"><i></i><i></i><i></i></span></div></div></div>
  <div class="gold-bar"><span class="big" id="v-gold">0</span><span class="label">Gold</span></div>
  <div class="resources">${RES.map(r => `<div class="res" data-res="${r}" title="${RES_NAME[r]}"><div class="res-icon ${r}">${{ gold: '●', food: '♣', wood: '▰', stone: '◆', iron: '⚙', crystal: '✦' }[r]}</div><div><b id="res-v-${r}">0</b><small>${RES_NAME[r]} <em id="i-${r}" style="font-style:normal;color:#9fd08a"></em></small></div></div>`).join('')}</div>
  <div class="mail" id="mail">✉</div>
</div>
<div class="left-panel">
  <div class="sidebtn active" data-view="kingdom"><span class="ic">🏰</span><small>Kingdom</small></div>
  <div class="sidebtn" data-view="atlas"><span class="ic">🗺️</span><small>World</small></div>
  <div class="sidebtn" data-modal="train"><span class="ic">⚔️</span><small>Army</small><span class="army-badge" id="rail-army">0</span></div>
  <div class="sidebtn" data-modal="heroes"><span class="ic">🦸</span><small>Heroes</small><span class="army-badge" id="rail-hero">18</span></div>
  <div class="sidebtn" data-modal="monsters"><span class="ic">👹</span><small>Monsters</small><span class="army-badge" id="rail-monster">0/30</span></div>
  <div class="sidebtn" data-modal="research"><span class="ic">🔬</span><small>Research</small></div>
  <div class="sidebtn" data-modal="alliance"><span class="ic">🛡️</span><small>Alliance</small></div>
</div>
<div class="right-panel">
  <div class="quest panel" id="sites" style="display:none"><h3>Other Players <span style="font-size:10px;color:#9fe3a6">ONLINE</span></h3><div id="playerlist"></div><h3 style="margin-top:10px">World Sites <span style="font-size:10px;color:#d7d2b0">CLICK</span></h3><div id="sitelist"></div></div>
  <div class="quest panel"><h3>Quests <span style="font-size:10px;color:#d7d2b0">DAILY</span></h3><div id="quests"></div></div>
  <div class="armybox panel"><h3>Forces <span id="leader-tag" style="font-size:10px;color:#e7d79d">♛ Aldric</span></h3><div id="army-summary"></div><div class="power"><span>Army Power + Hero</span><b id="army-power">0</b></div><div class="power" style="margin-top:4px;padding-top:5px"><span>Defense</span><b id="def-power">0</b></div></div>
</div>
<div class="world-label" id="world-label">Silverpine Valley · 342, 187</div>
<div class="chat" id="chat"></div>
<div class="viewhint" id="viewhint">Drag to rotate · Scroll to zoom</div>
<div class="bottom">
  <div class="action" data-modal="shop"><div class="icon">🛒</div><small>Shop</small></div>
  <div class="action primary" data-modal="build"><div class="icon">🏗️</div><small>Build</small></div>
  <div class="action" data-modal="train"><div class="icon">⚔️</div><small>Train</small></div>
  <div class="action" data-modal="heroes"><div class="icon">🦸</div><small>Heroes</small></div>
  <div class="action" data-modal="monsters"><div class="icon">👹</div><small>Monsters</small></div>
  <div class="action" data-modal="research"><div class="icon">🔬</div><small>Research</small></div>
</div>
<div class="modal" id="modal"><div class="card" id="card"></div></div>
<div class="toast" id="toast"></div>`;

    this.el = {
      modal: document.querySelector('#modal'), card: document.querySelector('#card'),
      toast: document.querySelector('#toast'), chat: document.querySelector('#chat'),
      quests: document.querySelector('#quests'), army: document.querySelector('#army-summary'),
      sites: document.querySelector('#sites'), sitelist: document.querySelector('#sitelist'),
      playerlist: document.querySelector('#playerlist'), label: document.querySelector('#world-label'),
      hint: document.querySelector('#viewhint'), avatar: document.querySelector('#avatar'),
      gold: document.querySelector('#v-gold')
    };
  }
  bind() {
    document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => this.setView(b.dataset.view));
    document.querySelectorAll('[data-modal]').forEach(b => b.onclick = () => this.open(b.dataset.modal));
    document.querySelectorAll('[data-res]').forEach(b => b.onclick = () => this.open('resources', b.dataset.res));
    document.querySelector('#profile').onclick = () => this.open('heroes');
    document.querySelector('#mail').onclick = () => this.toast(`Battles won: ${game.data.stats.wins} · Monsters: ${game.data.stats.hunts} · Captures: ${game.data.stats.captures}`);
    this.el.modal.onclick = e => { if (e.target === this.el.modal) this.close(); };
    addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); });

    this._acc = 0;
    game.on('change', () => { this.refresh(); this.refreshModal(); });
    game.on('tick', dt => { this._acc += dt; if (this._acc > .2) { this._acc = 0; this.softRefresh(); } });
    game.on('toast', ({ msg, bad }) => this.toast(msg, bad));
    game.on('log', () => this.refreshLog());
    game.on('construct', b => { if (b.slot !== -1) this.scene.popBuilding(b.type); });
    game.on('upgrade', () => this.scene.popBuilding(null));
    game.on('trained', () => this.scene.rebuildSoldiers());
    game.on('herochange', () => { this.scene.rebuildHero(); this.scene.rebuildAtlasHero(); });
    game.on('herolevel', () => this.scene.rebuildHero());
    game.on('researched', () => this.toast('New technology unlocked!'));
    game.on('report', r => this.open('report', r));
    game.on('rebuild', () => { this.scene.rebuildBuildings(); this.scene.rebuildSoldiers(); this.scene.rebuildHero(); this.scene.buildNodes(); this.refresh(); });
  }
  setView(v) {
    this.close(); this.scene.setView(v);
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === v));
    this.el.label.textContent = v === 'kingdom' ? 'Silverpine Valley · 342, 187' : 'World Map · Silverpine Campaign';
    this.el.hint.textContent = v === 'kingdom' ? 'Drag to rotate · Scroll to zoom' : 'Drag to pan · Click a site · Scroll to zoom';
    this.el.sites.style.display = v === 'atlas' ? '' : 'none';
    this.refreshSites();
  }
  toast(msg, bad = false) {
    const t = this.el.toast; t.textContent = msg; t.classList.toggle('bad', bad); t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 2100);
  }
  refreshLog() { this.el.chat.innerHTML = game.data.log.slice(-3).map(l => `<div class="line">• ${l}</div>`).join(''); }
  refresh() {
    const inc = game.income;
    for (const r of RES) {
      document.querySelector(`#res-v-${r}`).textContent = fmt(game.data.resources[r]);
      document.querySelector(`#i-${r}`).textContent = `(+${fmt(inc[r])}/s)`;
    }
    const key = game.data.activeHero, h = game.data.heroes[key];
    this.el.avatar.innerHTML = `<img src="${PORTRAITS[key]}" alt="${HEROES[key].name}"><span class="avatar-lv">${h.level}</span>`;
    document.querySelector('#hero-name').textContent = HEROES[key].name;
    document.querySelector('#hero-lv').textContent = h.level;
    document.querySelector('#leader-tag').textContent = `${HEROES[key].em} ${HEROES[key].name.split(' ')[1]}`;
    document.querySelector('#rail-hero').textContent = `Lv.${h.level}`;
    document.querySelector('#rail-monster').textContent = `${game.data.monsterProgress}/30`;
    document.querySelector('#rail-army').textContent = fmt(game.armyCount);
    document.querySelector('#army-power').textContent = fmt(game.armyPower);
    document.querySelector('#def-power').textContent = fmt(game.defensePower);
    this.el.gold.textContent = fmt(game.data.resources.gold);
    this.el.gold.classList.add('flash'); setTimeout(() => this.el.gold.classList.remove('flash'), 250);
    this.el.army.innerHTML = [...TROOP_ORDER, ...DRAGON_ORDER].map(t => `<div class="armyrow"><span>${UNIT_DEFS[t].em} ${UNIT_DEFS[t].name}</span><b>${fmt(game.data.troops[t] || 0)}</b></div>`).join('');
    const qsig = game.data.quests.map(q => `${q.id}:${Math.min(q.need, game.questProgress(q))}:${q.claimed}`).join('|');
    if (qsig !== this._questSig) {
      this._questSig = qsig;
      this.el.quests.innerHTML = game.data.quests.map(q => {
        const p = Math.min(q.need, game.questProgress(q)), ready = p >= q.need && !q.claimed;
        return `<div class="task"><span>${q.title}</span><span>${p}/${q.need}</span></div><div class="progress"><i style="width:${p / q.need * 100}%"></i></div>${ready ? `<button class="claim ready" data-claim="${q.id}">Claim ${costHTML(q.reward)}</button>` : ''}`;
      }).join('');
      this.el.quests.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => game.claimQuest(b.dataset.claim));
    }
    document.querySelector('#mail').style.background = game.data.marches.length ? '#4b6a39' : '#263c2d';
    this.refreshSites();
  }
  refreshSites() {
    if (this.scene?.view !== 'atlas') return;
    const psig = PLAYERS.map(p => p.id).join(',');
    if (psig !== this._playerSig) {
      this._playerSig = psig;
      this.el.playerlist.innerHTML = PLAYERS.map(p => `<button class="site" data-player="${p.id}">
        <span class="dot" style="background:${p.dot}"></span><span>${p.em}</span><span class="nm">${p.name}</span><small>LV.${p.level}</small>
      </button>`).join('');
      this.el.playerlist.querySelectorAll('[data-player]').forEach(b => b.onclick = () => {
        const p = PLAYERS.find(x => x.id === b.dataset.player);
        this.scene.focusOn(p.x, p.z); this.open('player', p.id);
      });
    }
    const ssig = game.data.monsterProgress + '|' + game.data.nodes.map(n => `${n.id}:${n.captured}:${Math.ceil(n.cooldown)}`).join(',');
    if (ssig !== this._siteSig) {
      this._siteSig = ssig;
      this.el.sitelist.innerHTML = `<button class="site" data-site="__monster"><span class="dot" style="background:#ff6a4a"></span><span>${MONSTERS[Math.min(30, game.data.monsterProgress + 1) - 1].em}</span><span class="nm">MONSTER LV.${game.data.monsterProgress + 1}</span><small>HUNT</small></button>` +
        game.data.nodes.map(n => `<button class="site" data-site="${n.id}">
          <span class="dot" style="background:${n.kind === 'resource' ? '#7fe07a' : n.captured ? '#6bc4ff' : '#ff8b4a'}"></span>
          <span>${n.em}</span><span class="nm">${n.name}</span><small>${n.kind === 'resource' ? 'GATHER' : n.captured ? 'OWNED' : 'LV.' + n.level}</small>
        </button>`).join('');
      this.el.sitelist.querySelectorAll('[data-site]').forEach(b => b.onclick = () => {
        if (b.dataset.site === '__monster') this.open('monsters');
        else { this.selectedNode = b.dataset.site; this.open('node'); }
      });
    }
  }
  softRefresh() { this.refresh(); if (['train', 'node', 'research', 'heroes', 'monsters'].includes(this.modalKind)) this.refreshModal(); }

  open(kind, payload) { this.modalKind = kind; this.modalPayload = payload; this.el.modal.classList.add('show'); this.renderModal(); }
  close() { this.modalKind = null; this.el.modal.classList.remove('show'); this.selectedNode = null; }
  renderModal() {
    const k = this.modalKind; if (!k) return;
    if (k === 'build') this.renderBuild();
    else if (k === 'train') this.renderTrain();
    else if (k === 'heroes') this.renderHeroes();
    else if (k === 'monsters') this.renderMonsters();
    else if (k === 'research') this.renderResearch();
    else if (k === 'resources') this.renderResources(this.modalPayload);
    else if (k === 'node') this.renderNode();
    else if (k === 'report') this.renderReport(this.modalPayload);
    else if (k === 'shop') this.renderShop();
    else if (k === 'alliance') this.renderAlliance();
  }
  head(title, sub) { return `<button class="close" id="xbtn">X</button><h2>${title}</h2><p class="sub">${sub}</p>`; }
  wireClose() { document.querySelector('#xbtn').onclick = () => this.close(); }

  renderBuild() {
    const free = game.freeSlots();
    this.el.card.innerHTML = this.head('🏗️ Construct & Upgrade', `Free plots: ${free} · Resources arrive every second`) +
      `<div class="grid">${BUILD_ORDER.map(type => {
        const d = BUILDINGS[type], ex = game.data.buildings.find(b => b.type === type);
        const lvl = ex ? ex.level + 1 : 1, max = type === 'townhall' ? 10 : ['roost', 'research', 'barracks'].includes(type) ? 5 : 8;
        const cost = game.costOf(type, lvl), ok = lvl <= max && game.canPay(cost) && (ex || free > 0);
        return `<button class="opt" data-build="${type}" ${ok ? '' : 'disabled'}>
          <div class="head"><span class="em">${d.em}</span><span class="lvl">${ex ? `Lv.${ex.level} → ${lvl}` : 'NEW'}</span></div>
          <div class="name">${d.name}</div><div class="desc">${d.desc}</div><div class="cost">${costHTML(cost)}</div>
        </button>`;
      }).join('')}</div>`;
    this.wireClose();
    this.el.card.querySelectorAll('[data-build]').forEach(b => b.onclick = () => { game.build(b.dataset.build); this.renderBuild(); });
  }

  renderTrain() {
    const bl = game.barracksLevel, rl = game.roostLevel;
    this.el.card.innerHTML = this.head('⚔️ Army & Dragon Roost', `Barracks Lv.${bl} · Roost Lv.${rl}${game.data.boostUntil > Date.now() ? ' · ⚡ 2× BOOST' : ''}`) +
      `<div class="node-stats"><div class="stat"><small>Total Forces</small><b>${fmt(game.armyCount)} (🐉 ${fmt(game.dragonCount)})</b></div><div class="stat"><small>Army Power + Hero</small><b>${fmt(game.armyPower)}</b></div></div>` +
      `<h4 class="section">🗡️ Barracks · Recruit Soldiers</h4>` +
      TROOP_ORDER.map(t => this.unitRow(t, bl, [1, 5, 10])).join('') +
      `<h4 class="section">🐉 Dragon Roost · Hatch Dragons</h4>` +
      DRAGON_ORDER.map(t => this.unitRow(t, rl, [1, 3], t === 'elder' && !(game.data.research.levels.dragonlore > 0) ? 'Needs Dragon Lore' : null)).join('') +
      `<div class="queue-wrap"><h4>Training Queue <span id="qcount" style="color:#d6d1b0">${game.data.queue.length}</span></h4><div id="qlist"></div></div>` +
      `<div class="btnrow"><button class="btn secondary wide" data-goto="atlas">🗺️ Open World Map</button><button class="btn" data-goto="monsters">👹 Hunt Monsters</button></div>`;
    this.wireClose();
    this.el.card.querySelectorAll('[data-train]').forEach(b => b.onclick = () => { game.train(b.dataset.train, +b.dataset.qty); this.renderTrain(); });
    this.el.card.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { const g = b.dataset.goto; if (g === 'atlas') this.setView('atlas'); else this.open('monsters'); });
    this.refreshModal();
  }
  unitRow(t, lvl, qtys, lockNote = null) {
    const d = UNIT_DEFS[t], locked = lvl < d.req || !!lockNote;
    const maxQueue = d.reqBuilding === 'roost' ? 6 : 12;
    return `<div class="train-row"><div class="train-ico">${d.em}</div><div class="train-info">
      <div class="name">${d.name} <span style="font-size:10px;color:#ded49d">×${fmt(game.data.troops[t] || 0)}</span>${locked ? `<span style="font-size:10px;color:#e69772">${lockNote || `${BUILDINGS[d.reqBuilding].name} Lv.${d.req}`}</span>` : ''}</div>
      <div class="stats">Atk ${Math.round(d.atk)} · Power ${Math.round(unitPower(t))} each · ${d.time}s · ${d.desc}</div>
      <div class="cost">${costHTML(d.cost)}</div></div>
      <div class="qty">${qtys.map(n => `<button data-train="${t}" data-qty="${n}" ${locked || !game.canPay(d.cost) || game.data.queue.length + n > maxQueue ? 'disabled' : ''}>×${n}</button>`).join('')}</div>
    </div>`;
  }

  renderHeroes() {
    const key = game.data.activeHero;
    const card = k => {
      const d = HEROES[k], h = game.data.heroes[k], need = xpNeeded(h.level), active = k === key;
      const atk = d.baseAtk + h.level * 7, def = d.baseDef + h.level * 5;
      return `<div class="hero-card ${active ? 'active' : ''}">
        <img class="hero-pic" src="${PORTRAITS[k]}" alt="${d.name}">
        <div class="hero-meta"><div class="hero-title">${d.name} <span class="hero-lv">LV.${h.level}</span></div>
          <div class="hero-sub">${d.title} · ${d.role}</div>
          <div class="hero-stats">ATK ${atk} · DEF ${def} · Power <b>${fmt(game.heroPower(k))}</b></div>
          <div class="xp-line">XP ${fmt(h.xp)} / ${fmt(need)}</div><div class="progress"><i style="width:${Math.min(100, h.xp / need * 100)}%"></i></div>
          <div class="btnrow" style="margin-top:8px">${active
            ? `<button class="btn wide" id="trainhero" ${game.canPay({ gold: game.heroCost() }) ? '' : 'disabled'}>⬆️ Train Hero · 🪙 ${fmt(game.heroCost())}</button>`
            : `<button class="btn secondary wide" data-select="${k}">Select Leader</button>`}</div>
        </div></div>`;
    };
    this.el.card.innerHTML = this.head('🦸 Heroes & Levels', `Active leader: ${HEROES[key].name} · Heroes gain XP from training, research, battles & monster hunts`) +
      card(key) + `<h4 class="section">Your Hero Roster</h4>` +
      HERO_ORDER.filter(k => k !== key).map(card).join('');
    this.wireClose();
    this.el.card.querySelectorAll('[data-select]').forEach(b => b.onclick = () => { game.setHero(b.dataset.select); this.renderHeroes(); });
    const tb = document.querySelector('#trainhero'); if (tb) tb.onclick = () => { game.heroTrain(); this.renderHeroes(); };
  }

  renderMonsters() {
    const prog = game.data.monsterProgress, sel = this.selectedMonster || Math.min(30, prog + 1);
    const M = MONSTERS[sel - 1], unlocked = sel <= prog + 1, cd = Math.ceil(game.data.monsterCooldown);
    const busy = game.data.marches.some(m => m.kind === 'hunt');
    const tierName = ['Forest Vermin', 'Hill Brutes', 'Bone Legion', 'Arcane Beasts', 'Dragonkin', 'Ancient Titans'][M.tier];
    this.el.card.innerHTML = this.head('👹 Monster Hunt · Lv.1–30', `Cleared ${prog}/30 tiers · ${tierName} · Defeat each level to unlock the next`) +
      `<div class="monster-feature">
        <div class="monster-em">${M.em}</div>
        <div style="flex:1"><div style="font-size:17px;font-weight:bold;color:#f5e5ad">Lv.${M.level} · ${M.name}</div>
          <div class="sub" style="margin:3px 0">Garrison Power <b style="color:#ffb27a">${fmt(M.power)}</b> · Your Power <b style="color:#a9e08a">${fmt(game.armyPower)}</b></div>
          <div class="cost">${costHTML(M.loot)} <span>✨ +${M.xp + M.level * 4} Hero XP</span></div>
          <div class="sub" style="margin:5px 0 0">Bait: ${RES_ICO.food} ${fmt(M.baitFood)} Food ${cd ? `· Frontier recovers in ${cd}s` : ''}</div>
        </div>
        <button class="btn" id="huntbtn" ${!unlocked || cd || busy || game.armyCount < 1 ? 'disabled' : ''}>⚔️ Hunt</button>
      </div>
      <h4 class="section">Monster Ladder (1 → 30)</h4>
      <div class="monster-grid">${MONSTERS.map(m => {
        const state = m.level <= prog ? 'cleared' : m.level === prog + 1 ? 'current' : 'locked';
        return `<button class="mlvl ${state} ${m.level === sel ? 'sel' : ''}" data-mlvl="${m.level}" ${m.level > prog + 1 ? 'disabled' : ''}>
          <span>${m.em}</span><b>Lv.${m.level}</b><small>${state === 'cleared' ? '✓' : fmt(m.power)}</small></button>`;
      }).join('')}</div>`;
    this.wireClose();
    const hb = document.querySelector('#huntbtn'); if (hb) hb.onclick = () => { game.huntMonster(sel); this.renderMonsters(); };
    this.el.card.querySelectorAll('[data-mlvl]').forEach(b => b.onclick = () => { this.selectedMonster = +b.dataset.mlvl; this.renderMonsters(); });
  }

  renderResearch() {
    const a = game.data.research.active, rl = game.researchLevel;
    this.el.card.innerHTML = this.head('🔬 Research Center', `Center Lv.${rl} · Technologies permanently strengthen your kingdom`) +
      (a ? `<div class="qitem" style="margin-bottom:12px"><span>${TECHS[a.id].em} ${TECHS[a.id].name} Lv.${(game.data.research.levels[a.id] || 0) + 1}</span><div class="bar"><i id="resbar" style="width:${(1 - a.remaining / a.total) * 100}%"></i></div><span class="eta" id="reseta">${Math.ceil(a.remaining)}s</span></div>` : '') +
      `<div class="grid">${TECH_ORDER.map(id => {
        const t = TECHS[id], lvl = game.data.research.levels[id] || 0;
        const cost = game.techCost(id), ok = !a && rl >= t.level && lvl < t.max && game.canPay(cost);
        return `<button class="opt" data-tech="${id}" ${ok ? '' : 'disabled'}>
          <div class="head"><span class="em">${t.em}</span><span class="lvl">Lv.${lvl}/${t.max}</span></div>
          <div class="name">${t.name}</div><div class="desc">${t.desc}</div>
          <div class="cost">${costHTML(cost)} <span>⏱ ${Math.round(t.time * (1 + lvl * .35))}s</span>${rl < t.level ? ` <span style="color:#e9a27b">Center Lv.${t.level}</span>` : ''}</div>
        </button>`;
      }).join('')}</div>`;
    this.wireClose();
    this.el.card.querySelectorAll('[data-tech]').forEach(b => b.onclick = () => { game.research(b.dataset.tech); this.renderResearch(); });
  }

  renderResources(focus) {
    const inc = game.income;
    const order = focus && RES.includes(focus) ? [focus, ...RES.filter(r => r !== focus)] : RES;
    this.el.card.innerHTML = this.head('📦 Kingdom Resources', 'Wood, Food, Crystals & Gold fuel your army, heroes and research') +
      order.map(r => {
        const sources = game.sourceBreakdown(r);
        return `<div class="res-detail ${r === focus ? 'focus' : ''}"><div class="res-detail-head"><span>${RES_ICO[r]} <b>${RES_NAME[r]}</b></span><span>${fmt(game.data.resources[r])} <em style="color:#9fd08a;font-style:normal">+${fmt(inc[r])}/s</em></span></div>
        <div class="src">${sources.length ? sources.map(([n, v]) => `<span>${n}: <b>+${fmt(v)}/s</b></span>`).join('') : '<span>No production yet</span>'}</div></div>`;
      }).join('') +
      `<div class="btnrow"><button class="btn wide" id="tribute">🎁 Collect Royal Tribute (8K Gold, 700 Iron, 200 Crystals)</button></div>`;
    this.wireClose();
    const b = document.querySelector('#tribute');
    if (Date.now() - (game.data.tributeAt || 0) < 120000) { b.disabled = true; b.textContent = '🎁 Tribute Recovered'; }
    b.onclick = () => { game.claimTribute(); this.renderResources(focus); };
  }

  renderNode() {
    const n = game.data.nodes.find(x => x.id === this.selectedNode); if (!n) { this.close(); return; }
    const cd = Math.ceil(n.cooldown), busy = game.data.marches.some(m => m.to === n.id);
    const loot = n.kind === 'resource' ? n.yield : n.loot;
    const status = n.kind === 'resource' ? (cd ? `Recovering ${cd}s` : 'Ready to gather')
      : n.captured ? (cd ? `Garrison rebuilding ${cd}s` : 'Captured · Tribute + raid available')
      : (cd ? `Regrouping ${cd}s` : `Hostile garrison: ${fmt(n.power)} power`);
    this.el.card.innerHTML = this.head(`${n.em} ${n.name}`, `${n.dragon ? 'Dragon Lair' : n.kind === 'resource' ? 'Resource Site' : 'Enemy Stronghold'} · Level ${n.level} · ${status}`) +
      `<div class="node-stats">
        <div class="stat"><small>${n.kind === 'resource' ? 'Gather Yield' : 'Defense Power'}</small><b>${n.kind === 'resource' ? Object.keys(loot).length + ' resources' : fmt(n.power)}</b></div>
        <div class="stat"><small>Your Army Power</small><b>${fmt(game.armyPower)} (${fmt(game.armyCount)} units)</b></div>
      </div>
      <h4 style="margin:4px 0 8px;font-size:12px;color:#ecdba3">${n.kind === 'resource' ? 'Available Resources' : 'Victory Spoils'}</h4>
      <div class="stat" style="display:flex;gap:14px;flex-wrap:wrap">${costHTML(loot)}</div>` +
      (n.kind === 'resource'
        ? `<div class="btnrow"><button class="btn wide" id="gather" ${cd || busy ? 'disabled' : ''}>🧺 Send Gatherers (3s)</button></div>`
        : `<div class="btnrow"><button class="btn secondary wide" id="half" ${cd || busy || game.armyCount < 1 ? 'disabled' : ''}>⚔️ Send 50% Forces</button><button class="btn wide" id="all" ${cd || busy || game.armyCount < 1 ? 'disabled' : ''}>⚔️ Send All Forces</button></div>`) +
      `<div class="btnrow"><button class="btn secondary wide" id="trainmore">🛡️ Train More Troops</button></div>`;
    this.wireClose();
    if (n.kind === 'resource') document.querySelector('#gather').onclick = () => { game.send(n.id, 'gather'); this.renderNode(); };
    else {
      document.querySelector('#half').onclick = () => { game.send(n.id, 'attack', .5); this.renderNode(); };
      document.querySelector('#all').onclick = () => { game.send(n.id, 'attack', 1); this.close(); };
    }
    document.querySelector('#trainmore').onclick = () => this.open('train');
  }
  refreshModal() {
    if (this.modalKind === 'train') {
      const list = document.querySelector('#qlist'), count = document.querySelector('#qcount');
      if (!list) return;
      count.textContent = `${game.data.queue.length}`;
      let eta = 0;
      list.innerHTML = game.data.queue.length ? game.data.queue.map((q, i) => {
        const p = i === 0 ? Math.max(0, 1 - q.remaining / q.total) : 0;
        eta += i === 0 ? q.remaining : q.total;
        return `<div class="qitem"><span>${UNIT_DEFS[q.type].em} ${UNIT_DEFS[q.type].name}</span><div class="bar"><i style="width:${p * 100}%"></i></div><span class="eta">${i === 0 ? Math.ceil(q.remaining) : Math.ceil(eta)}s</span></div>`;
      }).join('') : '<div class="empty">Queue is empty — recruit soldiers or hatch dragons above</div>';
    } else if (this.modalKind === 'research') {
      const a = game.data.research.active;
      const bar = document.querySelector('#resbar'), eta = document.querySelector('#reseta');
      if (!a && bar) { this.renderResearch(); return; }
      if (a && bar && eta) { bar.style.width = `${(1 - a.remaining / a.total) * 100}%`; eta.textContent = `${Math.ceil(a.remaining)}s`; }
    } else if (this.modalKind === 'node' && this.selectedNode) {
      const n = game.data.nodes.find(x => x.id === this.selectedNode);
      if (n) {
        const cd = Math.ceil(n.cooldown), busy = game.data.marches.some(m => m.to === n.id);
        for (const id of ['gather', 'half', 'all']) { const b = document.querySelector('#' + id); if (b) b.disabled = !!cd || busy || game.armyCount < 1; }
      }
    } else if (this.modalKind === 'monsters') {
      const b = document.querySelector('#huntbtn');
      if (b) b.disabled = Math.ceil(game.data.monsterCooldown) > 0 || game.data.marches.some(m => m.kind === 'hunt') || game.armyCount < 1;
    }
  }
  renderReport(r) {
    this.el.card.innerHTML = `<button class="close" id="xbtn">X</button><div class="report">
      <div class="big">${r.kind === 'gather' ? '📦 Gathered!' : r.kind === 'hunt' ? (r.win ? '🏆 Monster Slain!' : '💥 Defeat') : r.win ? '🏆 Victory!' : '💥 Defeat'}</div>
      <div style="font-size:15px;color:#f2e4b0">${r.em} ${r.name || r.title}</div>
      ${r.lines.map(l => `<p class="sub" style="margin:6px 0">${l}</p>`).join('')}
      ${Object.keys(r.loot || {}).length ? `<div class="loot">${costHTML(r.loot)}</div>` : '<div class="empty" style="margin:12px">No spoils taken</div>'}
      <button class="btn wide" id="ok">Continue</button></div>`;
    this.wireClose(); document.querySelector('#ok').onclick = () => this.close();
  }
  renderShop() {
    this.el.card.innerHTML = this.head('🛒 Royal Market', 'Spend gold and crystals to accelerate your kingdom') +
      `<div class="boost"><div><b>⚡ 2× Training & Research Speed</b><small>Doubles speed for 60 seconds</small></div><button class="btn" id="boost">🪙 3,000</button></div>
       <div class="boost"><div><b>🗡️ Instant Levy</b><small>Add 10 Militia straight to your army</small></div><button class="btn" id="levy">🪙 8,000</button></div>
       <div class="boost"><div><b>🐉 Dragon Egg</b><small>Hatch 1 Ember Wyrmling instantly</small></div><button class="btn" id="egg">💎 120</button></div>
       <div class="boost"><div><b>📦 Royal Supply Chest</b><small>5,000 Food, 4,000 Wood, 2,000 Stone, 300 Iron</small></div><button class="btn" id="chest">🪙 10,000</button></div>
       <div class="btnrow"><button class="btn secondary" id="reset">Reset Kingdom</button></div>`;
    this.wireClose();
    document.querySelector('#boost').onclick = () => game.useBoost();
    document.querySelector('#levy').onclick = () => {
      if (!game.canPay({ gold: 8000 })) return this.toast('Not enough Gold', true);
      game.pay({ gold: 8000 }); game.data.troops.militia += 10; game.data.stats.trained += 10;
      game.grantXP(20); game.log('Recruited 10 Militia instantly'); game.toast('+10 Militia joined your army'); game.save(); game.changed(); this.scene.rebuildSoldiers();
    };
    document.querySelector('#egg').onclick = () => {
      if (!game.canPay({ crystal: 120 })) return this.toast('Not enough Crystals', true);
      game.pay({ crystal: 120 }); game.data.troops.wyrmling += 1; game.data.stats.dragons++;
      game.grantXP(30); game.log('Hatched an Ember Wyrmling'); game.toast('🐉 Wyrmling hatched!'); game.save(); game.changed(); this.scene.rebuildSoldiers();
    };
    document.querySelector('#chest').onclick = () => {
      if (!game.canPay({ gold: 10000 })) return this.toast('Not enough Gold', true);
      game.pay({ gold: 10000 }); game.gain({ food: 5000, wood: 4000, stone: 2000, iron: 300 });
      game.toast('Royal Chest opened!'); game.save(); game.changed();
    };
    document.querySelector('#reset').onclick = () => { game.reset(); this.close(); this.scene.buildNodes(); };
  }
  renderAlliance() {
    this.el.card.innerHTML = this.head('🛡️ Silverpine Pact', 'Live world players · Click a castle to visit them on the 3D map') +
      `<div class="boost"><div><b>♛ Lord Aldric (You)</b><small>Power ${fmt(game.armyPower + game.defensePower)} · ${game.dragonCount} dragons · Lv.${game.hero.level}</small></div><span style="color:#f0d685">ONLINE</span></div>` +
      PLAYERS.map(p => `<div class="boost"><div><b>${p.em} ${p.name}</b><small>Lv.${p.level} · Power ${fmt(p.power)} · ${p.alliance}</small></div>
        <div style="display:flex;align-items:center;gap:8px"><span style="color:${p.dot};font-size:10px">${p.status}</span><button class="btn secondary" data-visit="${p.id}" style="padding:5px 9px">Map</button></div></div>`).join('') +
      `<div class="btnrow"><button class="btn secondary wide" id="allichat">💬 Alliance Chat</button></div>`;
    this.wireClose();
    document.querySelector('#allichat').onclick = () => this.toast('Shadow: Let’s rally the border camp!');
    this.el.card.querySelectorAll('[data-visit]').forEach(b => b.onclick = () => {
      const p = PLAYERS.find(x => x.id === b.dataset.visit);
      this.close(); this.scene.setView('atlas'); this.scene.focusOn(p.x, p.z); this.open('player', p.id);
    });
  }
  renderPlayer(id) {
    const p = PLAYERS.find(x => x.id === id); if (!p) { this.close(); return; }
    const pic = PORTRAITS[p.id] ? `<img class="hero-pic" src="${PORTRAITS[p.id]}" alt="${p.name}">` : `<div class="monster-em" style="background:radial-gradient(circle at 35% 30%,#6b8090,#2a3d4b);font-size:36px">${p.em}</div>`;
    this.el.card.innerHTML = this.head(`${p.em} ${p.name}`, `${p.alliance} · ${p.status === 'ONLINE' ? '🟢 Online now' : '🟡 Away'} · World Map`) +
      `<div class="hero-card active">${pic}<div class="hero-meta">
        <div class="hero-title">${p.name} <span class="hero-lv">LV.${p.level}</span></div>
        <div class="hero-sub">Lord of ${p.name.split(' ').pop()}'s Keep · Coordinates ${Math.round(p.x)}, ${Math.round(p.z)}</div>
        <div class="hero-stats">Player Power <b>${fmt(p.power)}</b> · ${p.alliance}</div>
      </div></div>
      <div class="btnrow"><button class="btn wide" id="visit">🗺️ View Castle on Map</button><button class="btn secondary" id="rally">🤝 Send Rally</button><button class="btn secondary" id="scout">🔭 Scout</button></div>`;
    this.wireClose();
    document.querySelector('#visit').onclick = () => { this.close(); this.scene.setView('atlas'); this.scene.focusOn(p.x, p.z); };
    document.querySelector('#rally').onclick = () => this.toast(`Rally sent to ${p.name}`);
    document.querySelector('#scout').onclick = () => this.toast(`${p.name}: ${fmt(p.power)} power, ${p.status.toLowerCase()}`);
  }
}
