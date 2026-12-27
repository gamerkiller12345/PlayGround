import './style.css';
import { game } from './state.js';
import { World3D } from './scene.js';
import { UI } from './ui.js';

const ui = new UI();
const scene = new World3D(document.querySelector('canvas.scene'), game, {
  onNodeClick: id => {
    if (id === '__monster') ui.open('monsters');
    else if (id?.startsWith('player:')) ui.open('player', id.slice(7));
    else if (id) { ui.selectedNode = id; ui.open('node'); }
    else ui.close();
  },
  onBuildingClick: () => ui.open('build')
});
ui.attach(scene);

let captured = game.data.nodes.filter(n => n.captured).length, monsterLv = game.data.monsterProgress;
game.on('change', () => {
  const nowCap = game.data.nodes.filter(n => n.captured).length;
  if (nowCap !== captured) { captured = nowCap; scene.buildNodes(); }
  if (game.data.monsterProgress !== monsterLv) { monsterLv = game.data.monsterProgress; scene.refreshMonster(); }
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(2, (now - last) / 1000); last = now;
  let rem = dt;
  while (rem > 0) { const step = Math.min(.25, rem); game.tick(step); rem -= step; }
  scene.render(now / 1000, Math.min(.25, dt));
}
requestAnimationFrame(frame);
