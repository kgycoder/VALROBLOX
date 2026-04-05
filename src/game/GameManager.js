import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class GameManager {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
    
    this.state = 'WARMUP'; // WARMUP, BUY, COMBAT, END
    this.allyScore = 0;
    this.enemyScore = 0;
    this.maxRounds = 25; // First to 13
    this.winScore = 13;
    this.roundTime = 0;
    this.timerInterval = null;
    
    this.uiRoundStatus = document.querySelector('#round-timer .status');
    this.uiRoundTime = document.querySelector('#round-timer .time');
    this.uiScoreAlly = document.querySelector('#score-bar .ally');
    this.uiScoreEnemy = document.querySelector('#score-bar .enemy');
    
    this.forceFields = [];
    
    this.startRound();
  }
  
  createBuyPhaseForcefields() {
    this.removeForcefields();
    // Middle of the map divider
    const ff = this.sceneManager.createBox(
        new CANNON.Vec3(0, 10, 0),
        new CANNON.Vec3(200, 20, 2),
        0x00aaff
    );
    
    // Make transparent
    ff.mesh.material.transparent = true;
    ff.mesh.material.opacity = 0.3;
    ff.mesh.material.emissive = new THREE.Color(0x004488);
    ff.mesh.material.needsUpdate = true;
    
    this.forceFields.push(ff);
  }

  removeForcefields() {
    this.forceFields.forEach((ff) => {
      this.sceneManager.scene.remove(ff.mesh);
      this.sceneManager.world.removeBody(ff.body);
    });
    this.forceFields = [];
  }
  
  startRound() {
    this.state = 'BUY';
    this.roundTime = 10;
    
    if (this.uiRoundStatus) {
        this.uiRoundStatus.innerText = 'BUY PHASE';
        this.uiRoundTime.innerText = this.roundTime;
    }
    
    // Reset player position to base (Z > 0 side)
    if (this.sceneManager.playerController) {
        this.sceneManager.playerController.playerBody.position.set(0, 5, 80);
        this.sceneManager.playerController.playerBody.velocity.set(0, 0, 0);
    }
    
    this.createBuyPhaseForcefields();
    
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      this.roundTime--;
      if (this.uiRoundTime) this.uiRoundTime.innerText = Math.max(0, this.roundTime);
      
      if (this.roundTime <= 0) {
        if (this.state === 'BUY') {
          this.startCombat();
        } else if (this.state === 'COMBAT') {
          // Time limit reached
          this.endRound(0); // 0 = tie
        }
      }
    }, 1000);
  }
  
  startCombat() {
    this.state = 'COMBAT';
    this.roundTime = 100;
    if (this.uiRoundStatus) this.uiRoundStatus.innerText = 'COMBAT PHASE';
    
    this.removeForcefields();
  }
  
  endRound(winner) {
    if (this.state === 'END') return;
    this.state = 'END';
    
    if (winner === 1) this.allyScore++;
    else if (winner === 2) this.enemyScore++;
    
    if (this.uiScoreAlly) this.uiScoreAlly.innerText = this.allyScore;
    if (this.uiScoreEnemy) this.uiScoreEnemy.innerText = this.enemyScore;
    
    if (this.allyScore >= this.winScore) {
      if (this.uiRoundStatus) this.uiRoundStatus.innerText = 'VICTORY!';
      clearInterval(this.timerInterval);
    } else if (this.enemyScore >= this.winScore) {
      if (this.uiRoundStatus) this.uiRoundStatus.innerText = 'DEFEAT!';
      clearInterval(this.timerInterval);
    } else {
      if (this.uiRoundStatus) this.uiRoundStatus.innerText = 'ROUND OVER';
      setTimeout(() => this.startRound(), 4000); 
    }
  }
}
