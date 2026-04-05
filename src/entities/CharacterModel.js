import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class CharacterModel {
  constructor(scene, world, position, isEnemy) {
    this.scene = scene;
    this.world = world;
    this.isEnemy = isEnemy;
    this.health = 100;
    this.isDead = false;
    
    this.bodyShape = new CANNON.Box(new CANNON.Vec3(0.5, 1, 0.5));
    this.body = new CANNON.Body({
      mass: 5,
      material: new CANNON.Material({ friction: 0.1, restitution: 0 }),
      fixedRotation: true,
      linearDamping: 0.9,
    });
    this.body.addShape(this.bodyShape);
    this.body.position.copy(position);
    this.world.addBody(this.body);
    
    this.group = new THREE.Group();
    this.scene.add(this.group);
    
    const teamColor = isEnemy ? 0xff4655 : 0x5bc0de;
    const skinColor = 0xffe0bd;
    const pantsColor = 0x333333;
    
    const torsoGeo = new THREE.BoxGeometry(1, 1, 0.5);
    const torsoMat = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.4 });
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.y = 0;
    this.group.add(torso);
    
    const headGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const headMat = new THREE.MeshStandardMaterial({ color: skinColor });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 0.8;
    this.group.add(head);
    
    const armGeo = new THREE.BoxGeometry(0.3, 1, 0.3);
    const armMat = new THREE.MeshStandardMaterial({ color: skinColor });
    this.leftArm = new THREE.Mesh(armGeo, armMat);
    this.leftArm.position.set(-0.65, 0, 0);
    this.group.add(this.leftArm);
    
    this.rightArm = new THREE.Mesh(armGeo, armMat);
    this.rightArm.position.set(0.65, 0, 0);
    this.group.add(this.rightArm);
    
    const legGeo = new THREE.BoxGeometry(0.4, 1, 0.4);
    const legMat = new THREE.MeshStandardMaterial({ color: pantsColor });
    this.leftLeg = new THREE.Mesh(legGeo, legMat);
    this.leftLeg.position.set(-0.25, -1, 0);
    this.group.add(this.leftLeg);
    
    this.rightLeg = new THREE.Mesh(legGeo, legMat);
    this.rightLeg.position.set(0.25, -1, 0);
    this.group.add(this.rightLeg);
    
    this.meshes = [torso, head, this.leftArm, this.rightArm, this.leftLeg, this.rightLeg];
    this.meshes.forEach(m => {
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData = { character: this }; // Link for raycaster damage
    });
    
    this.animTime = 0;
  }
  
  takeDamage(amount) {
    if (this.isDead) return;
    this.health -= amount;
    
    this.meshes.forEach(m => {
      const orig = m.material.color.getHex();
      m.material.color.setHex(0xffffff);
      setTimeout(() => m.material.color.setHex(orig), 100);
    });

    if (this.health <= 0) {
      this.die();
    }
  }
  
  die() {
    this.isDead = true;
    this.group.rotation.x = -Math.PI / 2;
    this.group.position.y -= 1;
    this.world.removeBody(this.body);
  }
  
  update(delta) {
    if (this.isDead) return;
    
    this.group.position.copy(this.body.position);
    
    const velocity = this.body.velocity;
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    
    if (speed > 0.5) {
      this.animTime += delta * speed * 2;
      this.leftLeg.rotation.x = Math.sin(this.animTime) * 0.5;
      this.rightLeg.rotation.x = -Math.sin(this.animTime) * 0.5;
      this.leftArm.rotation.x = -Math.sin(this.animTime) * 0.5;
      this.rightArm.rotation.x = Math.sin(this.animTime) * 0.5;
    } else {
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      this.leftArm.rotation.x = 0;
      this.rightArm.rotation.x = 0;
      this.animTime = 0;
    }
  }
}
