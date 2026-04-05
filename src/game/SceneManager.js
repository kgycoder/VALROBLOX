import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { PlayerController } from '../player/PlayerController.js';
import { ViewModel } from '../weapons/ViewModel.js';
import { WeaponSystem } from '../weapons/WeaponSystem.js';
import { GameManager } from './GameManager.js';
import { BotAI } from '../entities/BotAI.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    
    // Time tracking
    this.clock = new THREE.Clock();
    
    // Initialize Three.js
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky blue
    this.scene.fog = new THREE.Fog(0x87ceeb, 0, 750);
    
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Initialize Cannon.js (Physics)
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -30, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.solver.iterations = 10;
    
    this.physicsMaterial = new CANNON.Material('standard');
    const physicsContactMaterial = new CANNON.ContactMaterial(
      this.physicsMaterial,
      this.physicsMaterial,
      { friction: 0.1, restitution: 0.0 }
    );
    this.world.addContactMaterial(physicsContactMaterial);

    this.setupLights();
    this.setupMap();

    // Initialize Custom Systems
    this.playerController = new PlayerController(this.camera, this.world, this.scene);
    this.viewModel = new ViewModel(this.camera);
    this.weaponSystem = new WeaponSystem(this.camera, this.scene, this.viewModel, this.playerController);
    this.gameManager = new GameManager(this);
    
    this.bots = [];
    this.spawnBots();

    window.addEventListener('resize', this.onWindowResize.bind(this));
    
    this.onLock = null;
    this.onUnlock = null;
    document.addEventListener('pointerlockchange', this.onPointerlockChange.bind(this));
  }

  setupLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(100, 200, 50);
    dirLight.castShadow = true;
    dirLight.shadow.camera.top = 200;
    dirLight.shadow.camera.bottom = -200;
    dirLight.shadow.camera.left = -200;
    dirLight.shadow.camera.right = 200;
    dirLight.shadow.camera.near = 0.1;
    dirLight.shadow.camera.far = 500;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    this.scene.add(dirLight);
  }

  spawnBots() {
    this.bots.forEach(b => {
        b.model.die();
    });
    this.bots = [];
    
    // Spawn 4 allies
    for(let i=0; i<4; i++) {
        const pos = new CANNON.Vec3((Math.random()-0.5)*20, 5, 80 + Math.random()*10);
        this.bots.push(new BotAI(this, false, pos));
    }
    
    // Spawn 5 enemies
    for(let i=0; i<5; i++) {
        const pos = new CANNON.Vec3((Math.random()-0.5)*20, 5, -80 - Math.random()*10);
        this.bots.push(new BotAI(this, true, pos));
    }
  }

  setupMap() {
    // Ground
    const groundGeometry = new THREE.PlaneGeometry(200, 200);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.8 });
    const groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    this.scene.add(groundMesh);

    // Ground Physics
    const groundShape = new CANNON.Plane();
    const groundBody = new CANNON.Body({ mass: 0, material: this.physicsMaterial });
    groundBody.addShape(groundShape);
    groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    this.world.addBody(groundBody);

    // Map walls
    this.createBox(new CANNON.Vec3(0, 5, -100), new CANNON.Vec3(200, 10, 2), 0x333333); // North
    this.createBox(new CANNON.Vec3(0, 5, 100), new CANNON.Vec3(200, 10, 2), 0x333333);  // South
    this.createBox(new CANNON.Vec3(-100, 5, 0), new CANNON.Vec3(2, 10, 200), 0x333333); // West
    this.createBox(new CANNON.Vec3(100, 5, 0), new CANNON.Vec3(2, 10, 200), 0x333333);  // East

    // Obstacles
    this.createBox(new CANNON.Vec3(20, 5, 20), new CANNON.Vec3(10, 10, 10), 0x777777);
    this.createBox(new CANNON.Vec3(-20, 5, -20), new CANNON.Vec3(10, 10, 10), 0x777777);
  }

  createBox(position, size, color) {
    const halfExtents = new CANNON.Vec3(size.x * 0.5, size.y * 0.5, size.z * 0.5);
    const shape = new CANNON.Box(halfExtents);
    const body = new CANNON.Body({ mass: 0, material: this.physicsMaterial });
    body.addShape(shape);
    body.position.copy(position);
    this.world.addBody(body);

    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    const material = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    
    return { mesh, body };
  }

  lockPointer() {
    document.body.requestPointerLock();
  }

  onPointerlockChange() {
    if (document.pointerLockElement === document.body) {
      if (this.onLock) this.onLock();
    } else {
      if (this.onUnlock) this.onUnlock();
    }
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));
    
    const delta = Math.min(this.clock.getDelta(), 0.1);
    
    // Step physics
    this.world.step(1 / 60, delta, 3);

    // Update Logic
    if (this.playerController) this.playerController.update(delta);
    if (this.weaponSystem) this.weaponSystem.update(delta);
    this.bots.forEach(bot => bot.update(delta));
    
    // Render
    this.renderer.render(this.scene, this.camera);
  }
}
