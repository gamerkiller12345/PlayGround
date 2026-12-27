import * as THREE from 'three';
import { SLOTS, TROOP_ORDER, DRAGON_ORDER, UNIT_DEFS, MONSTERS, PLAYERS } from './state.js';

const C = {
  grass: 0x729252, grass2: 0x83a55d, sand: 0xcbb082, stone: 0xb5b08c,
  stoneDark: 0x8d8a6a, roof: 0x8b4230, roof2: 0x65392c, wood: 0x6d4c2f,
  woodLight: 0xa27a4d, blue: 0x2f6fa8, gold: 0xe6c25b, leaf: 0x2d6139, leaf2: 0x3f7a45,
  goldBright: 0xffd54f, crystal: 0x6ee6ff, iron: 0x565e61
};
const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...extra });
const M = {
  grass: mat(C.grass), grass2: mat(C.grass2), sand: mat(C.sand),
  stone: mat(C.stone), stoneDark: mat(C.stoneDark), roof: mat(C.roof),
  roof2: mat(C.roof2), wood: mat(C.wood), woodLight: mat(C.woodLight),
  blue: mat(C.blue), gold: mat(C.gold, { metalness: .3, roughness: .4 }),
  goldBright: mat(C.goldBright, { metalness: .4, roughness: .25 }),
  leaf: mat(C.leaf), leaf2: mat(C.leaf2), dark: mat(0x3c2b1d),
  crop: mat(0xd3b958), hay: mat(0xe0c46a), iron: mat(C.iron, { metalness: .5, roughness: .3 }),
  shield: mat(0x3c6ba1), red: mat(0xb84a3b), white: mat(0xf2ead0),
  ember: mat(0xc44b2b), emberGlow: new THREE.MeshBasicMaterial({ color: 0xff9a3c }),
  frost: mat(0x4a9fc0), frostGlow: new THREE.MeshBasicMaterial({ color: 0xa7f0ff }),
  royal: mat(0x7b4ba8), royalGlow: new THREE.MeshBasicMaterial({ color: 0xffd764 }),
  crystalGlow: new THREE.MeshStandardMaterial({ color: C.crystal, emissive: 0x28a8cc, emissiveIntensity: .7, roughness: .2, metalness: .2 })
};

function box(g, w, h, d, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o;
}
function cone(g, r, h, seg, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m);
  o.position.set(x, y, z); o.castShadow = true; g.add(o); return o;
}
function cyl(g, rt, rb, h, seg, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  o.position.set(x, y, z); o.castShadow = true; g.add(o); return o;
}
function sphere(g, r, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m);
  o.position.set(x, y, z); o.castShadow = true; g.add(o); return o;
}
function torus(g, r, tube, seg, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 16), m);
  o.position.set(x, y, z); o.castShadow = true; g.add(o); return o;
}
function iconSprite(text, bg = '#27452f', size = 1.5) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#e7ca72'; x.lineWidth = 6; x.stroke();
  x.font = '72px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 64, 70);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  s.scale.set(size, size, 1); s.renderOrder = 5; return s;
}

// ---------- 3D MODELS ----------

function dragonMesh(type = 'wyrmling', scale = 1) {
  const g = new THREE.Group();
  const pal = {
    wyrmling: { body: M.ember, glow: M.emberGlow },
    frostdrake: { body: M.frost, glow: M.frostGlow },
    elder: { body: M.royal, glow: M.royalGlow }
  }[type] || { body: M.ember, glow: M.emberGlow };
  const y = 0;
  const torso = sphere(g, .5, pal.body, 0, y + .15, 0); torso.scale.set(.9, .75, 1.6);
  const neck = cyl(g, .26, .26, .9, 8, pal.body, 0, y + .8, .8); neck.rotation.x = -.42;
  sphere(g, .34, pal.body, 0, y + 1.25, 1.1);
  box(g, .18, .22, .5, pal.body, .1, y + 1.42, 1.3); box(g, .18, .22, .5, pal.body, -.1, y + 1.42, 1.3);
  sphere(g, .11, pal.glow, .08, y + 1.5, 1.38); sphere(g, .11, pal.glow, -.08, y + 1.5, 1.38);
  sphere(g, .14, pal.glow, .18, y + 1.46, 1.28);
  for (let i = 0; i < 4; i++) {
    const h = cone(g, .09, .34, 5, M.gold, Math.cos(i * 1.57) * .26, y + 1.1, Math.sin(i * 1.57) * .26);
    h.rotation.x = .5;
  }
  const tail = cone(g, .2, 1.4, 7, pal.body, 0, y - .05, -1.15); tail.rotation.x = -Math.PI / 2 - .1;
  for (let i = 0; i < 3; i++) box(g, .14, .2, .14, M.gold, .16 * Math.cos(i), y + .1, -1.0 - i * .4);
  const wings = [];
  for (const side of [-1, 1]) {
    const w = new THREE.Group();
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(1.5, .6); shape.lineTo(1.3, -.4); shape.lineTo(.7, -.25); shape.closePath();
    const wing = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: pal.body.color, side: THREE.DoubleSide, roughness: .7 }));
    wing.rotation.x = -Math.PI / 2; wing.castShadow = true; w.add(wing);
    w.position.set(side * .32, y + .34, .1); w.scale.x = side;
    g.add(w); wings.push(w);
  }
  g.scale.setScalar(scale);
  g.userData.wings = wings;
  return g;
}

function monsterFigure(level = 1) {
  const M0 = MONSTERS[level - 1] || MONSTERS[0], tier = M0.tier;
  const g = new THREE.Group();
  const palettes = [
    { skin: 0x5ba84d, glow: 0x8df06b }, // green slime
    { skin: 0x7a6a56, glow: 0xffb04a }, // goblin
    { skin: 0xd9d3be, glow: 0xc482ff }, // bone
    { skin: 0x4b9ec4, glow: 0x7ff2ff }, // arcane
    { skin: 0x8e3f5c, glow: 0xff7042 }, // dragonkin
    { skin: 0x3d3447, glow: 0xff9d3c }  // titan
  ];
  const p = palettes[tier] || palettes[0];
  const skin = mat(p.skin), glow = new THREE.MeshBasicMaterial({ color: p.glow });
  if (tier >= 4) {
    const d = dragonMesh(tier === 5 ? 'elder' : 'wyrmling', tier === 5 ? 1.4 : 1.05);
    g.add(d); g.userData.wings = d.userData.wings;
    sphere(g, .16, glow, 0, 1.3, .6); sphere(g, .16, glow, 0, 1.3, -.55);
    box(g, .22, .5, .22, M.gold, 0, 1.05, .3);
  } else if (tier === 3) {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), M.crystalGlow);
    core.position.y = 1.2; core.castShadow = true; g.add(core);
    for (let i = 0; i < 6; i++) {
      const s = cone(g, .24, .9, 5, M.crystalGlow, Math.cos(i * 1.04) * .82, .88, Math.sin(i * 1.04) * .82);
      s.rotation.z = Math.cos(i * 1.04) * .6; s.rotation.x = -Math.sin(i * 1.04) * .6;
    }
    sphere(g, .13, glow, .3, 1.45, .4); sphere(g, .13, glow, -.3, 1.45, .4);
  } else {
    const r = tier === 0 ? 1.05 : tier === 2 ? .72 : .78;
    const body = sphere(g, r, skin, 0, r * .9, 0); body.scale.set(1, tier === 0 ? .78 : 1.12, .88);
    if (tier === 2) {
      box(g, .34, .55, .34, skin, -.36, 1.7, 0); box(g, .34, .55, .34, skin, .36, 1.7, 0);
      sphere(g, .16, glow, -.32, 2.05, 0); sphere(g, .16, glow, .32, 2.05, 0);
      const wep = cyl(g, .09, .09, 1.6, 6, M.woodLight, .7, 1.05, .25); wep.rotation.z = -.35; g.add(wep);
    } else {
      for (const x of [-.5, .5]) cone(g, .14, .45, 5, M.woodLight, x, r * 1.75, 0);
      sphere(g, .13, glow, -.45, r * 2, 0); sphere(g, .13, glow, .45, r * 2, 0);
      const club = sphere(g, .3, M.stoneDark, 1.15, .6, .25); club.scale.set(1, .75, 1);
      box(g, .07, .07, .25, M.woodLight, 1.08, .6, .25).rotation.z = -.4;
    }
  }
  g.scale.setScalar(1 + tier * .045);
  return g;
}

function resourceFigure(kind, scale = 1) {
  const g = new THREE.Group();
  if (kind === 'wood') {
    cyl(g, .32, .42, 3.2, 8, M.wood, 0, 1.6, 0);
    cone(g, 1.1, 2.6, 9, Math.random() > .5 ? M.leaf : M.leaf2, 0, 3.1, 0);
    cone(g, .8, 2.0, 9, M.leaf, 0, 4.5, 0);
    sphere(g, .24, M.crop, .55, 1.9, .4); sphere(g, .22, M.crop, -.55, 1.9, -.4);
  } else if (kind === 'food') {
    box(g, 2.1, .12, 2.1, M.crop, 0, .06, 0);
    for (let i = -1; i <= 1; i++) box(g, 1.7, .24, .5, M.hay, 0, .18, i * .75);
    cyl(g, .18, .22, 2.4, 6, M.woodLight, .9, 1.2, .3);
    cyl(g, .18, .22, 2.4, 6, M.woodLight, -.9, 1.2, -.3);
    sphere(g, .34, M.crop, .3, .75, .4); sphere(g, .3, M.crop, -.4, .75, -.5);
  } else if (kind === 'gold' || kind === 'stone') {
    const isGold = kind === 'gold';
    cone(g, 1.4, 1.6, 7, isGold ? M.goldBright : M.stoneDark, 0, .8, 0);
    box(g, .8, .9, .18, isGold ? M.goldBright : M.stone, 0, .35, 1.1);
    for (let i = 0; i < 4; i++) sphere(g, .22, isGold ? M.goldBright : M.stone, Math.cos(i * 1.57) * .78, .42, Math.sin(i * 1.57) * .78);
    for (let i = 0; i < 3; i++) box(g, .34, .2, .34, isGold ? M.goldBright : M.stone, .6 + i * .25, .18, .6 + i * .25);
  } else if (kind === 'iron') {
    cone(g, 1.3, 1.7, 6, M.stoneDark, 0, .85, 0);
    for (let i = 0; i < 6; i++) box(g, .36, .32, .36, M.iron, Math.cos(i * 1.04) * .72, .48, Math.sin(i * 1.04) * .72);
    box(g, .42, .5, .42, M.iron, .85, .28, .85);
  } else if (kind === 'crystal') {
    cyl(g, 1.05, 1.25, 1.1, 8, M.stone, 0, .55, 0);
    cyl(g, .6, .8, 1.4, 8, M.stoneDark, 0, 1.75, 0);
    const c = cone(g, .55, 2.2, 6, M.crystalGlow, 0, 3.4, 0);
    for (let i = 0; i < 3; i++) cone(g, .26, 1.1, 5, M.crystalGlow, Math.cos(i * 2.1) * 1.15, .55, Math.sin(i * 2.1) * 1.15);
  }
  g.scale.setScalar(scale);
  return g;
}

// ---------- HEROES ----------

function heroFigure(key = 'aldric', scale = 1, mounted = true) {
  const g = new THREE.Group();
  const pal = {
    aldric: { armor: 0x366da8, armor2: 0x20446c, cloth: 0xa6302a, skin: 0xf0c79f, hair: 0x3b2b23, trim: 0xf1cf76 },
    rowan:  { armor: 0x2f7d52, armor2: 0x1a4a32, cloth: 0x1f4b36, skin: 0xf2d2b0, hair: 0x9d4f2b, trim: 0xe9d28a },
    shadow: { armor: 0x41466d, armor2: 0x252944, cloth: 0x202940, skin: 0xdfba98, hair: 0x242638, trim: 0xb6c6d8 }
  }[key] || pal.aldric;
  const am = mat(pal.armor, { metalness: .35, roughness: .5 }), am2 = mat(pal.armor2);
  const cm = mat(pal.cloth), skin = mat(pal.skin);
  const y = mounted ? .72 : 0;
  if (mounted) {
    cyl(g, .42, .42, 1.15, 8, M.wood, 0, .64, 0);
    for (const [x, z] of [[-.17, .36], [.17, .36], [-.17, -.36], [.17, -.36]]) cyl(g, .12, .12, .55, 6, M.dark, x, .32, z);
    box(g, .5, .1, .55, cm, 0, .88, -.04);
  }
  cyl(g, .26, .32, .8, 8, am, 0, y + .58, 0);
  const chest = box(g, .42, .52, .34, am, 0, y + .95, 0); chest.scale.z = .75;
  const cape = box(g, .56, .9, .07, cm, 0, y + .98, -.26); cape.rotation.x = .16; cape.castShadow = false; g.userData.cape = cape;
  box(g, .16, .52, .06, am2, .24, y + .8, .1); box(g, .16, .52, .06, am2, -.24, y + .8, .1);
  sphere(g, .24, skin, 0, y + 1.28, 0);
  if (key === 'aldric') {
    cyl(g, .28, .28, .18, 10, M.goldBright, 0, y + 1.48, 0);
    for (let i = 0; i < 6; i++) cone(g, .07, .2, 4, M.goldBright, Math.cos(i * 1.04) * .24, y + 1.66, Math.sin(i * 1.04) * .24);
    box(g, .34, .1, .08, M.goldBright, .42, y + 1.02, .06); box(g, .34, .1, .08, M.goldBright, -.42, y + 1.02, .06);
  } else if (key === 'rowan') {
    cone(g, .32, .5, 8, cm, 0, y + 1.52, 0);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 7, 14, Math.PI * 1.3), M.woodLight);
    bow.position.set(.42, y + .95, .1); bow.rotation.y = Math.PI / 2; bow.castShadow = true; g.add(bow);
    box(g, .14, .6, .14, M.wood, -.34, y + .95, -.14);
  } else {
    cone(g, .34, .52, 8, cm, 0, y + 1.54, 0);
    for (const x of [-.34, .34]) box(g, .07, .6, .07, M.iron, x, y + .88, .12);
    box(g, .46, .1, .12, cm, 0, y + 1.05, -.1);
  }
  g.scale.setScalar(scale);
  return g;
}

// ---------- SPRITES ----------

function barSprite(width = 3) {
  const c = document.createElement('canvas'); c.width = 360; c.height = 104;
  const tex = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(width, width * .285, 1); s.renderOrder = 9;
  const update = (label, pct) => {
    const x = c.getContext('2d'); x.clearRect(0, 0, 360, 104);
    x.fillStyle = 'rgba(16,32,24,.92)'; x.strokeStyle = '#e7ca72'; x.lineWidth = 4;
    x.beginPath(); x.roundRect(8, 8, 344, 88, 16); x.fill(); x.stroke();
    x.fillStyle = '#f3e6b2'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.fillText(label, 180, 46);
    x.fillStyle = '#142519'; x.beginPath(); x.roundRect(26, 62, 308, 24, 10); x.fill();
    const g = x.createLinearGradient(26, 0, 334, 0); g.addColorStop(0, '#d4ad42'); g.addColorStop(1, '#f8e68e');
    x.fillStyle = g; x.beginPath(); x.roundRect(26, 62, Math.max(10, 308 * Math.min(1, pct)), 24, 10); x.fill();
    tex.needsUpdate = true;
  };
  update('', 0);
  return { sprite: s, update };
}
function badgeSprite(text, bg = '#7a3427') {
  const c = document.createElement('canvas'); c.width = c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.roundRect(6, 14, 100, 84, 18); x.fill();
  x.strokeStyle = '#f2d888'; x.lineWidth = 5; x.stroke();
  x.fillStyle = '#fff5cf'; x.font = 'bold 36px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 56, 58);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  s.scale.set(1.6, 1.25, 1); s.renderOrder = 8; return s;
}

function tree(x, z, s = 1, scene) {
  const g = new THREE.Group();
  cyl(g, .18 * s, .28 * s, 1.7 * s, 8, M.wood, 0, .85 * s, 0);
  cone(g, 1.15 * s, 2.2 * s, 9, Math.random() > .5 ? M.leaf : M.leaf2, 0, 2.5 * s, 0);
  cone(g, .8 * s, 1.7 * s, 9, M.leaf, 0, 3.4 * s, 0);
  g.position.set(x, 0, z); scene.add(g); return g;
}
function soldier(type = 'militia') {
  const g = new THREE.Group();
  const isCav = type === 'cavalry';
  const y = isCav ? .55 : 0;
  const bodyColor = type === 'guard' ? M.shield : type === 'cavalry' ? M.red : type === 'archer' ? M.leaf2 : M.blue;
  if (isCav) {
    box(g, .44, .44, 1.0, M.wood, 0, .54, 0);
    for (const [x, z] of [[-.17, .36], [.17, .36], [-.17, -.36], [.17, -.36]]) box(g, .13, .52, .13, M.dark, x, .27, z);
    box(g, .17, .44, .17, M.dark, 0, .92, .37);
  }
  cyl(g, .21, .26, .72, 7, bodyColor, 0, y + .58, 0);
  sphere(g, .21, M.white, 0, y + 1.08, 0);
  cone(g, .27, .28, 7, type === 'guard' ? M.goldBright : M.iron, 0, y + 1.32, 0);
  if (type === 'archer') box(g, .06, .7, .06, M.woodLight, .3, y + .74, .12);
  else if (type === 'guard') box(g, .11, .58, .42, M.goldBright, -.32, y + .7, .09);
  else box(g, .06, .75, .06, M.iron, .3, y + .82, .06);
  return g;
}

function makeBuilding(type, level) {
  const g = new THREE.Group();
  if (type === 'townhall') {
    box(g, 6.2, 3.8, 5.2, M.stone, 0, 1.9, 0);
    box(g, 6.6, .4, 5.6, M.stoneDark, 0, 3.85, 0);
    for (const [x, z] of [[-2.9, -2.3], [2.9, -2.3], [-2.9, 2.3], [2.9, 2.3]]) {
      cyl(g, .8, .9, 4.8, 9, M.stone, x, 2.35, z);
      cone(g, 1.25, 1.8, 9, M.roof, x, 5.45, z);
      box(g, 1.5, .32, 1.5, M.stoneDark, x, 4.9, z);
    }
    box(g, 3.5, 2.8, 2.8, M.stone, 0, 5.3, 0);
    cone(g, 2.75, 2.3, 4, M.roof2, 0, 7.4, 0).rotation.y = Math.PI / 4;
    box(g, 1.4, 1.6, .22, M.dark, 0, .82, 2.62);
    const flag = box(g, .09, 1.9, .09, M.wood, 0, 9.1, 0);
    const banner = box(g, 1.0, .6, .06, M.blue, .52, 9.65, 0); g.userData.banner = banner;
    for (let i = -2; i <= 2; i++) { box(g, .55, .5, .55, M.stone, i * 1.4, 4.15, 2.65); box(g, .55, .5, .55, M.stone, i * 1.4, 4.15, -2.65); }
  } else if (type === 'barracks') {
    box(g, 4, 1.9, 3, M.stone, 0, .95, 0);
    cone(g, 3, 1.6, 4, M.roof2, 0, 2.6, 0).rotation.y = Math.PI / 4;
    box(g, 1, 1.2, .16, M.dark, 0, .6, 1.5);
    const b = box(g, .95, .6, .06, M.red, -1.4, 3.35, 1.52); g.userData.banner = b;
    for (const x of [1.7, 2.4]) box(g, .11, 1.15, .11, M.wood, x, .6, 1.2);
    box(g, 3, .04, 1.8, M.sand, 0, .03, 2.3);
  } else if (type === 'farm') {
    box(g, 3.8, .1, 3.8, mat(0x8b6b3c), 0, .05, 0);
    for (let i = -1; i <= 1; i++) box(g, 3.4, .24, .6, M.crop, 0, .17, i * 1.05);
    box(g, 1.7, 1.3, 1.5, M.woodLight, -2.1, .65, -1.3);
    cone(g, 1.3, .85, 4, M.roof, -2.1, 1.7, -1.3).rotation.y = Math.PI / 4;
    sphere(g, .42, M.hay, 1.7, .42, -1.3); sphere(g, .34, M.hay, 1.25, .33, -1.75);
  } else if (type === 'lumber') {
    box(g, 2.4, 1.45, 2, M.wood, -.8, .72, -.8);
    cone(g, 1.75, 1, 4, M.roof2, -.8, 1.9, -.8).rotation.y = Math.PI / 4;
    for (let i = 0; i < 4; i++) cyl(g, .22, .22, 2, 8, M.woodLight, 1 + i * .42, .22, .65).rotation.z = Math.PI / 2;
    cyl(g, .55, .65, .8, 10, M.stoneDark, 1.7, .4, -1.1);
  } else if (type === 'mine') {
    cone(g, 2, 1.9, 8, M.stoneDark, 0, .95, 0);
    box(g, 1.2, 1.1, .3, M.dark, 0, .55, 1.75);
    for (const x of [-.6, .6]) box(g, .18, 1.3, .18, M.wood, x, .65, 1.95);
    box(g, 1.5, .2, .2, M.wood, 0, 1.32, 1.95);
    for (let i = 0; i < 3; i++) sphere(g, .24, M.goldBright, .8 + i * .38, .24, .9 - i * .22);
  } else if (type === 'quarry') {
    box(g, 3.2, .6, 3.2, M.stoneDark, 0, .3, 0);
    box(g, 2.2, .5, 2.2, M.stone, 0, .65, 0);
    box(g, 1.3, .45, 1.3, M.stoneDark, -.45, 1, -.45);
    box(g, .8, .8, .8, M.stone, 1.65, .4, 1.25);
    box(g, .8, .8, .8, M.stone, 1.65, 1.2, 1.25);
  } else if (type === 'foundry') {
    box(g, 3, 1.6, 2.5, M.stoneDark, 0, .8, 0);
    box(g, 1.3, 1, .3, M.iron, 0, .5, 1.3);
    box(g, 1.1, .5, .5, M.emberGlow, 0, .5, 1.32);
    cyl(g, .4, .5, 2.5, 8, M.stone, -1, 1.25, -.6);
    box(g, 1.5, .6, 1, M.iron, 1.5, .3, .7);
    for (let i = 0; i < 4; i++) box(g, 1, .14, .14, M.iron, 1.5, .7 + i * .16, .7);
  } else if (type === 'crystal') {
    cyl(g, 1.25, 1.5, 1.4, 8, M.stone, 0, .7, 0);
    cyl(g, .8, 1, 1.7, 8, M.stoneDark, 0, 2.1, 0);
    const c = cone(g, .7, 2.4, 6, M.crystalGlow, 0, 3.7, 0);
    for (let i = 0; i < 4; i++) cone(g, .3, 1.2, 5, M.crystalGlow, Math.cos(i * 1.57) * 1.35, .7, Math.sin(i * 1.57) * 1.35);
  } else if (type === 'cottage') {
    box(g, 1.9, 1.25, 1.8, M.woodLight, 0, .62, 0);
    cone(g, 1.55, 1.1, 4, M.roof, 0, 1.75, 0).rotation.y = Math.PI / 4;
    box(g, .36, .75, .36, M.stoneDark, .55, 1.9, -.45);
    box(g, .42, .55, .11, M.dark, 0, .32, .9);
  } else if (type === 'roost') {
    cyl(g, 1.9, 2.2, 1.4, 10, M.stoneDark, 0, .7, 0);
    cyl(g, 1.35, 1.65, 2.9, 10, M.stone, 0, 2.7, 0);
    cyl(g, 2, 2, .4, 10, M.stoneDark, 0, 4.2, 0);
    for (let i = 0; i < 3; i++) cyl(g, .2, .28, 1.7, 6, M.wood, Math.cos(i * 2.1) * 1.45, 5, Math.sin(i * 2.1) * 1.45);
    const nest = new THREE.Mesh(new THREE.TorusGeometry(1.15, .32, 8, 16), M.wood);
    nest.rotation.x = Math.PI / 2; nest.position.y = 4.6; g.add(nest);
    sphere(g, .4, M.emberGlow, -.4, 4.75, .1); sphere(g, .36, M.crystalGlow, .45, 4.75, -.18);
    const perched = dragonMesh('wyrmling', .48); perched.position.set(0, 6.2, 0); g.add(perched);
    g.userData.perched = perched;
  } else if (type === 'research') {
    cyl(g, 1.95, 2.15, .6, 12, M.stone, 0, .3, 0);
    cyl(g, 1.5, 1.65, 2.8, 12, M.stone, 0, 2, 0);
    const dome = sphere(g, 1.55, M.blue, 0, 3.3, 0); dome.scale.y = .78;
    cyl(g, .14, .14, 1.7, 6, M.goldBright, 0, 4.85, 0);
    sphere(g, .36, M.goldBright, 0, 5.75, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.82, .08, 9, 22), M.goldBright);
    ring.position.set(0, 4.85, 0); ring.rotation.x = 1.15; g.add(ring);
    for (let i = 0; i < 4; i++) cyl(g, .22, .28, 2, 7, M.stone, Math.cos(i * 1.57) * 1.6, 1, Math.sin(i * 1.57) * 1.6);
  } else if (type === 'tower') {
    cyl(g, .95, 1.15, 4.2, 9, M.stone, 0, 2.1, 0);
    cyl(g, 1.25, 1.25, .4, 9, M.stoneDark, 0, 4.3, 0);
    cone(g, 1.6, 1.7, 9, M.roof, 0, 5.25, 0);
    box(g, .09, 1.7, .09, M.wood, 0, 6.5, 0);
    const b = box(g, .75, .5, .06, M.blue, .4, 6.85, 0); g.userData.banner = b;
  }
  if (level > 1) {
    for (let i = 0; i < Math.min(level - 1, 4); i++) {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.16), M.goldBright);
      gem.position.set(-.5 + i * .36, type === 'townhall' ? 8 : 3.6, 0);
      g.add(gem);
    }
  }
  return g;
}

// ---------- WORLD SCENE ----------

export class World3D {
  constructor(canvas, game, callbacks) {
    this.game = game; this.cb = callbacks;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.sunK = this.makeSun(); this.sunA = this.makeSun();

    this.kingdom = this.buildKingdom();
    this.atlas = this.buildAtlas();
    this.view = 'kingdom';
    this.kAngle = .72; this.kZoom = 40;
    this.aPan = new THREE.Vector2(0, .4); this.aZoom = 52;

    this.camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 220);
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.bindInput(canvas);
    this.resize(); this.updateCamera();
    addEventListener('resize', () => this.resize());
  }
  makeSun() {
    const l = new THREE.DirectionalLight(0xffe8b8, 2.2);
    l.position.set(-16, 24, 12); l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.camera.left = -28; l.shadow.camera.right = 28;
    l.shadow.camera.top = 28; l.shadow.camera.bottom = -28;
    return l;
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight, false);
  }
  setView(v) { this.view = v; this.updateCamera(); }
  updateCamera() {
    if (this.view === 'kingdom') {
      const z = this.kZoom * (1 + Math.max(0, 1 - this.camera.aspect) * .55);
      this.camera.position.set(z * Math.cos(this.kAngle), z * .92, z * Math.sin(this.kAngle));
      this.camera.lookAt(0, 1.6, 0);
    } else {
      this.camera.position.set(this.aPan.x, this.aZoom, this.aPan.y + this.aZoom * .52);
      this.camera.lookAt(this.aPan.x, 0, this.aPan.y);
    }
  }
  flyTo(x, z, zoom = 36) {
    this.aPan.set(x, z); this.aZoom = zoom; this.updateCamera();
  }
  bindInput(canvas) {
    let down = false, sx = 0, sy = 0, moved = 0, pinch = 0;
    const pts = new Map();
    const pinchDist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    canvas.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { pinch = pinchDist(); down = false; return; }
      down = true; sx = e.clientX; sy = e.clientY; moved = 0; canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const d = pinchDist();
        if (pinch > 0) {
          const k = pinch / Math.max(1, d);
          if (this.view === 'kingdom') this.kZoom = Math.max(18, Math.min(56, this.kZoom * k));
          else this.aZoom = Math.max(22, Math.min(80, this.aZoom * k));
          this.updateCamera();
        }
        pinch = d; return;
      }
      if (down) {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = e.clientX; sy = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        if (this.view === 'kingdom') this.kAngle -= dx * .0055;
        else { this.aPan.x = Math.max(-28, Math.min(28, this.aPan.x - dx * .04)); this.aPan.y = Math.max(-24, Math.min(24, this.aPan.y - dy * .04)); }
        this.updateCamera();
      } else this.hover(e);
    });
    const lift = e => {
      pts.delete(e.pointerId); pinch = 0;
      if (down && moved < 7) this.click(e);
      down = false;
    };
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = 0; down = false; });
    canvas.addEventListener('wheel', e => {
      if (this.view === 'kingdom') this.kZoom = Math.max(18, Math.min(54, this.kZoom + e.deltaY * .02));
      else this.aZoom = Math.max(22, Math.min(80, this.aZoom + e.deltaY * .022));
      this.updateCamera();
    }, { passive: true });
  }
  pick(e, targets) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObjects(targets, true);
  }
  hover(e) {
    if (this.view !== 'atlas') return;
    const hits = this.pick(e, this.nodeHitboxes);
    const id = hits.length ? hits[0].object.userData.nodeId : null;
    if (id !== this.hovered) { this.hovered = id; this.renderer.domElement.style.cursor = id ? 'pointer' : 'grab'; }
  }
  click(e) {
    if (this.view === 'atlas') {
      const hits = this.pick(e, this.nodeHitboxes);
      const id = hits.length ? hits[0].object.userData.nodeId : null;
      this.cb.onNodeClick?.(id);
    } else {
      const hits = this.pick(e, this.buildingHitboxes);
      if (hits.length) {
        let o = hits[0].object; while (o && !o.userData.buildType) o = o.parent;
        if (o) this.cb.onBuildingClick?.(o.userData.buildType);
      }
    }
  }

  // ---------- KINGDOM ----------
  buildKingdom() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x9dbb74); s.fog = new THREE.Fog(0x9dbb74, 64, 122);
    s.add(new THREE.HemisphereLight(0xfff3d0, 0x4f6b45, 2)); s.add(this.sunK);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), M.grass);
    gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; s.add(gnd);
    for (let i = 0; i < 45; i++) {
      const x = -22 + Math.random() * 44, z = -22 + Math.random() * 44;
      if (Math.abs(x) < 4 || Math.abs(z) < 4) continue;
      const p = new THREE.Mesh(new THREE.CircleGeometry(1 + Math.random() * 1.6, 9), M.grass2);
      p.rotation.x = -Math.PI / 2; p.position.set(x, .016, z); p.receiveShadow = true; s.add(p);
    }
    const pond = new THREE.Mesh(new THREE.CircleGeometry(3.6, 22), mat(0x4b8da8, { roughness: .25, metalness: .1 }));
    pond.rotation.x = -Math.PI / 2; pond.position.set(-16, .03, -12); s.add(pond);
    const r1 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 32), M.sand); r1.rotation.x = -Math.PI / 2; r1.position.y = .03; r1.receiveShadow = true; s.add(r1);
    const r2 = new THREE.Mesh(new THREE.PlaneGeometry(32, 3.4), M.sand); r2.rotation.x = -Math.PI / 2; r2.position.y = .031; r2.receiveShadow = true; s.add(r2);
    // outer wall with 4 corner towers
    for (const d of [-14, 14]) {
      for (let i = -12; i <= 12; i += 2.4) {
        if (Math.abs(i) < 2.6) continue;
        box(s, 2.4, 1.3, .8, M.stone, i, .66, d);
        box(s, 2.4, 1.3, .8, M.stone, d, .66, i);
      }
    }
    for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) {
      cyl(s, 1.2, 1.35, 2.8, 10, M.stone, x, 1.4, z);
      cone(s, 1.7, 1.5, 10, M.roof, x, 3.4, z);
      const b = box(s, .5, .06, .06, M.goldBright, x * .3, 3.85, z * .3); b.rotation.y = Math.PI / 4;
    }
    // perimeter forest & rocks
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, r = 16.5 + Math.random() * 11;
      tree(Math.cos(a) * r, Math.sin(a) * r, .85 + Math.random() * .5, s);
    }
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, r = 15.5 + Math.random() * 7;
      sphere(s, .3 + Math.random() * .22, M.stoneDark, Math.cos(a) * r, .24, Math.sin(a) * r);
    }
    for (let i = 0; i < 3; i++) {
      const cg = new THREE.Group();
      for (let k = 0; k < 3; k++) sphere(cg, 1 + k * .18, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }), k * 1.1, 0, 0);
      cg.position.set(-20 + i * 12, 14 + (i % 2) * 2, -18 - (i % 3) * 4); s.add(cg);
    }
    // center keep + 4 towers (huge centerpiece)
    const keep = new THREE.Group();
    box(keep, 7, 4.2, 6, M.stone, 0, 2.1, 0);
    box(keep, 7.4, .45, 6.4, M.stoneDark, 0, 4.25, 0);
    for (const [x, z] of [[-3.3, -2.7], [3.3, -2.7], [-3.3, 2.7], [3.3, 2.7]]) {
      cyl(keep, .9, 1.05, 5, 10, M.stone, x, 4.5, z);
      cone(keep, 1.4, 2, 10, M.roof, x, 7.6, z);
      box(keep, 1.6, .35, 1.6, M.stoneDark, x, 7, z);
    }
    box(keep, 3.8, 3, 3.8, M.stone, 0, 5.9, 0);
    cone(keep, 2.9, 2.6, 4, M.roof2, 0, 8.2, 0).rotation.y = Math.PI / 4;
    box(keep, 1.5, 1.7, .24, M.dark, 0, .9, 3.02);
    const keepFlag = box(keep, .1, 2.1, .1, M.wood, 0, 10.2, 0);
    const keepBanner = box(keep, 1.1, .65, .07, M.blue, .56, 10.7, 0);
    keep.userData.buildType = 'townhall'; keep.userData.pop = 0; keep.userData.banner = keepBanner;
    this.keepGroup = keep; s.add(keep);
    // training yard front of keep
    const yard = new THREE.Group(); yard.position.set(0, 0, -7.2); s.add(yard);
    const dirt = new THREE.Mesh(new THREE.CircleGeometry(4.6, 24), mat(0xb89a6c));
    dirt.rotation.x = -Math.PI / 2; dirt.position.y = .04; dirt.receiveShadow = true; yard.add(dirt);
    const rim = new THREE.Mesh(new THREE.RingGeometry(4.45, 4.75, 30), mat(0x8d7a56));
    rim.rotation.x = -Math.PI / 2; rim.position.y = .05; yard.add(rim);
    for (const [x, z] of [[-3.9, -3], [3.9, -3], [-3.9, 3], [3.9, 3]]) {
      cyl(yard, .11, .13, 2.9, 6, M.wood, x, 1.45, z);
      box(yard, .85, .55, .07, M.blue, x + (x < 0 ? .43 : -.43), 2.4, z);
    }
    cyl(yard, .13, .15, 1.8, 6, M.wood, 4, .9, 0);
    box(yard, .62, .9, .26, M.hay, 4, 1.7, 0);
    box(yard, .11, 1.25, .11, M.wood, 4, 1.37, .35);
    this.trainingBar = barSprite(3.6); this.trainingBar.sprite.position.set(0, 4.2, -7.2); s.add(this.trainingBar.sprite);
    this.buildingRoot = new THREE.Group(); s.add(this.buildingRoot);
    this.soldierRoot = new THREE.Group(); s.add(this.soldierRoot);
    this.heroRoot = new THREE.Group(); s.add(this.heroRoot);
    this.rebuildBuildings(); this.rebuildSoldiers(); this.rebuildHero();
    return s;
  }

  rebuildBuildings() {
    while (this.buildingRoot.children.length) this.buildingRoot.remove(this.buildingRoot.children[0]);
    this.buildingHitboxes = this.keepGroup ? [this.keepGroup] : [];
    for (const b of this.game.data.buildings) {
      const g = makeBuilding(b.type, b.level);
      if (b.slot === -1) g.position.set(0, 0, 0);
      else { const p = SLOTS[b.slot]; if (!p) continue; g.position.set(p.x, 0, p.z); }
      g.userData.buildType = b.type;
      g.scale.setScalar(.01); g.userData.pop = 0;
      this.buildingRoot.add(g); this.buildingHitboxes.push(g);
    }
  }
  popBuilding(type) {
    const g = this.buildingHitboxes.find(o => o.userData.buildType === type);
    if (g) g.userData.pop = .01; else this.rebuildBuildings();
  }
  rebuildSoldiers() {
    while (this.soldierRoot.children.length) this.soldierRoot.remove(this.soldierRoot.children[0]);
    const t = this.game.data.troops, list = [];
    for (const type of TROOP_ORDER) {
      const n = Math.min(Math.ceil((t[type] || 0) / 3), 9);
      for (let i = 0; i < n; i++) list.push(type);
    }
    this.soldierUnits = [];
    list.slice(0, 30).forEach((type, i) => {
      const s = soldier(type);
      const row = Math.floor(i / 7), col = i % 7;
      const bx = -3.5 + col * 1.08, bz = 4.6 + row * 1.15;
      s.position.set(bx, 0, bz);
      s.userData = { bx, bz, phase: Math.random() * 6.28 };
      this.soldierRoot.add(s); this.soldierUnits.push(s);
    });
    this.dragonUnits = [];
    const dlist = [];
    for (const type of DRAGON_ORDER) for (let i = 0; i < Math.min(t[type] || 0, 3); i++) dlist.push(type);
    dlist.slice(0, 8).forEach((type, i) => {
      const d = dragonMesh(type, type === 'elder' ? 1.15 : type === 'frostdrake' ? .95 : .75);
      d.userData = { phase: (i / dlist.length) * Math.PI * 2 + .4, radius: 5 + (i % 3) * 1.6, height: 8 + (i % 3) * 1.3, speed: .4 + (i % 2) * .09 };
      this.soldierRoot.add(d); this.dragonUnits.push(d);
    });
  }
  rebuildHero() {
    while (this.heroRoot.children.length) this.heroRoot.remove(this.heroRoot.children[0]);
    const key = this.game.data.activeHero, h = this.game.data.heroes[key];
    const fig = heroFigure(key, 1.2, false); fig.position.set(0, 0, 7.6); fig.rotation.y = Math.PI;
    this.heroRoot.add(fig); this.heroStand = fig;
    const badge = badgeSprite(`Lv.${h.level}`, '#1c3a56'); badge.position.set(0, 2.8, 7.6); badge.scale.set(2.1, .85, 1);
    this.heroRoot.add(badge); this.heroBadge = badge;
  }

  // ---------- ATLAS ----------
  buildAtlas() {
    const s = new THREE.Scene();
    this.atlas = s;
    s.background = new THREE.Color(0x86ad82); s.fog = new THREE.Fog(0x86ad82, 72, 135);
    s.add(new THREE.HemisphereLight(0xfff3d0, 0x486b48, 2.1)); s.add(this.sunA);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(0x6e965a));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
    for (let i = 0; i < 45; i++) {
      const x = -22 + Math.random() * 44, z = -22 + Math.random() * 44;
      const p = new THREE.Mesh(new THREE.CircleGeometry(1.1 + Math.random() * 2.2, 9), i % 2 ? M.grass2 : mat(0x5c8450));
      p.rotation.x = -Math.PI / 2; p.position.set(x, .014, z); p.receiveShadow = true; s.add(p);
    }
    const pts = [];
    for (let i = -22; i <= 22; i += 5) { pts.push(i, .03, -22, i, .03, 22, -22, .03, i, 22, .03, i); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    s.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xe2ecd0, transparent: true, opacity: .18 })));
    const border = [[-21, -21], [21, -21], [21, 21], [-21, 21], [-21, -21]].flatMap((p, i, arr) => i ? [arr[i - 1][0], .07, arr[i - 1][1], p[0], .07, p[1]] : []);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(border, 3));
    s.add(new THREE.Line(bg, new THREE.LineBasicMaterial({ color: 0xe7d393, transparent: true, opacity: .45 })));
    const shore = new THREE.Mesh(new THREE.CircleGeometry(4.8, 26), M.sand);
    shore.rotation.x = -Math.PI / 2; shore.position.set(-9, .016, 9.5); s.add(shore);
    const lake = new THREE.Mesh(new THREE.CircleGeometry(4, 26), mat(0x3f8fae, { roughness: .25, metalness: .15 }));
    lake.rotation.x = -Math.PI / 2; lake.position.set(-9, .02, 9.5); s.add(lake);
    const riverPts = [[-22, 17], [-15, 16.5], [-8, 17.8], [0, 18.8], [8, 18], [15, 16.8], [22, 17.2]];
    for (let i = 0; i < riverPts.length - 1; i++) {
      const [x1, z1] = riverPts[i], [x2, z2] = riverPts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      for (const [w, y, m] of [[3, .018, M.sand], [2.1, .024, mat(0x3f8fae, { roughness: .25 })]]) {
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(w, len + .3), m);
        seg.rotation.x = -Math.PI / 2; seg.rotation.z = Math.atan2(x2 - x1, z2 - z1);
        seg.position.set((x1 + x2) / 2, y, (z1 + z2) / 2); s.add(seg);
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, r = 19 + Math.random() * 6;
      const hill = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 1.7, 10, 7), mat(0x6b8c53));
      hill.scale.set(1.5, .5, 1.3); hill.position.set(Math.cos(a) * r, .25, Math.sin(a) * r); hill.receiveShadow = true; s.add(hill);
    }
    for (const [x, z, h] of [[-22, -21, 4.6], [-18, -22, 3.8], [22, -20, 5], [24, -16, 4.2], [22, 21, 4.2], [-22, 20, 3.6]]) {
      cone(s, 2.6, h, 7, mat(0x8c9590), x, h / 2, z);
      cone(s, 1, h * .38, 7, M.white, x, h * .86, z);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + .3, r = 18.5 + Math.random() * 3;
      for (let k = 0; k < 3; k++) tree(Math.cos(a) * r + (k - 1) * 1, Math.sin(a) * r + (k % 2) * .9, .9 + Math.random() * .4, s);
    }
    this.atlasClouds = [];
    for (let i = 0; i < 4; i++) {
      const cg = new THREE.Group();
      for (let k = 0; k < 3; k++) sphere(cg, .95 + k * .15, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4 }), k * 1.1, 0, 0);
      cg.position.set(-18 + i * 11, 12 + (i % 2) * 2, -16 - (i % 3) * 4); s.add(cg); this.atlasClouds.push(cg);
    }
    this.waterMat = mat(0x3f8fae, { roughness: .25, metalness: .15 });
    this.roadMat = mat(0xc4a97a); this.roadEdge = mat(0xa48b60);
    this.nodeRoots = {}; this.nodeRings = {}; this.nodeHitboxes = []; this.marchRoot = new THREE.Group();
    const home = makeBuilding('townhall', 2); home.scale.setScalar(.66); s.add(home);
    const hring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3, 36), new THREE.MeshBasicMaterial({ color: 0x6bc4ff, side: THREE.DoubleSide }));
    hring.rotation.x = -Math.PI / 2; hring.position.y = .05; s.add(hring);
    const hicon = iconSprite('🏰', '#1c3a56', 1.6); hicon.position.set(0, 5, 0); s.add(hicon);
    const homeHero = heroFigure(this.game.data.activeHero, .95, false);
    homeHero.position.set(2.3, 0, 1.8); s.add(homeHero); this.atlasHero = homeHero;
    this.buildNodes();
    this.buildMonsterFrontier(s);
    this.buildPlayerCastles(s);
    s.add(this.marchRoot);
    return s;
  }

  focusOn(x, z) { this.aPan.set(x, z); this.aZoom = 38; this.updateCamera(); }

  buildMonsterFrontier(s) {
    const g = new THREE.Group(); g.position.set(-7, 0, -13); s.add(g);
    cyl(g, 2.6, 3, .45, 10, mat(0x4b3e3a), 0, .22, 0);
    const lava = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.2, 26), new THREE.MeshBasicMaterial({ color: 0xff7a3c, side: THREE.DoubleSide, transparent: true, opacity: .7 }));
    lava.rotation.x = -Math.PI / 2; lava.position.y = .42; g.add(lava); this.monsterDais = lava;
    for (let i = 0; i < 6; i++) cone(g, .38, 1, 5, M.stoneDark, Math.cos(i * 1.04) * 2.5, .65, Math.sin(i * 1.04) * 2.5);
    this.monsterRoot = new THREE.Group(); g.add(this.monsterRoot);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 5, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 2.5; hit.userData.nodeId = '__monster'; g.add(hit); this.nodeHitboxes.push(hit); this.monsterHitbox = hit;
    this.refreshMonster();
  }
  refreshMonster() {
    if (!this.monsterRoot) return;
    while (this.monsterRoot.children.length) this.monsterRoot.remove(this.monsterRoot.children[0]);
    const lv = Math.min(30, this.game.data.monsterProgress + 1), M = MONSTERS[lv - 1];
    const fig = monsterFigure(lv); fig.position.y = .45; this.monsterRoot.add(fig); this.monsterFig = fig;
    const badge = badgeSprite(`Lv ${lv} · ${M.name.slice(0, 15)}`, M.tier >= 4 ? '#8d3528' : '#4a6332');
    badge.position.set(0, 3.4, 0); badge.scale.set(3.6, .95, 1); this.monsterRoot.add(badge);
    const ic = iconSprite(M.em, '#7a3427', 1.5); ic.position.set(0, 4.75, 0); this.monsterRoot.add(ic);
  }

  buildNodes() {
    for (const k in this.nodeRoots) this.atlas.remove(this.nodeRoots[k]);
    for (const k in this.nodeRings) delete this.nodeRings[k];
    this.nodeHitboxes = [];
    if (this.monsterHitbox) this.nodeHitboxes.push(this.monsterHitbox);
    if (this.playerHitboxes) this.nodeHitboxes.push(...this.playerHitboxes);
    if (this.roadGroup) this.atlas.remove(this.roadGroup);
    this.roadGroup = new THREE.Group(); this.atlas.add(this.roadGroup);
    for (const n of this.game.data.nodes) {
      const dx = n.x, dz = n.z, len = Math.hypot(dx, dz);
      for (const [w, y, m] of [[1.3, .024, this.roadEdge], [.85, .028, this.roadMat]]) {
        const road = new THREE.Mesh(new THREE.PlaneGeometry(w, len), m);
        road.rotation.x = -Math.PI / 2; road.rotation.z = Math.atan2(dx, dz);
        road.position.set(dx / 2, y, dz / 2); road.receiveShadow = true; this.roadGroup.add(road);
      }
      const g = new THREE.Group(); g.position.set(n.x, 0, n.z);
      if (n.kind === 'resource') {
        const rfig = resourceFigure(n.id === 'grove' ? 'wood' : n.id === 'vein' ? 'stone' : n.id === 'harvest' ? 'food' : n.id === 'ironridge' ? 'iron' : 'crystal', n.id === 'grove' || n.id === 'harvest' ? 1 : .85);
        g.add(rfig);
        if (n.id === 'grove') { for (let i = 0; i < 5; i++) tree(Math.cos(i * 1.25) * .95, Math.sin(i * 1.25) * .95, .9, g); }
        if (n.id === 'vein') { cone(g, 1.6, 1.7, 7, M.stoneDark, 0, .85, 0); for (let i = 0; i < 4; i++) sphere(g, .28, M.goldBright, Math.cos(i) * .9, .4, Math.sin(i) * .9); }
        if (n.id === 'ironridge') { cone(g, 1.6, 2, 7, M.stoneDark, 0, 1, 0); for (let i = 0; i < 6; i++) box(g, .38, .36, .38, M.iron, Math.cos(i * 1.04) * .88, .52, Math.sin(i * 1.04) * .88); }
        if (n.id === 'crystalcave') { cone(g, 1.6, 1.5, 8, M.stoneDark, 0, .75, 0); for (let i = 0; i < 5; i++) cone(g, .34, 1.3 + (i % 2) * .5, 6, M.crystalGlow, Math.cos(i * 1.25) * .82, .95, Math.sin(i * 1.25) * .82); }
      } else {
        const btype = n.dragon ? 'roost' : n.id === 'dragon' ? 'townhall' : n.id === 'bandits' || n.id === 'orc' ? 'barracks' : 'tower';
        const b = makeBuilding(btype, 1); b.scale.setScalar(.72); g.add(b);
        if (n.dragon) {
          const dt = dragonMesh(n.id === 'frost' ? 'frostdrake' : n.id === 'abyss' ? 'elder' : 'wyrmling', n.id === 'abyss' ? 1.1 : .9);
          dt.position.set(0, 5.1, 0); g.add(dt); g.userData.dragon = dt;
        }
      }
      const col = n.kind === 'resource' ? 0x7fe07a : n.captured ? 0x6bc4ff : 0xff8b4a;
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.35, 32), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: .92 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .045; g.add(ring); this.nodeRings[n.id] = ring;
      const ic = iconSprite(n.captured && n.kind === 'enemy' ? '🏴' : n.em, n.kind === 'resource' ? '#2d6334' : n.captured ? '#1c3a56' : '#7a3427', 1.7);
      ic.position.y = 4; g.add(ic);
      const lb = badgeSprite(`Lv.${n.level}`, n.kind === 'resource' ? '#2d6334' : n.captured ? '#1c3a56' : '#7a3427');
      lb.position.y = 5.7; lb.scale.setScalar(.9); g.add(lb);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 4.2, 14), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 2.1; hit.userData.nodeId = n.id; g.add(hit); this.nodeHitboxes.push(hit);
      this.atlas.add(g); this.nodeRoots[n.id] = g;
    }
  }

  buildPlayerCastles(s) {
    this.playerRoots = {}; this.playerHitboxes = [];
    for (const p of PLAYERS) {
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
      const keep = makeBuilding('townhall', 2); keep.scale.setScalar(.48); g.add(keep);
      cyl(g, .06, .06, 2.4, 6, M.wood, 1.15, 1.2, 0);
      box(g, .75, .45, .06, mat(p.color), 1.52, 2.05, 0);
      const b = badgeSprite(`${p.em} ${p.name.split(' ').pop()} Lv.${p.level}`, p.status === 'ONLINE' ? '#1c3a56' : '#6b5b35');
      b.position.y = 3.4; b.scale.set(2.6, .8, 1); g.add(b);
      sphere(g, .18, new THREE.MeshBasicMaterial({ color: p.dot }), -1.1, 3.2, 0);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 4.4, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 2.2; hit.userData.nodeId = 'player:' + p.id; g.add(hit); this.nodeHitboxes.push(hit); this.playerHitboxes.push(hit);
      s.add(g); this.playerRoots[p.id] = g;
    }
    this.visitorRoot = new THREE.Group(); s.add(this.visitorRoot);
    this.visitors = [];
    PLAYERS.filter(p => p.status === 'ONLINE').forEach((p, i) => {
      const vg = new THREE.Group();
      vg.add(heroFigure(i % 2 ? 'rowan' : 'shadow', .65, true));
      const s1 = soldier('cavalry'); s1.scale.setScalar(.6); s1.position.set(-.55, 0, -.5); vg.add(s1);
      const s2 = soldier('archer'); s2.scale.setScalar(.6); s2.position.set(.55, 0, -.5); vg.add(s2);
      box(vg, .52, .38, .06, mat(p.color), 0, 2.3, -.4);
      const ic = iconSprite(p.em, '#1c3a56', 1.15); ic.position.y = 3.1; vg.add(ic);
      this.visitorRoot.add(vg);
      this.visitors.push({ g: vg, from: { x: p.x, z: p.z }, offset: i * .52, speed: .05 + i * .008 });
    });
  }
  rebuildAtlasHero() {
    if (!this.atlas) return;
    if (this.atlasHero) this.atlas.remove(this.atlasHero);
    const h = heroFigure(this.game.data.activeHero, .95, false);
    h.position.set(2.3, 0, 1.8); this.atlas.add(h); this.atlasHero = h;
  }

  // ---------- RENDER ----------
  flap(d, t, phase = 0) {
    const ws = d?.userData?.wings; if (!ws) return;
    const a = .3 + Math.sin(t * 6.5 + phase) * .45;
    ws[0].rotation.z = a; ws[1].rotation.z = -a;
  }
  render(t, dt) {
    if (this.view === 'kingdom') {
      for (const g of this.buildingHitboxes) {
        if (g.userData.pop !== undefined && g.userData.pop < 1) {
          g.userData.pop = Math.min(1, g.userData.pop + dt * 2);
          const e = 1 - Math.pow(1 - g.userData.pop, 3);
          g.scale.setScalar(e * (1 + Math.sin(g.userData.pop * Math.PI) * .1));
        }
        if (g.userData.banner) g.userData.banner.rotation.y = Math.sin(t * 2.2 + g.position.x) * .16;
        if (g.userData.perched) this.flap(g.userData.perched, t * .65, g.position.x);
      }
      const mx = Math.sin(t * .52) * .6, mz = Math.cos(t * .52) * .35;
      for (const s of this.soldierUnits || []) {
        const u = s.userData;
        s.position.x = u.bx + mx + Math.sin(t * .9 + u.phase) * .07;
        s.position.z = u.bz + mz;
        s.position.y = Math.abs(Math.sin(t * 4 + u.phase)) * .07;
        s.rotation.y = Math.sin(t * .52) * .4;
      }
      if (this.heroStand) {
        this.heroStand.position.y = Math.abs(Math.sin(t * 2.5)) * .05;
        this.heroStand.rotation.y = Math.PI + Math.sin(t * .65) * .15;
        if (this.heroStand.userData.cape) this.heroStand.userData.cape.rotation.x = .16 + Math.sin(t * 2.1) * .1;
      }
      if (this.heroBadge) this.heroBadge.position.y = 2.8 + Math.sin(t * 1.9) * .1;
      for (const d of this.dragonUnits || []) {
        const u = d.userData, a = t * u.speed + u.phase;
        d.position.set(Math.cos(a) * u.radius, u.height + Math.sin(t * 1.6 + u.phase) * .5, Math.sin(a) * u.radius);
        d.rotation.y = -a; d.rotation.z = Math.sin(t * 1.6 + u.phase) * .14;
        this.flap(d, t, u.phase);
      }
      const q = this.game.data.queue[0];
      const key = q ? `${q.type}:${Math.round((1 - q.remaining / q.total) * 60)}` : 'idle';
      if (this.trainingBar && key !== this._barKey) {
        this._barKey = key;
        this.trainingBar.update(q ? `${UNIT_DEFS[q.type].em} Training ${UNIT_DEFS[q.type].name}` : '⚔️ Training Yard · Ready', q ? 1 - q.remaining / q.total : 1);
      }
    } else {
      for (const n of this.game.data.nodes) {
        const r = this.nodeRings[n.id]; if (!r) continue;
        r.material.color.setHex(n.kind === 'resource' ? 0x7fe07a : n.captured ? 0x6bc4ff : 0xff8b4a);
        r.material.opacity = (n.id === this.hovered ? .95 : .55) + Math.sin(t * 3 + n.id.length) * .15;
        r.scale.setScalar(n.id === this.hovered ? 1.12 : 1);
        const root = this.nodeRoots[n.id];
        if (root?.userData?.dragon) {
          root.userData.dragon.position.y = 5.1 + Math.sin(t * 1.7 + n.id.length) * .35;
          this.flap(root.userData.dragon, t, n.id.length);
        }
      }
      if (this.monsterFig) {
        this.monsterFig.position.y = .45 + Math.sin(t * 1.8) * .16;
        this.monsterFig.rotation.y = Math.sin(t * .42) * .4;
        this.flap(this.monsterFig, t, 1.4);
      }
      if (this.monsterDais) this.monsterDais.material.opacity = .6 + Math.sin(t * 3.2) * .25;
      if (this.atlasHero) this.atlasHero.position.y = Math.abs(Math.sin(t * 2.3)) * .05;
      for (const c of this.atlasClouds || []) { c.position.x += dt * .45; if (c.position.x > 24) c.position.x = -24; }
      if (this.waterMat) { const s2 = .3 + Math.sin(t * 1.3) * .07; this.waterMat.roughness = s2; }
      for (const v of this.visitors || []) {
        const p = (t * v.speed + v.offset) % 2, u = p <= 1 ? p : 2 - p;
        v.g.position.set(v.from.x * (1 - u), Math.sin(u * Math.PI) * .32, v.from.z * (1 - u));
        v.g.rotation.y = Math.atan2(-v.from.x, -v.from.z) + (p > 1 ? Math.PI : 0);
      }
      const sig = this.game.data.marches.map(m => m.id).join(',');
      if (sig !== this._marchSig) {
        this._marchSig = sig;
        while (this.marchRoot.children.length) this.marchRoot.remove(this.marchRoot.children[0]);
        for (const m of this.game.data.marches) {
          const target = m.kind === 'hunt' ? { x: -7, z: -13 } : this.game.data.nodes.find(x => x.id === m.to);
          if (!target) continue;
          const g = new THREE.Group();
          const hero = heroFigure(m.hero || this.game.data.activeHero, .9, true);
          hero.position.set(0, 0, .75); g.add(hero);
          const u1 = soldier('cavalry'); u1.scale.setScalar(.78); u1.position.set(-.7, 0, -.55); g.add(u1);
          const u2 = soldier('archer'); u2.scale.setScalar(.78); u2.position.set(.7, 0, -.55); g.add(u2);
          const hasDragon = m.kind !== 'gather' && DRAGON_ORDER.some(t => (m.troops[t] || 0) > 0);
          if (hasDragon) {
            const dt = dragonMesh(DRAGON_ORDER.find(t => (m.troops[t] || 0) > 0), .7);
            dt.position.set(0, 3.4, -.5); g.add(dt); g.userData.dragon = dt;
          }
          const icon = m.kind === 'gather' ? '📦' : m.kind === 'hunt' ? MONSTERS[m.level - 1].em : hasDragon ? '🐉' : '⚔️';
          const b = iconSprite(icon, m.kind === 'gather' ? '#1c4a34' : '#7a3427', 1.35);
          b.position.y = hasDragon ? 5.2 : 2.9; g.add(b);
          g.userData = { from: { x: 0, z: 0 }, to: { x: target.x, z: target.z }, march: m };
          this.marchRoot.add(g);
        }
      }
      for (const g of this.marchRoot.children) {
        const m = g.userData.march, p = Math.min(1, m.progress);
        const { from, to } = g.userData;
        g.position.set(from.x + (to.x - from.x) * p, Math.sin(p * Math.PI) * .55, from.z + (to.z - from.z) * p);
        g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
        if (g.userData.dragon) this.flap(g.userData.dragon, t, m.id);
      }
    }
    this.sunK.position.x = this.sunA.position.x = -16 + Math.sin(t * .03) * 3;
    this.renderer.render(this.view === 'kingdom' ? this.kingdom : this.atlas, this.camera);
  }
}
