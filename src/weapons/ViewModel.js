import * as THREE from 'three';

export class ViewModel {
  constructor(camera) {
    this.camera = camera;
    
    this.viewGroup = new THREE.Group();
    this.camera.add(this.viewGroup);
    
    // Weapon Holder
    this.weaponGroup = new THREE.Group();
    this.viewGroup.add(this.weaponGroup);
    
    // Animations / Recoil interpolation values
    this.recoilPosition = new THREE.Vector3(0, 0, 0);
    this.recoilRotation = new THREE.Vector3(0, 0, 0);
    
    this.isADS = false;
    this.basePosition = new THREE.Vector3(0.3, -0.3, -0.6);
    this.adsPosition = new THREE.Vector3(0, -0.2, -0.5);

    // Initial position
    this.viewGroup.position.copy(this.basePosition);

    this.createDummyWeapon();
  }

  createDummyWeapon() {
    // Clear old
    while(this.weaponGroup.children.length > 0) { 
        this.weaponGroup.remove(this.weaponGroup.children[0]); 
    }

    // Rifle body representing an AR (like Vandal/Phantom)
    const bodyGeo = new THREE.BoxGeometry(0.08, 0.15, 0.6);
    const mat = new THREE.MeshStandardMaterial({ color: 0x444444 });
    const bodyMesh = new THREE.Mesh(bodyGeo, mat);
    this.weaponGroup.add(bodyMesh);

    // Barrel
    const barrelGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.4);
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
    const barrelMesh = new THREE.Mesh(barrelGeo, barrelMat);
    barrelMesh.rotation.x = Math.PI / 2;
    barrelMesh.position.z = -0.5;
    barrelMesh.position.y = 0.04;
    this.weaponGroup.add(barrelMesh);
    
    // Magazine
    const magGeo = new THREE.BoxGeometry(0.06, 0.2, 0.1);
    const magMesh = new THREE.Mesh(magGeo, mat);
    magMesh.position.y = -0.15;
    magMesh.position.z = -0.05;
    this.weaponGroup.add(magMesh);
    
    // Sight (Iron Sight)
    const sightGeo = new THREE.BoxGeometry(0.02, 0.03, 0.02);
    const sightMesh = new THREE.Mesh(sightGeo, new THREE.MeshStandardMaterial({ color: 0xff0000 }));
    sightMesh.position.y = 0.09;
    sightMesh.position.z = -0.2;
    this.weaponGroup.add(sightMesh);
  }

  applyRecoil(intensity) {
    // Snap weapon back and up
    this.recoilPosition.z += 0.05 * intensity;
    this.recoilRotation.x += 0.03 * intensity; // pitch up
    
    // Random side recoil
    this.recoilRotation.y += (Math.random() - 0.5) * 0.02 * intensity;
  }

  setADS(enable) {
    this.isADS = enable;
  }

  update(delta) {
    // Handle ADS Transition
    const targetPos = this.isADS ? this.adsPosition : this.basePosition;
    
    // Interpolate view object to target (ADS)
    this.viewGroup.position.lerp(targetPos, delta * 15);

    // Decay recoil back to zero
    this.recoilPosition.lerp(new THREE.Vector3(0,0,0), delta * 10);
    this.recoilRotation.lerp(new THREE.Vector3(0,0,0), delta * 15);

    // Apply recoil on top of current local weapon pos
    this.weaponGroup.position.copy(this.recoilPosition);
    this.weaponGroup.rotation.set(this.recoilRotation.x, this.recoilRotation.y, this.recoilRotation.z);
  }
}
