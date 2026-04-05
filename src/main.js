import { SceneManager } from './game/SceneManager.js';

let sceneManager;

function init() {
  const canvas = document.getElementById('game-canvas');
  sceneManager = new SceneManager(canvas);

  const blocker = document.getElementById('blocker');
  const instructions = document.getElementById('instructions');
  const hud = document.getElementById('hud');

  instructions.addEventListener('click', () => {
    sceneManager.lockPointer();
  });

  sceneManager.onLock = () => {
    instructions.style.display = 'none';
    blocker.style.display = 'none';
    hud.classList.remove('hidden');
  };

  sceneManager.onUnlock = () => {
    blocker.style.display = 'flex';
    instructions.style.display = '';
    hud.classList.add('hidden');
  };

  // Start loop
  sceneManager.animate();
}

window.onload = init;
