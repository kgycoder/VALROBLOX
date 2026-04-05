import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class PlayerController {
  constructor(camera, world, scene) {
    this.camera = camera;
    this.world = world;
    this.scene = scene;
    
    // Settings
    this.speed = 10;
    this.jumpVelocity = 12;
    this.mouseSensitivity = 0.002;
    
    // Physics Body
    const radius = 1;
    this.playerShape = new CANNON.Sphere(radius);
    this.playerBody = new CANNON.Body({
      mass: 5,
      material: new CANNON.Material({ friction: 0.0, restitution: 0.0 }),
      fixedRotation: true,
      linearDamping: 0.9 // High damping for snappy movement
    });
    this.playerBody.addShape(this.playerShape);
    this.playerBody.position.set(0, 5, 0);
    this.world.addBody(this.playerBody);
    
    // Camera Container (Yaw)
    this.pitchObject = new THREE.Object3D();
    this.pitchObject.add(camera);
    
    this.yawObject = new THREE.Object3D();
    this.yawObject.position.y = 1; // Eye level
    this.yawObject.add(this.pitchObject);
    this.scene.add(this.yawObject);
    
    // Inputs
    this.keys = { forward: false, backward: false, left: false, right: false, jump: false };
    
    this.setupInputs();
    
    // State
    this.canJump = false;
    
    // Ground detection collision
    this.playerBody.addEventListener("collide", (e) => {
      const contact = e.contact;
      
      // Fix normal direction
      if (contact.bi.id === this.playerBody.id) {
        contact.ni.negate(contact.ni);
      }
      
      const dot = contact.ni.dot(new CANNON.Vec3(0, 1, 0));
      if (dot > 0.5) {
        this.canJump = true;
      }
    });

    this.currentVelocity = 0;
  }
  
  setupInputs() {
    document.addEventListener('keydown', (e) => this.onKeyDown(e));
    document.addEventListener('keyup', (e) => this.onKeyUp(e));
    document.addEventListener('mousemove', (e) => this.onMouseMove(e));
  }
  
  onKeyDown(e) {
    switch (e.code) {
      case 'KeyW': this.keys.forward = true; break;
      case 'KeyS': this.keys.backward = true; break;
      case 'KeyA': this.keys.left = true; break;
      case 'KeyD': this.keys.right = true; break;
      case 'Space': 
        if (this.canJump) {
          this.playerBody.velocity.y = this.jumpVelocity;
          this.canJump = false;
        }
        break;
    }
  }
  
  onKeyUp(e) {
    switch (e.code) {
      case 'KeyW': this.keys.forward = false; break;
      case 'KeyS': this.keys.backward = false; break;
      case 'KeyA': this.keys.left = false; break;
      case 'KeyD': this.keys.right = false; break;
    }
  }
  
  onMouseMove(e) {
    if (document.pointerLockElement !== document.body) return;
    
    this.yawObject.rotation.y -= e.movementX * this.mouseSensitivity;
    this.pitchObject.rotation.x -= e.movementY * this.mouseSensitivity;
    
    // Clamp pitch
    this.pitchObject.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.pitchObject.rotation.x));
  }
  
  update(delta) {
    // Movement logic
    const inputVelocity = new THREE.Vector3(0, 0, 0);
    
    if (this.keys.forward) inputVelocity.z -= 1;
    if (this.keys.backward) inputVelocity.z += 1;
    if (this.keys.left) inputVelocity.x -= 1;
    if (this.keys.right) inputVelocity.x += 1;
    
    if (inputVelocity.lengthSq() > 0) {
        inputVelocity.normalize();
    }
    inputVelocity.applyQuaternion(this.yawObject.quaternion);
    inputVelocity.multiplyScalar(this.speed);
    
    // Apply velocity to physical body but preserve Y (gravity/jump)
    this.playerBody.velocity.x = inputVelocity.x;
    this.playerBody.velocity.z = inputVelocity.z;
    
    // Sync graphical camera center with physical body
    this.yawObject.position.copy(this.playerBody.position);
    this.yawObject.position.y += 1; // Camera is offset above body center

    // Track state for weapon spread
    this.currentVelocity = inputVelocity.length();
  }
}
