import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  BiomeMode,
  BlockDef,
  GameScreen,
  HudSnapshot,
  LevelData,
  PlatformDef,
  SingleBiome,
} from './types';
import { BIOME_PALETTES, resolveBiomeAtX } from './biomes';
import { getRoadById } from './roads';
import { generateLevel } from './levels';
import { SoundEngine } from './audio';
import {
  buildCheckpointTotem,
  buildCoinMesh,
  buildEnemyModel,
  buildGemMesh,
  buildGoalArchway,
  buildHazardSpikes,
  buildHeroModel,
  buildInteractiveBlock,
  buildRoadPlatform,
  buildSceneryProp,
  buildSpringPad,
  buildUsedBlockMaterial,
  type HeroRig,
} from './models';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelComplete: (data: {
    levelNumber: number;
    biomeMode: BiomeMode;
    score: number;
    gems: [boolean, boolean, boolean];
  }) => void;
  onContextLost?: () => void;
}

interface RuntimePlatform {
  def: PlatformDef;
  mesh: THREE.Group;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
}

interface RuntimeBlock {
  def: BlockDef;
  mesh: THREE.Mesh;
  used: boolean;
  coinsLeft: number;
  bounceOffset: number;
  bounceVel: number;
}

interface RuntimeEnemy {
  id: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: number;
  alive: boolean;
  squash: number;
  kind: 'beetle' | 'rockcrab' | 'snowgolem';
}

interface RuntimeCoin {
  mesh: THREE.Group;
  x: number;
  y: number;
  baseY: number;
  collected: boolean;
  phase: number;
}

interface RuntimeGem {
  mesh: THREE.Group;
  x: number;
  y: number;
  baseY: number;
  index: 0 | 1 | 2;
  collected: boolean;
}

interface RuntimeSpring {
  mesh: THREE.Group;
  x: number;
  y: number;
  power: number;
  anim: number;
}

interface RuntimeHazard {
  x: number;
  y: number;
  width: number;
}

interface RuntimeCheckpoint {
  mesh: THREE.Group;
  orb: THREE.Mesh;
  x: number;
  y: number;
  reached: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatingPopup {
  mesh: THREE.Group;
  x: number;
  y: number;
  vy: number;
  life: number;
}

// Module-level reusable math helpers (zero GC inside animation loop)
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _targetColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class PlatformerEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private worldGroup: THREE.Group;
  private fxGroup: THREE.Group;
  private ambientPoints: THREE.Points;
  private ambientGeo: THREE.BufferGeometry;
  private ambientMat: THREE.PointsMaterial;

  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.Fog;
  private bgColor = new THREE.Color('#78c0e0');

  private heroRig: HeroRig;
  private heroShadow: THREE.Mesh;
  private goalFlag: THREE.Mesh | null = null;
  private usedBlockMat: THREE.MeshStandardMaterial;

  private sound: SoundEngine;
  private maxAnisotropy = 4;

  // Game configuration
  private screen: GameScreen = 'menu';
  private biomeMode: BiomeMode = 'hutan';
  private activeBiome: SingleBiome = 'hutan';
  private roadId = 1;
  private levelNumber = 1;
  private cameraStyle: 'classic' | 'wide' = 'classic';
  private levelData!: LevelData;

  // Runtime world lists
  private platforms: RuntimePlatform[] = [];
  private blocks: RuntimeBlock[] = [];
  private enemies: RuntimeEnemy[] = [];
  private coinsList: RuntimeCoin[] = [];
  private gemsList: RuntimeGem[] = [];
  private springs: RuntimeSpring[] = [];
  private hazards: RuntimeHazard[] = [];
  private checkpoints: RuntimeCheckpoint[] = [];
  private particles: Particle[] = [];
  private popups: FloatingPopup[] = [];
  private particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);

  // Player state
  private px = 0;
  private py = 0.2;
  private vx = 0;
  private vy = 0;
  private facing = 1;
  private grounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpsUsed = 0;
  private invulnTimer = 0;
  private squashY = 1;
  private runPhase = 0;
  private spawnX = 0;
  private spawnY = 0.2;
  private checkpointReached = false;

  // Score & stats
  private score = 0;
  private coins = 0;
  private lives = 3;
  private maxLives = 3;
  private gems: [boolean, boolean, boolean] = [false, false, false];
  private timeLeft = 120;
  private hasShield = false;
  private hasFeather = false;
  private combo = 0;
  private comboTimer = 0;
  private elapsed = 0;
  private cameraX = 4;
  private cameraY = 3.2;
  private shakeTimer = 0;
  private hudEmitTimer = 0;

  // Inputs
  private inputLeft = false;
  private inputRight = false;
  private inputJumpHeld = false;
  private inputDash = false;
  private touchLeft = false;
  private touchRight = false;
  private touchJump = false;
  private touchDash = false;

  // Loop
  private rafId = 0;
  private lastTimestamp = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks,
    initial: {
      biomeMode: BiomeMode;
      roadId: number;
      levelNumber: number;
      muted: boolean;
      cameraStyle: 'classic' | 'wide';
    }
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.biomeMode = initial.biomeMode;
    this.roadId = initial.roadId;
    this.levelNumber = initial.levelNumber;
    this.cameraStyle = initial.cameraStyle;
    this.sound = new SoundEngine(initial.muted);

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // WebGL context safety
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.scene = new THREE.Scene();
    this.scene.background = this.bgColor;
    this.fog = new THREE.Fog('#a6d9b8', 28, 98);
    this.scene.fog = this.fog;

    // Studio environment reflection via RoomEnvironment (PMREM)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 220);
    this.camera.position.set(4, 5.2, 16.5);
    this.camera.lookAt(4, 2, 0);

    // Three-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight('#a8e4ff', '#3d5c32', 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff1cc', 2.35);
    this.sunLight.position.set(16, 28, 18);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#98f5be', 0.75);
    this.rimLight.position.set(-14, 10, -18);
    this.scene.add(this.rimLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);

    // Ambient floating pollen/dust/snowflakes
    const pCount = 90;
    const positions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = Math.random() * 14 - 2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    this.ambientGeo = new THREE.BufferGeometry();
    this.ambientGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.ambientMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.22,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.ambientPoints = new THREE.Points(this.ambientGeo, this.ambientMat);
    this.scene.add(this.ambientPoints);

    // Hero character & contact shadow grounding plane
    this.heroRig = buildHeroModel();
    this.scene.add(this.heroRig.root);

    this.heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 18),
      new THREE.MeshBasicMaterial({
        color: 0x0b1612,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      })
    );
    this.heroShadow.rotation.x = -Math.PI / 2;
    this.heroShadow.position.y = 0.04;
    this.scene.add(this.heroShadow);

    this.usedBlockMat = buildUsedBlockMaterial();

    // Load initial level preview
    this.loadLevel(this.levelNumber, this.biomeMode, this.roadId, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);

    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
    this.emitHud();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  private handleContextRestored = () => {
    this.loadLevel(this.levelNumber, this.biomeMode, this.roadId, this.screen === 'menu');
  };

  private clearWorld() {
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
    }
    while (this.fxGroup.children.length > 0) {
      const child = this.fxGroup.children[0];
      this.fxGroup.remove(child);
    }
    this.platforms = [];
    this.blocks = [];
    this.enemies = [];
    this.coinsList = [];
    this.gemsList = [];
    this.springs = [];
    this.hazards = [];
    this.checkpoints = [];
    this.particles = [];
    this.popups = [];
    this.goalFlag = null;
  }

  public loadLevel(
    levelNumber: number,
    biomeMode: BiomeMode,
    roadId: number,
    stayOnMenu = false
  ) {
    this.levelNumber = Math.max(1, Math.min(50, levelNumber));
    this.biomeMode = biomeMode;
    this.roadId = Math.max(1, Math.min(50, roadId));
    this.levelData = generateLevel(this.levelNumber, this.biomeMode);
    this.rebuildWorldMesh();

    this.spawnX = this.levelData.spawnX;
    this.spawnY = this.levelData.spawnY;
    this.px = this.spawnX;
    this.py = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.jumpsUsed = 0;
    this.invulnTimer = 0;
    this.checkpointReached = false;
    this.score = 0;
    this.coins = 0;
    this.lives = this.maxLives;
    this.gems = [false, false, false];
    this.timeLeft = this.levelData.timeLimit;
    this.hasShield = false;
    this.hasFeather = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.cameraX = this.px + 4;
    this.cameraY = 2.6;

    this.activeBiome = resolveBiomeAtX(
      this.biomeMode,
      this.px,
      this.levelData.zoneBreaks
    );
    this.applyBiomeAtmosphere(this.activeBiome, 1);

    this.heroRig.root.position.set(this.px, this.py, 0);
    this.heroRig.shieldAura.visible = false;
    this.heroRig.featherWingL.visible = false;
    this.heroRig.featherWingR.visible = false;

    if (stayOnMenu) {
      this.screen = 'menu';
      this.sound.pauseBgm();
    } else {
      this.screen = 'playing';
      this.sound.startBgm();
    }
    this.emitHud();
  }

  private rebuildWorldMesh() {
    this.clearWorld();
    const road = getRoadById(this.roadId);

    // Platforms
    for (const def of this.levelData.platforms) {
      const mesh = buildRoadPlatform(def, road, this.maxAnisotropy);
      this.worldGroup.add(mesh);
      this.platforms.push({ def, mesh, x: def.x, y: def.y, prevX: def.x, prevY: def.y });
    }

    // Interactive blocks (? and brick)
    for (const def of this.levelData.blocks) {
      const mesh = buildInteractiveBlock(def.kind, def.biome);
      mesh.position.set(def.x, def.y, 0);
      this.worldGroup.add(mesh);
      this.blocks.push({
        def,
        mesh,
        used: false,
        coinsLeft: def.reward === 'multi_coin' ? 3 : 1,
        bounceOffset: 0,
        bounceVel: 0,
      });
    }

    // Enemies
    for (const def of this.levelData.enemies) {
      const mesh = buildEnemyModel(def.kind);
      mesh.position.set(def.x, def.y, 0);
      this.worldGroup.add(mesh);
      this.enemies.push({
        id: def.id,
        mesh,
        x: def.x,
        y: def.y,
        minX: def.minX,
        maxX: def.maxX,
        speed: def.speed,
        dir: 1,
        alive: true,
        squash: 1,
        kind: def.kind,
      });
    }

    // Coins
    this.levelData.coins.forEach((c, idx) => {
      const mesh = buildCoinMesh();
      mesh.position.set(c.x, c.y, 0);
      this.worldGroup.add(mesh);
      this.coinsList.push({ mesh, x: c.x, y: c.y, baseY: c.y, collected: false, phase: idx * 0.6 });
    });

    // 3 Big Gem Medallions
    for (const g of this.levelData.gems) {
      const mesh = buildGemMesh();
      mesh.position.set(g.x, g.y, 0);
      this.worldGroup.add(mesh);
      this.gemsList.push({ mesh, x: g.x, y: g.y, baseY: g.y, index: g.index, collected: false });
    }

    // Springs
    for (const s of this.levelData.springs) {
      const mesh = buildSpringPad();
      mesh.position.set(s.x, s.y, 0);
      this.worldGroup.add(mesh);
      this.springs.push({ mesh, x: s.x, y: s.y, power: s.power, anim: 0 });
    }

    // Hazards
    for (const h of this.levelData.hazards) {
      const mesh = buildHazardSpikes(h.width, h.biome);
      mesh.position.set(h.x, h.y, 0);
      this.worldGroup.add(mesh);
      this.hazards.push({ x: h.x, y: h.y, width: h.width });
    }

    // Checkpoints
    for (const cp of this.levelData.checkpoints) {
      const { group, orb } = buildCheckpointTotem(cp.biome);
      group.position.set(cp.x, cp.y, -1.6);
      this.worldGroup.add(group);
      this.checkpoints.push({ mesh: group, orb, x: cp.x, y: cp.y, reached: false });
    }

    // Goal Archway
    const goalBiome = resolveBiomeAtX(
      this.biomeMode,
      this.levelData.goalX,
      this.levelData.zoneBreaks
    );
    const { group: goalGroup, flag } = buildGoalArchway(goalBiome);
    goalGroup.position.set(this.levelData.goalX, this.levelData.goalY, 0);
    this.worldGroup.add(goalGroup);
    this.goalFlag = flag;

    // Scenery props (trees, rocks, peaks, crystals, clouds)
    for (const prop of this.levelData.scenery) {
      const mesh = buildSceneryProp(prop.kind, prop.biome);
      mesh.position.set(prop.x, prop.y, prop.z);
      mesh.scale.setScalar(prop.scale);
      mesh.rotation.y = prop.rotY;
      this.worldGroup.add(mesh);
    }
  }

  public setRoadModel(roadId: number) {
    this.roadId = Math.max(1, Math.min(50, roadId));
    // Hot-swap platform visuals while preserving player position & progress!
    const road = getRoadById(this.roadId);
    for (const rp of this.platforms) {
      this.worldGroup.remove(rp.mesh);
      const nextMesh = buildRoadPlatform(rp.def, road, this.maxAnisotropy);
      nextMesh.position.set(rp.x, rp.y, 0);
      this.worldGroup.add(nextMesh);
      rp.mesh = nextMesh;
    }
    this.emitHud();
  }

  public setBiomePreview(biomeMode: BiomeMode, levelNumber?: number) {
    this.biomeMode = biomeMode;
    if (levelNumber !== undefined) this.levelNumber = levelNumber;
    this.loadLevel(this.levelNumber, this.biomeMode, this.roadId, this.screen === 'menu');
  }

  public setCameraStyle(style: 'classic' | 'wide') {
    this.cameraStyle = style;
  }

  public startPlay(levelNumber?: number, biomeMode?: BiomeMode, roadId?: number) {
    this.sound.unlock();
    const lvl = levelNumber ?? this.levelNumber;
    const bio = biomeMode ?? this.biomeMode;
    const rd = roadId ?? this.roadId;
    this.loadLevel(lvl, bio, rd, false);
  }

  public setPaused(paused: boolean) {
    if (this.screen !== 'playing' && this.screen !== 'paused') return;
    this.screen = paused ? 'paused' : 'playing';
    if (paused) this.sound.pauseBgm();
    else this.sound.startBgm();
    this.emitHud();
  }

  public returnToMenu() {
    this.screen = 'menu';
    this.sound.pauseBgm();
    this.resetInputs();
    this.emitHud();
  }

  public restartLevel() {
    this.sound.unlock();
    this.loadLevel(this.levelNumber, this.biomeMode, this.roadId, false);
  }

  public setMuted(muted: boolean) {
    this.sound.setMuted(muted);
    this.emitHud();
  }

  public setTouchInput(control: 'left' | 'right' | 'jump' | 'dash', pressed: boolean) {
    if (pressed) this.sound.unlock();
    if (control === 'left') this.touchLeft = pressed;
    else if (control === 'right') this.touchRight = pressed;
    else if (control === 'dash') this.touchDash = pressed;
    else if (control === 'jump') {
      if (pressed && !this.touchJump) {
        this.jumpBufferTimer = 0.14;
      }
      this.touchJump = pressed;
    }
  }

  private resetInputs() {
    this.inputLeft = false;
    this.inputRight = false;
    this.inputJumpHeld = false;
    this.inputDash = false;
    this.touchLeft = false;
    this.touchRight = false;
    this.touchJump = false;
    this.touchDash = false;
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.sound.unlock();

    if (code === 'ArrowLeft' || code === 'KeyA') this.inputLeft = true;
    if (code === 'ArrowRight' || code === 'KeyD') this.inputRight = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX') this.inputDash = true;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ') {
      this.inputJumpHeld = true;
      if (this.screen === 'playing') {
        this.jumpBufferTimer = 0.14;
      }
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (this.screen === 'playing') this.setPaused(true);
      else if (this.screen === 'paused') this.setPaused(false);
    }
    if (code === 'KeyR' && (this.screen === 'playing' || this.screen === 'gameover')) {
      this.restartLevel();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') this.inputLeft = false;
    if (code === 'ArrowRight' || code === 'KeyD') this.inputRight = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX') this.inputDash = false;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ') {
      this.inputJumpHeld = false;
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private spawnBurst(x: number, y: number, colorHex: number, count = 8, speed = 5.5) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, (Math.random() - 0.5) * 0.6);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const mag = speed * (0.45 + Math.random() * 0.65);
      this.fxGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * mag,
        vy: Math.sin(ang) * mag + 2.2,
        vz: (Math.random() - 0.5) * 2.5,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        gravity: 16,
      });
    }
  }

  private spawnPopCoin(x: number, y: number) {
    const g = buildCoinMesh();
    g.position.set(x, y, 0);
    this.fxGroup.add(g);
    this.popups.push({ mesh: g, x, y, vy: 7.5, life: 0.52 });
  }

  private applyBiomeAtmosphere(biome: SingleBiome, factor: number) {
    const pal = BIOME_PALETTES[biome];
    _targetColor.set(pal.skyBottom).lerp(_colorA.set(pal.skyTop), 0.36);
    this.bgColor.lerp(_targetColor, factor);
    this.fog.color.lerp(_colorB.set(pal.fogColor), factor);
    this.fog.near = THREE.MathUtils.lerp(this.fog.near, pal.fogNear, factor);
    this.fog.far = THREE.MathUtils.lerp(this.fog.far, pal.fogFar, factor);
    this.hemiLight.color.lerp(_colorA.set(pal.hemiSky), factor);
    this.hemiLight.groundColor.lerp(_colorB.set(pal.hemiGround), factor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      this.hemiLight.intensity,
      pal.hemiIntensity,
      factor
    );
    this.sunLight.color.lerp(_colorA.set(pal.sunColor), factor);
    this.sunLight.intensity = THREE.MathUtils.lerp(
      this.sunLight.intensity,
      pal.sunIntensity,
      factor
    );
    this.rimLight.color.lerp(_colorA.set(pal.rimColor), factor);
    this.ambientMat.color.lerp(_colorA.set(pal.particleColor), factor);
  }

  private hurtPlayer() {
    if (this.invulnTimer > 0) return;
    if (this.hasShield) {
      this.hasShield = false;
      this.heroRig.shieldAura.visible = false;
      this.invulnTimer = 1.6;
      this.vy = 9.5;
      this.shakeTimer = 0.22;
      this.sound.hurt();
      this.spawnBurst(this.px, this.py + 0.9, 0x45f5b3, 12, 6);
      this.emitHud();
      return;
    }

    this.lives -= 1;
    this.combo = 0;
    this.sound.hurt();
    this.shakeTimer = 0.28;
    this.spawnBurst(this.px, this.py + 0.8, 0xe6453a, 10, 6);

    if (this.lives <= 0) {
      this.screen = 'gameover';
      this.sound.pauseBgm();
      this.sound.gameover();
      this.emitHud();
      return;
    }

    this.invulnTimer = 1.8;
    this.vy = 10.5;
    this.vx = -this.facing * 4.5;
    this.emitHud();
  }

  private respawnAtCheckpoint() {
    this.lives -= 1;
    this.combo = 0;
    this.sound.hurt();
    this.shakeTimer = 0.25;
    if (this.lives <= 0) {
      this.screen = 'gameover';
      this.sound.pauseBgm();
      this.sound.gameover();
      this.emitHud();
      return;
    }
    this.px = this.spawnX;
    this.py = this.spawnY + 1.5;
    this.vx = 0;
    this.vy = 0;
    this.invulnTimer = 1.8;
    this.hasShield = false;
    this.heroRig.shieldAura.visible = false;
    this.emitHud();
  }

  private stepPhysics(dt: number) {
    // Update moving platforms
    for (const rp of this.platforms) {
      rp.prevX = rp.x;
      rp.prevY = rp.y;
      if (rp.def.kind === 'moving' && rp.def.moveRange && rp.def.moveSpeed) {
        const off = Math.sin(this.elapsed * rp.def.moveSpeed + (rp.def.movePhase ?? 0)) * rp.def.moveRange;
        if (rp.def.moveAxis === 'y') {
          rp.y = rp.def.y + off;
        } else {
          rp.x = rp.def.x + off;
        }
        rp.mesh.position.set(rp.x, rp.y, 0);
      }
    }

    // Read combined inputs
    const moveLeft = this.inputLeft || this.touchLeft;
    const moveRight = this.inputRight || this.touchRight;
    const jumpHeld = this.inputJumpHeld || this.touchJump;
    const dash = this.inputDash || this.touchDash;

    const maxSpeed = dash ? 11.4 : 8.6;
    const accel = this.grounded ? 48 : 30;
    const friction = this.grounded ? 36 : 8;

    let moveDir = 0;
    if (moveLeft) moveDir -= 1;
    if (moveRight) moveDir += 1;

    if (moveDir !== 0) {
      this.vx += moveDir * accel * dt;
      this.vx = THREE.MathUtils.clamp(this.vx, -maxSpeed, maxSpeed);
      this.facing = moveDir;
    } else {
      const sign = Math.sign(this.vx);
      const next = Math.abs(this.vx) - friction * dt;
      this.vx = next <= 0 ? 0 : sign * next;
    }

    // Coyote time & jump buffer
    if (this.grounded) {
      this.coyoteTimer = 0.12;
      this.jumpsUsed = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        // Primary jump
        this.vy = this.hasFeather ? 16.4 : 15.2;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpsUsed = 1;
        this.squashY = 1.28;
        this.sound.jump(false);
        this.spawnBurst(this.px, this.py + 0.08, 0xffffff, 5, 3.2);
      } else if (this.jumpsUsed < (this.hasFeather ? 3 : 2)) {
        // Double (or Feather triple) jump
        this.vy = this.hasFeather ? 15.0 : 13.8;
        this.jumpBufferTimer = 0;
        this.jumpsUsed += 1;
        this.squashY = 1.24;
        this.sound.jump(true);
        this.spawnBurst(this.px, this.py + 0.12, 0xffe48f, 6, 4.0);
      }
    }

    // Variable jump height gravity
    const gravity = this.vy > 0 && !jumpHeld ? 52 : this.vy < 0 && this.hasFeather && jumpHeld ? 16 : 36;
    this.vy -= gravity * dt;
    this.vy = Math.max(-28, this.vy);

    const halfW = 0.38;
    const playerH = 1.62;

    // Horizontal move & collision
    this.px += this.vx * dt;
    if (this.px < -4.5) {
      this.px = -4.5;
      this.vx = 0;
    }

    for (const rp of this.platforms) {
      const pMinX = rp.x - rp.def.width / 2;
      const pMaxX = rp.x + rp.def.width / 2;
      const pMinY = rp.y - rp.def.height / 2;
      const pMaxY = rp.y + rp.def.height / 2;
      if (this.py + playerH > pMinY + 0.12 && this.py < pMaxY - 0.12) {
        if (this.px + halfW > pMinX && this.px - halfW < pMaxX) {
          if (this.vx > 0) this.px = pMinX - halfW;
          else if (this.vx < 0) this.px = pMaxX + halfW;
          this.vx = 0;
        }
      }
    }

    // Vertical move & collision
    const prevY = this.py;
    this.py += this.vy * dt;
    const wasGrounded = this.grounded;
    this.grounded = false;

    for (const rp of this.platforms) {
      const pMinX = rp.x - rp.def.width / 2;
      const pMaxX = rp.x + rp.def.width / 2;
      const pMinY = rp.y - rp.def.height / 2;
      const pMaxY = rp.y + rp.def.height / 2;
      if (this.px + halfW > pMinX + 0.05 && this.px - halfW < pMaxX - 0.05) {
        // Landing on top
        if (this.vy <= 0 && prevY >= pMaxY - 0.32 && this.py <= pMaxY) {
          this.py = pMaxY;
          this.vy = 0;
          this.grounded = true;
          // Ride moving platform smoothly
          if (rp.def.kind === 'moving') {
            this.px += rp.x - rp.prevX;
            this.py += rp.y - rp.prevY;
          }
          if (!wasGrounded) {
            this.squashY = 0.78;
            this.spawnBurst(this.px, this.py + 0.05, 0xf5ecd8, 4, 2.2);
          }
        } else if (this.vy > 0 && prevY + playerH <= pMinY + 0.35 && this.py + playerH >= pMinY) {
          this.py = pMinY - playerH;
          this.vy = -1;
        }
      }
    }

    // Interactive blocks (? and brick)
    for (const b of this.blocks) {
      const bx = b.def.x;
      const by = b.def.y;
      const bw = 0.56;
      const bh = 0.56;
      if (b.bounceOffset > 0 || b.bounceVel !== 0) {
        b.bounceOffset += b.bounceVel * dt;
        b.bounceVel -= 32 * dt;
        if (b.bounceOffset <= 0) {
          b.bounceOffset = 0;
          b.bounceVel = 0;
        }
        b.mesh.position.y = by + b.bounceOffset;
      }

      if (this.px + halfW > bx - bw && this.px - halfW < bx + bw) {
        // Stand on top
        if (this.vy <= 0 && prevY >= by + bh - 0.25 && this.py <= by + bh) {
          this.py = by + bh;
          this.vy = 0;
          this.grounded = true;
        }
        // Bump from underneath!
        else if (
          this.vy > 0 &&
          prevY + playerH <= by - bh + 0.28 &&
          this.py + playerH >= by - bh
        ) {
          this.py = by - bh - playerH;
          this.vy = -2.5;
          this.hitBlock(b);
        }
      }
    }

    // Check fall out of world
    if (this.py < -11) {
      this.respawnAtCheckpoint();
      return;
    }

    // Coins
    for (const c of this.coinsList) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 3.0;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.4 + c.phase) * 0.14;
      const dx = this.px - c.x;
      const dy = this.py + 0.85 - c.mesh.position.y;
      if (dx * dx + dy * dy < 1.15) {
        c.collected = true;
        c.mesh.visible = false;
        this.coins += 1;
        this.combo += 1;
        this.comboTimer = 1.6;
        this.score += 100 + Math.min(200, (this.combo - 1) * 20);
        this.sound.coin(this.combo);
        this.spawnBurst(c.x, c.mesh.position.y, 0xffd654, 6, 4.2);
      }
    }

    // Big Gems (3 per level)
    for (const g of this.gemsList) {
      if (g.collected) continue;
      g.mesh.rotation.y += dt * 2.1;
      g.mesh.position.y = g.baseY + Math.sin(this.elapsed * 2.6 + g.index) * 0.2;
      const dx = this.px - g.x;
      const dy = this.py + 0.85 - g.mesh.position.y;
      if (dx * dx + dy * dy < 1.55) {
        g.collected = true;
        g.mesh.visible = false;
        this.gems[g.index] = true;
        this.score += 1000;
        this.sound.gem();
        this.spawnBurst(g.x, g.mesh.position.y, 0x22e3c8, 16, 7.2);
        this.emitHud();
      }
    }

    // Springs
    for (const s of this.springs) {
      if (s.anim > 0) {
        s.anim = Math.max(0, s.anim - dt * 5);
        s.mesh.scale.set(1 + s.anim * 0.22, 1 - s.anim * 0.3, 1 + s.anim * 0.22);
      } else {
        s.mesh.scale.set(1, 1, 1);
      }
      if (
        Math.abs(this.px - s.x) < 0.95 &&
        this.py >= s.y - 0.1 &&
        this.py <= s.y + 0.95 &&
        this.vy <= 2
      ) {
        this.vy = s.power;
        this.grounded = false;
        this.jumpsUsed = 1;
        s.anim = 1;
        this.squashY = 1.38;
        this.sound.spring();
        this.spawnBurst(s.x, s.y + 0.6, 0xe6453a, 9, 5.5);
      }
    }

    // Hazards
    for (const h of this.hazards) {
      if (
        Math.abs(this.px - h.x) < h.width / 2 + 0.15 &&
        this.py >= h.y - 0.2 &&
        this.py <= h.y + 0.72
      ) {
        this.hurtPlayer();
      }
    }

    // Enemies
    for (const e of this.enemies) {
      if (!e.alive) {
        if (e.squash > 0.05) {
          e.squash = Math.max(0, e.squash - dt * 4.5);
          e.mesh.scale.set(1.3, e.squash * 0.25, 1.3);
        } else {
          e.mesh.visible = false;
        }
        continue;
      }
      e.x += e.dir * e.speed * dt;
      if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.dir = -1;
      } else if (e.x <= e.minX) {
        e.x = e.minX;
        e.dir = 1;
      }
      e.mesh.position.set(e.x, e.y + Math.abs(Math.sin(this.elapsed * 6 + e.minX)) * 0.08, 0);
      e.mesh.rotation.y = e.dir > 0 ? 0 : Math.PI;

      const dx = Math.abs(this.px - e.x);
      const dy = this.py - e.y;
      if (dx < 0.78 && dy < 0.95 && dy > -0.5) {
        if (this.vy < -0.5 && prevY > e.y + 0.36) {
          // Stomp defeated!
          e.alive = false;
          this.vy = 12.6;
          this.combo += 1;
          this.comboTimer = 2.0;
          this.score += 300 + Math.min(400, (this.combo - 1) * 50);
          this.sound.stomp();
          this.squashY = 0.75;
          this.spawnBurst(e.x, e.y + 0.5, 0xffc857, 10, 6);
          if (navigator.vibrate) navigator.vibrate(18);
        } else {
          this.hurtPlayer();
        }
      }
    }

    // Checkpoints
    for (const cp of this.checkpoints) {
      cp.orb.rotation.y += dt * 2.2;
      if (!cp.reached && this.px >= cp.x - 0.8 && Math.abs(this.py - cp.y) < 3.5) {
        cp.reached = true;
        this.checkpointReached = true;
        this.spawnX = cp.x;
        this.spawnY = cp.y + 0.3;
        const m = cp.orb.material as THREE.MeshStandardMaterial;
        m.color.setHex(0x2cf2a3);
        m.emissive.setHex(0x13a36a);
        m.emissiveIntensity = 0.9;
        this.sound.checkpoint();
        this.spawnBurst(cp.x, cp.y + 1.8, 0x2cf2a3, 14, 6);
        this.emitHud();
      }
    }

    // Timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.screen = 'gameover';
      this.sound.pauseBgm();
      this.sound.gameover();
      this.emitHud();
      return;
    }

    // Check Goal Archway victory!
    if (this.px >= this.levelData.goalX - 0.85) {
      this.score += Math.round(this.timeLeft * 10);
      this.screen = 'victory';
      this.sound.pauseBgm();
      this.sound.victory();
      this.spawnBurst(this.levelData.goalX, this.levelData.goalY + 3.2, 0xffd654, 22, 9);
      this.spawnBurst(this.levelData.goalX, this.levelData.goalY + 3.8, 0x22e3c8, 18, 8);
      if (navigator.vibrate) navigator.vibrate([30, 50, 60]);
      this.callbacks.onLevelComplete({
        levelNumber: this.levelNumber,
        biomeMode: this.biomeMode,
        score: this.score,
        gems: [...this.gems] as [boolean, boolean, boolean],
      });
      this.emitHud();
    }

    // Dynamic biome transition for Gabungan mode
    const nowBiome = resolveBiomeAtX(this.biomeMode, this.px, this.levelData.zoneBreaks);
    this.activeBiome = nowBiome;
    this.applyBiomeAtmosphere(nowBiome, Math.min(1, dt * 1.8));
  }

  private hitBlock(b: RuntimeBlock) {
    b.bounceVel = 6.2;
    this.sound.blockHit();
    if (b.def.kind === 'question' && !b.used) {
      b.coinsLeft -= 1;
      if (b.def.reward === 'berry') {
        this.hasShield = true;
        this.heroRig.shieldAura.visible = true;
        this.score += 500;
        this.sound.powerup();
        this.spawnBurst(b.def.x, b.def.y + 0.9, 0x45f5b3, 12, 6);
      } else if (b.def.reward === 'feather') {
        this.hasFeather = true;
        this.heroRig.featherWingL.visible = true;
        this.heroRig.featherWingR.visible = true;
        this.score += 500;
        this.sound.powerup();
        this.spawnBurst(b.def.x, b.def.y + 0.9, 0xffe48f, 12, 6);
      } else {
        this.coins += 1;
        this.score += 200;
        this.sound.coin(this.combo);
        this.spawnPopCoin(b.def.x, b.def.y + 0.9);
      }
      if (b.coinsLeft <= 0) {
        b.used = true;
        b.mesh.material = this.usedBlockMat;
      }
    } else if (b.def.kind === 'brick') {
      this.spawnBurst(b.def.x, b.def.y, 0xbfa98a, 5, 3.8);
    }
  }

  private animateHero(dt: number) {
    this.heroRig.root.position.set(this.px, this.py, 0);
    // Smooth turn facing +X or -X
    const targetRotY = this.facing > 0 ? 0 : Math.PI;
    this.heroRig.bodyGroup.rotation.y = THREE.MathUtils.damp(
      this.heroRig.bodyGroup.rotation.y,
      targetRotY,
      14,
      dt
    );

    // Squash & stretch recovery
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);
    const invXZ = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.heroRig.bodyGroup.scale.set(invXZ, this.squashY, invXZ);

    // Blink during invulnerability
    this.heroRig.root.visible =
      this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    // Running limb cycle
    const speedRatio = Math.min(1, Math.abs(this.vx) / 8.5);
    if (this.screen === 'menu') {
      const idle = Math.sin(this.elapsed * 3.1);
      this.heroRig.leftArm.rotation.z = 0.12 + idle * 0.12;
      this.heroRig.rightArm.rotation.z = -0.12 - idle * 0.12;
      this.heroRig.leftLeg.rotation.z = 0;
      this.heroRig.rightLeg.rotation.z = 0;
      this.heroRig.headGroup.rotation.z = idle * 0.05;
      this.heroRig.tail.rotation.z = 1.1 + idle * 0.18;
      this.heroRig.scarfTail.rotation.z = 0.15 + Math.sin(this.elapsed * 5) * 0.14;
    } else if (!this.grounded) {
      this.heroRig.leftLeg.rotation.z = 0.55;
      this.heroRig.rightLeg.rotation.z = -0.45;
      this.heroRig.leftArm.rotation.z = 2.1;
      this.heroRig.rightArm.rotation.z = 1.9;
      this.heroRig.tail.rotation.z = 1.45;
      this.heroRig.scarfTail.rotation.z = -0.3;
    } else if (speedRatio > 0.08) {
      this.runPhase += dt * (8 + speedRatio * 9);
      const swing = Math.sin(this.runPhase) * 0.9 * speedRatio;
      this.heroRig.leftLeg.rotation.z = swing;
      this.heroRig.rightLeg.rotation.z = -swing;
      this.heroRig.leftArm.rotation.z = -swing * 0.85;
      this.heroRig.rightArm.rotation.z = swing * 0.85;
      this.heroRig.headGroup.rotation.z = Math.abs(Math.sin(this.runPhase)) * 0.06;
      this.heroRig.tail.rotation.z = 1.15 + Math.sin(this.runPhase * 2) * 0.2;
      this.heroRig.scarfTail.rotation.z = 0.28 + Math.sin(this.elapsed * 14) * 0.22;
    } else {
      this.heroRig.leftLeg.rotation.z = THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.z, 0, 12, dt);
      this.heroRig.rightLeg.rotation.z = THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.z, 0, 12, dt);
      this.heroRig.leftArm.rotation.z = THREE.MathUtils.damp(this.heroRig.leftArm.rotation.z, 0, 12, dt);
      this.heroRig.rightArm.rotation.z = THREE.MathUtils.damp(this.heroRig.rightArm.rotation.z, 0, 12, dt);
      this.heroRig.headGroup.rotation.z = Math.sin(this.elapsed * 2.5) * 0.04;
      this.heroRig.scarfTail.rotation.z = 0.14 + Math.sin(this.elapsed * 4.5) * 0.1;
    }

    if (this.hasShield) {
      this.heroRig.shieldAura.rotation.y += dt * 1.4;
      const pulse = 1 + Math.sin(this.elapsed * 5) * 0.05;
      this.heroRig.shieldAura.scale.setScalar(pulse);
    }
    if (this.hasFeather) {
      const flap = Math.sin(this.elapsed * 10) * 0.28;
      this.heroRig.featherWingL.rotation.x = 0.8 + flap;
      this.heroRig.featherWingR.rotation.x = -0.8 - flap;
    }

    // Contact shadow follows hero onto nearest platform below
    let shadowY = -999;
    for (const rp of this.platforms) {
      const top = rp.y + rp.def.height / 2;
      if (
        this.px >= rp.x - rp.def.width / 2 &&
        this.px <= rp.x + rp.def.width / 2 &&
        top <= this.py + 0.15 &&
        top > shadowY
      ) {
        shadowY = top;
      }
    }
    if (shadowY > -50) {
      this.heroShadow.visible = true;
      this.heroShadow.position.set(this.px, shadowY + 0.03, 0);
      const dist = Math.max(0, this.py - shadowY);
      const sc = Math.max(0.32, 1 - dist * 0.12);
      this.heroShadow.scale.setScalar(sc);
    } else {
      this.heroShadow.visible = false;
    }
  }

  private updateFx(dt: number) {
    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 7;
      p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
    }

    // Pop coins
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.fxGroup.remove(pop.mesh);
        this.popups.splice(i, 1);
        continue;
      }
      pop.vy -= 18 * dt;
      pop.y += pop.vy * dt;
      pop.mesh.position.y = pop.y;
      pop.mesh.rotation.y += dt * 14;
    }

    // Animate goal flag waving
    if (this.goalFlag) {
      this.goalFlag.rotation.y = Math.sin(this.elapsed * 5) * 0.18;
    }

    // Ambient falling snow / floating pollen around camera
    this.ambientPoints.position.set(this.cameraX, 0, 0);
    const attr = this.ambientGeo.getAttribute('position') as THREE.BufferAttribute;
    const isSnow = this.activeBiome === 'salju';
    for (let i = 0; i < attr.count; i++) {
      let x = attr.getX(i);
      let y = attr.getY(i);
      y -= (isSnow ? 2.4 : 0.45) * dt;
      x += Math.sin(this.elapsed + i) * 0.35 * dt;
      if (y < -3) y = 13;
      if (x < -17) x = 17;
      if (x > 17) x = -17;
      attr.setX(i, x);
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  }

  private updateCamera(dt: number) {
    const aspect = this.camera.aspect || 1;
    // Automatically widen/pull back on narrow portrait Android phones so track fits nicely
    const portraitBoost = aspect < 0.85 ? (0.85 - aspect) * 14 : 0;
    const styleBoost = this.cameraStyle === 'wide' ? 3.5 : 0;
    const baseDist = 15.6 + portraitBoost + styleBoost;

    if (this.screen === 'menu') {
      // Gentle scenic showcase orbit showing Bimo + selected road model + biome
      const targetX = this.px + 2.8 + Math.sin(this.elapsed * 0.45) * 2.1;
      const targetY = this.py + 2.4;
      this.cameraX = THREE.MathUtils.damp(this.cameraX, targetX, 3.5, dt);
      this.cameraY = THREE.MathUtils.damp(this.cameraY, targetY, 3.5, dt);
      this.camera.position.set(
        this.cameraX - 1.5,
        this.cameraY + 2.8,
        baseDist - 2.4
      );
      this.camera.lookAt(this.cameraX + 0.6, this.cameraY - 0.8, 0);
    } else {
      const lookAhead = this.facing * 2.8;
      const targetX = Math.max(-1.5, Math.min(this.levelData.length - 6, this.px + lookAhead));
      const targetY = Math.max(1.2, this.py + 1.9);
      this.cameraX = THREE.MathUtils.damp(this.cameraX, targetX, 5.2, dt);
      this.cameraY = THREE.MathUtils.damp(this.cameraY, targetY, 4.2, dt);

      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        shakeX = (Math.random() - 0.5) * 0.4;
        shakeY = (Math.random() - 0.5) * 0.4;
      }

      this.camera.position.set(
        this.cameraX + shakeX,
        this.cameraY + 2.6 + shakeY,
        baseDist
      );
      this.camera.lookAt(this.cameraX + 0.4, this.cameraY - 0.5, 0);
    }

    // Keep shadow frustum centered near camera so shadows stay sharp along the entire course
    this.sunLight.position.set(this.cameraX + 12, 26, 16);
    this.sunLight.target.position.set(this.cameraX, 0, 0);
  }

  private emitHud() {
    const progress = this.levelData
      ? THREE.MathUtils.clamp((this.px - this.levelData.spawnX) / Math.max(1, this.levelData.goalX - this.levelData.spawnX), 0, 1)
      : 0;
    this.callbacks.onHudUpdate({
      screen: this.screen,
      levelNumber: this.levelNumber,
      levelTitle: this.levelData?.title ?? `Level ${this.levelNumber}`,
      biomeMode: this.biomeMode,
      activeBiome: this.activeBiome,
      roadId: this.roadId,
      score: this.score,
      coins: this.coins,
      lives: this.lives,
      maxLives: this.maxLives,
      gems: [...this.gems] as [boolean, boolean, boolean],
      timeLeft: Math.ceil(this.timeLeft),
      progress,
      hasShield: this.hasShield,
      hasFeather: this.hasFeather,
      combo: this.combo,
      muted: this.sound.isMuted(),
      checkpointReached: this.checkpointReached,
      newRecord: false,
    });
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.045, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;
    this.elapsed += dt;

    if (this.screen === 'playing') {
      this.stepPhysics(dt);
    } else if (this.screen === 'menu') {
      // Gently animate coins & gems in menu backdrop
      for (const c of this.coinsList) {
        c.mesh.rotation.y += dt * 2.2;
      }
      for (const g of this.gemsList) {
        g.mesh.rotation.y += dt * 1.6;
      }
    }

    this.animateHero(dt);
    this.updateFx(dt);
    this.updateCamera(dt);

    this.renderer.render(this.scene, this.camera);

    this.hudEmitTimer += dt;
    if (this.screen === 'playing' && this.hudEmitTimer >= 0.12) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      // Pace loop safely on software WebGL via fenceSync + 80ms pause
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) {
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.rafId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            this.rafId = window.setTimeout(this.tick, 80);
          }
        };
        this.rafId = window.setTimeout(poll, 5);
      } else {
        this.rafId = window.setTimeout(this.tick, 80);
      }
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.sound.dispose();
    this.ambientGeo.dispose();
    this.ambientMat.dispose();
    this.particleGeo.dispose();
    this.usedBlockMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
