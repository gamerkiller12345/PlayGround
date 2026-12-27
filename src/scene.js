import * as THREE from 'three';
import { SLOTS, TROOP_ORDER, DRAGON_ORDER, UNIT_DEFS, MONSTERS, PLAYERS } from './state.js';

const C = {
  grass: 0x729252, grass2: 0x83a55d, sand: 0xcbb082, stone: 0xb5b08c,
  stoneDark: 0x8d8a6a, roof: 0x8b4230, roof2: 0x65392c, wood: 0x6d4c2f,
  woodLight: 0xa27a4d, blue: 0x2f6fa8, gold: 0xe6c25b, leaf: 0x2d6139, leaf2: 0x3f7a45
};
const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...extra });
const M = {
  grass: mat(C.grass), grass2: mat(C.grass2), sand: mat(C.sand),
  stone: mat(C.stone), stoneDark: mat(C.stoneDark), roof: mat(C.roof),
  roof2: mat(C.roof2), wood: mat(C.wood), woodLight: mat(C.woodLight),
  blue: mat(C.blue), gold: mat(C.gold, { metalness: .25, roughness: .45 }),
  leaf: mat(C.leaf), leaf2: mat(C.leaf2), dark: mat(0x3c2b1d),
  crop: mat(0xd3b958), hay: mat(0xe0c46a), iron: mat(0x565e61, { metalness: .4 }),
  shield: mat(0x3c6ba1), red: mat(0xb84a3b), white: mat(0xf2ead0),
  ember: mat(0xc44b2b), emberGlow: new THREE.MeshBasicMaterial({ color: 0xff9a3c }),
  frost: mat(0x4a9fc0), frostGlow: new THREE.MeshBasicMaterial({ color: 0xa7f0ff }),
  royal: mat(0x7b4ba8), royalGlow: new THREE.MeshBasicMaterial({ color: 0xffd764 }),
  crystalGlow: new THREE.MeshStandardMaterial({ color: 0x6ee6ff, emissive: 0x28a8cc, emissiveIntensity: .65, roughness: .25, metalness: .2 })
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
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m);
  o.position.set(x, y, z); o.castShadow = true; g.add(o); return o;
}
function iconSprite(text, bg = '#27452f', size = 1.5) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#e7ca72'; x.lineWidth = 6; x.stroke();
  x.font = '72px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 64, 70);
  const tex = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(size, size, 1); s.renderOrder = 5;
  return s;
}

function barSprite(width = 2.6) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 96;
  const tex = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(width, width * .3, 1); s.renderOrder = 8;
  const update = (label, pct) => {
    const x = c.getContext('2d'); x.clearRect(0, 0, 320, 96);
    x.fillStyle = 'rgba(18,38,24,.9)'; x.strokeStyle = '#e7ca72'; x.lineWidth = 4;
    x.beginPath(); x.roundRect(6, 6, 308, 84, 14); x.fill(); x.stroke();
    x.fillStyle = '#f4e6b2'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.fillText(label, 160, 40);
    x.fillStyle = '#16291c'; x.beginPath(); x.roundRect(22, 54, 276, 20, 9); x.fill();
    const g = x.createLinearGradient(22, 0, 298, 0); g.addColorStop(0, '#d4ad42'); g.addColorStop(1, '#f8e68e');
    x.fillStyle = g; x.beginPath(); x.roundRect(22, 54, Math.max(8, 276 * Math.min(1, pct)), 20, 9); x.fill();
    tex.needsUpdate = true;
  };
  update('', 0);
  return { sprite: s, update };
}
function badgeSprite(text, bg = '#7a3427') {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.roundRect(6, 18, 84, 58, 16); x.fill();
  x.strokeStyle = '#f2d888'; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#fff5cf'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 48, 48);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  s.scale.set(1.35, 1.35, 1); s.renderOrder = 7; return s;
}
function tree(x, z, s = 1, scene) {
  const g = new THREE.Group();
  cyl(g, .16 * s, .24 * s, 1.5 * s, 7, M.wood, 0, .75 * s, 0);
  cone(g, 1.05 * s, 1.9 * s, 8, Math.random() > .5 ? M.leaf : M.leaf2, 0, 2.1 * s, 0);
  cone(g, .75 * s, 1.5 * s, 8, M.leaf, 0, 3.0 * s, 0);
  g.position.set(x, 0, z); scene.add(g); return g;
}
function soldier(type = 'militia') {
  const g = new THREE.Group();
  const isCav = type === 'cavalry';
  const y = isCav ? .55 : 0;
  if (isCav) {
    box(g, .42, .42, .95, M.wood, 0, .52, 0);
    for (const [x, z] of [[-.16, .34], [.16, .34], [-.16, -.34], [.16, -.34]]) box(g, .12, .5, .12, M.dark, x, .25, z);
    box(g, .16, .42, .16, M.dark, 0, .9, .35);
  }
  const bodyColor = type === 'guard' ? M.shield : type === 'cavalry' ? M.red : type === 'archer' ? M.leaf2 : M.blue;
  cyl(g, .2, .24, .68, 7, bodyColor, 0, y + .55, 0);
  sphere(g, .19, M.white, 0, y + 1.06, 0);
  cone(g, .24, .25, 7, type === 'guard' ? M.gold : M.iron, 0, y + 1.28, 0);
  if (type === 'archer') box(g, .06, .65, .06, M.woodLight, .28, y + .72, .1);
  else if (type === 'guard') box(g, .1, .55, .4, M.gold, -.28, y + .68, .08);
  else box(g, .06, .72, .06, M.iron, .28, y + .8, .05);
  return g;
}

function dragonMesh(type = 'wyrmling', scale = 1) {
  const g = new THREE.Group();
  const body = type === 'frostdrake' ? M.frost : type === 'elder' ? M.royal : M.ember;
  const glow = type === 'frostdrake' ? M.frostGlow : type === 'elder' ? M.royalGlow : M.emberGlow;
  // torso, neck, head, tail
  const b = sphere(g, .48, body, 0, 0, 0); b.scale.set(.85, .7, 1.55);
  const neck = box(g, .32, .3, .75, body, 0, .2, .75); neck.rotation.x = -.32;
  box(g, .34, .28, .48, body, 0, .36, 1.15);
  for (const x of [-.12, .12]) cone(g, .07, .32, 5, M.gold, x, .58, 1.02);
  for (const x of [-.14, .14]) sphere(g, .06, glow, x, .4, 1.35);
  const tail = cone(g, .24, 1.25, 7, body, 0, -.06, -1.25); tail.rotation.x = -Math.PI / 2 - .12;
  // wings (animated)
  const wings = [];
  for (const side of [-1, 1]) {
    const w = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(1.35, .45); shape.lineTo(1.15, -.35); shape.lineTo(.55, -.2); shape.closePath();
    const wing = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: body.color, side: THREE.DoubleSide, roughness: .7 }));
    wing.rotation.x = -Math.PI / 2; wing.castShadow = true;
    w.add(wing); w.position.set(side * .28, .28, .1); w.scale.x = side;
    g.add(w); wings.push(w);
  }
  g.scale.setScalar(scale);
  g.userData.wings = wings;
  return g;
}

function heroFigure(key = 'aldric', scale = 1, mounted = true) {
  const g = new THREE.Group();
  const pal = {
    aldric: { armor: 0x366da8, cloth: 0xa2322b, skin: 0xecc49c, trim: M.gold },
    rowan:  { armor: 0x2d6f48, cloth: 0x255339, skin: 0xf0d0ae, trim: M.gold },
    shadow: { armor: 0x3e3f63, cloth: 0x222b42, skin: 0xdfb997, trim: M.iron }
  }[key] || { armor: 0x366da8, cloth: 0xa2322b, skin: 0xecc49c, trim: M.gold };
  const am = mat(pal.armor, { metalness: .35, roughness: .5 }), cm = mat(pal.cloth), skin = mat(pal.skin);
  const y = mounted ? .72 : 0;
  if (mounted) {
    box(g, .46, .44, 1.1, M.wood, 0, .62, 0);
    for (const [x, z] of [[-.17, .36], [.17, .36], [-.17, -.36], [.17, -.36]]) box(g, .12, .5, .12, M.dark, x, .25, z);
    const neck = box(g, .22, .45, .24, M.wood, 0, .95, .45); neck.rotation.x = -.35;
    box(g, .22, .2, .36, M.wood, 0, 1.17, .62);
    box(g, .5, .1, .55, cm, 0, .87, -.02);
  }
  cyl(g, .24, .3, .75, 8, am, 0, y + .55, 0);
  const cape = box(g, .52, .82, .08, cm, 0, y + .55, -.28); cape.rotation.x = .18; g.userData.cape = cape;
  sphere(g, .21, skin, 0, y + 1.1, 0);
  if (key === 'aldric') {
    cyl(g, .26, .26, .2, 8, M.gold, 0, y + 1.32, 0);
    for (let i = 0; i < 5; i++) cone(g, .06, .16, 4, M.gold, Math.cos(i * 1.25) * .2, y + 1.48, Math.sin(i * 1.25) * .2);
    box(g, .08, .9, .08, M.iron, .34, y + .8, .1); box(g, .3, .08, .08, M.gold, .34, y + 1.15, .1);
    cyl(g, .32, .32, .08, 8, M.gold, -.36, y + .7, .1).rotation.z = Math.PI / 2;
  } else if (key === 'rowan') {
    cone(g, .28, .45, 8, cm, 0, y + 1.4, 0);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(.42, .045, 6, 12, Math.PI * 1.25), M.woodLight);
    bow.position.set(.36, y + .8, .1); bow.rotation.y = Math.PI / 2; g.add(bow);
    box(g, .14, .55, .14, M.wood, -.28, y + .8, -.15);
  } else {
    cone(g, .3, .5, 8, cm, 0, y + 1.42, 0);
    for (const x of [-.3, .3]) box(g, .07, .55, .07, M.iron, x, y + .75, .12);
    box(g, .42, .1, .12, cm, 0, y + .95, -.1);
  }
  g.scale.setScalar(scale);
  return g;
}

function monsterFigure(level = 1) {
  const M0 = MONSTERS[level - 1] || MONSTERS[0], tier = M0.tier;
  const g = new THREE.Group();
  const glow = new THREE.MeshBasicMaterial({ color: [0x8df06b, 0xffb04a, 0xc482ff, 0x7ff2ff, 0xff7042, 0xff9d3c][tier] });
  const skin = mat([0x5ba84d, 0x7a6a56, 0xd9d3be, 0x4b9ec4, 0x8e3f5c, 0x3d3447][tier]);
  if (tier >= 4) {
    const d = dragonMesh(tier === 5 ? 'elder' : 'wyrmling', tier === 5 ? 1.5 : 1.1);
    g.add(d); g.userData.wings = d.userData.wings;
    box(g, .22, .45, .2, M.gold, 0, .95, .2);
    for (const x of [-.22, .22]) cone(g, .09, .45, 5, M.gold, x, 1.15, .2);
  } else if (tier === 3) {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), M.crystalGlow);
    core.position.y = 1.15; core.castShadow = true; g.add(core);
    for (let i = 0; i < 6; i++) {
      const s = cone(g, .22, .8, 5, M.crystalGlow, Math.cos(i * 1.04) * .75, .85, Math.sin(i * 1.04) * .75);
      s.rotation.z = Math.cos(i * 1.04) * .5; s.rotation.x = -Math.sin(i * 1.04) * .5;
    }
  } else {
    const r = tier === 2 ? .78 : tier === 1 ? 1.0 : .72;
    const body = sphere(g, r, skin, 0, r * .9, 0); body.scale.set(1, tier === 0 ? .8 : 1.1, .9);
    if (tier === 2) { box(g, .3, .5, .3, skin, -.32, 1.65, 0); box(g, .3, .5, .3, skin, .32, 1.65, 0); }
    else {
      for (const x of [-.45, .45]) cone(g, .13, .4, 5, M.woodLight, x, r * 1.7, 0);
    }
    box(g, .16, .9, .16, M.wood, .95, .55, .2).rotation.z = -.25;
    const club = sphere(g, .28, M.stoneDark, 1.08, 1.03, .2); club.scale.set(1, .8, 1);
  }
  for (const x of [-.22, .22]) sphere(g, .09, glow, x, tier >= 4 ? 1.25 : tier === 3 ? 1.3 : 1.15, .68);
  g.userData.glow = glow;
  g.scale.setScalar(1 + tier * .04);
  return g;
}

function makeBuilding(type, level) {
  const g = new THREE.Group();
  if (type === 'townhall') {
    box(g, 5.6, 3.4, 4.6, M.stone, 0, 1.7, 0);
    box(g, 6, .35, 5, M.stoneDark, 0, 3.5, 0);
    for (const [x, z] of [[-2.6, -2.1], [2.6, -2.1], [-2.6, 2.1], [2.6, 2.1]]) {
      cyl(g, .72, .8, 4.4, 9, M.stone, x, 2.2, z);
      cone(g, 1.15, 1.6, 9, M.roof, x, 5.1, z);
      box(g, 1.35, .3, 1.35, M.stoneDark, x, 4.45, z);
    }
    box(g, 3.2, 2.6, 2.6, M.stone, 0, 4.8, 0);
    cone(g, 2.55, 2.0, 4, M.roof2, 0, 6.8, 0).rotation.y = Math.PI / 4;
    box(g, 1.3, 1.5, .2, M.dark, 0, .75, 2.32);
    const flag = box(g, .08, 1.6, .08, M.wood, 0, 8.4, 0);
    const banner = box(g, .9, .55, .06, M.blue, .48, 8.9, 0);
    g.userData.banner = banner;
    // merlons
    for (let i = -2; i <= 2; i++) { box(g, .5, .45, .45, M.stone, i * 1.25, 3.85, 2.35); box(g, .5, .45, .45, M.stone, i * 1.25, 3.85, -2.35); }
  } else if (type === 'barracks') {
    box(g, 3.6, 1.7, 2.6, M.stone, 0, .85, 0);
    cone(g, 2.65, 1.4, 4, M.roof2, 0, 2.35, 0).rotation.y = Math.PI / 4;
    box(g, .9, 1.1, .15, M.dark, 0, .55, 1.32);
    box(g, .1, 2.4, .1, M.wood, -1.7, 2.4, 1.4);
    const b = box(g, .85, .55, .06, M.red, -1.25, 3.2, 1.4); g.userData.banner = b;
    for (const x of [1.6, 2.3]) box(g, .1, 1.05, .1, M.wood, x, .55, 1.1);
    box(g, .9, .08, .08, M.woodLight, 1.95, 1.0, 1.1);
    box(g, 2.6, .04, 1.5, M.sand, 0, .02, 2.0);
  } else if (type === 'farm') {
    box(g, 3.4, .08, 3.4, mat(0x8b6b3c), 0, .04, 0);
    for (let i = -1; i <= 1; i++) box(g, 3.1, .22, .55, M.crop, 0, .13, i * .95);
    box(g, 1.5, 1.2, 1.3, M.woodLight, -1.9, .6, -1.2);
    cone(g, 1.2, .75, 4, M.roof, -1.9, 1.55, -1.2).rotation.y = Math.PI / 4;
    sphere(g, .38, M.hay, 1.5, .38, -1.2); sphere(g, .3, M.hay, 1.1, .3, -1.55);
  } else if (type === 'lumber') {
    box(g, 2.1, 1.3, 1.8, M.wood, -.7, .65, -.7);
    cone(g, 1.6, .9, 4, M.roof2, -.7, 1.7, -.7).rotation.y = Math.PI / 4;
    for (let i = 0; i < 3; i++) cyl(g, .2, .2, 1.8, 8, M.woodLight, .9 + i * .42, .2, .6).rotation.z = Math.PI / 2;
    cyl(g, .5, .6, .7, 10, M.stoneDark, 1.6, .35, -1);
  } else if (type === 'mine') {
    cone(g, 1.8, 1.7, 7, M.stoneDark, 0, .85, 0);
    box(g, 1.1, 1.0, .25, M.dark, 0, .5, 1.55);
    for (const x of [-.55, .55]) box(g, .16, 1.2, .16, M.wood, x, .6, 1.7);
    box(g, 1.4, .18, .18, M.wood, 0, 1.2, 1.7);
    for (let i = 0; i < 3; i++) sphere(g, .22, M.gold, .7 + i * .35, .22, .85 - i * .2);
  } else if (type === 'quarry') {
    box(g, 2.8, .55, 2.8, M.stoneDark, 0, .28, 0);
    box(g, 1.9, .45, 1.9, M.stone, 0, .6, 0);
    box(g, 1.1, .4, 1.1, M.stoneDark, -.4, .9, -.4);
    box(g, .7, .7, .7, M.stone, 1.5, .35, 1.1);
    box(g, .7, .7, .7, M.stone, 1.5, 1.05, 1.1);
  } else if (type === 'cottage') {
    box(g, 1.7, 1.15, 1.6, M.woodLight, 0, .58, 0);
    cone(g, 1.42, 1.0, 4, M.roof, 0, 1.62, 0).rotation.y = Math.PI / 4;
    box(g, .32, .7, .32, M.stoneDark, .5, 1.75, -.4);
    box(g, .38, .5, .1, M.dark, 0, .3, .82);
  } else if (type === 'tower') {
    cyl(g, .85, 1.05, 3.8, 9, M.stone, 0, 1.9, 0);
    cyl(g, 1.15, 1.15, .35, 9, M.stoneDark, 0, 3.85, 0);
    cone(g, 1.45, 1.5, 9, M.roof, 0, 4.7, 0);
    box(g, .08, 1.5, .08, M.wood, 0, 5.9, 0);
    const b = box(g, .7, .45, .06, M.blue, .36, 6.3, 0); g.userData.banner = b;
  }
  else if (type === 'foundry') {
    box(g, 2.6, 1.5, 2.2, M.stoneDark, 0, .75, 0);
    box(g, 1.2, .9, .25, M.iron, 0, .45, 1.15);
    box(g, 1.0, .45, .35, M.emberGlow, 0, .45, 1.2);
    cyl(g, .35, .45, 2.3, 8, M.stone, -.9, 1.15, -.5);
    box(g, 1.4, .55, .9, M.iron, 1.35, .28, .6);
    for (let i = 0; i < 3; i++) box(g, .9, .12, .12, M.iron, 1.35, .6 + i * .14, .6);
  } else if (type === 'crystal') {
    cyl(g, 1.15, 1.4, 1.3, 8, M.stone, 0, .65, 0);
    cyl(g, .7, .9, 1.5, 8, M.stoneDark, 0, 1.9, 0);
    const c = cone(g, .65, 2.2, 6, M.crystalGlow, 0, 3.4, 0); c.castShadow = true;
    for (let i = 0; i < 3; i++) {
      const s = cone(g, .28, 1.0, 5, M.crystalGlow, Math.cos(i * 2.1) * 1.25, .65, Math.sin(i * 2.1) * 1.25);
      s.rotation.z = (i - 1) * .2;
    }
  } else if (type === 'research') {
    cyl(g, 1.75, 1.95, .55, 12, M.stone, 0, .28, 0);
    cyl(g, 1.35, 1.5, 2.5, 12, M.stone, 0, 1.75, 0);
    const dome = sphere(g, 1.4, M.blue, 0, 2.9, 0); dome.scale.y = .72;
    cyl(g, .12, .12, 1.5, 6, M.gold, 0, 4.25, 0);
    sphere(g, .32, M.gold, 0, 5.05, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.75, .07, 8, 20), M.gold);
    ring.position.set(0, 4.2, 0); ring.rotation.x = 1.1; g.add(ring);
    for (let i = 0; i < 4; i++) cyl(g, .2, .25, 1.8, 7, M.stone, Math.cos(i * 1.57) * 1.45, .9, Math.sin(i * 1.57) * 1.45);
  } else if (type === 'roost') {
    cyl(g, 1.7, 2.0, 1.2, 9, M.stoneDark, 0, .6, 0);
    cyl(g, 1.2, 1.5, 2.6, 9, M.stone, 0, 2.4, 0);
    cyl(g, 1.85, 1.85, .35, 9, M.stoneDark, 0, 3.75, 0);
    for (let i = 0; i < 3; i++) cyl(g, .18, .25, 1.5, 6, M.wood, Math.cos(i * 2.1) * 1.3, 4.5, Math.sin(i * 2.1) * 1.3);
    const nest = new THREE.Mesh(new THREE.TorusGeometry(1.05, .3, 7, 14), M.wood);
    nest.rotation.x = Math.PI / 2; nest.position.y = 4.1; g.add(nest);
    sphere(g, .36, M.emberGlow, -.35, 4.25, .1); sphere(g, .32, M.crystalGlow, .4, 4.25, -.15);
    const perched = dragonMesh('wyrmling', .42); perched.position.set(0, 5.6, 0); g.add(perched);
    g.userData.perched = perched;
  }
  // level indicator gems
  if (level > 1) {
    for (let i = 0; i < Math.min(level - 1, 4); i++) {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.13), M.gold);
      gem.position.set(-.45 + i * .3, type === 'townhall' ? 7.4 : 3.2, 0);
      g.add(gem);
    }
  }
  return g;
}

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
    this.kAngle = 0.72; this.kZoom = 27;
    this.aPan = new THREE.Vector2(1.6, -.4); this.aZoom = 46;

    this.camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 140);
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.bindInput(canvas);
    this.updateCamera();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  makeSun() {
    const l = new THREE.DirectionalLight(0xffe8b8, 2.6);
    l.position.set(-14, 22, 12); l.castShadow = true;
    l.shadow.mapSize.set(512, 512);
    l.shadow.camera.left = -24; l.shadow.camera.right = 24;
    l.shadow.camera.top = 24; l.shadow.camera.bottom = -24;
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
      this.camera.position.set(this.kZoom * Math.cos(this.kAngle), this.kZoom * .92, this.kZoom * Math.sin(this.kAngle));
      this.camera.lookAt(0, .8, 0);
    } else {
      this.camera.position.set(this.aPan.x, this.aZoom, this.aPan.y + this.aZoom * .46);
      this.camera.lookAt(this.aPan.x, 0, this.aPan.y);
    }
  }
  bindInput(canvas) {
    let down = false, sx = 0, sy = 0, moved = 0;
    canvas.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sy = e.clientY; moved = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (down) {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = e.clientX; sy = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        if (this.view === 'kingdom') this.kAngle -= dx * .006;
        else { this.aPan.x = Math.max(-15, Math.min(15, this.aPan.x - dx * .04)); this.aPan.y = Math.max(-14, Math.min(14, this.aPan.y - dy * .04)); }
        this.updateCamera();
      } else this.hover(e);
    });
    canvas.addEventListener('pointerup', e => {
      if (down && moved < 7) this.click(e);
      down = false;
    });
    canvas.addEventListener('wheel', e => {
      if (this.view === 'kingdom') this.kZoom = Math.max(15, Math.min(36, this.kZoom + e.deltaY * .015));
      else this.aZoom = Math.max(18, Math.min(58, this.aZoom + e.deltaY * .02));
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

  buildKingdom() {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x9dbb74); s.fog = new THREE.Fog(0x9dbb74, 40, 75);
    s.add(new THREE.HemisphereLight(0xfff3d0, 0x4f6b45, 2.1));
    s.add(this.sunK);
    const g = new THREE.PlaneGeometry(90, 90), ground = new THREE.Mesh(g, M.grass);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
    // flat grass variation patches
    for (let i = 0; i < 35; i++) {
      const x = -20 + Math.random() * 40, z = -20 + Math.random() * 40;
      if (Math.abs(x) < 3 || Math.abs(z) < 3) continue;
      const p = new THREE.Mesh(new THREE.CircleGeometry(.9 + Math.random() * 1.4, 9), M.grass2);
      p.rotation.x = -Math.PI / 2; p.position.set(x, .015, z); p.receiveShadow = true; s.add(p);
    }
    // pond
    const pond = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), mat(0x4b8da8, { roughness: .25, metalness: .1 }));
    pond.rotation.x = -Math.PI / 2; pond.position.set(-14, .02, -11); s.add(pond);
    // roads
    const r1 = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 28), M.sand); r1.rotation.x = -Math.PI / 2; r1.position.y = .025; r1.receiveShadow = true; s.add(r1);
    const r2 = new THREE.Mesh(new THREE.PlaneGeometry(28, 3.1), M.sand); r2.rotation.x = -Math.PI / 2; r2.position.y = .026; r2.receiveShadow = true; s.add(r2);
    // low stone wall with corner towers
    for (const d of [-13, 13]) {
      for (let i = -11; i <= 11; i += 2.2) {
        if (Math.abs(i) < 2.4) continue;
        box(s, 2.1, 1.15, .7, M.stone, i, .58, d);
        box(s, 2.1, 1.15, .7, M.stone, d, .58, i);
      }
    }
    for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) {
      cyl(s, 1.0, 1.15, 2.3, 9, M.stone, x, 1.15, z);
      cone(s, 1.45, 1.2, 9, M.roof, x, 2.9, z);
    }
    // perimeter forest & rocks
    for (let i = 0; i < 32; i++) {
      const a = Math.random() * Math.PI * 2, r = 15 + Math.random() * 12;
      tree(Math.cos(a) * r, Math.sin(a) * r, .8 + Math.random() * .5, s);
    }
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, r = 14.5 + Math.random() * 8;
      sphere(s, .28 + Math.random() * .2, M.stoneDark, Math.cos(a) * r, .22, Math.sin(a) * r);
    }
    // clouds
    for (let i = 0; i < 4; i++) {
      const cg = new THREE.Group();
      for (let k = 0; k < 3; k++) sphere(cg, .9 + k * .18, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }), k * 1.1, 0, 0);
      cg.position.set(-18 + i * 12, 13 + (i % 2) * 2, -16 - (i % 3) * 4); s.add(cg);
    }
    // 3D training yard & drill ground
    const yard = new THREE.Group(); yard.position.set(0, 0, 5.6); s.add(yard);
    const dirt = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), mat(0xb89a6c));
    dirt.rotation.x = -Math.PI / 2; dirt.position.y = .03; dirt.receiveShadow = true; yard.add(dirt);
    const rim = new THREE.Mesh(new THREE.RingGeometry(4.05, 4.35, 28), mat(0x8d7a56));
    rim.rotation.x = -Math.PI / 2; rim.position.y = .04; yard.add(rim);
    for (const [x, z] of [[-3.5, -2.6], [3.5, -2.6], [-3.5, 2.6], [3.5, 2.6]]) {
      cyl(yard, .1, .12, 2.6, 6, M.wood, x, 1.3, z);
      box(yard, .75, .5, .06, M.blue, x + (x < 0 ? .38 : -.38), 2.25, z);
    }
    cyl(yard, .12, .14, 1.6, 6, M.wood, 3.6, .8, 0);
    box(yard, .55, .8, .22, M.hay, 3.6, 1.55, 0);
    box(yard, .1, 1.1, .1, M.wood, 3.6, 1.2, .3);
    this.trainingBar = barSprite(3.4); this.trainingBar.sprite.position.set(0, 4.4, 5.6); s.add(this.trainingBar.sprite);
    this.buildingRoot = new THREE.Group(); s.add(this.buildingRoot);
    this.soldierRoot = new THREE.Group(); s.add(this.soldierRoot);
    this.heroRoot = new THREE.Group(); s.add(this.heroRoot);
    this.rebuildBuildings(); this.rebuildSoldiers(); this.rebuildHero();
    return s;
  }
  rebuildBuildings() {
    while (this.buildingRoot.children.length) this.buildingRoot.remove(this.buildingRoot.children[0]);
    this.buildingHitboxes = [];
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
    if (g) g.userData.pop = 0.01;
    else this.rebuildBuildings();
  }
  rebuildSoldiers() {
    while (this.soldierRoot.children.length) this.soldierRoot.remove(this.soldierRoot.children[0]);
    const t = this.game.data.troops, list = [];
    for (const type of TROOP_ORDER) {
      const n = Math.min(Math.ceil(t[type] / 3), 9);
      for (let i = 0; i < n; i++) list.push(type);
    }
    this.soldierUnits = [];
    list.slice(0, 26).forEach((type, i) => {
      const s = soldier(type);
      const row = Math.floor(i / 7), col = i % 7;
      const bx = -3 + col * 1.05, bz = 4.3 + row * 1.1;
      s.position.set(bx, 0, bz);
      s.userData = { bx, bz, phase: Math.random() * 6.28 };
      this.soldierRoot.add(s); this.soldierUnits.push(s);
    });
    // flying dragons circling above the keep & roost
    this.dragonUnits = [];
    const dlist = [];
    for (const type of DRAGON_ORDER) for (let i = 0; i < Math.min(t[type] || 0, 3); i++) dlist.push(type);
    dlist.slice(0, 7).forEach((type, i) => {
      const d = dragonMesh(type, type === 'elder' ? 1.15 : type === 'frostdrake' ? .95 : .75);
      d.userData = { phase: (i / dlist.length) * Math.PI * 2 + .4, radius: 4.6 + (i % 3) * 1.5, height: 7.2 + (i % 3) * 1.2, speed: .38 + (i % 2) * .08 };
      this.soldierRoot.add(d); this.dragonUnits.push(d);
    });
  }
  rebuildHero() {
    while (this.heroRoot.children.length) this.heroRoot.remove(this.heroRoot.children[0]);
    const key = this.game.data.activeHero, h = this.game.data.heroes[key];
    const fig = heroFigure(key, 1.15, false); fig.position.set(0, 0, 7.0); fig.rotation.y = Math.PI;
    this.heroRoot.add(fig); this.heroStand = fig;
    const badge = badgeSprite(`Lv.${h.level}`, '#24527d'); badge.position.set(0, 2.6, 7.0);
    this.heroRoot.add(badge); this.heroBadge = badge;
  }

  buildAtlas() {
    const s = new THREE.Scene();
    this.atlas = s;
    s.background = new THREE.Color(0x86ad82); s.fog = new THREE.Fog(0x86ad82, 62, 115);
    s.add(new THREE.HemisphereLight(0xfff3d0, 0x486b48, 2.2));
    s.add(this.sunA);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), mat(0x6e965a));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
    const grassDark = mat(0x5d8650), hillMat = mat(0x6b8c53), rockMat = mat(0x8c9590);
    this.waterMat = mat(0x3f8fae, { roughness: .25, metalness: .15 });
    // terrain patches
    for (let i = 0; i < 55; i++) {
      const x = -20 + Math.random() * 40, z = -20 + Math.random() * 40;
      const p = new THREE.Mesh(new THREE.CircleGeometry(1.1 + Math.random() * 2, 9), i % 2 ? M.grass2 : grassDark);
      p.rotation.x = -Math.PI / 2; p.position.set(x, .012, z); p.receiveShadow = true; s.add(p);
    }
    // grid lines & decorative border
    const pts = [];
    for (let i = -20; i <= 20; i += 4) { pts.push(i, .02, -20, i, .02, 20, -20, .02, i, 20, .02, i); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    s.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xe2ecd0, transparent: true, opacity: .2 })));
    const border = [[-19, -19], [19, -19], [19, 19], [-19, 19], [-19, -19]].flatMap((p, i, arr) => i ? [arr[i - 1][0], .06, arr[i - 1][1], p[0], .06, p[1]] : []);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(border, 3));
    s.add(new THREE.Line(bg, new THREE.LineBasicMaterial({ color: 0xe7d393, transparent: true, opacity: .5 })));
    // lake, sandy shore & winding river
    const shore = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), M.sand);
    shore.rotation.x = -Math.PI / 2; shore.position.set(-8.5, .014, 9); s.add(shore);
    const lake = new THREE.Mesh(new THREE.CircleGeometry(3.7, 24), this.waterMat);
    lake.rotation.x = -Math.PI / 2; lake.position.set(-8.5, .018, 9); s.add(lake);
    const riverPts = [[-20, 15], [-14, 14], [-8, 15.5], [-1, 16.8], [7, 16.2], [14, 15], [20, 15.8]];
    for (let i = 0; i < riverPts.length - 1; i++) {
      const [x1, z1] = riverPts[i], [x2, z2] = riverPts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      for (const [w, y, m] of [[2.7, .015, M.sand], [1.9, .02, this.waterMat]]) {
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(w, len + .2), m);
        seg.rotation.x = -Math.PI / 2; seg.rotation.z = Math.atan2(x2 - x1, z2 - z1);
        seg.position.set((x1 + x2) / 2, y, (z1 + z2) / 2); s.add(seg);
      }
    }
    // rolling hills and mountain ridges on the frontier
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2, r = 17.5 + Math.random() * 5;
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1.8 + Math.random() * 1.5, 9, 6), hillMat);
      hill.scale.set(1.4, .45, 1.2); hill.position.set(Math.cos(a) * r, .2, Math.sin(a) * r); hill.receiveShadow = true; s.add(hill);
    }
    for (const [x, z, h] of [[-20, -19, 4.2], [-16, -20, 3.4], [19, -18, 4.6], [21, -14, 3.6], [19, 19, 3.8], [-20, 18, 3.2]]) {
      cone(s, 2.2, h, 6, rockMat, x, h / 2, z);
      cone(s, .85, h * .35, 6, M.white, x, h * .84, z);
    }
    // forest clusters
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + .2, r = 17 + Math.random() * 3;
      for (let k = 0; k < 3; k++) tree(Math.cos(a) * r + (k - 1) * .9, Math.sin(a) * r + (k % 2) * .7, .85 + Math.random() * .35, s);
    }
    // drifting clouds
    this.atlasClouds = [];
    for (let i = 0; i < 4; i++) {
      const cg = new THREE.Group();
      for (let k = 0; k < 3; k++) sphere(cg, .85 + k * .15, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42 }), k * 1.1, 0, 0);
      cg.position.set(-16 + i * 10, 11 + (i % 2) * 2, -15 - (i % 3) * 4); s.add(cg); this.atlasClouds.push(cg);
    }
    // compass rose
    const cg2 = new THREE.BufferGeometry(); cg2.setAttribute('position', new THREE.Float32BufferAttribute([-15.4, .07, -18.6, -15.4, .07, -15.2, -16.6, .07, -16.9, -14.2, .07, -16.9], 3));
    s.add(new THREE.LineSegments(cg2, new THREE.LineBasicMaterial({ color: 0xf4e09c })));
    const north = badgeSprite('N', '#7a3427'); north.position.set(-15.4, 1.2, -18.8); north.scale.setScalar(.8); s.add(north);

    // roads from home to nodes
    this.roadMat = mat(0xc4a97a); this.roadEdge = mat(0xa48b60);
    this.nodeRoots = {}; this.nodeRings = {}; this.nodeHitboxes = []; this.marchRoot = new THREE.Group();
    // home castle & standing hero
    const home = makeBuilding('townhall', 2); home.scale.setScalar(.62); s.add(home);
    const homeHero = heroFigure(this.game.data.activeHero, .85, false); homeHero.position.set(2.1, 0, 1.6); s.add(homeHero); this.atlasHero = homeHero;
    const hring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.7, 32), new THREE.MeshBasicMaterial({ color: 0x6bc4ff, side: THREE.DoubleSide }));
    hring.rotation.x = -Math.PI / 2; hring.position.y = .04; s.add(hring);
    const hicon = iconSprite('🏰', '#24527d', 1.4); hicon.position.set(0, 4.4, 0); s.add(hicon);
    this.buildNodes();
    this.buildMonsterFrontier(s);
    this.buildPlayerCastles(s);
    s.add(this.marchRoot);
    return s;
  }
  focusOn(x, z) { this.aPan.set(x, z); this.aZoom = 34; this.updateCamera(); }
  buildPlayerCastles(s) {
    this.playerRoots = {}; this.playerHitboxes = [];
    for (const p of PLAYERS) {
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
      const keep = makeBuilding('townhall', 2); keep.scale.setScalar(.42); g.add(keep);
      cyl(g, .05, .05, 2.1, 6, M.wood, 1.0, 1.05, 0);
      box(g, .68, .4, .05, mat(p.color), 1.34, 1.85, 0);
      const b = badgeSprite(`${p.em} ${p.name.split(' ').pop()} Lv.${p.level}`, p.status === 'ONLINE' ? '#2d6334' : '#6b5b35');
      b.position.y = 3.2; b.scale.set(2.3, .72, 1); g.add(b);
      sphere(g, .16, new THREE.MeshBasicMaterial({ color: p.dot }), -1.0, 3.0, 0);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 3.6, 10), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 1.8; hit.userData.nodeId = 'player:' + p.id; g.add(hit); this.nodeHitboxes.push(hit); this.playerHitboxes.push(hit);
      s.add(g); this.playerRoots[p.id] = g;
    }
    // other players' armies riding along the roads into your kingdom
    this.visitorRoot = new THREE.Group(); s.add(this.visitorRoot);
    this.visitors = [];
    PLAYERS.filter(p => p.status === 'ONLINE').forEach((p, i) => {
      const vg = new THREE.Group();
      vg.add(heroFigure(i % 2 ? 'rowan' : 'shadow', .55, true));
      const s1 = soldier('cavalry'); s1.scale.setScalar(.55); s1.position.set(-.5, 0, -.45); vg.add(s1);
      box(vg, .46, .32, .05, mat(p.color), 0, 2.05, -.3);
      const ic = iconSprite(p.em, '#2d6334', 1.0); ic.position.y = 2.8; vg.add(ic);
      this.visitorRoot.add(vg);
      this.visitors.push({ g: vg, from: { x: p.x, z: p.z }, offset: i * .47, speed: .045 + i * .007 });
    });
  }
  buildMonsterFrontier(s) {
    const g = new THREE.Group(); g.position.set(-6, 0, -12.2); s.add(g);
    cyl(g, 2.4, 2.8, .38, 10, mat(0x4b3e3a), 0, .19, 0);
    const lava = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.05, 24), new THREE.MeshBasicMaterial({ color: 0xff7a3c, side: THREE.DoubleSide, transparent: true, opacity: .65 }));
    lava.rotation.x = -Math.PI / 2; lava.position.y = .39; g.add(lava); this.monsterDais = lava;
    for (let i = 0; i < 5; i++) cone(g, .32, .8 + i * .18, 5, M.stoneDark, Math.cos(i * 1.25) * 2.2, .55, Math.sin(i * 1.25) * 2.2);
    this.monsterRoot = new THREE.Group(); g.add(this.monsterRoot);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.5, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 2.2; hit.userData.nodeId = '__monster'; g.add(hit); this.nodeHitboxes.push(hit); this.monsterHitbox = hit;
    this.refreshMonster();
  }
  refreshMonster() {
    if (!this.monsterRoot) return;
    while (this.monsterRoot.children.length) this.monsterRoot.remove(this.monsterRoot.children[0]);
    const lv = Math.min(30, this.game.data.monsterProgress + 1), M = MONSTERS[lv - 1];
    const fig = monsterFigure(lv); fig.position.y = .4; this.monsterRoot.add(fig); this.monsterFig = fig;
    const badge = badgeSprite(`LV ${lv} · ${M.name.slice(0, 16)}`, M.tier >= 4 ? '#8d3528' : '#4a6332');
    badge.position.set(0, 3.2, 0); badge.scale.set(3.0, .9, 1); this.monsterRoot.add(badge);
    const ic = iconSprite(M.em, '#7a3427', 1.3); ic.position.set(0, 4.5, 0); this.monsterRoot.add(ic);
  }
  rebuildAtlasHero() {
    if (!this.atlas) return;
    if (this.atlasHero) this.atlas.remove(this.atlasHero);
    const h = heroFigure(this.game.data.activeHero, .85, false);
    h.position.set(2.1, 0, 1.6); this.atlas.add(h); this.atlasHero = h;
  }
  buildNodes() {
    for (const k in this.nodeRoots) this.atlas.remove(this.nodeRoots[k]);
    for (const k in this.nodeRings) delete this.nodeRings[k];
    this.nodeHitboxes = [];
    if (this.monsterHitbox) this.nodeHitboxes.push(this.monsterHitbox);
    if (this.playerHitboxes) this.nodeHitboxes.push(...this.playerHitboxes);
    // rebuild roads
    if (this.roadGroup) this.atlas.remove(this.roadGroup);
    this.roadGroup = new THREE.Group(); this.atlas.add(this.roadGroup);
    for (const n of this.game.data.nodes) {
      const dx = n.x, dz = n.z, len = Math.hypot(dx, dz);
      for (const [w, y, m] of [[1.15, .021, this.roadEdge], [.7, .024, this.roadMat]]) {
        const road = new THREE.Mesh(new THREE.PlaneGeometry(w, len), m);
        road.rotation.x = -Math.PI / 2; road.rotation.z = Math.atan2(dx, dz);
        road.position.set(dx / 2, y, dz / 2); road.receiveShadow = true; this.roadGroup.add(road);
      }
      const g = new THREE.Group(); g.position.set(n.x, 0, n.z);
      if (n.kind === 'resource') {
        if (n.id === 'grove') { for (let i = 0; i < 5; i++) tree(Math.cos(i * 1.25) * .9, Math.sin(i * 1.25) * .9, .85, g); }
        else if (n.id === 'vein') { cone(g, 1.4, 1.5, 6, M.stoneDark, 0, .75, 0); for (let i = 0; i < 4; i++) sphere(g, .26, M.gold, Math.cos(i) * .8, .35, Math.sin(i) * .8); }
        else if (n.id === 'ironridge') { cone(g, 1.5, 1.8, 6, M.stoneDark, 0, .9, 0); for (let i = 0; i < 5; i++) box(g, .32, .3, .32, M.iron, Math.cos(i * 1.3) * .8, .35, Math.sin(i * 1.3) * .8); }
        else if (n.id === 'crystalcave') { cone(g, 1.5, 1.3, 7, M.stoneDark, 0, .65, 0); for (let i = 0; i < 4; i++) cone(g, .3, 1.1 + (i % 2) * .4, 5, M.crystalGlow, Math.cos(i * 1.57) * .75, .9, Math.sin(i * 1.57) * .75); }
        else { box(g, 2.3, .08, 2.3, M.crop, 0, .04, 0); for (let i = -1; i <= 1; i++) box(g, 2, .22, .45, M.hay, 0, .14, i * .7); }
      } else {
        const b = makeBuilding(n.dragon ? 'roost' : n.id === 'dragon' ? 'townhall' : n.id === 'bandits' || n.id === 'orc' ? 'barracks' : 'tower', 1);
        b.scale.setScalar(n.dragon ? .8 : .68); g.add(b);
        if (n.dragon) {
          const dt = dragonMesh(n.id === 'frost' ? 'frostdrake' : n.id === 'abyss' ? 'elder' : 'wyrmling', n.id === 'abyss' ? 1.1 : .85);
          dt.position.set(0, 4.6, 0); g.add(dt); g.userData.dragon = dt;
        }
      }
      const col = n.kind === 'resource' ? 0x7fe07a : n.captured ? 0x6bc4ff : 0xff8b4a;
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.65, 2.05, 28), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: .9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .04; g.add(ring); this.nodeRings[n.id] = ring;
      const ic = iconSprite(n.captured && n.kind === 'enemy' ? '🏴' : n.em, n.kind === 'resource' ? '#2d6334' : n.captured ? '#24527d' : '#7a3427', 1.5);
      ic.position.y = 3.5; g.add(ic);
      const lb = badgeSprite(`Lv.${n.level}`, n.kind === 'resource' ? '#2d6334' : n.captured ? '#24527d' : '#7a3427');
      lb.position.y = 5.1; lb.scale.setScalar(.85); g.add(lb);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 3.5, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 1.75; hit.userData.nodeId = n.id; g.add(hit); this.nodeHitboxes.push(hit);
      this.atlas.add(g); this.nodeRoots[n.id] = g;
    }
  }
  updateMarches() {
    const sig = this.game.data.marches.map(m => m.id).join(',');
    if (sig === this._marchSig) return;
    this._marchSig = sig;
    while (this.marchRoot.children.length) this.marchRoot.remove(this.marchRoot.children[0]);
    for (const m of this.game.data.marches) {
      const target = m.kind === 'hunt' ? { x: -6, z: -12.2 } : this.game.data.nodes.find(x => x.id === m.to);
      if (!target) continue;
      const g = new THREE.Group();
      // hero leads the marching army
      const hero = heroFigure(m.hero || this.game.data.activeHero, .78, true);
      hero.position.set(0, 0, .65); g.add(hero);
      const unit = soldier(m.kind === 'gather' ? 'militia' : 'cavalry');
      unit.scale.setScalar(.72); unit.position.set(-.65, 0, -.25); g.add(unit);
      const unit2 = soldier('archer'); unit2.scale.setScalar(.72); unit2.position.set(.65, 0, -.25); g.add(unit2);
      const hasDragon = m.kind !== 'gather' && DRAGON_ORDER.some(t => (m.troops[t] || 0) > 0);
      if (hasDragon) {
        const dt = dragonMesh(DRAGON_ORDER.find(t => (m.troops[t] || 0) > 0), .62);
        dt.position.set(0, 3.1, -.4); g.add(dt); g.userData.dragon = dt;
      }
      const icon = m.kind === 'gather' ? '📦' : m.kind === 'hunt' ? MONSTERS[m.level - 1].em : hasDragon ? '🐉' : '⚔️';
      const b = iconSprite(icon, m.kind === 'gather' ? '#306a38' : '#8d3528', 1.2);
      b.position.y = hasDragon ? 4.8 : 2.6; g.add(b);
      g.userData = { from: { x: 0, z: 0 }, to: { x: target.x, z: target.z }, march: m };
      this.marchRoot.add(g);
    }
  }

  flap(d, t, phase = 0) {
    const ws = d?.userData?.wings; if (!ws) return;
    const a = .28 + Math.sin(t * 6 + phase) * .42;
    ws[0].rotation.z = a; ws[1].rotation.z = -a;
  }
  render(t, dt) {
    if (this.view === 'kingdom') {
      // pop-in construction animation
      for (const g of this.buildingHitboxes) {
        if (g.userData.pop !== undefined && g.userData.pop < 1) {
          g.userData.pop = Math.min(1, g.userData.pop + dt * 2.2);
          const e = 1 - Math.pow(1 - g.userData.pop, 3);
          g.scale.setScalar(e * (1 + Math.sin(g.userData.pop * Math.PI) * .12));
        }
        if (g.userData.banner) g.userData.banner.rotation.y = Math.sin(t * 2.4 + g.position.x) * .18;
        if (g.userData.perched) this.flap(g.userData.perched, t * .6, g.position.x);
      }
      // synchronized drill march in the 3D training yard
      const mx = Math.sin(t * .55) * .55, mz = Math.cos(t * .55) * .32;
      for (const s of this.soldierUnits || []) {
        const u = s.userData;
        s.position.x = u.bx + mx + Math.sin(t * .9 + u.phase) * .06;
        s.position.z = u.bz + mz;
        s.position.y = Math.abs(Math.sin(t * 4 + u.phase)) * .06;
        s.rotation.y = Math.sin(t * .55) * .45;
      }
      if (this.heroStand) {
        this.heroStand.position.y = Math.abs(Math.sin(t * 2.4)) * .04;
        this.heroStand.rotation.y = Math.PI + Math.sin(t * .7) * .12;
        if (this.heroStand.userData.cape) this.heroStand.userData.cape.rotation.x = .18 + Math.sin(t * 2.2) * .08;
      }
      if (this.heroBadge) this.heroBadge.position.y = 2.6 + Math.sin(t * 1.8) * .1;
      for (const d of this.dragonUnits || []) {
        const u = d.userData, a = t * u.speed + u.phase;
        d.position.set(Math.cos(a) * u.radius, u.height + Math.sin(t * 1.5 + u.phase) * .45, Math.sin(a) * u.radius);
        d.rotation.y = -a; d.rotation.z = Math.sin(t * 1.5 + u.phase) * .12;
        this.flap(d, t, u.phase);
      }
      const q = this.game.data.queue[0];
      const key = q ? `${q.type}:${Math.round((1 - q.remaining / q.total) * 50)}` : 'idle';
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
          root.userData.dragon.position.y = 4.6 + Math.sin(t * 1.6 + n.id.length) * .3;
          this.flap(root.userData.dragon, t, n.id.length);
        }
      }
      for (const c of this.atlasClouds || []) { c.position.x += dt * .4; if (c.position.x > 22) c.position.x = -22; }
      if (this.waterMat) { const s = .25 + Math.sin(t * 1.2) * .06; this.waterMat.roughness = s; }
      if (this.monsterFig) {
        this.monsterFig.position.y = .4 + Math.sin(t * 1.7) * .14;
        this.monsterFig.rotation.y = Math.sin(t * .45) * .35;
        this.flap(this.monsterFig, t, 1.2);
      }
      if (this.monsterDais) this.monsterDais.material.opacity = .55 + Math.sin(t * 3) * .2;
      if (this.atlasHero) this.atlasHero.position.y = Math.abs(Math.sin(t * 2.2)) * .04;
      for (const v of this.visitors || []) {
        const p = (t * v.speed + v.offset) % 2, u = p <= 1 ? p : 2 - p;
        v.g.position.set(v.from.x * (1 - u), Math.sin(u * Math.PI) * .3, v.from.z * (1 - u));
        v.g.rotation.y = Math.atan2(-v.from.x, -v.from.z) + (p > 1 ? Math.PI : 0);
      }
      this.updateMarches();
      for (const g of this.marchRoot.children) {
        const m = g.userData.march, p = Math.min(1, m.progress);
        const { from, to } = g.userData;
        g.position.set(from.x + (to.x - from.x) * p, Math.sin(p * Math.PI) * .45, from.z + (to.z - from.z) * p);
        g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
        if (g.userData.dragon) this.flap(g.userData.dragon, t, m.id);
      }
    }
    this.sunK.position.x = this.sunA.position.x = -14 + Math.sin(t * .03) * 3;
    this.renderer.render(this.view === 'kingdom' ? this.kingdom : this.atlas, this.camera);
  }
}
