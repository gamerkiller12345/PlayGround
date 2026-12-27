// Game state, economy, training, research, dragons, marching and combat simulation

export const RES = ['gold', 'food', 'wood', 'stone', 'iron', 'crystal'];
export const RES_NAME = { gold: 'Gold', food: 'Food', wood: 'Wood', stone: 'Stone', iron: 'Iron', crystal: 'Crystals' };
export const RES_ICO = { gold: '🪙', food: '🌾', wood: '🪵', stone: '🪨', iron: '⚙️', crystal: '💎' };
const KEY = 'crownfall-save-v4';

export const HEROES = {
  aldric: { name: 'Lord Aldric', title: 'Crown Commander', em: '♛', role: '+15% all attack', baseAtk: 30, baseDef: 24, buff: { atk: .15 } },
  rowan:  { name: 'Lady Rowan', title: 'Silverpine Warden', em: '🏹', role: '+30% archers · +20% food', baseAtk: 22, baseDef: 18, buff: { archer: .3, food: .2 } },
  shadow: { name: 'Shadow', title: 'Border Ranger', em: '🗡️', role: '+25% march speed · +20% loot', baseAtk: 24, baseDef: 16, buff: { speed: .25, loot: .2 } }
};
export const HERO_ORDER = ['aldric', 'rowan', 'shadow'];

export const PLAYERS = [
  { id: 'rowan', name: 'Lady Rowan', em: '🏹', level: 21, power: 12480, alliance: 'Silverpine Pact', status: 'ONLINE', x: 16.5, z: -3.5, color: 0x3ea864, dot: '#59df8d' },
  { id: 'shadow', name: 'Shadow', em: '🗡️', level: 19, power: 9210, alliance: 'Silverpine Pact', status: 'ONLINE', x: -16.5, z: 6, color: 0x5a6bb0, dot: '#59df8d' },
  { id: 'cedric', name: 'Sir Cedric', em: '🛡️', level: 17, power: 7640, alliance: 'Silverpine Pact', status: 'AWAY', x: 7, z: 13.5, color: 0x4d8bb0, dot: '#e5c66a' },
  { id: 'vroth', name: 'Lord Vroth', em: '⚔️', level: 23, power: 26800, alliance: 'Ashfang Legion', status: 'ONLINE', x: -16.5, z: -14.5, color: 0xb5443a, dot: '#ff7a5c' }
];
export const xpNeeded = lv => 120 + lv * 55;

const MONSTER_NAMES = [
  'Green Slime', 'Forest Rat', 'Goblin Scout', 'Bramble Imp', 'Moss Boar',
  'Goblin Raider', 'Hill Ogre', 'Cave Troll', 'Bog Brute', 'Stone Golem',
  'Bone Archer', 'Skeleton Knight', 'Grave Warden', 'Wraith Lord', 'Lich Acolyte',
  'Crystal Spider', 'Arcane Golem', 'Prism Wyvern', 'Rune Sentinel', 'Void Stalker',
  'Ember Drake', 'Frost Wyvern', 'Storm Drake', 'Dragon Captain', 'Elder Wyvern',
  'Obsidian Titan', 'Flame Colossus', 'Frost Giant King', 'Abyssal Dragon', 'World Ender'
];
export const MONSTERS = MONSTER_NAMES.map((name, i) => {
  const level = i + 1, tier = Math.floor(i / 5);
  return {
    level, name, tier, em: ['🟢', '👹', '💀', '💠', '🐉', '👑'][tier],
    power: Math.round(140 * Math.pow(1.26, i)),
    loot: {
      gold: Math.round(900 * Math.pow(1.29, i)),
      food: Math.round(700 * Math.pow(1.27, i)),
      wood: Math.round(600 * Math.pow(1.27, i)),
      crystal: Math.round(18 * Math.pow(1.26, i)),
      iron: Math.round(90 * Math.pow(1.26, i))
    },
    xp: 30 + level * 10,
    baitFood: 120 + level * 100
  };
});
export const fmt = n => Math.floor(n).toLocaleString();

export const TROOPS = {
  militia: { name: 'Militia', em: '🗡️', cost: { gold: 120, food: 60 }, time: 4, atk: 7, hp: 22, req: 1, reqBuilding: 'barracks', desc: 'Cheap frontline footmen' },
  archer:  { name: 'Longbowman', em: '🏹', cost: { gold: 280, food: 140, wood: 110 }, time: 7, atk: 17, hp: 16, req: 1, reqBuilding: 'barracks', desc: 'Ranged volley damage' },
  cavalry: { name: 'Royal Knight', em: '🐎', cost: { gold: 740, food: 420, wood: 120 }, time: 11, atk: 40, hp: 50, req: 2, reqBuilding: 'barracks', desc: 'Fast armored charge' },
  guard:   { name: 'Crown Guard', em: '🛡️', cost: { gold: 1400, food: 650, stone: 280 }, time: 15, atk: 70, hp: 100, req: 3, reqBuilding: 'barracks', desc: 'Elite royal protectors' }
};
export const DRAGONS = {
  wyrmling:  { name: 'Ember Wyrmling', em: '🔥', cost: { gold: 3200, food: 1600, iron: 350, crystal: 60 }, time: 16, atk: 110, hp: 160, req: 1, reqBuilding: 'roost', desc: 'Fierce fire-breathing drake' },
  frostdrake:{ name: 'Frost Drake',    em: '❄️', cost: { gold: 7200, food: 3000, iron: 850, crystal: 220 }, time: 26, atk: 240, hp: 340, req: 2, reqBuilding: 'roost', desc: 'Armored ice drake of the north' },
  elder:     { name: 'Crown Dragon',   em: '🐉', cost: { gold: 15000, food: 5500, iron: 1800, crystal: 600, stone: 1200 }, time: 40, atk: 540, hp: 800, req: 3, reqBuilding: 'roost', desc: 'Ancient sovereign of the skies' }
};
export const TROOP_ORDER = ['militia', 'archer', 'cavalry', 'guard'];
export const DRAGON_ORDER = ['wyrmling', 'frostdrake', 'elder'];
export const UNIT_ORDER = [...TROOP_ORDER, ...DRAGON_ORDER];
export const UNIT_DEFS = { ...TROOPS, ...DRAGONS };

export const BUILDINGS = {
  townhall:  { name: 'Town Hall',    em: '🏰', desc: 'Heart of the kingdom. +10% gold tax per level.', base: { gold: 9000, wood: 5000, stone: 4000 }, income: { gold: 28, food: 6 } },
  farm:      { name: 'Farm',         em: '🌾', desc: 'Produces food every second.', base: { gold: 2200, wood: 1200 }, income: { food: 16 } },
  lumber:    { name: 'Lumber Camp',  em: '🪵', desc: 'Harvests timber for bows and building.', base: { gold: 2600, food: 500 }, income: { wood: 14 } },
  mine:      { name: 'Gold Mine',    em: '⛏️', desc: 'Mints gold to fund your army.', base: { gold: 1800, wood: 900 }, income: { gold: 18 } },
  quarry:    { name: 'Stone Quarry', em: '🪨', desc: 'Cuts stone for fortifications.', base: { gold: 3000, wood: 1400 }, income: { stone: 10 } },
  foundry:   { name: 'Iron Foundry', em: '🔥', desc: 'Smelts iron for dragons & armor.', base: { gold: 4200, wood: 1800, stone: 1200 }, income: { iron: 7 } },
  crystal:   { name: 'Crystal Spire',em: '💎', desc: 'Gathers arcane crystals for research.', base: { gold: 6500, stone: 2200, iron: 400 }, income: { crystal: 6 } },
  cottage:   { name: 'Cottage',      em: '🏠', desc: 'Houses villagers, boosting gold tax.', base: { gold: 1400, wood: 700 }, income: { gold: 8 } },
  barracks:  { name: 'Barracks',     em: '🛡️', desc: 'Unlocks stronger troops & faster training.', base: { gold: 4500, wood: 2600, stone: 800 }, income: {}, special: 'barracks' },
  roost:     { name: 'Dragon Roost', em: '🐲', desc: 'Hatches dragons. Lv.2 Frost Drake, Lv.3 Crown Dragon.', base: { gold: 9000, wood: 3000, stone: 2500, iron: 600 }, income: {}, special: 'roost' },
  research:  { name: 'Research Center', em: '🔬', desc: 'Unlocks technologies empowering your kingdom.', base: { gold: 8000, wood: 2400, stone: 1800, crystal: 150 }, income: {}, special: 'research' },
  tower:     { name: 'Watchtower',   em: '🗼', desc: 'Adds +150 kingdom defense power.', base: { gold: 3800, wood: 1800, stone: 1600 }, income: {}, special: 'tower' }
};
export const BUILD_ORDER = ['farm', 'lumber', 'mine', 'quarry', 'foundry', 'crystal', 'cottage', 'barracks', 'roost', 'research', 'tower', 'townhall'];

// Fixed build plots around the central keep (clear of the cross roads)
export const SLOTS = [
  { x: -6.4, z: -5.6 }, { x: -9.2, z: -2.6 }, { x: -9.4, z: 2.4 },
  { x: -6.2, z: 6.2 }, { x: 6.4, z: -5.6 }, { x: 9.3, z: -2.3 },
  { x: 9.5, z: 2.7 }, { x: 6.3, z: 6.3 }, { x: -2.6, z: -8.6 },
  { x: 2.8, z: -8.5 }, { x: -2.8, z: 8.6 }, { x: 3.0, z: 8.5 },
  { x: -10.2, z: 6.2 }, { x: 10.2, z: 6.2 }, { x: -10.4, z: -8.2 }, { x: 10.4, z: -8.2 }
];

export const TECHS = {
  ironworking: { name: 'Ironworking', em: '⚒️', desc: '+20% attack for all troops & dragons / level', max: 5, base: { gold: 3800, iron: 450 }, time: 10, level: 1 },
  scales:      { name: 'Dragonscale Armor', em: '🛡️', desc: '+20% HP for all troops & dragons / level', max: 5, base: { gold: 4200, iron: 650, crystal: 90 }, time: 12, level: 1 },
  archery:     { name: 'Archery Mastery', em: '🏹', desc: '+35% Longbowman attack / level', max: 5, base: { gold: 3200, wood: 2000, crystal: 70 }, time: 9, level: 1 },
  husbandry:   { name: 'Efficient Husbandry', em: '🌾', desc: '+30% Food income / level', max: 5, base: { gold: 2800, food: 1800 }, time: 8, level: 1 },
  taxation:    { name: 'Royal Taxation', em: '🪙', desc: '+25% Gold income / level', max: 5, base: { gold: 3200, stone: 1400 }, time: 8, level: 1 },
  delving:     { name: 'Deep Delving', em: '⛏️', desc: '+35% Iron & Crystal income / level', max: 5, base: { gold: 4800, stone: 2200, crystal: 120 }, time: 12, level: 2 },
  logistics:   { name: 'Siege Logistics', em: '📦', desc: '+25% battle loot & faster marches / level', max: 4, base: { gold: 5800, food: 3600, wood: 2600 }, time: 14, level: 2 },
  dragonlore:  { name: 'Dragon Lore', em: '🐉', desc: '+25% dragon power & unlocks elder dragon breeding / level', max: 4, base: { gold: 8500, iron: 1200, crystal: 400 }, time: 18, level: 2 }
};
export const TECH_ORDER = ['ironworking', 'scales', 'archery', 'husbandry', 'taxation', 'delving', 'logistics', 'dragonlore'];

function defaultState() {
  return {
    resources: { gold: 128540, food: 84200, wood: 62910, stone: 31600, iron: 12400, crystal: 3200 },
    buildings: [
      { type: 'townhall', level: 2, slot: -1 },
      { type: 'barracks', level: 1, slot: 0 },
      { type: 'lumber', level: 2, slot: 1 },
      { type: 'quarry', level: 1, slot: 2 },
      { type: 'tower', level: 1, slot: 3 },
      { type: 'farm', level: 2, slot: 4 },
      { type: 'mine', level: 1, slot: 5 },
      { type: 'cottage', level: 1, slot: 6 },
      { type: 'cottage', level: 1, slot: 7 },
      { type: 'farm', level: 1, slot: 8 },
      { type: 'foundry', level: 1, slot: 9 },
      { type: 'roost', level: 1, slot: 10 },
      { type: 'research', level: 1, slot: 11 },
      { type: 'crystal', level: 1, slot: 12 }
    ],
    troops: { militia: 18, archer: 10, cavalry: 2, guard: 0, wyrmling: 2, frostdrake: 0, elder: 0 },
    queue: [],
    research: { active: null, levels: {} },
    marches: [],
    nodes: [
      { id: 'outpost', name: 'Goblin Outpost', em: '🏕️', kind: 'enemy', x: -9, z: -7, level: 1, power: 210, loot: { gold: 4200, food: 3500, wood: 1800 }, captured: false, cooldown: 0 },
      { id: 'bandits', name: 'Bandit Camp', em: '⛺', kind: 'enemy', x: 9, z: -6, level: 2, power: 520, loot: { gold: 7800, food: 5200, wood: 3200, stone: 900 }, captured: false, cooldown: 0 },
      { id: 'ruins', name: 'Ruined Watch', em: '🏛️', kind: 'enemy', x: -11, z: 4, level: 3, power: 980, loot: { gold: 12500, food: 6000, wood: 4000, stone: 3500, iron: 350 }, captured: false, cooldown: 0 },
      { id: 'orc', name: 'Iron Orc Hold', em: '🏯', kind: 'enemy', x: 10, z: 5, level: 4, power: 1850, loot: { gold: 21000, food: 11000, wood: 7000, stone: 6000, iron: 750, crystal: 120 }, captured: false, cooldown: 0 },
      { id: 'dragon', name: 'Dragon Peak', em: '🐉', kind: 'enemy', dragon: true, x: 1.5, z: -9.8, level: 5, power: 3400, loot: { gold: 42000, food: 18000, wood: 12000, stone: 14000, iron: 1600, crystal: 450 }, captured: false, cooldown: 0 },
      { id: 'ember', name: 'Ember Roost', em: '🔥', kind: 'enemy', dragon: true, x: -15, z: -9, level: 6, power: 6200, loot: { gold: 68000, iron: 2800, crystal: 800, stone: 12000 }, captured: false, cooldown: 0 },
      { id: 'frost', name: 'Frost Wyrm Lair', em: '❄️', kind: 'enemy', dragon: true, x: 15, z: -9, level: 7, power: 10500, loot: { gold: 95000, iron: 4200, crystal: 1400, food: 22000 }, captured: false, cooldown: 0 },
      { id: 'abyss', name: 'Abyssal Dragon Citadel', em: '👑', kind: 'enemy', dragon: true, x: 0, z: 10.2, level: 8, power: 18000, loot: { gold: 160000, iron: 7000, crystal: 2800, stone: 25000 }, captured: false, cooldown: 0 },
      { id: 'grove', name: 'Timber Grove', em: '🌲', kind: 'resource', x: -5, z: 10, level: 1, yield: { wood: 4200, food: 900 }, captured: false, cooldown: 0 },
      { id: 'vein', name: 'Silver Vein', em: '💎', kind: 'resource', x: 13, z: 0, level: 2, yield: { gold: 5500, stone: 2200 }, captured: false, cooldown: 0 },
      { id: 'harvest', name: 'Wild Harvest', em: '🌾', kind: 'resource', x: -13, z: -1, level: 1, yield: { food: 6000, gold: 1200 }, captured: false, cooldown: 0 },
      { id: 'ironridge', name: 'Iron Ridge', em: '⚙️', kind: 'resource', x: -9, z: 11.5, level: 2, yield: { iron: 1400, stone: 1600 }, captured: false, cooldown: 0 },
      { id: 'crystalcave', name: 'Crystal Cavern', em: '💠', kind: 'resource', x: 15, z: 10, level: 3, yield: { crystal: 420, iron: 600 }, captured: false, cooldown: 0 }
    ],
    heroes: { aldric: { level: 18, xp: 0 }, rowan: { level: 12, xp: 0 }, shadow: { level: 10, xp: 0 } },
    activeHero: 'aldric',
    monsterProgress: 0,
    monsterCooldown: 0,
    stats: { trained: 0, built: 0, captures: 0, battles: 0, wins: 0, researched: 0, dragons: 0, heroLevels: 0, hunts: 0 },
    quests: [
      { id: 'q_train', title: 'Train 10 soldiers', need: 10, reward: { gold: 5000, food: 3000 }, claimed: false },
      { id: 'q_build', title: 'Construct 2 buildings', need: 2, reward: { wood: 4000, stone: 3000 }, claimed: false },
      { id: 'q_capture', title: 'Capture 2 enemy camps', need: 2, reward: { gold: 12000, stone: 4000 }, claimed: false },
      { id: 'q_research', title: 'Complete 1 research', need: 1, reward: { crystal: 300, iron: 900 }, claimed: false },
      { id: 'q_dragon', title: 'Hatch 1 dragon', need: 1, reward: { gold: 9000, crystal: 250 }, claimed: false },
      { id: 'q_monster', title: 'Hunt a Lv.3 monster', need: 1, reward: { gold: 10000, crystal: 350, wood: 5000 }, claimed: false },
      { id: 'q_hero', title: 'Level up your hero', need: 1, reward: { gold: 7500, food: 6000 }, claimed: false }
    ],
    boostUntil: 0,
    tributeAt: 0,
    log: ['Lord Aldric arrived in Silverpine Valley.', 'Shadow: Let’s rally the border camp!']
  };
}

export function unitPower(type, g = game) {
  const def = UNIT_DEFS[type]; if (!def) return 0;
  const lv = g?.data?.research?.levels || {};
  let atk = def.atk * (1 + (lv.ironworking || 0) * .2);
  let hp = def.hp * (1 + (lv.scales || 0) * .2);
  if (type === 'archer') atk *= (1 + (lv.archery || 0) * .35);
  if (DRAGONS[type]) { atk *= (1 + (lv.dragonlore || 0) * .25); hp *= (1 + (lv.dragonlore || 0) * .25); }
  const hb = g?.data?.activeHero ? HEROES[g.data.activeHero]?.buff : null;
  if (hb) { atk *= (1 + (hb.atk || 0)); if (type === 'archer') atk *= (1 + (hb.archer || 0)); }
  return atk + hp * .35;
}
export const troopPower = unitPower;

class Game {
  constructor() {
    this.data = defaultState();
    this.listeners = {};
    this.load();
  }
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, arg) { (this.listeners[ev] || []).forEach(f => f(arg)); }
  changed() { this.emit('change'); }
  toast(msg, bad = false) { this.emit('toast', { msg, bad }); }
  log(msg) { this.data.log.push(msg); if (this.data.log.length > 14) this.data.log.shift(); this.emit('log', msg); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch {} }
  load() {
    try {
      const raw = localStorage.getItem(KEY); if (!raw) return;
      const s = JSON.parse(raw);
      if (!s || !s.resources || !s.nodes || !s.buildings) return;
      const d = defaultState();
      d.resources = Object.assign(d.resources, s.resources);
      d.troops = Object.assign(d.troops, s.troops);
      d.stats = Object.assign(d.stats, s.stats);
      d.research = Object.assign(d.research, s.research || {});
      for (const k of HERO_ORDER) if (s.heroes?.[k]) d.heroes[k] = Object.assign(d.heroes[k], s.heroes[k]);
      this.data = Object.assign(d, s, { resources: d.resources, troops: d.troops, stats: d.stats, research: d.research, heroes: d.heroes });
    } catch {}
  }
  reset() { this.data = defaultState(); this.save(); this.changed(); this.emit('rebuild'); this.toast('Kingdom reset'); }

  // Derived stats
  levelOf(type) { return Math.max(0, ...this.data.buildings.filter(b => b.type === type).map(b => b.level)); }
  get barracksLevel() { return Math.max(1, this.levelOf('barracks')); }
  get roostLevel() { return Math.max(0, this.levelOf('roost')); }
  get researchLevel() { return Math.max(0, this.levelOf('research')); }
  get townhallLevel() { return Math.max(1, this.levelOf('townhall')); }
  get defensePower() { return 200 + this.data.buildings.filter(b => b.type === 'tower').reduce((a, b) => a + 150 * b.level, 0); }
  get hero() { return this.data.heroes[this.data.activeHero]; }
  get activeBuff() { return HEROES[this.data.activeHero].buff; }
  heroPower(key = this.data.activeHero) {
    const h = this.data.heroes[key], d = HEROES[key];
    return Math.round((d.baseAtk + h.level * 7) * 3 + (d.baseDef + h.level * 5) * 2);
  }
  get armyPower() { return UNIT_ORDER.reduce((a, t) => a + (this.data.troops[t] || 0) * unitPower(t, this), 0) + this.heroPower() * 2; }
  get armyCount() { return UNIT_ORDER.reduce((a, t) => a + (this.data.troops[t] || 0), 0); }
  get dragonCount() { return DRAGON_ORDER.reduce((a, t) => a + (this.data.troops[t] || 0), 0); }
  get income() {
    const inc = { gold: 0, food: 0, wood: 0, stone: 0, iron: 0, crystal: 0 };
    for (const b of this.data.buildings) {
      const def = BUILDINGS[b.type]; if (!def) continue;
      for (const r of RES) inc[r] += (def.income[r] || 0) * b.level;
    }
    const lv = this.data.research.levels || {};
    inc.gold = Math.round(inc.gold * (1 + (this.townhallLevel - 1) * .1) * (1 + (lv.taxation || 0) * .25));
    inc.food = Math.round(inc.food * (1 + (lv.husbandry || 0) * .3) * (1 + (this.activeBuff.food || 0)));
    inc.iron = Math.round(inc.iron * (1 + (lv.delving || 0) * .35));
    inc.crystal = Math.round(inc.crystal * (1 + (lv.delving || 0) * .35));
    for (const n of this.data.nodes) if (n.kind === 'enemy' && n.captured) for (const r of RES) inc[r] += Math.round((n.loot[r] || 0) * .004);
    return inc;
  }
  sourceBreakdown(r) {
    const out = [];
    for (const b of this.data.buildings) {
      const v = Math.round((BUILDINGS[b.type]?.income[r] || 0) * b.level);
      if (v) out.push([`${BUILDINGS[b.type].em} ${BUILDINGS[b.type].name} Lv.${b.level}`, v]);
    }
    const lv = this.data.research.levels || {};
    if (r === 'gold' && this.townhallLevel > 1) out.push(['🏛️ Town Hall Tax Bonus', Math.round(out.reduce((a, x) => a + x[1], 0) * (this.townhallLevel - 1) * .1)]);
    if (r === 'gold' && lv.taxation) out.push(['🔬 Royal Taxation', Math.round(out.reduce((a, x) => a + x[1], 0) * lv.taxation * .25)]);
    if (r === 'food' && lv.husbandry) out.push(['🔬 Efficient Husbandry', Math.round(out.reduce((a, x) => a + x[1], 0) * lv.husbandry * .3)]);
    if (r === 'food' && this.activeBuff.food) out.push([`${HEROES[this.data.activeHero].em} ${HEROES[this.data.activeHero].name} Bonus`, Math.round(out.reduce((a, x) => a + x[1], 0) * this.activeBuff.food)]);
    if ((r === 'iron' || r === 'crystal') && lv.delving) out.push(['🔬 Deep Delving', Math.round(out.reduce((a, x) => a + x[1], 0) * lv.delving * .35)]);
    const cap = this.data.nodes.filter(n => n.kind === 'enemy' && n.captured).reduce((a, n) => a + Math.round((n.loot[r] || 0) * .004), 0);
    if (cap) out.push(['🏴 Captured Territory Tribute', cap]);
    return out;
  }
  costOf(type, level) {
    const base = BUILDINGS[type].base, out = {};
    for (const r of RES) if (base[r]) out[r] = Math.round(base[r] * Math.pow(1.7, level - 1));
    return out;
  }
  techCost(id) { const b = TECHS[id].base, lvl = this.data.research.levels[id] || 0, out = {};
    for (const r of RES) if (b[r]) out[r] = Math.round(b[r] * Math.pow(1.75, lvl)); return out; }
  canPay(cost) { return RES.every(r => (this.data.resources[r] || 0) >= (cost[r] || 0)); }
  pay(cost) { for (const r of RES) this.data.resources[r] -= (cost[r] || 0); }
  gain(loot) { for (const r of RES) this.data.resources[r] += (loot[r] || 0); }

  build(type) {
    const existing = this.data.buildings.find(b => b.type === type);
    const level = existing ? existing.level + 1 : 1;
    const max = type === 'townhall' ? 10 : type === 'roost' || type === 'research' || type === 'barracks' ? 5 : 8;
    if (level > max) { this.toast('Maximum level reached', true); return false; }
    const cost = this.costOf(type, level);
    if (!this.canPay(cost)) { this.toast('Not enough resources', true); return false; }
    this.pay(cost);
    if (existing) { existing.level = level; this.emit('upgrade', existing); }
    else {
      const used = new Set(this.data.buildings.map(b => b.slot));
      const slot = SLOTS.findIndex((_, i) => !used.has(i));
      if (slot < 0) { this.gain(cost); this.toast('No free building plots', true); return false; }
      const b = { type, level: 1, slot };
      this.data.buildings.push(b); this.emit('construct', b);
    }
    this.data.stats.built++;
    this.log(`Built ${BUILDINGS[type].name} Lv.${level}`);
    this.toast(`${BUILDINGS[type].name} → Lv.${level}`);
    this.save(); this.changed(); return true;
  }
  freeSlots() { return SLOTS.length - new Set(this.data.buildings.map(b => b.slot)).size; }

  // Research
  research(id) {
    const t = TECHS[id]; if (!t) return false;
    if (this.data.research.active) { this.toast('Finish current research first', true); return false; }
    if (this.researchLevel < t.level) { this.toast(`Research Center Lv.${t.level} required`, true); return false; }
    const lvl = this.data.research.levels[id] || 0;
    if (lvl >= t.max) { this.toast('Technology maxed', true); return false; }
    const cost = this.techCost(id);
    if (!this.canPay(cost)) { this.toast('Not enough resources', true); return false; }
    this.pay(cost);
    const dur = t.time * (1 + lvl * .35) * (1 - (this.researchLevel - 1) * .1) / (this.boostUntil > Date.now() ? 2 : 1);
    this.data.research.active = { id, remaining: Math.max(3, dur), total: Math.max(3, dur) };
    this.log(`Research started: ${t.name}`);
    this.toast(`Researching ${t.name}...`);
    this.save(); this.changed(); return true;
  }

  // Training (soldiers & dragons)
  train(type, qty = 1) {
    const def = UNIT_DEFS[type]; if (!def) return false;
    const lvl = def.reqBuilding === 'roost' ? this.roostLevel : this.barracksLevel;
    if (lvl < def.req) { this.toast(`${BUILDINGS[def.reqBuilding].name} Lv.${def.req} required`, true); return false; }
    if (def.reqBuilding === 'roost' && (this.data.research.levels.dragonlore || 0) < 1 && type === 'elder') {
      this.toast('Research Dragon Lore Lv.1 first', true); return false;
    }
    const cap = def.reqBuilding === 'roost' ? 6 : 12;
    qty = Math.min(qty, cap - this.data.queue.length);
    if (qty <= 0) { this.toast('Training queue full', true); return false; }
    const speed = this.boostUntil > Date.now() ? 2 : 1;
    const built = def.reqBuilding === 'roost' ? this.roostLevel : this.barracksLevel;
    let added = 0;
    for (let i = 0; i < qty; i++) {
      if (!this.canPay(def.cost)) { if (i === 0) this.toast('Not enough resources', true); break; }
      this.pay(def.cost);
      const dur = def.time / (1 + (built - 1) * .15) / speed;
      this.data.queue.push({ type, remaining: dur, total: dur });
      added++;
    }
    if (added) this.save(); this.changed(); return added > 0;
  }

  // Heroes
  setHero(key) {
    if (!HEROES[key]) return false;
    this.data.activeHero = key;
    this.log(`${HEROES[key].name} now leads your forces`);
    this.toast(`${HEROES[key].em} ${HEROES[key].name} is now active`);
    this.save(); this.changed(); this.emit('herochange'); return true;
  }
  grantXP(amount, key = this.data.activeHero) {
    const h = this.data.heroes[key]; if (!h) return;
    h.xp += amount;
    let levels = 0;
    while (h.xp >= xpNeeded(h.level)) { h.xp -= xpNeeded(h.level); h.level++; levels++; this.data.stats.heroLevels++; }
    if (levels) {
      this.log(`${HEROES[key].name} reached Lv.${h.level}!`);
      this.toast(`${HEROES[key].em} ${HEROES[key].name} → Lv.${h.level}!`);
      this.emit('herolevel', key);
    }
  }
  heroTrain() {
    const h = this.hero, cost = 2500 + h.level * 450;
    if (!this.canPay({ gold: cost })) { this.toast(`Need ${fmt(cost)} Gold`, true); return false; }
    this.pay({ gold: cost });
    this.grantXP(xpNeeded(h.level) - h.xp);
    this.save(); this.changed(); return true;
  }
  heroCost() { return 2500 + this.hero.level * 450; }

  // Monster Hunt Lv.1–30
  huntMonster(level) {
    if (level < 1 || level > 30) return false;
    if (level > this.data.monsterProgress + 1) { this.toast('Defeat the previous monster level first', true); return false; }
    if (this.data.monsterCooldown > 0) { this.toast('Monster frontier is recovering', true); return false; }
    if (this.data.marches.some(m => m.kind === 'hunt')) { this.toast('A monster hunt is already underway', true); return false; }
    const M = MONSTERS[level - 1];
    if (!this.canPay({ food: M.baitFood })) { this.toast(`Need ${fmt(M.baitFood)} Food for bait`, true); return false; }
    if (this.armyCount < 1) { this.toast('Train troops before hunting', true); return false; }
    this.pay({ food: M.baitFood });
    const sent = {};
    for (const t of UNIT_ORDER) sent[t] = this.data.troops[t] || 0;
    for (const t of UNIT_ORDER) this.data.troops[t] -= sent[t];
    const speed = (1 + (this.data.research.levels.logistics || 0) * .15) * (1 + (this.activeBuff.speed || 0));
    this.data.marches.push({ id: Math.random(), to: 'monster', kind: 'hunt', level, hero: this.data.activeHero, troops: sent, progress: 0, duration: 4.2 / speed });
    this.log(`${HEROES[this.data.activeHero].name} marched to hunt Lv.${level} ${M.name}`);
    this.toast(`Hunting Lv.${level} ${M.name}!`);
    this.save(); this.changed(); return true;
  }

  // World actions
  send(nodeId, mode, fraction = 1) {
    const n = this.data.nodes.find(x => x.id === nodeId); if (!n) return false;
    if (this.data.marches.some(m => m.to === nodeId)) { this.toast('A march is already underway', true); return false; }
    if (n.cooldown > 0) { this.toast('This site is recovering', true); return false; }
    if (mode === 'attack') {
      const sent = {};
      for (const t of UNIT_ORDER) sent[t] = Math.floor((this.data.troops[t] || 0) * fraction);
      if (UNIT_ORDER.reduce((a, t) => a + sent[t], 0) < 1) { this.toast('Send at least 1 soldier', true); return false; }
      for (const t of UNIT_ORDER) this.data.troops[t] -= sent[t];
      const speed = (1 + (this.data.research.levels.logistics || 0) * .15) * (1 + (this.activeBuff.speed || 0));
      this.data.marches.push({ id: Math.random(), to: nodeId, kind: 'attack', troops: sent, hero: this.data.activeHero, progress: 0, duration: 3.8 / speed });
      this.log(`${HEROES[this.data.activeHero].name} marched on ${n.name}`);
      this.toast('Army dispatched!');
    } else {
      const speed = (1 + (this.data.research.levels.logistics || 0) * .15) * (1 + (this.activeBuff.speed || 0));
      this.data.marches.push({ id: Math.random(), to: nodeId, kind: 'gather', troops: { militia: 2 }, hero: this.data.activeHero, progress: 0, duration: 3.2 / speed });
      this.log(`Gatherers sent to ${n.name}`);
      this.toast('Gatherers dispatched!');
    }
    this.save(); this.changed(); return true;
  }
  resolveMarch(m) {
    const n = m.kind === 'hunt' ? null : this.data.nodes.find(x => x.id === m.to);
    if (m.kind !== 'hunt' && !n) return;
    if (m.kind === 'gather') {
      this.gain(n.yield); n.cooldown = 45;
      this.grantXP(18);
      this.log(`Gathered from ${n.name}`);
      this.toast(`Resources gathered from ${n.name}!`);
      this.emit('report', { title: 'Gathering Complete', win: true, kind: 'gather', em: n.em, name: n.name, lines: [`Your workers returned safely from ${n.name}.`], loot: n.yield });
    } else {
      const isHunt = m.kind === 'hunt';
      const M = isHunt ? MONSTERS[m.level - 1] : null;
      const name = isHunt ? `Lv.${M.level} ${M.name}` : n.name;
      const em = isHunt ? M.em : n.em;
      const heroKey = m.hero && this.data.heroes[m.hero] ? m.hero : this.data.activeHero;
      const atk = UNIT_ORDER.reduce((a, t) => a + (m.troops[t] || 0) * unitPower(t, this), 0) + this.heroPower(heroKey) * 2;
      const def = (isHunt ? M.power : n.power) * (.88 + Math.random() * .24);
      const win = atk >= def;
      const lossRatio = win ? Math.min(.72, (def / Math.max(atk, 1)) * .55) : Math.min(.82, .5 + (def - atk) / (def + atk) * .3);
      const losses = {}, survivors = {};
      for (const t of UNIT_ORDER) {
        losses[t] = Math.min(m.troops[t] || 0, Math.round((m.troops[t] || 0) * lossRatio + ((m.troops[t] || 0) > 0 && lossRatio > 0 ? .5 : 0)));
        survivors[t] = (m.troops[t] || 0) - losses[t];
        this.data.troops[t] = (this.data.troops[t] || 0) + survivors[t];
      }
      this.data.stats.battles++;
      let loot = {};
      if (win) {
        this.data.stats.wins++;
        const buffLoot = 1 + (HEROES[heroKey].buff.loot || 0) + (this.data.research.levels.logistics || 0) * .25;
        if (isHunt) {
          this.data.stats.hunts++;
          const first = m.level > this.data.monsterProgress;
          if (first) { this.data.monsterProgress = m.level; this.log(`Conquered ${name}!`); }
          else this.log(`Hunted ${name} again`);
          const mult = (first ? 1 : .6) * buffLoot * (.92 + Math.random() * .16);
          for (const r of RES) loot[r] = Math.round((M.loot[r] || 0) * mult);
          this.gain(loot);
          this.data.monsterCooldown = 15;
          this.grantXP(M.xp + m.level * 4, heroKey);
        } else {
          const first = !n.captured;
          const mult = (first ? 1 : .55) * buffLoot * (.9 + Math.random() * .2);
          for (const r of RES) loot[r] = Math.round((n.loot[r] || 0) * mult);
          this.gain(loot);
          if (first) { this.data.stats.captures++; n.captured = true; this.log(`Captured ${n.name}!`); }
          else this.log(`Raided ${n.name} again`);
          this.grantXP(45 + n.level * 6, heroKey);
          n.cooldown = 150; n.power = Math.round(n.power * 1.35);
        }
      } else {
        if (isHunt) { this.data.monsterCooldown = 20; this.grantXP(Math.round(M.xp * .25), heroKey); this.log(`Defeat against ${name}.`); }
        else { n.power = Math.max(Math.round(n.power * .82), 80); n.cooldown = 25; this.log(`Defeat at ${n.name}. Troops retreated.`); }
      }
      this.emit('report', {
        title: win ? (isHunt ? 'Monster Slain!' : 'Victory!') : 'Defeat', win,
        kind: isHunt ? 'hunt' : 'battle', em, name,
        lines: [`${HEROES[heroKey].em} ${HEROES[heroKey].name} · Power ${fmt(atk)} vs ${fmt(Math.round(def))}.`,
          `Casualties: ${UNIT_ORDER.reduce((a, t) => a + losses[t], 0)} · Survivors: ${UNIT_ORDER.reduce((a, t) => a + survivors[t], 0)}`], loot
      });
      this.toast(win ? `${isHunt ? 'Monster slain' : 'Victory'} at ${name}!` : `Defeat vs ${name}`, !win);
    }
    this.data.marches = this.data.marches.filter(x => x.id !== m.id);
    this.save(); this.changed();
  }

  claimTribute() {
    if (Date.now() - (this.data.tributeAt || 0) < 120000) { this.toast('Daily tribute on cooldown', true); return false; }
    this.data.tributeAt = Date.now();
    const gift = { gold: 8000, food: 5000, wood: 4000, stone: 3000, iron: 700, crystal: 200 };
    this.gain(gift); this.log('Collected Royal Tribute');
    this.toast('Royal Tribute collected!'); this.save(); this.changed(); return true;
  }
  claimQuest(id) {
    const q = this.data.quests.find(x => x.id === id);
    if (!q || q.claimed || this.questProgress(q) < q.need) return false;
    q.claimed = true; this.gain(q.reward);
    this.toast('Quest reward claimed!'); this.log(`Completed quest: ${q.title}`);
    this.save(); this.changed(); return true;
  }
  questProgress(q) {
    return { q_train: this.data.stats.trained, q_build: this.data.stats.built, q_capture: this.data.stats.captures,
      q_research: this.data.stats.researched, q_dragon: this.data.stats.dragons,
      q_monster: this.data.monsterProgress >= 3 ? 1 : 0, q_hero: this.data.stats.heroLevels }[q.id] || 0;
  }
  useBoost() {
    if (this.data.resources.gold < 3000) { this.toast('Need 3,000 Gold', true); return false; }
    this.data.resources.gold -= 3000; this.data.boostUntil = Date.now() + 60000;
    this.toast('2× Speed for 60s!'); this.save(); this.changed(); return true;
  }

  tick(dt) {
    const inc = this.income, mult = this.boostUntil > Date.now() ? 2 : 1;
    for (const r of RES) this.data.resources[r] += inc[r] * dt;
    let changed = false, done = 0, lastType = null;
    while (this.data.queue.length) {
      const q = this.data.queue[0];
      q.remaining -= dt * mult;
      if (q.remaining > 0) break;
      this.data.troops[q.type] = (this.data.troops[q.type] || 0) + 1;
      this.data.stats.trained++;
      if (DRAGONS[q.type]) this.data.stats.dragons++;
      changed = true; done++; lastType = q.type; this.data.queue.shift();
    }
    if (changed) {
      this.grantXP(done * (DRAGONS[lastType] ? 12 : 2));
      this.log(`${done} ${DRAGONS[lastType] ? 'dragon' : 'soldier'}${done > 1 ? 's' : ''} joined your forces`);
      this.emit('trained', done);
    }
    const r = this.data.research.active;
    if (r) {
      r.remaining -= dt * mult;
      if (r.remaining <= 0) {
        this.data.research.levels[r.id] = (this.data.research.levels[r.id] || 0) + 1;
        this.data.research.active = null; this.data.stats.researched++;
        this.grantXP(60);
        this.log(`Researched ${TECHS[r.id].name} Lv.${this.data.research.levels[r.id]}`);
        this.toast(`${TECHS[r.id].name} Lv.${this.data.research.levels[r.id]} complete!`);
        this.emit('researched', r.id); changed = true;
      }
    }
    for (const n of this.data.nodes) if (n.cooldown > 0) n.cooldown = Math.max(0, n.cooldown - dt);
    if (this.data.monsterCooldown > 0) this.data.monsterCooldown = Math.max(0, this.data.monsterCooldown - dt);
    for (const m of [...this.data.marches]) { m.progress += dt / m.duration; if (m.progress >= 1) this.resolveMarch(m); }
    this.emit('tick', dt);
    if (changed) { this.save(); this.changed(); }
  }
}

export const game = new Game();
setInterval(() => game.save(), 5000);
