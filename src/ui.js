import { game, fmt, BUILDINGS, BUILD_ORDER, TROOPS, TROOP_ORDER, troopPower, RES } from './state.js';

const RES_NAME = { gold: 'Gold', food: 'Food', wood: 'Wood', stone: 'Stone' };
const RES_ICO = { gold: '🪙', food: '🌾', wood: '🪵', stone: '🪨' };
const costHTML = cost => Object.entries(cost).map(([r, v]) => `<span>${RES_ICO[r]}<b>${fmt(v)}</b></span>`).join('');

export class UI {
  constructor() {
    this.scene = null;
    this.modalKind = null;
    this.selectedNode = null;
    this.mount();
  }
  attach(scene) {
    this.scene = scene;
    this.bind();
    this.refresh();
    this.refreshLog();
  }
  mount() {
    document.querySelector('#app').innerHTML = `
<canvas class="scene"></canvas>
<div class="topbar">
  <div class="profile"><div class="avatar"></div><div class="profile-name"><b>Lord Aldric</b><div class="level">LV. 18 <span class="pips"><i></i><i></i><i></i></span></div></div></div>
  <div class="resources">${RES.map(r => `<div class="res"><div class="res-icon ${r}">${{ gold: '●', food: '♣', wood: '▰', stone: '◆' }[r]}</div><div><b id="v-${r}">0</b><small>${RES_NAME[r]} <em id="i-${r}" style="font-style:normal;color:#9fd08a"></em></small></div><div class="plus" title="Income">+</div></div>`).join('')}</div>
  <div class="mail" id="mail">✉</div>
</div>
<div class="left-panel">
  <div class="sidebtn active" data-view="kingdom"><span class="ic">🏰</span><small>Kingdom</small></div>
  <div class="sidebtn" data-view="atlas"><span class="ic">🗺️</span><small>World</small></div>
  <div class="sidebtn" data-modal="train"><span class="ic">⚔️</span><small>Army</small><span class="army-badge" id="rail-army">0</span></div>
  <div class="sidebtn" data-modal="alliance"><span class="ic">🛡️</span><small>Alliance</small></div>
</div>
<div class="right-panel">
  <div class="quest panel" id="sites" style="display:none"><h3>World Sites <span style="font-size:10px;color:#d7d2b0">CLICK</span></h3><div id="sitelist"></div></div>
  <div class="quest panel"><h3>Quests <span style="font-size:10px;color:#d7d2b0">DAILY</span></h3><div id="quests"></div></div>
  <div class="armybox panel"><h3>Your Army</h3><div id="army-summary"></div><div class="power"><span>Army Power</span><b id="army-power">0</b></div><div class="power" style="margin-top:4px;padding-top:5px"><span>Defense</span><b id="def-power">0</b></div></div>
</div>
<div class="world-label" id="world-label">Silverpine Valley · 342, 187</div>
<div class="chat" id="chat"></div>
<div class="viewhint" id="viewhint">Drag to rotate · Scroll to zoom</div>
<div class="bottom">
  <div class="action" data-modal="shop"><div class="icon">🛒</div><small>Shop</small></div>
  <div class="action primary" data-modal="build"><div class="icon">🏗️</div><small>Build</small></div>
  <div class="action" data-modal="train"><div class="icon">⚔️</div><small>Train</small></div>
</div>
<div class="modal" id="modal"><div class="card" id="card"></div></div>
<div class="toast" id="toast"></div>`;

    this.el = {
      modal: document.querySelector('#modal'), card: document.querySelector('#card'),
      toast: document.querySelector('#toast'), chat: document.querySelector('#chat'),
      quests: document.querySelector('#quests'), army: document.querySelector('#army-summary'),
      sites: document.querySelector('#sites'), sitelist: document.querySelector('#sitelist'),
      label: document.querySelector('#world-label'), hint: document.querySelector('#viewhint')
    };
  }
  bind() {
    document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => this.setView(b.dataset.view));
    document.querySelectorAll('[data-modal]').forEach(b => b.onclick = () => this.open(b.dataset.modal));
    document.querySelector('#mail').onclick = () => this.toast(`Battles won: ${game.data.stats.wins} · Captures: ${game.data.stats.captures}`);
    this.el.modal.onclick = e => { if (e.target === this.el.modal) this.close(); };
    addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); });

    game.on('change', () => { this.refresh(); this.refreshModal(); });
    this._acc = 0;
    game.on('tick', dt => { this._acc += dt; if (this._acc > .2) { this._acc = 0; this.softRefresh(); } });
    game.on('toast', ({ msg, bad }) => this.toast(msg, bad));
    game.on('log', () => this.refreshLog());
    game.on('construct', b => { if (b.slot !== -1) this.scene.popBuilding(b.type); });
    game.on('upgrade', () => this.scene.popBuilding(null));
    game.on('trained', () => this.scene.rebuildSoldiers());
    game.on('report', r => this.openReport(r));
    game.on('rebuild', () => { this.scene.rebuildBuildings(); this.scene.rebuildSoldiers(); this.scene.buildNodes(); this.refresh(); });
  }
  setView(v) {
    this.close();
    this.scene.setView(v);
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
  refreshLog() {
    this.el.chat.innerHTML = game.data.log.slice(-3).map(l => `<div class="line">• ${l}</div>`).join('');
  }
  refresh() {
    const inc = game.income;
    for (const r of RES) {
      document.querySelector(`#v-${r}`).textContent = fmt(game.data.resources[r]);
      document.querySelector(`#i-${r}`).textContent = `(+${fmt(inc[r])}/s)`;
    }
    document.querySelector('#rail-army').textContent = fmt(game.armyCount);
    document.querySelector('#army-power').textContent = fmt(game.armyPower);
    document.querySelector('#def-power').textContent = fmt(game.defensePower);
    this.el.army.innerHTML = TROOP_ORDER.map(t => `<div class="armyrow"><span>${TROOPS[t].em} ${TROOPS[t].name}</span><b>${fmt(game.data.troops[t] || 0)}</b></div>`).join('');
    this.el.quests.innerHTML = game.data.quests.map(q => {
      const p = Math.min(q.need, game.questProgress(q)), ready = p >= q.need && !q.claimed;
      return `<div class="task"><span>${q.title}</span><span>${p}/${q.need}</span></div><div class="progress"><i style="width:${p / q.need * 100}%"></i></div>${ready ? `<button class="claim ready" data-claim="${q.id}">Claim ${costHTML(q.reward)}</button>` : ''}`;
    }).join('');
    this.el.quests.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => game.claimQuest(b.dataset.claim));
    document.querySelector('#mail').style.background = game.data.marches.length ? '#4b6a39' : '#263c2d';
    this.refreshSites();
  }
  refreshSites() {
    if (this.scene?.view !== 'atlas') return;
    this.el.sitelist.innerHTML = game.data.nodes.map(n => `<button class="site" data-site="${n.id}">
      <span class="dot" style="background:${n.kind === 'resource' ? '#7fe07a' : n.captured ? '#6bc4ff' : '#ff8b4a'}"></span>
      <span>${n.em}</span><span class="nm">${n.name}</span><small>${n.kind === 'resource' ? 'GATHER' : n.captured ? 'OWNED' : 'LV.' + n.level}</small>
    </button>`).join('');
    this.el.sitelist.querySelectorAll('[data-site]').forEach(b => b.onclick = () => { this.selectedNode = b.dataset.site; this.open('node'); });
  }
  softRefresh() { this.refresh(); this.refreshSites(); if (this.modalKind === 'train' || this.modalKind === 'node') this.refreshModal(); }

  open(kind, payload) {
    this.modalKind = kind; this.modalPayload = payload;
    this.el.modal.classList.add('show');
    this.renderModal();
  }
  close() { this.modalKind = null; this.el.modal.classList.remove('show'); this.selectedNode = null; }
  renderModal() {
    const k = this.modalKind;
    if (!k) return;
    if (k === 'build') this.renderBuild();
    else if (k === 'train') this.renderTrain();
    else if (k === 'node') this.renderNode();
    else if (k === 'report') this.renderReport(this.modalPayload);
    else if (k === 'shop') this.renderShop();
    else if (k === 'alliance') this.renderAlliance();
  }
  head(title, sub) { return `<button class="close" id="xbtn">X</button><h2>${title}</h2><p class="sub">${sub}</p>`; }
  wireClose() { document.querySelector('#xbtn').onclick = () => this.close(); }

  renderBuild() {
    const free = game.freeSlots();
    this.el.card.innerHTML = this.head('🏗️ Construct & Upgrade', `Free building plots: ${free} · Resources arrive every second`) +
      `<div class="grid">${BUILD_ORDER.map(type => {
        const d = BUILDINGS[type], ex = game.data.buildings.find(b => b.type === type);
        const lvl = ex ? ex.level + 1 : 1, max = type === 'townhall' ? 10 : type === 'barracks' ? 5 : 8;
        const cost = game.costOf(type, lvl);
        const ok = lvl <= max && game.canPay(cost) && (ex || free > 0);
        return `<button class="opt" data-build="${type}" ${ok ? '' : 'disabled'}>
          <div class="head"><span class="em">${d.em}</span><span class="lvl">${ex ? `Lv.${ex.level} → ${lvl}` : 'NEW'}</span></div>
          <div class="name">${d.name}</div><div class="desc">${d.desc}</div><div class="cost">${costHTML(cost)}</div>
        </button>`;
      }).join('')}</div>`;
    this.wireClose();
    this.el.card.querySelectorAll('[data-build]').forEach(b => b.onclick = () => { game.build(b.dataset.build); this.renderBuild(); });
  }

  renderTrain() {
    const bl = game.barracksLevel;
    this.el.card.innerHTML = this.head('⚔️ Barracks & Army', `Barracks Lv.${bl} · Training speed +${(bl - 1) * 15}%${game.data.boostUntil > Date.now() ? ' · ⚡ 2× BOOST ACTIVE' : ''}`) +
      `<div class="node-stats"><div class="stat"><small>Total Soldiers</small><b>${fmt(game.armyCount)}</b></div><div class="stat"><small>Army Power</small><b>${fmt(game.armyPower)}</b></div></div>` +
      TROOP_ORDER.map(t => {
        const d = TROOPS[t], locked = bl < d.req;
        return `<div class="train-row"><div class="train-ico">${d.em}</div><div class="train-info">
          <div class="name">${d.name} <span style="font-size:10px;color:#ded49d">×${fmt(game.data.troops[t] || 0)}</span>${locked ? `<span style="font-size:10px;color:#e69772">Barracks Lv.${d.req}</span>` : ''}</div>
          <div class="stats">Atk ${d.atk} · HP ${d.hp} · Power ${Math.round(troopPower(t))} each · ${d.time}s</div>
          <div class="cost">${costHTML(d.cost)}</div></div>
          <div class="qty">${[1, 5, 10].map(n => `<button data-train="${t}" data-qty="${n}" ${locked || !game.canPay(d.cost) || game.data.queue.length + n > 12 ? 'disabled' : ''}>×${n}</button>`).join('')}</div>
        </div>`;
      }).join('') +
      `<div class="queue-wrap"><h4>Training Queue <span id="qcount" style="color:#d6d1b0">${game.data.queue.length}/12</span></h4><div id="qlist"></div></div>` +
      `<div class="btnrow"><button class="btn secondary wide" data-goto="atlas">🗺️ Open World Map</button><button class="btn" data-goto="shop">⚡ Speed Up</button></div>`;
    this.wireClose();
    this.el.card.querySelectorAll('[data-train]').forEach(b => b.onclick = () => { game.train(b.dataset.train, +b.dataset.qty); this.renderTrain(); });
    this.el.card.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { const g = b.dataset.goto; if (g === 'atlas') this.setView('atlas'); else this.open('shop'); });
    this.refreshModal();
  }

  renderNode() {
    const n = game.data.nodes.find(x => x.id === this.selectedNode); if (!n) { this.close(); return; }
    const cd = Math.ceil(n.cooldown), busy = game.data.marches.some(m => m.to === n.id);
    const loot = n.kind === 'resource' ? n.yield : n.loot;
    const status = n.kind === 'resource' ? (cd ? `Recovering ${cd}s` : 'Ready to gather')
      : n.captured ? (cd ? `Garrison rebuilding ${cd}s` : 'Captured · Tribute + raid available')
      : (cd ? `Regrouping ${cd}s` : `Hostile garrison: ${fmt(n.power)} power`);
    this.el.card.innerHTML = this.head(`${n.em} ${n.name}`, `${n.kind === 'resource' ? 'Resource Site' : 'Enemy Stronghold'} · Level ${n.level} · ${status}`) +
      `<div class="node-stats">
        <div class="stat"><small>${n.kind === 'resource' ? 'Gather Yield' : 'Defense Power'}</small><b>${n.kind === 'resource' ? Object.entries(loot).length + ' resources' : fmt(n.power)}</b></div>
        <div class="stat"><small>Your Army Power</small><b>${fmt(game.armyPower)} (${fmt(game.armyCount)} troops)</b></div>
      </div>
      <h4 style="margin:4px 0 8px;font-size:12px;color:#ecdba3">${n.kind === 'resource' ? 'Available Resources' : 'Victory Spoils'}</h4>
      <div class="stat" style="display:flex;gap:14px;flex-wrap:wrap">${costHTML(loot)}</div>` +
      (n.kind === 'resource'
        ? `<div class="btnrow"><button class="btn wide" id="gather" ${cd || busy ? 'disabled' : ''}>🧺 Send Gatherers (3s)</button></div>`
        : `<div class="btnrow"><button class="btn secondary wide" id="half" ${cd || busy || game.armyCount < 1 ? 'disabled' : ''}>⚔️ Send 50% Army</button><button class="btn wide" id="all" ${cd || busy || game.armyCount < 1 ? 'disabled' : ''}>⚔️ Send All Troops</button></div>`) +
      `<div class="btnrow"><button class="btn secondary wide" id="trainmore">🛡️ Train More Soldiers</button></div>`;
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
      count.textContent = `${game.data.queue.length}/12`;
      let eta = 0;
      list.innerHTML = game.data.queue.length ? game.data.queue.map((q, i) => {
        const p = i === 0 ? Math.max(0, 1 - q.remaining / q.total) : 0;
        eta += i === 0 ? q.remaining : q.total;
        return `<div class="qitem"><span>${TROOPS[q.type].em} ${TROOPS[q.type].name}</span><div class="bar"><i style="width:${p * 100}%"></i></div><span class="eta">${i === 0 ? Math.ceil(q.remaining) : Math.ceil(eta)}s</span></div>`;
      }).join('') : '<div class="empty">Queue is empty — recruit soldiers above</div>';
    } else if (this.modalKind === 'node' && this.selectedNode) {
      const n = game.data.nodes.find(x => x.id === this.selectedNode);
      if (n) {
        const cd = Math.ceil(n.cooldown), busy = game.data.marches.some(m => m.to === n.id);
        for (const id of ['gather', 'half', 'all']) { const b = document.querySelector('#' + id); if (b) b.disabled = !!cd || busy || game.armyCount < 1; }
      }
    }
  }
  openReport(r) {
    this.open('report', r);
  }
  renderReport(r) {
    this.el.card.innerHTML = `<button class="close" id="xbtn">X</button><div class="report">
      <div class="big">${r.kind === 'gather' ? '📦 Gathered!' : r.win ? '🏆 Victory!' : '💥 Defeat'}</div>
      <div style="font-size:15px;color:#f2e4b0">${r.em} ${r.name || r.title}</div>
      ${r.lines.map(l => `<p class="sub" style="margin:6px 0">${l}</p>`).join('')}
      ${Object.keys(r.loot || {}).length ? `<div class="loot">${costHTML(r.loot)}</div>` : '<div class="empty" style="margin:12px">No spoils taken</div>'}
      <button class="btn wide" id="ok">Continue</button></div>`;
    this.wireClose(); document.querySelector('#ok').onclick = () => this.close();
  }
  renderShop() {
    this.el.card.innerHTML = this.head('🛒 Royal Market', 'Spend gold to accelerate your kingdom') +
      `<div class="boost"><div><b>⚡ 2× Training Speed</b><small>Doubles recruitment speed for 60 seconds</small></div><button class="btn" id="boost">🪙 3,000</button></div>
       <div class="boost"><div><b>🗡️ Instant Levy</b><small>Add 10 Militia straight to your army</small></div><button class="btn" id="levy">🪙 8,000</button></div>
       <div class="boost"><div><b>📦 Royal Supply Chest</b><small>Receive 5,000 Food, 4,000 Wood, 2,000 Stone</small></div><button class="btn" id="chest">🪙 10,000</button></div>
       <div class="btnrow"><button class="btn secondary" id="reset">Reset Kingdom</button></div>`;
    this.wireClose();
    document.querySelector('#boost').onclick = () => game.useBoost();
    document.querySelector('#levy').onclick = () => {
      if (!game.canPay({ gold: 8000 })) return this.toast('Not enough Gold', true);
      game.pay({ gold: 8000 }); game.data.troops.militia += 10; game.data.stats.trained += 10;
      game.log('Recruited 10 Militia instantly'); game.toast('+10 Militia joined your army'); game.save(); game.changed(); this.scene.rebuildSoldiers();
    };
    document.querySelector('#chest').onclick = () => {
      if (!game.canPay({ gold: 10000 })) return this.toast('Not enough Gold', true);
      game.pay({ gold: 10000 }); game.gain({ food: 5000, wood: 4000, stone: 2000 });
      game.toast('Royal Chest opened!'); game.save(); game.changed();
    };
    document.querySelector('#reset').onclick = () => { game.reset(); this.close(); this.scene.buildNodes(); };
  }
  renderAlliance() {
    this.el.card.innerHTML = this.head('🛡️ Silverpine Pact', 'Alliance of border lords · 4/20 members') +
      `<div class="boost"><div><b>♛ Lord Aldric (You)</b><small>Power ${fmt(game.armyPower + game.defensePower)} · Leader</small></div><span style="color:#f0d685">ONLINE</span></div>
       <div class="boost"><div><b>⚔️ Lady Rowan</b><small>Power 12,480 · Silverpine Keep</small></div><span style="color:#9fd08a">ONLINE</span></div>
       <div class="boost"><div><b>🏹 Shadow</b><small>Power 9,210 · Border Camp</small></div><span style="color:#9fd08a">ONLINE</span></div>
       <div class="boost"><div><b>🛡️ Sir Cedric</b><small>Power 7,640 · Eastwatch</small></div><span style="color:#b9b49a">OFFLINE</span></div>
       <div class="btnrow"><button class="btn secondary wide" id="allichat">💬 Alliance Chat</button></div>`;
    this.wireClose();
    document.querySelector('#allichat').onclick = () => this.toast('Shadow: Let’s rally the border camp!');
  }
}
