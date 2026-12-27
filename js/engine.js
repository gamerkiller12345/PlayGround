(function (root) {
  const D = root.GameData;
  const { TERRAIN, MAP_ROWS, LAKE_TILES, RUINS, UNITS, BUILDINGS, TECHS, CIVS, MAX_TURNS, MIN_CITY_DISTANCE } = D;
  const SIZE = 10;

  const key = (x, y) => x + ',' + y;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const chebyshev = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const DIRS4 = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  const DIRS8 = [...DIRS4, { x: 1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: -1, y: -1 }];

  function getTile(state, x, y) {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return null;
    return state.tiles[y * SIZE + x];
  }
  function isWater(t) { return !!TERRAIN[t.terrain].water; }
  function isLand(t) { return !isWater(t) && t.terrain !== 'mountain'; }
  function tileYield(t) {
    const base = TERRAIN[t.terrain].yields;
    if (isWater(t) || t.terrain === 'mountain') return { food: 0, prod: 0, gold: 0 };
    return { food: base.food + (t.fresh ? 1 : 0), prod: base.prod, gold: base.gold };
  }
  function unitById(state, id) { return state.units.find(u => u.id === id) || null; }
  function cityById(state, id) { return state.cities.find(c => c.id === id) || null; }
  function unitAt(state, x, y) { return state.units.find(u => u.x === x && u.y === y) || null; }
  function cityAt(state, x, y) { return state.cities.find(c => c.x === x && c.y === y) || null; }
  function cityMaxHp(city) { return 12 + (city.buildings.includes('walls') ? 3 : 0); }
  function hasTech(civ, id) { return civ.researched.includes(id); }
  function addLog(state, kind, text, icon) {
    state.log.push({ turn: state.turn, kind: kind || 'info', text, icon: icon || 'scroll' });
    if (state.log.length > 70) state.log.shift();
  }

  // ---------- Setup ----------
  function createGame() {
    const state = {
      version: 1, turn: 1, phase: 'player', over: null,
      selected: null, focusedTile: null, nextId: 1,
      civs: {}, tiles: [], units: [], cities: [], log: []
    };
    for (const id of ['player', 'rival']) {
      const meta = CIVS[id];
      state.civs[id] = {
        id, gold: 10, scienceBank: 0, activeTech: meta.firstTech,
        techProgress: { [meta.firstTech]: 0 }, researched: [],
        capitalId: null, ruinsFound: 0, buildingsBuilt: 0, atWar: false
      };
    }
    const lakeKeys = new Set(LAKE_TILES.map(([x, y]) => key(x, y)));
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const ch = MAP_ROWS[y][x];
        const terrain = { O: 'ocean', C: 'coast', L: 'lake', G: 'grass', P: 'plains', F: 'forest', H: 'hills', M: 'mountain' }[ch];
        const t = { x, y, terrain, fresh: false, ruin: null, ruinClaimedBy: null, owner: null, ownerCity: null, cityId: null, lake: lakeKeys.has(key(x, y)) };
        if (!TERRAIN[terrain].water && terrain !== 'mountain') {
          t.fresh = DIRS4.some(d => lakeKeys.has(key(x + d.x, y + d.y)));
        }
        state.tiles.push(t);
      }
    }
    for (const r of RUINS) {
      const t = getTile(state, r.x, r.y);
      if (t) t.ruin = { reward: r.reward, amount: r.amount, label: r.label };
    }
    let cid = 0;
    for (const id of ['player', 'rival']) {
      const meta = CIVS[id];
      const city = makeCity(state, id, cid === 0 ? 'c1' : 'c2', meta.cityNames[0], meta.startCity.x, meta.startCity.y, 2);
      state.cities.push(city);
      state.civs[id].capitalId = city.id;
      const ct = getTile(state, meta.startCity.x, meta.startCity.y);
      if (ct) ct.cityId = city.id;
      cid++;
    }
    for (const id of ['player', 'rival']) {
      const meta = CIVS[id];
      for (const s of meta.startUnits) {
        state.units.push({ id: 'u' + state.nextId++, civ: id, type: s.type, x: s.x, y: s.y, hp: 12, mp: UNITS[s.type].move, fort: false });
      }
    }
    recomputeTerritory(state);
    addLog(state, 'good', 'The banner of Aurelia rises over the western shore.', 'crown');
    addLog(state, 'info', 'Kaldor watches from the east. Out-score them by Turn 20 — or take their capital.', 'shield');
    addLog(state, 'info', 'Three ancient ruins wait on the map. Step onto one to claim its cache.', 'landmark');
    return state;
  }

  function makeCity(state, civId, id, name, x, y, pop) {
    return { id, civ: civId, name, x, y, pop: pop || 1, food: 0, hp: 12, lastHurtTurn: -99, buildings: [], producing: null, progress: {}, foundedTurn: state.turn };
  }

  function recomputeTerritory(state) {
    const best = new Map();
    for (const city of state.cities) {
      for (const t of state.tiles) {
        const d = Math.max(Math.abs(t.x - city.x), Math.abs(t.y - city.y));
        if (d > 2 || TERRAIN[t.terrain].water) continue;
        const k = key(t.x, t.y);
        const cur = best.get(k);
        if (!cur || d < cur.d) best.set(k, { city, d });
      }
    }
    for (const t of state.tiles) {
      const b = best.get(key(t.x, t.y));
      t.owner = b ? b.city.civ : null;
      t.ownerCity = b ? b.city.id : null;
    }
    for (const c of state.cities) {
      const t = getTile(state, c.x, c.y);
      if (t) { t.owner = c.civ; t.ownerCity = c.id; }
    }
  }

  // ---------- Visibility ----------
  function sightRadius(unit) { return unit.type === 'scout' ? 3 : 2; }
  function isVisibleToPlayer(state, x, y) {
    for (const u of state.units) if (u.civ === 'player' && chebyshev(u, { x, y }) <= sightRadius(u)) return true;
    for (const c of state.cities) if (c.civ === 'player' && chebyshev(c, { x, y }) <= 3) return true;
    return false;
  }
  function visibleEnemyAt(state, x, y) {
    const u = unitAt(state, x, y);
    if (!u || u.civ === 'player') return null;
    return isVisibleToPlayer(state, x, y) ? u : null;
  }

  // ---------- Movement ----------
  function moveCost(unit, tile) {
    const d = UNITS[unit.type];
    if (d.ignoreRough) return 1;
    return Math.max(1, TERRAIN[tile.terrain].move || 1);
  }
  function isBlockedTile(state, unit, t) {
    if (!isLand(t)) return true;
    const u = unitAt(state, t.x, t.y);
    if (u && u.id !== unit.id) return true;
    const c = cityAt(state, t.x, t.y);
    if (c && c.civ !== unit.civ) return true;
    return false;
  }
  function reachableTiles(state, unit, maxMp) {
    const limit = maxMp == null ? unit.mp : maxMp;
    const start = key(unit.x, unit.y);
    const dist = new Map([[start, 0]]);
    const prev = new Map();
    const open = [{ x: unit.x, y: unit.y, cost: 0 }];
    while (open.length) {
      open.sort((a, b) => a.cost - b.cost);
      const cur = open.shift();
      if (cur.cost > (dist.get(key(cur.x, cur.y)) ?? 99)) continue;
      for (const d of DIRS4) {
        const t = getTile(state, cur.x + d.x, cur.y + d.y);
        if (!t || isBlockedTile(state, unit, t)) continue;
        const nc = cur.cost + moveCost(unit, t);
        if (nc > limit) continue;
        const k = key(t.x, t.y);
        if (nc < (dist.get(k) ?? 99)) {
          dist.set(k, nc);
          prev.set(k, key(cur.x, cur.y));
          open.push({ x: t.x, y: t.y, cost: nc });
        }
      }
    }
    const result = new Map();
    for (const [k, cost] of dist) {
      const [x, y] = k.split(',').map(Number);
      let path = [k];
      let p = prev.get(k);
      while (p) { path.unshift(p); p = prev.get(p); }
      result.set(k, { x, y, cost, path });
    }
    return result;
  }

  function claimRuin(state, civId, tile) {
    if (!tile.ruin) return null;
    const ruin = tile.ruin;
    const civ = state.civs[civId];
    tile.ruin = null;
    tile.ruinClaimedBy = civId;
    civ.ruinsFound++;
    let completed = [];
    if (ruin.reward === 'gold') {
      civ.gold += ruin.amount;
      addLog(state, civId === 'player' ? 'good' : 'rival', `${civId === 'player' ? 'Your scouts' : 'Kaldor’s scouts'} found ${ruin.label}: +${ruin.amount} gold.`, 'coin');
    } else {
      civ.scienceBank += ruin.amount;
      addLog(state, civId === 'player' ? 'good' : 'rival', `${civId === 'player' ? 'Your scouts' : 'Kaldor’s scouts'} found ${ruin.label}: +${ruin.amount} science.`, 'flask');
      completed = investBank(state, civId);
    }
    return { ruin, completed };
  }

  function moveUnitTo(state, unit, x, y, reach) {
    const map = reach || reachableTiles(state, unit);
    const info = map.get(key(x, y));
    if (!info) return { ok: false, reason: 'Out of reach.' };
    if (x === unit.x && y === unit.y) return { ok: true, moved: false, ruin: null };
    unit.x = x; unit.y = y;
    unit.mp = Math.max(0, unit.mp - info.cost);
    unit.fort = false;
    const tile = getTile(state, x, y);
    const ruin = claimRuin(state, unit.civ, tile);
    return { ok: true, moved: true, ruin, cost: info.cost };
  }

  // ---------- Founding ----------
  function foundCityReason(state, civId, x, y, ignoreUnitId) {
    const t = getTile(state, x, y);
    if (!t) return 'Beyond the map.';
    if (isWater(t)) return 'Cannot found a city in water.';
    if (t.terrain === 'mountain') return 'Cannot found a city on a mountain.';
    if (t.cityId) return 'A city already stands here.';
    if (t.ruin) return 'An unclaimed ruin blocks this tile.';
    for (const c of state.cities) {
      if (chebyshev(c, t) < MIN_CITY_DISTANCE) return 'Too close to ' + c.name + '.';
    }
    const u = unitAt(state, x, y);
    if (u && u.id !== ignoreUnitId) return 'Another unit occupies this tile.';
    return null;
  }
  function validFoundTiles(state, unit) {
    const out = [];
    for (const t of state.tiles) {
      if (!isLand(t)) continue;
      if (foundCityReason(state, unit.civ, t.x, t.y, unit.id) === null) out.push(t);
    }
    return out;
  }
  function foundCity(state, unit) {
    if (!unit || unit.type !== 'settler') return { ok: false, reason: 'Only a Settler can found a city.' };
    const reason = foundCityReason(state, unit.civ, unit.x, unit.y, unit.id);
    if (reason) return { ok: false, reason };
    const civ = state.civs[unit.civ];
    const meta = CIVS[unit.civ];
    const used = new Set(state.cities.map(c => c.name));
    const name = meta.cityNames.find(n => !used.has(n)) || ('New ' + meta.name);
    state.units = state.units.filter(u => u.id !== unit.id);
    const city = makeCity(state, unit.civ, 'c' + state.nextId++, name, unit.x, unit.y, 1);
    state.cities.push(city);
    const t = getTile(state, unit.x, unit.y);
    t.cityId = city.id;
    recomputeTerritory(state);
    addLog(state, unit.civ === 'player' ? 'good' : 'rival', `${meta.name} founded ${name}${unit.civ === 'rival' ? ' in the east' : ''}.`, 'flag');
    if (state.selected && state.selected.type === 'unit' && state.selected.id === unit.id) state.selected = null;
    return { ok: true, city };
  }

  // ---------- Economy ----------
  function workedTiles(state, city) {
    return state.tiles
      .filter(t => t.ownerCity === city.id && t.cityId !== city.id && !isWater(t) && t.terrain !== 'mountain')
      .map(t => { const y = tileYield(t); return { t, y, score: y.food * 1.2 + y.prod * 1.0 + y.gold * 0.65, k: key(t.x, t.y) }; })
      .sort((a, b) => b.score - a.score || (a.k < b.k ? -1 : 1))
      .slice(0, 2 + city.pop)
      .map(w => w.t);
  }
  function cityYields(state, city) {
    const civ = state.civs[city.civ];
    const y = { food: 2, prod: 2, gold: 2, science: 1 };
    for (const t of workedTiles(state, city)) {
      const ty = tileYield(t);
      y.food += ty.food; y.prod += ty.prod; y.gold += ty.gold;
    }
    if (hasTech(civ, 'agriculture')) y.food += 1;
    if (hasTech(civ, 'bronze')) y.prod += 1;
    if (hasTech(civ, 'iron')) y.prod += 1;
    if (hasTech(civ, 'engineering')) y.prod += 1;
    if (hasTech(civ, 'trade')) y.gold += 1;
    if (hasTech(civ, 'writing')) y.science += 1;
    if (hasTech(civ, 'philosophy')) y.science += 1;
    if (city.buildings.includes('granary')) y.food += 2;
    if (city.buildings.includes('market')) y.gold += 3;
    if (city.buildings.includes('library')) y.science += 3;
    if (city.buildings.includes('observatory')) y.science += 5;
    if (city.buildings.includes('colossus')) y.gold += 5;
    if (city.buildings.includes('monument')) y.gold += 0;
    y.science += Math.floor(city.pop / 2);
    y.foodConsumed = city.pop * 2;
    y.foodSurplus = y.food - y.foodConsumed;
    return y;
  }
  function growthNeed(pop) { return 6 + pop * 3; }
  function costOfKey(k) {
    const [kind, id] = k.split(':');
    return kind === 'unit' ? UNITS[id].cost : BUILDINGS[id].cost;
  }
  function itemDef(k) {
    const [kind, id] = k.split(':');
    return kind === 'unit' ? UNITS[id] : BUILDINGS[id];
  }
  function itemName(k) { const [kind, id] = k.split(':'); return kind === 'unit' ? UNITS[id].name : BUILDINGS[id].name; }
  function itemIcon(k) { const [kind, id] = k.split(':'); return kind === 'unit' ? UNITS[id].icon : BUILDINGS[id].icon; }
  function techAvailable(civ, id) { return !hasTech(civ, id) && TECHS[id].prereq.every(p => hasTech(civ, p)); }

  function investBank(state, civId) {
    const civ = state.civs[civId];
    const completed = [];
    while (civ.activeTech) {
      const id = civ.activeTech;
      const tech = TECHS[id];
      const prog = civ.techProgress[id] || 0;
      const rem = tech.cost - prog;
      if (civ.scienceBank >= rem) {
        civ.scienceBank -= rem;
        civ.techProgress[id] = tech.cost;
        civ.researched.push(id);
        civ.activeTech = null;
        completed.push(id);
        addLog(state, civId === 'player' ? 'tech' : 'rival', `${CIVS[civId].name} masters ${tech.name}.`, tech.icon);
      } else {
        civ.techProgress[id] = prog + civ.scienceBank;
        civ.scienceBank = 0;
        break;
      }
    }
    return completed;
  }
  function selectResearch(state, civId, techId) {
    const civ = state.civs[civId];
    if (!TECHS[techId]) return { ok: false, reason: 'Unknown pursuit.' };
    if (hasTech(civ, techId)) return { ok: false, reason: 'Already researched.' };
    if (!techAvailable(civ, techId)) return { ok: false, reason: 'Requires ' + TECHS[techId].prereq.map(p => TECHS[p].name).join(' and ') + '.' };
    if (civ.activeTech === techId) return { ok: false, reason: 'Already studying.' };
    civ.activeTech = techId;
    if (civ.techProgress[techId] == null) civ.techProgress[techId] = 0;
    const completed = investBank(state, civId);
    return { ok: true, completed };
  }

  function spawnTile(state, city) {
    const own = (x, y) => { const t = getTile(state, x, y); return t && isLand(t) && !unitAt(state, x, y); };
    const order = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]];
    for (const [dx, dy] of order) if (own(city.x + dx, city.y + dy)) return { x: city.x + dx, y: city.y + dy };
    return null;
  }
  function completeProduction(state, city, k, fresh) {
    const [kind, id] = k.split(':');
    const def = kind === 'unit' ? UNITS[id] : BUILDINGS[id];
    const civ = state.civs[city.civ];
    if (kind === 'unit') {
      const spot = spawnTile(state, city);
      if (!spot) return { ok: false, reason: 'No room to muster a new unit near ' + city.name + '.' };
      const u = { id: 'u' + state.nextId++, civ: city.civ, type: id, x: spot.x, y: spot.y, hp: 12, mp: fresh ? def.move : 0, fort: false };
      state.units.push(u);
      delete city.progress[k];
      city.producing = null;
      addLog(state, city.civ === 'player' ? 'good' : 'rival', `${CIVS[city.civ].name} musters a ${def.name} in ${city.name}.`, def.icon);
      return { ok: true, kind, id, name: def.name, unit: u, city };
    }
    if (city.buildings.includes(id)) return { ok: false, reason: 'Already built.' };
    if (BUILDINGS[id].wonder && state.cities.some(c => c.id !== city.id && c.buildings.includes(id))) {
      const comp = def.cost;
      civ.gold += comp;
      delete city.progress[k];
      city.producing = null;
      addLog(state, city.civ === 'player' ? 'info' : 'rival', `${def.name} rises elsewhere first — ${city.name} salvages ${comp} gold from its work.`, 'coin');
      return { ok: true, kind: 'building', id, name: def.name, failedWonder: true, reason: def.name + ' was already raised elsewhere — the work is salvaged.', city };
    }
    city.buildings.push(id);
    if (id === 'walls') city.hp = Math.min(cityMaxHp(city), city.hp + 3);
    civ.buildingsBuilt++;
    delete city.progress[k];
    city.producing = null;
    addLog(state, city.civ === 'player' ? 'good' : 'rival', `${city.name} completes ${def.name}.`, def.icon);
    return { ok: true, kind, id, name: def.name, city };
  }

  function rushCost(state, city) {
    if (!city || !city.producing) return null;
    const k = city.producing;
    const rem = Math.max(0, costOfKey(k) - (city.progress[k] || 0));
    return Math.max(1, rem) * 2;
  }
  function buyProduction(state, cityId) {
    const city = cityById(state, cityId);
    if (!city || city.civ !== 'player') return { ok: false, reason: 'Not your city.' };
    if (!city.producing) return { ok: false, reason: 'Nothing is under construction.' };
    const civ = state.civs.player;
    const k = city.producing;
    const cost = rushCost(state, city);
    if (civ.gold < cost) return { ok: false, reason: 'Not enough gold.' };
    const check = completeProduction(state, city, k, true);
    if (!check.ok) return check;
    if (!check.failedWonder) civ.gold -= cost;
    return check;
  }

  function processEconomy(state, civId) {
    const civ = state.civs[civId];
    const summary = { gold: 0, science: 0, completed: [], grown: [], finished: [] };
    for (const city of state.cities.filter(c => c.civ === civId)) {
      const y = cityYields(state, city);
      summary.gold += y.gold; summary.science += y.science;
      city.food += y.foodSurplus;
      if (city.food < 0) city.food = 0;
      while (city.food >= growthNeed(city.pop) && city.pop < 8) {
        city.food -= growthNeed(city.pop);
        city.pop++;
        summary.grown.push(city.name);
        addLog(state, civId === 'player' ? 'good' : 'rival', `${city.name} grows to ${city.pop} citizens.`, 'city');
      }
      if (city.producing) {
        const k = city.producing;
        city.progress[k] = (city.progress[k] || 0) + y.prod;
        if (city.progress[k] >= costOfKey(k)) {
          const res = completeProduction(state, city, k, civId === 'rival');
          if (res.ok) summary.finished.push(res);
          else city.progress[k] = costOfKey(k) - 1;
        }
      }
    }
    civ.gold += summary.gold;
    civ.scienceBank += summary.science;
    summary.completed = investBank(state, civId);
    return summary;
  }

  // ---------- Combat ----------
  function unitDefense(state, unit) {
    const d = UNITS[unit.type];
    let def = Math.max(1, d.str);
    const t = getTile(state, unit.x, unit.y);
    if (t) def += TERRAIN[t.terrain].def || 0;
    if (unit.fort && !d.nonCombat) def += 2;
    const c = cityAt(state, unit.x, unit.y);
    if (c && c.civ === unit.civ) def += 2;
    return def;
  }
  function cityDefense(state, city) {
    let def = 3 + (city.buildings.includes('walls') ? 3 : 0);
    const u = unitAt(state, city.x, city.y);
    if (u && u.civ === city.civ && u.type !== 'settler') def += 2;
    return def;
  }
  function targetOf(state, kind, id) { return kind === 'city' ? cityById(state, id) : unitById(state, id); }

  function previewAttack(state, attacker, kind, target) {
    const aDef = UNITS[attacker.type];
    if (!aDef.str) return null;
    const isCity = kind === 'city';
    const tPos = { x: target.x, y: target.y };
    const atk = aDef.str;
    const def = isCity ? cityDefense(state, target) : unitDefense(state, target);
    const targetHp = isCity ? target.hp : target.hp;
    const ranged = !!aDef.ranged;
    let dmg, ret;
    if (ranged) { dmg = Math.max(1, Math.round(5 * atk / (atk + def))); ret = 0; }
    else {
      dmg = Math.max(1, Math.round(8 * atk / (atk + def)));
      const dies = dmg >= targetHp;
      const captured = isCity && dies;
      ret = (dies || captured) ? 0 : Math.max(1, Math.round(6 * def / (atk + def)));
      if (ranged) ret = 0;
    }
    const targetDies = dmg >= targetHp;
    const capturesCity = isCity && !ranged && targetDies;
    const attackerDies = !capturesCity && ret >= attacker.hp;
    return {
      kind, targetId: target.id, targetName: isCity ? target.name : UNITS[target.type].name, targetCiv: target.civ,
      atk, def, dmg, ret, ranged, targetHp, targetHpAfter: Math.max(0, targetHp - dmg),
      attackerHp: attacker.hp, attackerHpAfter: Math.max(capturesCity ? 1 : 0, attacker.hp - ret),
      targetDies, capturesCity, attackerDies, dist: manhattan(attacker, tPos)
    };
  }

  function attackTargets(state, unit) {
    const d = UNITS[unit.type];
    if (!d.str || unit.mp < 1) return [];
    const range = d.ranged || 1;
    const targets = [];
    const seenTiles = new Set();
    for (const c of state.cities) {
      if (c.civ === unit.civ) continue;
      if (manhattan(unit, c) > range) continue;
      const u = unitAt(state, c.x, c.y);
      if (u && u.civ !== unit.civ) {
        if (unit.civ === 'player' && !isVisibleToPlayer(state, u.x, u.y)) continue;
        const p = previewAttack(state, unit, 'unit', u);
        if (p) targets.push({ kind: 'unit', id: u.id, x: u.x, y: u.y, preview: p, inCity: true });
        seenTiles.add(key(c.x, c.y));
      } else {
        const p = previewAttack(state, unit, 'city', c);
        if (p) targets.push({ kind: 'city', id: c.id, x: c.x, y: c.y, preview: p });
        seenTiles.add(key(c.x, c.y));
      }
    }
    for (const u of state.units) {
      if (u.civ === unit.civ) continue;
      if (seenTiles.has(key(u.x, u.y))) continue;
      if (manhattan(unit, u) > range) continue;
      if (unit.civ === 'player' && !isVisibleToPlayer(state, u.x, u.y)) continue;
      const p = previewAttack(state, unit, 'unit', u);
      if (p) targets.push({ kind: 'unit', id: u.id, x: u.x, y: u.y, preview: p });
    }
    return targets;
  }

  function setWar(state) {
    if (state.civs.player.atWar) return false;
    state.civs.player.atWar = true; state.civs.rival.atWar = true;
    addLog(state, 'war', 'War erupts between Aurelia and Kaldor!', 'warning');
    return true;
  }

  function resolveAttack(state, attacker, kind, targetId) {
    if (!attacker || !UNITS[attacker.type].str) return { ok: false, reason: 'This unit cannot attack.' };
    if (attacker.mp < 1) return { ok: false, reason: 'No movement left.' };
    const target = targetOf(state, kind, targetId);
    if (!target) return { ok: false, reason: 'Target is gone.' };
    if (target.civ === attacker.civ) return { ok: false, reason: 'Cannot attack your own.' };
    const range = UNITS[attacker.type].ranged || 1;
    if (manhattan(attacker, target) > range) return { ok: false, reason: 'Target is out of range.' };
    const pre = previewAttack(state, attacker, kind, target);
    if (!pre) return { ok: false, reason: 'Cannot attack.' };
    const aMeta = CIVS[attacker.civ], tMeta = CIVS[target.civ];
    setWar(state);
    attacker.mp = 0; attacker.fort = false;
    const oldCivId = target.civ;
    let captured = false, targetDied = false, attackerDied = false, city = null, over = null;

    // helper labels
    const attackerLabel = `${aMeta.name}’s ${UNITS[attacker.type].name}`;
    if (kind === 'unit') {
      target.hp -= pre.dmg;
      target.fort = false;
      const tName = `${tMeta.name}’s ${UNITS[target.type].name}`;
      if (target.hp <= 0) {
        state.units = state.units.filter(u => u.id !== target.id);
        targetDied = true;
        addLog(state, attacker.civ === 'player' ? 'war' : 'rival', `${attackerLabel} destroys ${tName}.`, 'swords');
      } else {
        addLog(state, attacker.civ === 'player' ? 'war' : 'rival', `${attackerLabel} strikes ${tName} for ${pre.dmg} (${target.hp} HP left).`, 'swords');
      }
      if (pre.ret > 0) {
        attacker.hp -= pre.ret;
        if (attacker.hp <= 0) {
          state.units = state.units.filter(u => u.id !== attacker.id);
          attackerDied = true;
          addLog(state, 'war', `${attackerLabel} falls in the exchange.`, 'skull');
        }
      }
    } else {
      city = target;
      city.hp = Math.max(0, city.hp - pre.dmg);
      city.lastHurtTurn = state.turn;
      addLog(state, attacker.civ === 'player' ? 'war' : 'rival', `${attackerLabel} hammers ${city.name} for ${pre.dmg} (${city.hp} HP left).`, 'target');
      if (pre.capturesCity) {
        captured = true;
        city.civ = attacker.civ;
        city.hp = Math.min(cityMaxHp(city), 6);
        city.food = 0;
        city.producing = null;
        city.progress = {};
        city.lastHurtTurn = -99;
        attacker.x = city.x; attacker.y = city.y; attacker.fort = false;
        recomputeTerritory(state);
        addLog(state, attacker.civ === 'player' ? 'good' : 'war', `${city.name} falls to ${aMeta.name}!`, 'crown');
        if (state.civs[oldCivId].capitalId === city.id) {
          over = { reason: 'domination', winner: attacker.civ, captured: city.name, lostBy: oldCivId };
        }
      } else if (pre.ret > 0) {
        attacker.hp -= pre.ret;
        if (attacker.hp <= 0) {
          state.units = state.units.filter(u => u.id !== attacker.id);
          attackerDied = true;
          addLog(state, 'war', `${attackerLabel} falls to ${city.name}’s defenders.`, 'skull');
        }
      }
    }
    if (over) { state.over = over; state.phase = 'over'; state.selected = null; state.focusedTile = null; }
    return { ok: true, preview: pre, captured, targetDied, attackerDied, city, over };
  }

  // ---------- Unit orders ----------
  function fortifyUnit(state, unit) {
    if (UNITS[unit.type].nonCombat) return { ok: false, reason: 'Settlers cannot fortify.' };
    if (unit.fort) { unit.fort = false; return { ok: true, fortified: false }; }
    if (unit.mp < 1) return { ok: false, reason: 'No movement left.' };
    unit.fort = true;
    unit.mp = 0;
    return { ok: true, fortified: true };
  }
  function skipUnit(state, unit) {
    unit.mp = 0; unit.fort = false;
    return { ok: true };
  }

  // ---------- Legacy score ----------
  function legacyBreakdown(state, civId) {
    const civ = state.civs[civId];
    const cities = state.cities.filter(c => c.civ === civId);
    const pop = cities.reduce((s, c) => s + c.pop, 0);
    const owned = state.tiles.filter(t => t.owner === civId).length;
    const techs = civ.researched.length;
    let bCount = 0, monumentBonus = 0, wonderBonus = 0;
    for (const c of cities) for (const b of c.buildings) {
      if (b === 'monument') monumentBonus += 2;
      else if (BUILDINGS[b] && BUILDINGS[b].wonder) wonderBonus += 12;
      else bCount++;
    }
    const army = state.units.filter(u => u.civ === civId).length;
    const rows = [
      { key: 'pop', label: 'Population', detail: pop + ' citizens × 4', value: pop * 4 },
      { key: 'cities', label: 'Cities', detail: cities.length + ' × 6', value: cities.length * 6 },
      { key: 'land', label: 'Territory', detail: owned + ' tiles', value: owned },
      { key: 'tech', label: 'Research', detail: techs + ' techs × 8', value: techs * 8 },
      { key: 'build', label: 'Buildings', detail: bCount + ' × 3', value: bCount * 3 },
      { key: 'wonders', label: 'Wonders & monuments', detail: wonderBonus + ' + ' + monumentBonus, value: wonderBonus + monumentBonus },
      { key: 'gold', label: 'Treasury', detail: civ.gold + ' gold ÷ 4', value: Math.floor(civ.gold / 4) },
      { key: 'army', label: 'Army', detail: army + ' units × 1', value: army }
    ];
    return { rows, total: rows.reduce((s, r) => s + r.value, 0) };
  }
  function legacyTotal(state, civId) { return legacyBreakdown(state, civId).total; }

  // ---------- AI ----------
  const AI_TECH_ORDER = ['bronze', 'agriculture', 'writing', 'iron', 'trade', 'philosophy', 'engineering'];
  function aiPickTech(state) {
    const civ = state.civs.rival;
    if (civ.activeTech) return;
    for (const id of AI_TECH_ORDER) {
      if (techAvailable(civ, id)) { selectResearch(state, 'rival', id); return; }
    }
  }

  function availableProduction(state, city) {
    const civ = state.civs[city.civ];
    const items = [];
    for (const [id, def] of Object.entries(UNITS)) {
      if (!def.tech || hasTech(civ, def.tech)) items.push({ key: 'unit:' + id, kind: 'unit', id, def, cost: def.cost });
    }
    for (const [id, def] of Object.entries(BUILDINGS)) {
      if (def.tech && !hasTech(civ, def.tech)) continue;
      if (def.wonder && wonderBuilt(state, city.civ, id)) continue;
      items.push({ key: 'building:' + id, kind: 'building', id, def, cost: def.cost });
    }
    return items;
  }
  function wonderBuilt(state, civId, id) {
    return state.cities.some(c => c.civ === civId && c.buildings.includes(id));
  }

  function aiChooseProduction(state, city) {
    if (city.producing) return;
    const civ = state.civs.rival;
    const myCities = state.cities.filter(c => c.civ === 'rival');
    const units = state.units.filter(u => u.civ === 'rival');
    const settlers = units.filter(u => u.type === 'settler').length;
    const combat = units.filter(u => u.type !== 'settler' && u.type !== 'scout');
    const atWar = civ.atWar;
    const spots = allFoundTiles(state, 'rival').length;
    const buildings = city.buildings;
    const has = id => buildings.includes(id);
    const count = type => units.filter(u => u.type === type).length;

    const setUnit = type => { city.producing = 'unit:' + type; city.progress[city.producing] = city.progress[city.producing] || 0; };
    const setBuilding = id => { city.producing = 'building:' + id; city.progress[city.producing] = city.progress[city.producing] || 0; };

    // Expansion: one settler early if there is room.
    if (settlers === 0 && myCities.length < 3 && state.turn <= 11 && spots > 0 && (myCities.length === 1 || combat.length >= 3 || state.turn <= 7)) { setUnit('settler'); return; }

    // Defense and war machine.
    const wantCombat = atWar ? 4 + myCities.length : 2 + (myCities.length > 1 ? 1 : 0);
    if (combat.length < wantCombat) {
      if (hasTech(civ, 'iron')) setUnit('swordsman');
      else if (hasTech(civ, 'bronze')) { (count('spearman') < 2 ? setUnit('spearman') : setUnit('archer')); }
      else if (myCities.length > 1 && count('archer') < 1) setUnit('archer');
      else setUnit('warrior');
      return;
    }

    // Wonders and infrastructure.
    const wonderFree = id => !state.cities.some(c => c.buildings.includes(id) || c.producing === 'building:' + id);
    if (hasTech(civ, 'philosophy') && !has('observatory') && wonderFree('observatory')) { setBuilding('observatory'); return; }
    if (hasTech(civ, 'engineering') && !has('colossus') && wonderFree('colossus') && count('spearman') >= 1) { setBuilding('colossus'); return; }
    if (hasTech(civ, 'agriculture') && !has('granary')) { setBuilding('granary'); return; }
    if (hasTech(civ, 'trade') && !has('market')) { setBuilding('market'); return; }
    if (hasTech(civ, 'writing') && !has('library')) { setBuilding('library'); return; }
    if (atWar && hasTech(civ, 'engineering') && !has('walls')) { setBuilding('walls'); return; }
    if (!has('monument') && state.turn <= 16) { setBuilding('monument'); return; }
    if (!has('walls') && hasTech(civ, 'engineering')) { setBuilding('walls'); return; }
    if (hasTech(civ, 'iron')) setUnit('swordsman');
    else if (hasTech(civ, 'bronze')) setUnit('spearman');
    else setUnit('archer');
  }

  function allFoundTiles(state, civId) {
    const out = [];
    for (const t of state.tiles) {
      if (!isLand(t)) continue;
      if (foundCityReason(state, civId, t.x, t.y, '__ignore__') !== null) continue;
      // tiles occupied by any unit are not candidate destinations (validity check handles occupancy separately)
      out.push(t);
    }
    return out;
  }
  function spotValue(state, civId, tile) {
    let score = 0;
    for (const t of state.tiles) {
      const d = Math.abs(t.x - tile.x) + Math.abs(t.y - tile.y);
      if (d > 2 || d === 0 || !isLand(t) || t.terrain === 'mountain') continue;
      const y = tileYield(t);
      score += y.food * 1.2 + y.prod * 1.0 + y.gold * 0.65;
    }
    if (tile.terrain === 'hills' || tile.terrain === 'forest') score += 1.2;
    const cap = CIVS[civId].startCity;
    score -= Math.max(0, Math.abs(tile.x - cap.x) + Math.abs(tile.y - cap.y) - 4) * 0.5;
    return score;
  }
  function settlerBestSpot(state, unit) {
    const valid = allFoundTiles(state, unit.civ).filter(t => {
      const u = unitAt(state, t.x, t.y);
      return !u || u.id === unit.id;
    });
    const reasonSelf = foundCityReason(state, unit.civ, unit.x, unit.y, unit.id);
    if (valid.length === 0) return { valid: [], bestReachable: null, best: null };
    const reach = reachableTiles(state, unit);
    let bestReachable = null, best = null;
    for (const t of valid) {
      const sv = spotValue(state, unit.civ, t);
      const info = reach.get(key(t.x, t.y));
      if (info) {
        const sc = sv + 10 - info.cost * 0.3;
        if (!bestReachable || sc > bestReachable.score) bestReachable = { tile: t, score: sc, info };
      }
      if (!best || sv > best.score) best = { tile: t, score: sv };
    }
    // If standing on a valid spot, prefer founding now.
    if (reasonSelf === null) {
      const here = { tile: getTile(state, unit.x, unit.y), score: 1e9, info: reach.get(key(unit.x, unit.y)) };
      bestReachable = here;
    }
    return { valid, bestReachable, best };
  }
  function fullDijkstra(state, unit) {
    return reachableTiles(state, unit, 99);
  }
  function pathStepToward(state, unit, goal) {
    // Full path ignoring mp, then move as far as current mp allows.
    const full = fullDijkstra(state, unit);
    const ginfo = full.get(key(goal.x, goal.y));
    if (!ginfo) return { ok: false };
    const reach = reachableTiles(state, unit);
    let target = null;
    for (const k of ginfo.path) {
      const info = reach.get(k);
      if (info) target = info;
    }
    if (!target || (target.x === unit.x && target.y === unit.y)) return { ok: false };
    return moveUnitTo(state, unit, target.x, target.y, reach);
  }

  function aiDeclareWarIfReady(state) {
    const civ = state.civs.rival;
    if (civ.atWar || state.turn < 6) return;
    const power = id => state.units.filter(u => u.civ === id).reduce((s, u) => s + (UNITS[u.type].str || 0) + (u.hp / 12) * 2, 0);
    const rp = power('rival'), pp = power('player');
    if (state.turn >= 10 || (state.turn >= 7 && rp >= pp * 1.05)) {
      civ.atWar = true; state.civs.player.atWar = true;
      addLog(state, 'war', 'Kaldor declares war on Aurelia!', 'warning');
    }
  }

  function aiBeginTurn(state) {
    const civ = state.civs.rival;
    for (const u of state.units.filter(u => u.civ === 'rival')) {
      u.mp = UNITS[u.type].move;
      if (u.hp < 12) {
        const t = getTile(state, u.x, u.y);
        const c = cityAt(state, u.x, u.y);
        let heal = 1 + ((t.owner === 'rival' || (c && c.civ === 'rival')) ? 1 : 0) + (u.fort ? 2 : 0);
        u.hp = Math.min(12, u.hp + heal);
      }
    }
    for (const c of state.cities.filter(c => c.civ === 'rival')) {
      const max = cityMaxHp(c);
      if (c.hp < max && state.turn - c.lastHurtTurn >= 2) c.hp = Math.min(max, c.hp + (c.buildings.includes('walls') ? 4 : 3));
    }
    aiPickTech(state);
    for (const c of state.cities.filter(c => c.civ === 'rival')) aiChooseProduction(state, c);
    aiDeclareWarIfReady(state);
  }

  function aiActCombat(state, unit) {
    const civ = state.civs.rival;
    if (!UNITS[unit.type].str) return;
    const d = UNITS[unit.type];
    const atWar = civ.atWar;
    if (!atWar) {
      // Peacetime garrison: sit in or beside an owned city and fortify.
      const ownCities = state.cities.filter(c => c.civ === 'rival');
      const nearCity = ownCities.find(c => chebyshev(c, unit) <= 1);
      if (nearCity) {
        if (unit.mp > 0 && !unit.fort) { unit.fort = true; unit.mp = 0; }
        return;
      }
      // Move to nearest own city tile / adjacent ring.
      let goal = null;
      const ring = [];
      for (const c of ownCities) {
        for (const dd of DIRS8) { const t = getTile(state, c.x + dd.x, c.y + dd.y); if (t && isLand(t) && !unitAt(state, t.x, t.y)) ring.push(t); }
        const ct = getTile(state, c.x, c.y);
        if (!unitAt(state, c.x, c.y)) ring.unshift(ct);
      }
      let best = null;
      for (const t of ring) { const dist = manhattan(unit, t); if (!best || dist < best.dist) best = { t, dist }; }
      if (!best) return;
      goal = best.t;
      if (unit.x === goal.x && unit.y === goal.y) { if (unit.mp > 0) { unit.fort = true; unit.mp = 0; } return; }
      const res = pathStepToward(state, unit, goal);
      if (res.ok && unit.mp > 0) { unit.fort = true; unit.mp = 0; }
      return;
    }

    // At war: evaluate all attacks within remaining movement.
    const reachForAttack = unit.mp >= 1 ? reachableTiles(state, unit, unit.mp - 1) : new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [key(unit.x, unit.y)] }]]);
    const range = d.ranged || 1;
    const enemyCities = state.cities.filter(c => c.civ !== 'rival');
    const enemyUnits = state.units.filter(u => u.civ !== 'rival');
    const options = [];
    const consider = (kind, target) => {
      const p = previewAttack(state, unit, kind, target);
      if (!p || p.attackerDies) return;
      for (const info of reachForAttack.values()) {
        const dist = Math.abs(info.x - target.x) + Math.abs(info.y - target.y);
        if (dist < 1 || dist > range) continue;
        const tPos = getTile(state, info.x, info.y);
        const posDef = (TERRAIN[tPos.terrain].def || 0) + ((cityAt(state, info.x, info.y) || {}).civ === 'rival' ? 2 : 0);
        let score = p.dmg * 2 - p.ret * 1.35;
        if (p.targetDies) score += 14;
        if (p.capturesCity) score += 120;
        if (kind === 'city') score += 2.5;
        if (kind === 'unit' && target.hp <= p.dmg) score += 6;
        score += posDef * 0.6 - info.cost * 0.1;
        // Avoid attacks that leave the unit dead next turn? (skip, keep simple)
        if (score > 0) options.push({ kind, target, pre: p, info, score });
      }
    };
    for (const c of enemyCities) {
      const u = unitAt(state, c.x, c.y);
      if (u && u.civ !== 'rival') consider('unit', u); else consider('city', c);
    }
    for (const u of enemyUnits) {
      const c = cityAt(state, u.x, u.y);
      if (c && c.civ !== 'rival') continue;
      consider('unit', u);
    }
    options.sort((a, b) => b.score - a.score);
    if (options.length) {
      const best = options[0];
      if (best.info.x !== unit.x || best.info.y !== unit.y) {
        const mv = moveUnitTo(state, unit, best.info.x, best.info.y, reachForAttack);
        if (!mv.ok) return;
        if (state.over || !unitById(state, unit.id)) return;
      }
      if (unit.mp >= 1) resolveAttack(state, unit, best.kind, best.target.id);
      return;
    }

    // No good attack: low-health defender holds the city.
    const hereCity = cityAt(state, unit.x, unit.y);
    if (hereCity && hereCity.civ === 'rival' && unit.hp <= 6) { if (unit.mp > 0) { unit.fort = true; unit.mp = 0; } return; }

    // Advance toward the nearest enemy city (or unit).
    let goalTarget = null, bestD = 999;
    for (const c of enemyCities) {
      let dd = manhattan(unit, c) * 10 - (c.hp < 6 ? 4 : 0);
      if (dd < bestD) { bestD = dd; goalTarget = c; }
    }
    for (const u of enemyUnits) {
      if (u.type === 'settler' || u.type === 'scout') continue;
      let dd = manhattan(unit, u) * 10 + 3;
      if (dd < bestD) { bestD = dd; goalTarget = u; }
    }
    if (!goalTarget) return;
    const full = fullDijkstra(state, unit);
    // Find a tile on/near the target: for ranged, any tile within range; for melee, adjacent.
    let candidatePath = null;
    const cityTarget = cityAt(state, goalTarget.x, goalTarget.y);
    const targetTileKey = key(goalTarget.x, goalTarget.y);
    // Build approach tiles: target tile itself (for adjacency) plus neighbors; for ranged include radius 2.
    let bestApproach = null;
    for (const t of state.tiles) {
      const dist = Math.abs(t.x - goalTarget.x) + Math.abs(t.y - goalTarget.y);
      const maxD = d.ranged || 1;
      // For melee, standing adjacent to target means target is in attack range (dist === 1). For ranged, dist <= range.
      const minD = d.ranged ? 1 : 1;
      if (dist < minD || dist > maxD) continue;
      if (!isLand(t) || unitAt(state, t.x, t.y)) continue;
      if (cityAt(state, t.x, t.y) && cityAt(state, t.x, t.y).civ !== 'rival') continue;
      const info = full.get(key(t.x, t.y));
      if (!info) continue;
      const defBonus = (TERRAIN[t.terrain].def || 0) * 0.8 + (cityAt(state, t.x, t.y) && cityAt(state, t.x, t.y).civ === 'rival' ? 1 : 0);
      const sc = info.cost - defBonus;
      if (!bestApproach || sc < bestApproach.score) bestApproach = { tile: t, score: sc, path: info.path };
    }
    if (!bestApproach) return;
    const reach = reachableTiles(state, unit, 99);
    let dest = null;
    for (const k of bestApproach.path) {
      const info = reachableTiles(state, unit).get(k);
      if (info && info.cost <= unit.mp) dest = info;
    }
    if (dest) moveUnitTo(state, unit, dest.x, dest.y);
  }

  function aiActScout(state, unit) {
    const civ = state.civs.rival;
    const ruins = state.tiles.filter(t => t.ruin);
    // Find nearest unclaimed ruin.
    let goal = null, bestD = 999;
    for (const r of ruins) {
      // Don't chase ruins that are deep in enemy land while at war.
      const d = manhattan(unit, r);
      if (d < bestD) { bestD = d; goal = r; }
    }
    if (!goal) {
      const patrol = [{ x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 6 }, { x: 4, y: 4 }, { x: 5, y: 7 }, { x: 6, y: 2 }, { x: 4, y: 2 }];
      goal = patrol[(state.turn + Number(unit.id.replace(/\D/g, ''))) % patrol.length];
    }
    if (unit.x === goal.x && unit.y === goal.y) return;
    const full = fullDijkstra(state, unit);
    const ginfo = full.get(key(goal.x, goal.y));
    if (!ginfo) return;
    const reach = reachableTiles(state, unit);
    let dest = null;
    for (const k of ginfo.path) {
      const info = reach.get(k);
      if (info) dest = info;
    }
    if (dest && (dest.x !== unit.x || dest.y !== unit.y)) moveUnitTo(state, unit, dest.x, dest.y, reach);
  }

  function aiActSettler(state, unit) {
    const { bestReachable } = settlerBestSpot(state, unit);
    if (bestReachable) {
      const t = bestReachable.tile;
      if (t.x !== unit.x || t.y !== unit.y) {
        const reach = reachableTiles(state, unit);
        const mv = moveUnitTo(state, unit, t.x, t.y, reach);
        if (!mv.ok) return;
      }
      if (state.over) return;
      if (unitById(state, unit.id)) foundCity(state, unit);
      return;
    }
    // No spot reachable this turn: walk toward the global best spot.
    const { best } = settlerBestSpot(state, unit);
    if (!best) return;
    if (unit.x === best.tile.x && unit.y === best.tile.y) return;
    pathStepToward(state, unit, best.tile);
  }

  function aiTakeActions(state) {
    const combat = state.units.filter(u => u.civ === 'rival' && u.type !== 'settler' && u.type !== 'scout').sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const u of combat) {
      if (state.over) return;
      if (unitById(state, u.id) && u.mp > 0) aiActCombat(state, u);
    }
    for (const u of state.units.filter(u => u.civ === 'rival' && u.type === 'scout').sort((a, b) => (a.id < b.id ? -1 : 1))) {
      if (state.over) return;
      if (unitById(state, u.id) && u.mp > 0) aiActScout(state, u);
    }
    for (const u of state.units.filter(u => u.civ === 'rival' && u.type === 'settler').sort((a, b) => (a.id < b.id ? -1 : 1))) {
      if (state.over) return;
      if (unitById(state, u.id)) aiActSettler(state, u);
    }
  }

  // ---------- Turn cycle ----------
  function beginPlayerTurn(state) {
    for (const u of state.units.filter(u => u.civ === 'player')) {
      u.mp = UNITS[u.type].move;
      if (u.hp < 12) {
        const t = getTile(state, u.x, u.y);
        const c = cityAt(state, u.x, u.y);
        let heal = 1 + ((t.owner === 'player' || (c && c.civ === 'player')) ? 1 : 0) + (u.fort ? 2 : 0);
        u.hp = Math.min(12, u.hp + heal);
      }
    }
    for (const c of state.cities.filter(c => c.civ === 'player')) {
      const max = cityMaxHp(c);
      if (c.hp < max && state.turn - c.lastHurtTurn >= 2) c.hp = Math.min(max, c.hp + (c.buildings.includes('walls') ? 4 : 3));
    }
  }

  function endLegacy(state) {
    const pb = legacyBreakdown(state, 'player');
    const rb = legacyBreakdown(state, 'rival');
    const winner = pb.total >= rb.total ? 'player' : 'rival'; // ties favor the player
    state.over = { reason: 'legacy', winner, player: pb, rival: rb, tie: pb.total === rb.total };
    state.phase = 'over';
    state.selected = null; state.focusedTile = null;
    addLog(state, 'info', winner === 'player' ? 'The chronicles close with Aurelia ascendant.' : 'The chronicles close under Kaldor’s shadow.', 'crown');
  }

  function endTurn(state) {
    if (state.over || (state.phase !== 'player' && state.phase !== 'ai')) return state.over;
    addLog(state, 'info', `Turn ${state.turn} closes.`, 'sun');
    // Player economy
    processEconomy(state, 'player');
    if (state.over) return state.over;
    // Rival turn
    aiBeginTurn(state);
    processEconomy(state, 'rival');
    if (!state.over) aiTakeActions(state);
    if (state.over) return state.over;
    if (state.turn >= MAX_TURNS) { endLegacy(state); return state.over; }
    state.turn++;
    state.phase = 'player';
    beginPlayerTurn(state);
    state.selected = state.selected && state.selected.type === 'unit' && unitById(state, state.selected.id) ? state.selected : null;
    return null;
  }

  function unitPower(civId, state) {
    return state.units.filter(u => u.civ === civId).reduce((s, u) => s + (UNITS[u.type].str || 0) + (u.hp / 12) * 2, 0);
  }

  root.Engine = {
    SIZE, key, getTile, isWater, isLand, tileYield, unitById, cityById, unitAt, cityAt, cityMaxHp, hasTech, addLog,
    createGame, recomputeTerritory, isVisibleToPlayer, visibleEnemyAt, sightRadius, reachableTiles, moveUnitTo, claimRuin,
    foundCityReason, validFoundTiles, foundCity, workedTiles, cityYields, growthNeed, costOfKey, itemDef, itemName, itemIcon,
    techAvailable, investBank, selectResearch, rushCost, buyProduction, completeProduction, processEconomy, unitDefense, cityDefense,
    previewAttack, attackTargets, resolveAttack, setWar, fortifyUnit, skipUnit, legacyBreakdown, legacyTotal, availableProduction,
    wonderBuilt, endTurn, unitPower, manhattan, chebyshev, allFoundTiles
  };
})(typeof window !== 'undefined' ? window : globalThis);
