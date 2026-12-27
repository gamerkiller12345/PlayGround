import './style.css';
import { game } from './state.js';
import { World3D } from './scene.js';
import { UI } from './ui.js';

const ui = new UI();
const scene = new World3D(document.querySelector('canvas.scene'), game, {
  onNodeClick: id => { if (id) { ui.selectedNode = id; ui.open('node'); } else ui.close(); },
  onBuildingClick: () => ui.open('build')
});
ui.attach(scene);
game.on('change', () => scene.buildNodes());

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.25, (now - last) / 1000); last = now;
  game.tick(dt);
  scene.render(now / 1000, dt);
}
requestAnimationFrame(frame);
