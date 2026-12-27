import * as THREE from 'three';
import { SLOTS, TROOP_ORDER } from './state.js';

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
  shield: mat(0x3c6ba1), red: mat(0xb84a3b), white: mat(0xf2ead0)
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
    this.aPan = new THREE.Vector2(1.8, -.4); this.aZoom = 40;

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
    l.shadow.mapSize.set(1024, 1024);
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
        else { this.aPan.x = Math.max(-12, Math.min(12, this.aPan.x - dx * .035)); this.aPan.y = Math.max(-10, Math.min(10, this.aPan.y - dy * .035)); }
        this.updateCamera();
      } else this.hover(e);
    });
    canvas.addEventListener('pointerup', e => {
      if (down && moved < 7) this.click(e);
      down = false;
    });
    canvas.addEventListener('wheel', e => {
      if (this.view === 'kingdom') this.kZoom = Math.max(15, Math.min(36, this.kZoom + e.deltaY * .015));
      else this.aZoom = Math.max(16, Math.min(38, this.aZoom + e.deltaY * .018));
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
    for (let i = 0; i < 70; i++) {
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
    for (let i = 0; i < 55; i++) {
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
    this.buildingRoot = new THREE.Group(); s.add(this.buildingRoot);
    this.soldierRoot = new THREE.Group(); s.add(this.soldierRoot);
    this.rebuildBuildings(); this.rebuildSoldiers();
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
  }

  buildAtlas() {
    const s = new THREE.Scene();
    this.atlas = s;
    s.background = new THREE.Color(0x86ad82); s.fog = new THREE.Fog(0x86ad82, 46, 85);
    s.add(new THREE.HemisphereLight(0xfff3d0, 0x486b48, 2.2));
    s.add(this.sunA);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), mat(0x6e965a));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
    // terrain patches
    for (let i = 0; i < 120; i++) {
      const x = -20 + Math.random() * 40, z = -20 + Math.random() * 40;
      const p = new THREE.Mesh(new THREE.CircleGeometry(1 + Math.random() * 2, 9), Math.random() > .45 ? M.grass2 : mat(0x5c8450));
      p.rotation.x = -Math.PI / 2; p.position.set(x, .012, z); p.receiveShadow = true; s.add(p);
    }
    // grid lines
    const pts = [];
    for (let i = -20; i <= 20; i += 4) { pts.push(i, .02, -20, i, .02, 20, -20, .02, i, 20, .02, i); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    s.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xd9e6c6, transparent: true, opacity: .22 })));
    // lake & hills
    const lake = new THREE.Mesh(new THREE.CircleGeometry(3.6, 24), mat(0x4b8da8, { roughness: .25 }));
    lake.rotation.x = -Math.PI / 2; lake.position.set(-8.5, .018, 9); s.add(lake);
    for (let i = 0; i < 45; i++) {
      const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 10;
      tree(Math.cos(a) * r, Math.sin(a) * r, .9 + Math.random() * .5, s);
    }
    // roads from home to nodes
    this.roadMat = mat(0xc4a97a);
    this.nodeRoots = {}; this.nodeRings = {}; this.nodeHitboxes = []; this.marchRoot = new THREE.Group();
    // home castle
    const home = makeBuilding('townhall', 2); home.scale.setScalar(.62); s.add(home);
    const hring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.7, 32), new THREE.MeshBasicMaterial({ color: 0x6bc4ff, side: THREE.DoubleSide }));
    hring.rotation.x = -Math.PI / 2; hring.position.y = .04; s.add(hring);
    const hicon = iconSprite('🏰', '#24527d', 1.4); hicon.position.set(0, 4.4, 0); s.add(hicon);
    this.buildNodes();
    s.add(this.marchRoot);
    return s;
  }
  buildNodes() {
    for (const k in this.nodeRoots) this.atlas.remove(this.nodeRoots[k]);
    for (const k in this.nodeRings) delete this.nodeRings[k];
    this.nodeHitboxes = [];
    // rebuild roads
    if (this.roadGroup) this.atlas.remove(this.roadGroup);
    this.roadGroup = new THREE.Group(); this.atlas.add(this.roadGroup);
    for (const n of this.game.data.nodes) {
      const dx = n.x, dz = n.z, len = Math.hypot(dx, dz);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(.75, len), this.roadMat);
      road.rotation.x = -Math.PI / 2; road.rotation.z = Math.atan2(dx, dz);
      road.position.set(dx / 2, .022, dz / 2); road.receiveShadow = true; this.roadGroup.add(road);
      const g = new THREE.Group(); g.position.set(n.x, 0, n.z);
      if (n.kind === 'resource') {
        if (n.id === 'grove') { for (let i = 0; i < 5; i++) tree(Math.cos(i * 1.25) * .9, Math.sin(i * 1.25) * .9, .85, g); }
        else if (n.id === 'vein') { cone(g, 1.4, 1.5, 6, M.stoneDark, 0, .75, 0); for (let i = 0; i < 4; i++) sphere(g, .26, M.gold, Math.cos(i) * .8, .35, Math.sin(i) * .8); }
        else { box(g, 2.3, .08, 2.3, M.crop, 0, .04, 0); for (let i = -1; i <= 1; i++) box(g, 2, .22, .45, M.hay, 0, .14, i * .7); }
      } else {
        const b = makeBuilding(n.id === 'dragon' ? 'townhall' : n.id === 'bandits' || n.id === 'orc' ? 'barracks' : 'tower', 1);
        b.scale.setScalar(.68); g.add(b);
      }
      const col = n.kind === 'resource' ? 0x7fe07a : n.captured ? 0x6bc4ff : 0xff8b4a;
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.65, 2.05, 28), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: .9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .04; g.add(ring); this.nodeRings[n.id] = ring;
      const ic = iconSprite(n.captured && n.kind === 'enemy' ? '🏴' : n.em, n.kind === 'resource' ? '#2d6334' : n.captured ? '#24527d' : '#7a3427', 1.5);
      ic.position.y = 3.5; g.add(ic);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 3.5, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 1.75; hit.userData.nodeId = n.id; g.add(hit); this.nodeHitboxes.push(hit);
      this.atlas.add(g); this.nodeRoots[n.id] = g;
    }
  }
  updateMarches() {
    while (this.marchRoot.children.length) this.marchRoot.remove(this.marchRoot.children[0]);
    for (const m of this.game.data.marches) {
      const n = this.game.data.nodes.find(x => x.id === m.to); if (!n) continue;
      const g = new THREE.Group();
      const unit = soldier(m.kind === 'gather' ? 'militia' : 'cavalry');
      unit.scale.setScalar(.72); g.add(unit);
      const b = iconSprite(m.kind === 'gather' ? '📦' : '⚔️', m.kind === 'gather' ? '#306a38' : '#8d3528', 1.2);
      b.position.y = 2.2; g.add(b);
      g.userData = { from: { x: 0, z: 0 }, to: { x: n.x, z: n.z }, march: m };
      this.marchRoot.add(g);
    }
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
      }
      for (const s of this.soldierUnits || []) {
        const u = s.userData;
        s.position.x = u.bx + Math.sin(t * .55 + u.phase) * .18;
        s.position.y = Math.abs(Math.sin(t * 3 + u.phase)) * .05;
        s.rotation.y = Math.sin(t * .55 + u.phase) * .3;
      }
    } else {
      for (const n of this.game.data.nodes) {
        const r = this.nodeRings[n.id]; if (!r) continue;
        r.material.color.setHex(n.kind === 'resource' ? 0x7fe07a : n.captured ? 0x6bc4ff : 0xff8b4a);
        r.material.opacity = (n.id === this.hovered ? .95 : .55) + Math.sin(t * 3 + n.id.length) * .15;
        r.scale.setScalar(n.id === this.hovered ? 1.12 : 1);
      }
      this.updateMarches();
      for (const g of this.marchRoot.children) {
        const m = g.userData.march, p = Math.min(1, m.progress);
        const { from, to } = g.userData;
        g.position.set(from.x + (to.x - from.x) * p, Math.sin(p * Math.PI) * .45, from.z + (to.z - from.z) * p);
        g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      }
    }
    this.sunK.position.x = this.sunA.position.x = -14 + Math.sin(t * .03) * 3;
    this.renderer.render(this.view === 'kingdom' ? this.kingdom : this.atlas, this.camera);
  }
}
