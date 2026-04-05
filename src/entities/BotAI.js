import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { CharacterModel } from './CharacterModel.js';

export class BotAI {
  constructor(sceneManager, isEnemy, spawnPosition) {
    this.sceneManager = sceneManager;
    this.isEnemy = isEnemy;
    
    this.model = new CharacterModel(
      sceneManager.scene,
      sceneManager.world,
      spawnPosition,
      isEnemy
    );
    
    this.state = 'IDLE'; // IDLE, MOVE_TO_OBJECTIVE, ATTACK
    this.targetPos = new CANNON.Vec3(0, 5, 0); // Middle of map
    this.speed = 6;
    
    this.lastFireTime = 0;
    this.fireRate = 0.5;
  }
  
  update(delta) {
    this.model.update(delta);
    
    if (this.model.isDead) return;
    if (this.sceneManager.gameManager && this.sceneManager.gameManager.state === 'BUY') return; // Don't move in buy phase
    
    // Basic Logic: Move to middle, shoot player if close
    const playerBody = this.sceneManager.playerController.playerBody;
    const distToPlayer = this.model.body.position.distanceTo(playerBody.position);
    
    if (this.isEnemy && distToPlayer < 40) {
      this.state = 'ATTACK';
    } else {
      this.state = 'MOVE_TO_OBJECTIVE';
    }
    
    if (this.state === 'MOVE_TO_OBJECTIVE') {
      const dir = new CANNON.Vec3();
      this.targetPos.vsub(this.model.body.position, dir);
      dir.y = 0;
      
      const length = dir.length();
      if (length > 2) {
        dir.normalize();
        this.model.body.velocity.x = dir.x * this.speed;
        this.model.body.velocity.z = dir.z * this.speed;
        
        // Look at target
        const angle = Math.atan2(dir.x, dir.z);
        this.model.group.rotation.y = angle;
      }
    } else if (this.state === 'ATTACK') {
      // Look at player
      const dir = new CANNON.Vec3();
      playerBody.position.vsub(this.model.body.position, dir);
      dir.y = 0;
      if (dir.lengthSq() > 0) dir.normalize();
      
      const angle = Math.atan2(dir.x, dir.z);
      this.model.group.rotation.y = angle;
      
      this.model.body.velocity.x = 0;
      this.model.body.velocity.z = 0;
      
      this.fire(delta);
    }
  }
  
  fire(delta) {
    const now = performance.now() / 1000;
    if (now - this.lastFireTime < this.fireRate) return;
    this.lastFireTime = now;
    
    // Very simple hit scan logic (RNG)
    if (Math.random() < 0.2) {
      // 20% accuracy
      const hudHealth = document.querySelector('#health-bar .value');
      let currentHP = parseInt(hudHealth.innerText) || 100;
      currentHP -= 10;
      hudHealth.innerText = currentHP;
      
      // Graphic flash
      const hud = document.getElementById('hud');
      hud.style.backgroundColor = 'rgba(255,0,0,0.3)';
      setTimeout(() => hud.style.backgroundColor = 'transparent', 100);
      
      if (currentHP <= 0) {
         if (this.sceneManager.gameManager) this.sceneManager.gameManager.endRound(2);
      }
    }
  }
}
