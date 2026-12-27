(function (root) {
  const TERRAIN = {
    ocean: { name: 'Azure Sea', short: 'Sea', desc: 'Deep, sunlit water. Land units cannot cross it.', yields: { food: 0, prod: 0, gold: 0 }, water: true },
    coast: { name: 'Coastal Waters', short: 'Coast', desc: 'Shallow water along the shore. Impassable to land units.', yields: { food: 0, prod: 0, gold: 0 }, water: true },
    lake: { name: 'Mirror Lake', short: 'Lake', desc: 'Fresh water. Adjacent land tiles gain +1 food when worked.', yields: { food: 0, prod: 0, gold: 0 }, water: true, fresh: true },
    grass: { name: 'Grassland', short: 'Grass', desc: 'Soft green pasture. Fresh water makes it flourish.', yields: { food: 2, prod: 0, gold: 1 }, move: 1, def: 0 },
    plains: { name: 'Plains', short: 'Plains', desc: 'Open ground that feeds workshops and granaries.', yields: { food: 1, prod: 2, gold: 0 }, move: 1, def: 0 },
    forest: { name: 'Forest', short: 'Forest', desc: 'Dense timberland. Entering costs 2 movement; grants +1 defense.', yields: { food: 1, prod: 2, gold: 1 }, move: 2, def: 1 },
    hills: { name: 'Hills', short: 'Hills', desc: 'Rolling high ground. Entering costs 2 movement; grants +1 defense.', yields: { food: 0, prod: 3, gold: 1 }, move: 2, def: 1 },
    mountain: { name: 'Mountains', short: 'Peak', desc: 'Impassable peaks. They still count toward your territory.', yields: { food: 0, prod: 0, gold: 0 }, move: 99, def: 0, impassable: true }
  };

  const MAP_ROWS = [
    'OOOCCCCOOO',
    'OOCPGFCCOO',
    'OCGFHMFGCO',
    'OCGGMMHPCO',
    'OCPGHMPGPC',
    'CCGGFHGGGC',
    'OCPFGLLGPC',
    'OOCGFGGHCO',
    'OOOCPFGCOO',
    'OOOCCOOOOO'
  ];
  const LAKE_TILES = [[5, 6], [6, 6]];

  const RUINS = [
    { x: 4, y: 1, reward: 'science', amount: 10, label: 'The Astronomer’s Stones' },
    { x: 4, y: 8, reward: 'gold', amount: 20, label: 'The Tidewatch Hoard' },
    { x: 6, y: 8, reward: 'gold', amount: 15, label: 'The Ember Cache' }
  ];

  const UNITS = {
    settler: { name: 'Settler', icon: 'flag', role: 'Founder', str: 0, move: 2, cost: 14, tech: null, nonCombat: true, blurb: 'Founds a new city on a valid land tile. Consumed on founding.' },
    warrior: { name: 'Warrior', icon: 'sword', role: 'Melee infantry', str: 6, move: 2, cost: 8, tech: null, blurb: 'Steady melee infantry. Reliable from the first turn.' },
    scout: { name: 'Scout', icon: 'compass', role: 'Pathfinder', str: 3, move: 3, cost: 6, tech: null, ignoreRough: true, blurb: 'Fast explorer. Ignores rough terrain and sees one tile farther.' },
    archer: { name: 'Archer', icon: 'bow', role: 'Ranged · range 2', str: 4, move: 2, cost: 9, tech: null, ranged: 2, blurb: 'Strikes a target up to 2 tiles away without retaliation. Cannot capture cities.' },
    spearman: { name: 'Spearman', icon: 'spear', role: 'Melee infantry', str: 8, move: 2, cost: 12, tech: 'bronze', blurb: 'Disciplined line infantry. A match for any early garrison.' },
    swordsman: { name: 'Swordsman', icon: 'swords', role: 'Elite melee', str: 10, move: 2, cost: 16, tech: 'iron', blurb: 'Elite heavy infantry. Cuts through fortifications.' }
  };

  const BUILDINGS = {
    granary: { name: 'Granary', icon: 'wheat', cost: 14, tech: 'agriculture', blurb: '+2 food per turn in this city.' },
    market: { name: 'Market', icon: 'scales', cost: 14, tech: 'trade', blurb: '+3 gold per turn in this city.' },
    library: { name: 'Library', icon: 'book', cost: 18, tech: 'writing', blurb: '+3 science per turn in this city.' },
    walls: { name: 'Stone Walls', icon: 'tower', cost: 14, tech: 'engineering', blurb: '+3 city defense and +3 maximum city health.' },
    monument: { name: 'Monument', icon: 'obelisk', cost: 12, tech: null, blurb: '+2 legacy. A proud statement of permanence.' },
    observatory: { name: 'Grand Observatory', icon: 'telescope', cost: 26, tech: 'philosophy', wonder: true, blurb: 'Wonder · one per realm. +5 science and +12 legacy.' },
    colossus: { name: 'The Colossus', icon: 'statue', cost: 24, tech: 'engineering', wonder: true, blurb: 'Wonder · one per realm. +5 gold and +12 legacy.' }
  };

  const TECHS = {
    agriculture: { name: 'Agriculture', icon: 'wheat', cost: 12, tier: 1, prereq: [], tag: 'Foundation', blurb: 'Sown fields and clay storehouses.', effect: '+1 food in every city. Unlocks Granary.' },
    bronze: { name: 'Bronze Working', icon: 'anvil', cost: 12, tier: 1, prereq: [], tag: 'Foundation', blurb: 'Kilns, ingots, and disciplined ranks.', effect: '+1 production in every city. Unlocks Spearman.' },
    trade: { name: 'Trade', icon: 'scales', cost: 12, tier: 1, prereq: [], tag: 'Foundation', blurb: 'Caravans linking market squares.', effect: '+1 gold in every city. Unlocks Market.' },
    writing: { name: 'Writing', icon: 'book', cost: 16, tier: 1, prereq: [], tag: 'Foundation', blurb: 'Marks on clay become memory.', effect: '+1 science in every city. Unlocks Library.' },
    iron: { name: 'Iron Working', icon: 'swords', cost: 34, tier: 2, prereq: ['bronze'], tag: 'Mastery', blurb: 'Blades that outlast bronze.', effect: '+1 production in every city. Unlocks Swordsman.' },
    philosophy: { name: 'Philosophy', icon: 'telescope', cost: 40, tier: 2, prereq: ['writing'], tag: 'Mastery', blurb: 'Questions turned toward the heavens.', effect: '+1 science in every city. Unlocks Grand Observatory.' },
    engineering: { name: 'Engineering', icon: 'arch', cost: 36, tier: 2, prereq: ['bronze'], tag: 'Mastery', blurb: 'Arches, walls, and impossible monuments.', effect: '+1 production in every city. Unlocks Stone Walls and The Colossus.' }
  };

  const CIVS = {
    player: {
      id: 'player', name: 'Aurelia', adjective: 'Aurelian', color: '#C65432', dark: '#8C3520', soft: '#F6DED4', leader: 'Queen Mirelle', isPlayer: true,
      cityNames: ['Aurelia', 'Lumen', 'Vespera', 'Corvina', 'Mira', 'Solace', 'Orin', 'Talen'],
      firstTech: 'agriculture',
      startCity: { x: 2, y: 5 },
      startUnits: [{ type: 'warrior', x: 2, y: 4 }, { type: 'settler', x: 3, y: 3 }, { type: 'scout', x: 2, y: 6 }]
    },
    rival: {
      id: 'rival', name: 'Kaldor', adjective: 'Kaldorian', color: '#443D78', dark: '#2A2656', soft: '#DFDCF0', leader: 'Praetor Vex', isPlayer: false,
      cityNames: ['Kaldor', 'Draven', 'Morvath', 'Fenn', 'Vharun', 'Sorrow'],
      firstTech: 'bronze',
      startCity: { x: 7, y: 4 },
      startUnits: [{ type: 'warrior', x: 6, y: 4 }, { type: 'settler', x: 7, y: 5 }, { type: 'scout', x: 8, y: 5 }]
    }
  };

  const MAX_TURNS = 20;
  const MIN_CITY_DISTANCE = 3;

  root.GameData = { TERRAIN, MAP_ROWS, LAKE_TILES, RUINS, UNITS, BUILDINGS, TECHS, CIVS, MAX_TURNS, MIN_CITY_DISTANCE };
})(typeof window !== 'undefined' ? window : globalThis);
