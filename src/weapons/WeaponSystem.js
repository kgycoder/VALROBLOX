import * as THREE from 'three';

export class WeaponSystem {
  constructor(camera, scene, viewModel, playerController) {
    this.camera = camera;
    this.scene = scene;
    this.viewModel = viewModel;
    this.playerController = playerController;

    // Weapon Stats
    this.fireRate = 0.1; // 10 rounds per second
    this.lastFireTime = 0;
    this.damage = 30;
    this.ammo = 30;
    this.maxAmmo = 30;
    this.totalAmmo = 90;
    this.isReloading = false;
    
    // Spread physics
    this.baseSpread = 0.01;
    this.moveSpreadPenalty = 0.05;
    this.adsSpreadModifier = 0.2; // 20% of normal spread when ADS

    // Inputs
    this.isShooting = false;
    this.isADS = false;

    this.setupInputs();
    
    // Raycaster
    this.raycaster = new THREE.Raycaster();
  }

  setupInputs() {
    document.addEventListener('mousedown', (e) => {
      if (document.pointerLockElement !== document.body) return;
      if (e.button === 0) this.isShooting = true;
      if (e.button === 2) {
        this.isADS = true;
        this.viewModel.setADS(true);
      }
    });

    document.addEventListener('mouseup', (e) => {
      if (document.pointerLockElement !== document.body) return;
      if (e.button === 0) this.isShooting = false;
      if (e.button === 2) {
        this.isADS = false;
        this.viewModel.setADS(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.code === 'KeyR' && !this.isReloading && this.ammo < this.maxAmmo && this.totalAmmo > 0) {
        this.reload();
      }
    });
  }

  reload() {
    this.isReloading = true;
    
    // Fake reload animation (dip weapon down)
    this.viewModel.recoilRotation.x = -Math.PI / 4;
    
    setTimeout(() => {
      const needed = this.maxAmmo - this.ammo;
      if (this.totalAmmo >= needed) {
        this.ammo = this.maxAmmo;
        this.totalAmmo -= needed;
      } else {
        this.ammo += this.totalAmmo;
        this.totalAmmo = 0;
      }
      this.isReloading = false;
      this.updateHUD();
    }, 2000);
  }

  fire() {
    if (this.isReloading || this.ammo <= 0) return;
    
    const now = performance.now() / 1000;
    if (now - this.lastFireTime < this.fireRate) return;
    
    this.lastFireTime = now;
    this.ammo--;
    this.updateHUD();

    // Spread calculation
    let spread = this.baseSpread;
    if (this.playerController.currentVelocity > 1) {
      spread += this.moveSpreadPenalty;
    }
    if (this.isADS) {
      spread *= this.adsSpreadModifier;
    }

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    
    // Apply spread
    dir.x += (Math.random() - 0.5) * spread;
    dir.y += (Math.random() - 0.5) * spread;
    dir.z += (Math.random() - 0.5) * spread;
    dir.normalize();

    this.raycaster.set(this.camera.getWorldPosition(new THREE.Vector3()), dir);

    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    for (let i = 0; i < intersects.length; i++) {
        const hitData = intersects[i].object.userData;
        if (hitData && hitData.character) {
            const char = hitData.character;
            if (char.isEnemy) { 
                // Headshot is 100 damage, body is 30
                const damage = (intersects[i].object.geometry.type === 'BoxGeometry' && intersects[i].object.position.y === 0.8) ? 100 : 30;
                char.takeDamage(damage);
                
                // Hitmarker effect on crosshair container
                const crosshair = document.getElementById('crosshair');
                crosshair.style.filter = 'drop-shadow(0 0 5px red)';
                setTimeout(() => crosshair.style.filter = 'none', 100);
            }
            break;
        } else if (intersects[i].object.geometry.type !== 'BoxGeometry') {
            // Ignore other stuff or break if hit map bounds
            if (!intersects[i].object.material.transparent) break;
        }
    }

    // Visuals
    this.viewModel.applyRecoil(1);
    this.expandCrosshair(spread);
  }

  expandCrosshair(spreadAmount) {
    const crosshair = document.getElementById('crosshair');
    const scale = 1 + spreadAmount * 50;
    crosshair.style.transform = `translate(-50%, -50%) scale(${scale})`;
    
    clearTimeout(this.crosshairTimeout);
    this.crosshairTimeout = setTimeout(() => {
      crosshair.style.transform = 'translate(-50%, -50%) scale(1)';
    }, 100);
  }

  updateHUD() {
    const ammoBar = document.querySelector('#ammo-bar .value');
    if (ammoBar) {
      ammoBar.innerText = `${this.ammo} / ${this.totalAmmo}`;
    }
  }

  update(delta) {
    if (this.isShooting) {
      this.fire();
    }
    
    this.viewModel.update(delta);
  }
}
