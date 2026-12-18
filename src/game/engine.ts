import * as THREE from 'three';
import { DEFAULT_UNLOCKED_ALIENS } from '../data/aliens';
import { getAlienById } from '../data/codonStream';
import { LEVEL_MAP, STORY_LEVELS } from '../data/story';
import type {
  AlienAbility,
  FloatingDamage,
  GameMode,
  GameSaveData,
  HudSnapshot,
  StoryLevel,
} from '../data/types';
import { audioEngine } from './audio';
import {
  animateCharacterRig,
  buildAlienModel,
  buildBenModel,
  buildBossModel,
  buildEnemyModel,
  type CharacterRig,
} from './models';
import { getActivePlaylist } from './save';
import {
  applyStudioEnvironment,
  createGroundPbrMaps,
  createSkyDome,
  detectSoftwareGl,
  getOmnitrixDialTexture,
} from './textures';
import { voiceEngine } from './voiceEngine';

const ARENA_RADIUS = 24;
const GRAVITY = -32;
const JUMP_VEL = 13.5;
const COYOTE_TIME = 0.14;
const JUMP_BUFFER = 0.14;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _proj = new THREE.Vector3();

interface EnemyEntity {
  id: number;
  rig: CharacterRig;
  isBoss: boolean;
  bossId?: string;
  bossName?: string;
  bossTitle?: string;
  bossPhase: number;
  bossIntroSpoken?: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  radius: number;
  attackCd: number;
  telegraphTimer: number;
  telegraphMax: number;
  telegraphMesh?: THREE.Mesh;
  hitFlash: number;
  stunTimer: number;
  squash: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fromPlayer: boolean;
  damage: number;
  life: number;
  radius: number;
  color: string;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
}

interface RingEffect {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onStatsMutated: (reason: string) => void;
  onLevelComplete: (level: StoryLevel, rank: 'S' | 'A' | 'B' | 'C', reward: number, elapsed: number, noHit: boolean) => void;
  onGameOver: () => void;
  onRequestDialToggle: () => void;
  onRequestPauseToggle: () => void;
}

export class Ben10GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private disposeEnv: () => void;

  private getSave: () => GameSaveData;
  private callbacks: EngineCallbacks;

  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private worldTime = 0;
  private hudEmitTimer = 0;

  private mode: GameMode = 'title';
  private dialSlowMo = false;

  // Scene groups
  private arenaGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private titleGroup = new THREE.Group();

  // Lights
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private flashLight: THREE.PointLight;

  // Title showcase
  private titleRigs: CharacterRig[] = [];
  private titleAlienIdx = 0;
  private titleSwapTimer = 0;
  private titleRingMesh: THREE.Mesh | null = null;
  private titleStars: THREE.Points | null = null;

  // Level & Combat State
  private currentLevel: StoryLevel = STORY_LEVELS[0];
  private waveIndex = 0;
  private bossSpawned = false;
  private levelElapsed = 0;
  private damageTakenThisLevel = 0;
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;

  // Player state
  private playerRig: CharacterRig | null = null;
  private playerPos = new THREE.Vector3(0, 0, 6);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private playerHp = 180;
  private playerMaxHp = 180;
  private onGround = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private activeAlienId: string | null = null;
  private omnitrixEnergy = 100;
  private maxOmnitrixEnergy = 100;
  private isRecharging = false;
  private playerAttackAnim = 0;
  private playerHitFlash = 0;
  private playerInvuln = 0;
  private dashTimer = 0;
  private dashDir = new THREE.Vector3(0, 0, -1);
  private playerSquash = 1;
  private transformFlashMesh: THREE.Mesh;

  private cooldowns = { primary: 0, special: 0, ultimate: 0, evolved: 0, dash: 0 };
  private maxCooldowns = { primary: 0.35, special: 3.8, ultimate: 9.0, evolved: 12.0, dash: 1.1 };

  // Entities & pools
  private enemies: EnemyEntity[] = [];
  private nextEnemyId = 1;
  private projectiles: ProjectileEntity[] = [];
  private particles: ParticleEntity[] = [];
  private rings: RingEffect[] = [];
  private damageNumbers: FloatingDamage[] = [];
  private nextDmgId = 1;

  // Shared Geometries
  private particleGeo = new THREE.OctahedronGeometry(0.18, 0);
  private projGeo = new THREE.SphereGeometry(0.32, 10, 8);
  private ringGeo = new THREE.RingGeometry(0.75, 1.0, 28);

  // Input
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private cameraYaw = 0;
  private pointerDown = false;
  private lastPointerX = 0;
  private arenaMotes: THREE.Points | null = null;

  // Result cache
  private lastRank?: 'S' | 'A' | 'B' | 'C';
  private lastRewardCores?: number;

  constructor(
    container: HTMLElement,
    getSave: () => GameSaveData,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.getSave = getSave;
    this.callbacks = callbacks;

    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070b0d');
    this.scene.fog = new THREE.FogExp2('#070b0d', 0.018);

    this.camera = new THREE.PerspectiveCamera(54, w / h, 0.2, 260);
    this.camera.position.set(0, 4.5, 11);

    this.disposeEnv = applyStudioEnvironment(this.renderer, this.scene);

    // 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight('#8cb8d8', '#2c221b', 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff0d6', 2.2);
    this.sunLight.position.set(16, 28, 18);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 75;
    const d = 26;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#7cdb2e', 0.95);
    this.rimLight.position.set(-14, 10, -16);
    this.scene.add(this.rimLight);

    this.flashLight = new THREE.PointLight('#7cdb2e', 0, 22);
    this.scene.add(this.flashLight);

    // Transformation beam cylinder
    this.transformFlashMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 14, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#7cdb2e',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.transformFlashMesh.visible = false;
    this.fxGroup.add(this.transformFlashMesh);

    this.scene.add(this.arenaGroup);
    this.scene.add(this.entityGroup);
    this.scene.add(this.fxGroup);
    this.scene.add(this.titleGroup);

    this.buildTitleShowcase();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private buildTitleShowcase() {
    this.titleGroup.clear();
    this.scene.background = new THREE.Color('#070e0b');
    this.scene.fog = new THREE.FogExp2('#070e0b', 0.032);

    // Floor disc + glowing Omnitrix pedestal
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(34, 48),
      new THREE.MeshStandardMaterial({ color: '#0c1411', roughness: 0.72, metalness: 0.25 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.titleGroup.add(floor);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.1, 0.42, 32),
      new THREE.MeshStandardMaterial({ color: '#1b2420', roughness: 0.3, metalness: 0.75 })
    );
    pedestal.position.y = 0.21;
    pedestal.receiveShadow = true;
    this.titleGroup.add(pedestal);

    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(2.15, 32),
      new THREE.MeshBasicMaterial({
        map: getOmnitrixDialTexture(this.renderer, '#7cdb2e'),
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    dialFace.rotation.x = -Math.PI / 2;
    dialFace.position.y = 0.435;
    this.titleGroup.add(dialFace);

    this.titleRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.055, 8, 64),
      new THREE.MeshBasicMaterial({ color: '#7cdb2e', transparent: true, opacity: 0.75 })
    );
    this.titleRingMesh.rotation.x = Math.PI / 2;
    this.titleRingMesh.position.y = 0.55;
    this.titleGroup.add(this.titleRingMesh);

    // Orbiting energy pillars
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const pil = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 5.2, 0.45),
        new THREE.MeshStandardMaterial({ color: '#18221e', roughness: 0.45, metalness: 0.65 })
      );
      pil.position.set(Math.cos(ang) * 9.5, 2.6, Math.sin(ang) * 9.5);
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 4.4, 0.48),
        new THREE.MeshBasicMaterial({ color: '#7cdb2e' })
      );
      pil.add(strip);
      this.titleGroup.add(pil);
    }

    // Star/energy particles
    const starCount = 160;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 4 + Math.random() * 20;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.6 + Math.random() * 11;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.titleStars = new THREE.Points(
      sg,
      new THREE.PointsMaterial({ color: '#a3e635', size: 0.14, transparent: true, opacity: 0.72 })
    );
    this.titleGroup.add(this.titleStars);

    // Showcase iconic hero aliens on pedestal
    const showcaseIds = ['heatblast', 'fourarms', 'diamondhead', 'xlr8', 'swampfire', 'feedback', 'alienx'];
    this.titleRigs = showcaseIds
      .map((id) => getAlienById(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((spec) => {
        const rig = buildAlienModel(spec);
        rig.root.position.set(0, 0.42, 0);
        rig.root.visible = false;
        this.titleGroup.add(rig.root);
        return rig;
      });
    if (this.titleRigs[0]) this.titleRigs[0].root.visible = true;
  }

  private buildArena(level: StoryLevel) {
    this.arenaGroup.clear();
    this.arenaMotes = null;
    this.scene.background = new THREE.Color(level.fogColor);
    this.scene.fog = new THREE.FogExp2(level.fogColor, 0.0145);

    this.sunLight.color.set(level.sunColor);
    this.sunLight.intensity = level.sunIntensity;
    this.hemiLight.color.set(level.hemiSky);
    this.hemiLight.groundColor.set(level.hemiGround);
    this.rimLight.color.set(level.accentColor);

    const sky = createSkyDome(level.skyTop, level.skyBottom, level.accentColor);
    this.arenaGroup.add(sky);

    // Full PBR terrain maps (Albedo + Sobel Normal Map + Roughness Map)
    const pbr = createGroundPbrMaps(level.theme, level.groundColor, level.accentColor, this.renderer);
    const groundMat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      normalMap: pbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: pbr.roughnessMap,
      roughness: 0.9,
      metalness:
        level.theme === 'space_cruiser' || level.theme === 'orbital_dock' || level.theme === 'time_citadel'
          ? 0.42
          : 0.08,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(130, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.arenaGroup.add(ground);

    // Stepped metallic/stone center battle dais
    const dais = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 6.4, 0.14, 12),
      new THREE.MeshStandardMaterial({
        color: '#182120',
        roughness: 0.35,
        metalness: 0.65,
        normalMap: pbr.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
      })
    );
    dais.position.y = 0.04;
    dais.receiveShadow = true;
    this.arenaGroup.add(dais);

    // Playable boundary ring
    const arenaRing = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_RADIUS - 0.38, ARENA_RADIUS + 0.18, 64),
      new THREE.MeshBasicMaterial({
        color: level.accentColor,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    arenaRing.rotation.x = -Math.PI / 2;
    arenaRing.position.y = 0.05;
    this.arenaGroup.add(arenaRing);

    const isTech =
      level.theme === 'space_cruiser' ||
      level.theme === 'orbital_dock' ||
      level.theme === 'galvan_core' ||
      level.theme === 'time_citadel' ||
      level.theme === 'weather_tower' ||
      level.theme === 'rushmore_base';

    // Modern architectural perimeter props (InstancedMesh)
    const count = 42;
    const propGeo = isTech
      ? new THREE.BoxGeometry(2.8, 10.5, 2.8)
      : new THREE.DodecahedronGeometry(3.4, 0);
    const propMat = new THREE.MeshStandardMaterial({
      color: isTech ? '#1d2730' : level.groundColor,
      roughness: isTech ? 0.32 : 0.88,
      metalness: isTech ? 0.78 : 0.06,
      normalMap: pbr.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
    });
    const inst = new THREE.InstancedMesh(propGeo, propMat, count);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (i % 2) * 0.07;
      const dist = ARENA_RADIUS + 5.5 + (i % 4) * 5.2;
      const s = 0.8 + (i % 5) * 0.28;
      dummy.position.set(
        Math.cos(ang) * dist,
        isTech ? s * 4.5 : s * 1.5,
        Math.sin(ang) * dist
      );
      dummy.rotation.set(isTech ? 0 : i * 0.4, ang, 0);
      dummy.scale.set(s * (isTech ? 0.95 : 1.2), s * (isTech ? 1.5 : 1.75), s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      tint.set(isTech ? '#273542' : level.groundColor).multiplyScalar(0.75 + (i % 3) * 0.14);
      inst.setColorAt(i, tint);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    this.arenaGroup.add(inst);

    // Towering illuminated gantry arches around arena perimeter
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const arch = new THREE.Group();
      arch.position.set(Math.cos(a) * (ARENA_RADIUS + 1.8), 0, Math.sin(a) * (ARENA_RADIUS + 1.8));
      arch.rotation.y = -a + Math.PI / 2;

      const matPillar = new THREE.MeshStandardMaterial({
        color: '#1b242a',
        roughness: 0.3,
        metalness: 0.8,
      });
      const matGlow = new THREE.MeshBasicMaterial({ color: level.accentColor });
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9.5, 0.9), matPillar);
      left.position.set(-2.4, 4.75, 0);
      const right = left.clone();
      right.position.x = 2.4;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.85, 1.0), matPillar);
      beam.position.set(0, 9.5, 0);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.22, 1.06), matGlow);
      strip.position.set(0, 9.5, 0);
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 8.2, 0.96), matGlow);
      sL.position.set(-2.4, 4.4, 0);
      const sR = sL.clone();
      sR.position.x = 2.4;
      arch.add(left, right, beam, strip, sL, sR);
      this.arenaGroup.add(arch);
    }

    // Floating monolith crystals for Null Void / Forge / Time Citadel
    if (level.theme === 'null_void' || level.theme === 'forge_creation' || level.theme === 'time_citadel') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const island = new THREE.Mesh(
          new THREE.OctahedronGeometry(2.6, 0),
          new THREE.MeshStandardMaterial({
            color: '#251a30',
            emissive: new THREE.Color(level.accentColor),
            emissiveIntensity: 0.2,
            roughness: 0.4,
            metalness: 0.6,
          })
        );
        island.position.set(Math.cos(ang) * (ARENA_RADIUS + 14), 10 + (i % 3) * 4, Math.sin(ang) * (ARENA_RADIUS + 14));
        island.scale.set(1.4, 0.7, 1.2);
        this.arenaGroup.add(island);
      }
    }

    // Atmospheric drifting motes
    const moteCount = 120;
    const mPos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * (ARENA_RADIUS + 12);
      mPos[i * 3] = Math.cos(a) * r;
      mPos[i * 3 + 1] = 0.8 + Math.random() * 14;
      mPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    this.arenaMotes = new THREE.Points(
      mg,
      new THREE.PointsMaterial({ color: level.accentColor, size: 0.16, transparent: true, opacity: 0.55 })
    );
    this.arenaGroup.add(this.arenaMotes);
  }

  public showTitle() {
    this.mode = 'title';
    this.dialSlowMo = false;
    this.arenaGroup.visible = false;
    this.entityGroup.visible = false;
    this.fxGroup.visible = false;
    this.titleGroup.visible = true;
    this.scene.background = new THREE.Color('#070e0b');
    this.scene.fog = new THREE.FogExp2('#070e0b', 0.032);
    this.emitHud();
  }

  public startLevel(levelId: string) {
    audioEngine.unlock();
    const level = LEVEL_MAP[levelId] ?? STORY_LEVELS[0];
    this.currentLevel = level;
    this.mode = 'playing';
    this.dialSlowMo = false;
    this.titleGroup.visible = false;
    this.arenaGroup.visible = true;
    this.entityGroup.visible = true;
    this.fxGroup.visible = true;

    this.clearEntities();
    this.buildArena(level);

    const save = this.getSave();
    this.playerMaxHp = 180 + save.upgrades.maxHpLevel * 30;
    this.playerHp = this.playerMaxHp;
    this.maxOmnitrixEnergy = 100 + save.upgrades.energyLevel * 18;
    this.omnitrixEnergy = this.maxOmnitrixEnergy;
    this.isRecharging = false;

    this.waveIndex = 0;
    this.bossSpawned = false;
    this.levelElapsed = 0;
    this.damageTakenThisLevel = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.cooldowns = { primary: 0, special: 0, ultimate: 0, evolved: 0, dash: 0 };

    this.playerPos.set(0, 0, 8);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.cameraYaw = 0;

    // Transform straight into first unlocked alien in active playlist (or Ben!)
    this.activeAlienId = null;
    this.rebuildPlayerRig();
    this.spawnWave(0);

    voiceEngine.speak({
      speaker: level.introSpeaker,
      text: level.introLine,
      pitch: level.era === 'classic' ? 1.15 : 0.96,
      rate: 1.06,
      accentColor: level.accentColor,
      interrupt: true,
      onPlayCount: () => this.bumpVoiceStat(),
    });

    this.emitHud();
  }

  public setMode(mode: GameMode) {
    this.mode = mode;
    if (mode !== 'playing') {
      this.keys.clear();
    }
    this.emitHud();
  }

  public setDialOpen(open: boolean) {
    this.dialSlowMo = open;
    if (open) {
      audioEngine.playOmnitrixOpen();
    }
  }

  public transformTo(alienId: string | null) {
    if (this.mode !== 'playing') return;
    if (alienId === this.activeAlienId) return;

    const save = this.getSave();
    if (alienId !== null) {
      if (this.isRecharging && !save.upgrades.masterControl) {
        return;
      }
      const spec = getAlienById(alienId);
      if (!spec) return;
      if (!save.unlockedAlienIds.includes(alienId)) return;

      this.activeAlienId = alienId;
      this.rebuildPlayerRig();
      this.triggerTransformFx(spec.visual.emissive);
      audioEngine.playTransformSlam();

      // Update stats
      save.stats.totalTransforms += 1;
      save.stats.alienTransforms[alienId] = (save.stats.alienTransforms[alienId] ?? 0) + 1;
      this.callbacks.onStatsMutated('transform');

      this.maxCooldowns = {
        primary: spec.abilities.primary.cooldown,
        special: spec.abilities.special.cooldown,
        ultimate: spec.abilities.ultimate.cooldown,
        evolved: spec.abilities.evolved.cooldown,
        dash: 0.9,
      };

      voiceEngine.speak({
        speaker: spec.name,
        text: spec.voice.transformLine,
        pitch: spec.voice.pitch,
        rate: spec.voice.rate,
        accentColor: spec.visual.emissive,
        interrupt: true,
        onPlayCount: () => this.bumpVoiceStat(),
      });
    } else {
      this.activeAlienId = null;
      this.rebuildPlayerRig();
      this.triggerTransformFx('#ef4444');
      audioEngine.playRevertBeep();
    }
    this.emitHud();
  }

  private bumpVoiceStat() {
    const save = this.getSave();
    save.stats.voiceLinesPlayed += 1;
    this.callbacks.onStatsMutated('voice');
  }

  private rebuildPlayerRig() {
    if (this.playerRig) {
      this.entityGroup.remove(this.playerRig.root);
    }
    const spec = this.activeAlienId ? getAlienById(this.activeAlienId) : null;
    if (spec) {
      this.playerRig = buildAlienModel(spec);
    } else {
      this.playerRig = buildBenModel(this.currentLevel.era);
    }
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.entityGroup.add(this.playerRig.root);
  }

  private triggerTransformFx(colorHex: string) {
    this.transformFlashMesh.visible = true;
    this.transformFlashMesh.position.set(this.playerPos.x, 7, this.playerPos.z);
    const mat = this.transformFlashMesh.material as THREE.MeshBasicMaterial;
    mat.color.set(colorHex);
    mat.opacity = 0.85;
    this.flashLight.color.set(colorHex);
    this.flashLight.intensity = 9;
    this.flashLight.position.set(this.playerPos.x, 2.5, this.playerPos.z);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
    this.spawnRing(this.playerPos.x, this.playerPos.z, colorHex, 5.2);
    this.spawnBurst(this.playerPos.x, 1.4, this.playerPos.z, colorHex, 18, 9);
    this.playerSquash = 1.38;
  }

  private clearEntities() {
    for (const e of this.enemies) {
      this.entityGroup.remove(e.rig.root);
      if (e.telegraphMesh) this.fxGroup.remove(e.telegraphMesh);
    }
    this.enemies = [];
    for (const p of this.projectiles) this.fxGroup.remove(p.mesh);
    this.projectiles = [];
    for (const pt of this.particles) this.fxGroup.remove(pt.mesh);
    this.particles = [];
    for (const r of this.rings) this.fxGroup.remove(r.mesh);
    this.rings = [];
    this.damageNumbers = [];
    if (this.playerRig) {
      this.entityGroup.remove(this.playerRig.root);
      this.playerRig = null;
    }
  }

  private spawnWave(index: number) {
    const wave = this.currentLevel.waves[index];
    if (!wave) return;
    for (let i = 0; i < wave.count; i++) {
      const ang = (i / wave.count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 12 + Math.random() * 7;
      const rig = buildEnemyModel(wave.enemyType);
      const pos = new THREE.Vector3(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      rig.root.position.copy(pos);
      this.entityGroup.add(rig.root);
      this.enemies.push({
        id: this.nextEnemyId++,
        rig,
        isBoss: false,
        bossPhase: 1,
        pos,
        vel: new THREE.Vector3(),
        hp: wave.hp,
        maxHp: wave.hp,
        damage: wave.damage,
        speed: wave.speed,
        radius: 1.05,
        attackCd: 1.2 + Math.random() * 1.4,
        telegraphTimer: 0,
        telegraphMax: 0.7,
        hitFlash: 0,
        stunTimer: 0,
        squash: 1,
      });
    }
    this.spawnRing(0, 0, this.currentLevel.accentColor, 14);
  }

  private spawnBoss() {
    const boss = this.currentLevel.boss;
    if (!boss || this.bossSpawned) return;
    this.bossSpawned = true;
    const rig = buildBossModel(boss);
    const pos = new THREE.Vector3(0, 0, -10);
    rig.root.position.copy(pos);
    this.entityGroup.add(rig.root);

    const tele = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 5.2, 32),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    tele.rotation.x = -Math.PI / 2;
    tele.position.y = 0.06;
    this.fxGroup.add(tele);

    this.enemies.push({
      id: this.nextEnemyId++,
      rig,
      isBoss: true,
      bossId: boss.id,
      bossName: boss.name,
      bossTitle: boss.title,
      bossPhase: 1,
      bossIntroSpoken: true,
      pos,
      vel: new THREE.Vector3(),
      hp: boss.maxHp,
      maxHp: boss.maxHp,
      damage: boss.damage,
      speed: boss.speed,
      radius: 1.85,
      attackCd: 1.8,
      telegraphTimer: 0,
      telegraphMax: 0.9,
      telegraphMesh: tele,
      hitFlash: 0,
      stunTimer: 0,
      squash: 1,
    });

    this.spawnRing(pos.x, pos.z, boss.emissive, 11);
    this.spawnBurst(pos.x, 2, pos.z, boss.emissive, 28, 12);
    this.shakeIntensity = 0.65;
    audioEngine.playBossPhaseRoar();

    voiceEngine.speak({
      speaker: boss.name,
      text: boss.introLine,
      pitch: boss.voicePitch,
      rate: boss.voiceRate,
      accentColor: boss.emissive,
      interrupt: true,
      onPlayCount: () => this.bumpVoiceStat(),
    });
  }

  public triggerAbility(slot: 'primary' | 'special' | 'ultimate' | 'evolved') {
    if (this.mode !== 'playing' || this.dialSlowMo) return;
    if (this.cooldowns[slot] > 0) return;

    const save = this.getSave();
    const spec = this.activeAlienId ? getAlienById(this.activeAlienId) : null;
    const dmgMult = 1 + save.upgrades.damageLevel * 0.12;

    if (!spec) {
      // Ben Tennyson agile default kick/blaster
      if (slot !== 'primary' && slot !== 'special') return;
      const dmg = Math.round((slot === 'primary' ? 18 : 30) * dmgMult);
      this.cooldowns[slot] = slot === 'primary' ? 0.34 : 2.6;
      this.playerAttackAnim = 1.0;
      audioEngine.playAttack(slot === 'primary' ? 'melee' : 'projectile');
      if (slot === 'primary') {
        this.performAreaHit(this.playerPos.x + Math.sin(this.playerYaw) * 2.2, this.playerPos.z + Math.cos(this.playerYaw) * 2.2, 3.0, dmg, '#7cdb2e', false);
      } else {
        this.spawnPlayerProjectile(dmg, 24, '#7cdb2e', 18);
      }
      return;
    }

    if (slot === 'evolved' && !save.unlockedEvolvedIds.includes(spec.id)) {
      return;
    }

    const ab: AlienAbility = spec.abilities[slot];
    if (ab.energyCost > 0 && !save.upgrades.masterControl && this.omnitrixEnergy < ab.energyCost) {
      return;
    }

    this.cooldowns[slot] = ab.cooldown;
    if (!save.upgrades.masterControl && ab.energyCost > 0) {
      this.omnitrixEnergy = Math.max(0, this.omnitrixEnergy - ab.energyCost * 0.65);
    }

    this.playerAttackAnim = 1.0;
    this.playerSquash = 1.18;
    const dmg = Math.round(ab.damage * dmgMult);

    audioEngine.playAttack(ab.kind);
    save.stats.totalAbilities += 1;
    save.stats.alienAbilities[spec.id] = (save.stats.alienAbilities[spec.id] ?? 0) + 1;
    if (slot === 'ultimate') {
      save.stats.totalUltimates += 1;
      voiceEngine.speak({
        speaker: spec.name,
        text: spec.voice.ultimateLine,
        pitch: spec.voice.pitch,
        rate: spec.voice.rate,
        accentColor: ab.color,
        interrupt: false,
        onPlayCount: () => this.bumpVoiceStat(),
      });
    } else if (slot === 'evolved') {
      save.stats.totalEvolvedUsed += 1;
      voiceEngine.speak({
        speaker: `Evolved ${spec.name}`,
        text: spec.voice.ultimateLine,
        pitch: spec.voice.pitch - 0.08,
        rate: spec.voice.rate,
        accentColor: ab.color,
        interrupt: true,
        onPlayCount: () => this.bumpVoiceStat(),
      });
    } else if (Math.random() < 0.18) {
      voiceEngine.speak({
        speaker: spec.name,
        text: spec.voice.attackLine,
        pitch: spec.voice.pitch,
        rate: spec.voice.rate,
        accentColor: ab.color,
        interrupt: false,
        onPlayCount: () => this.bumpVoiceStat(),
      });
    }

    // Face nearest enemy softly on attack
    this.faceNearestEnemy();

    const fx = Math.sin(this.playerYaw);
    const fz = Math.cos(this.playerYaw);

    if (ab.kind === 'projectile') {
      this.spawnPlayerProjectile(dmg, 28, ab.color, ab.range);
    } else if (ab.kind === 'melee') {
      this.performAreaHit(this.playerPos.x + fx * 2.5, this.playerPos.z + fz * 2.5, ab.radius + 0.8, dmg, ab.color, false);
      this.spawnBurst(this.playerPos.x + fx * 2.2, 1.3, this.playerPos.z + fz * 2.2, ab.color, 8, 5);
    } else if (ab.kind === 'dash_strike') {
      this.dashDir.set(fx, 0, fz);
      this.dashTimer = 0.24;
      this.playerInvuln = Math.max(this.playerInvuln, 0.35);
      this.performAreaHit(this.playerPos.x + fx * 3.5, this.playerPos.z + fz * 3.5, ab.radius + 1.4, dmg, ab.color, true);
      this.spawnRing(this.playerPos.x, this.playerPos.z, ab.color, ab.radius + 1.2);
    } else if (ab.kind === 'beam') {
      for (let step = 1; step <= 4; step++) {
        this.performAreaHit(
          this.playerPos.x + fx * (step * (ab.range * 0.22)),
          this.playerPos.z + fz * (step * (ab.range * 0.22)),
          3.4,
          Math.round(dmg * 0.52),
          ab.color,
          true
        );
        this.spawnBurst(
          this.playerPos.x + fx * (step * (ab.range * 0.22)),
          1.4,
          this.playerPos.z + fz * (step * (ab.range * 0.22)),
          ab.color,
          6,
          6
        );
      }
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.05);
    } else if (ab.kind === 'vortex') {
      // Pull enemies inward + deal damage
      for (const e of this.enemies) {
        const dist = e.pos.distanceTo(this.playerPos);
        if (dist <= ab.radius + 3.2) {
          _v1.subVectors(this.playerPos, e.pos).normalize();
          e.vel.addScaledVector(_v1, 14);
          this.damageEnemy(e, dmg, ab.color, true);
        }
      }
      this.spawnRing(this.playerPos.x, this.playerPos.z, ab.color, ab.radius + 2.2);
      this.spawnBurst(this.playerPos.x, 1.3, this.playerPos.z, ab.color, 18, 9);
    } else {
      // slam / aoe_burst
      this.performAreaHit(this.playerPos.x, this.playerPos.z, ab.radius + 1.2, dmg, ab.color, true);
      this.spawnRing(this.playerPos.x, this.playerPos.z, ab.color, ab.radius + 1.8);
      this.spawnBurst(this.playerPos.x, 1.1, this.playerPos.z, ab.color, 20, 11);
      this.shakeIntensity = Math.max(this.shakeIntensity, slot === 'primary' ? 0.22 : 0.48);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
    }
    this.callbacks.onStatsMutated('ability');
  }

  private faceNearestEnemy() {
    let best: EnemyEntity | null = null;
    let bestDist = 18;
    for (const e of this.enemies) {
      const d = e.pos.distanceTo(this.playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (best) {
      this.playerYaw = Math.atan2(best.pos.x - this.playerPos.x, best.pos.z - this.playerPos.z);
    }
  }

  private spawnPlayerProjectile(damage: number, speed: number, color: string, range: number) {
    const fx = Math.sin(this.playerYaw);
    const fz = Math.cos(this.playerYaw);
    const mesh = new THREE.Mesh(
      this.projGeo,
      new THREE.MeshBasicMaterial({ color })
    );
    const pos = new THREE.Vector3(this.playerPos.x + fx * 1.1, 1.45, this.playerPos.z + fz * 1.1);
    mesh.position.copy(pos);
    mesh.scale.setScalar(1.25);
    this.fxGroup.add(mesh);
    this.projectiles.push({
      mesh,
      pos,
      vel: new THREE.Vector3(fx * speed, 0, fz * speed),
      fromPlayer: true,
      damage,
      life: Math.max(0.45, range / speed),
      radius: 0.9,
      color,
    });
  }

  private performAreaHit(
    x: number,
    z: number,
    radius: number,
    damage: number,
    color: string,
    heavy: boolean
  ) {
    let hitAny = false;
    for (const e of this.enemies) {
      const dx = e.pos.x - x;
      const dz = e.pos.z - z;
      if (dx * dx + dz * dz <= (radius + e.radius) * (radius + e.radius)) {
        this.damageEnemy(e, damage, color, heavy);
        hitAny = true;
      }
    }
    if (hitAny && heavy) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.34);
    }
  }

  private damageEnemy(e: EnemyEntity, baseDmg: number, color: string, heavy: boolean) {
    const crit = heavy || Math.random() < 0.16;
    const dmg = Math.round(baseDmg * (crit ? 1.25 : 1));
    e.hp -= dmg;
    e.hitFlash = 0.16;
    e.squash = 1.3;
    e.stunTimer = Math.max(e.stunTimer, heavy ? 0.25 : 0.08);

    // Knockback
    _v1.subVectors(e.pos, this.playerPos);
    _v1.y = 0;
    if (_v1.lengthSq() > 0.01) {
      _v1.normalize();
      e.vel.addScaledVector(_v1, e.isBoss ? 3.5 : 8.5);
    }

    audioEngine.playHit(heavy);
    this.spawnBurst(e.pos.x, 1.4, e.pos.z, color, heavy ? 10 : 6, 7);

    // Combo + score + stats
    this.combo += 1;
    this.comboTimer = 3.2;
    this.score += dmg * Math.min(5, 1 + Math.floor(this.combo / 5));

    const save = this.getSave();
    save.stats.totalDamageDealt += dmg;
    if (this.combo > save.stats.highestCombo) {
      save.stats.highestCombo = this.combo;
    }

    // Floating damage number
    this.pushDamageNumber(e.pos.x, 2.4, e.pos.z, dmg, crit, color);

    // Boss phase 2 transition at 50% HP
    if (e.isBoss && e.bossPhase === 1 && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.bossPhase = 2;
      e.speed *= 1.18;
      this.spawnRing(e.pos.x, e.pos.z, '#ef4444', 12);
      this.shakeIntensity = 0.72;
      this.hitstopTimer = 0.08;
      audioEngine.playBossPhaseRoar();
      const bSpec = this.currentLevel.boss;
      if (bSpec) {
        voiceEngine.speak({
          speaker: bSpec.name,
          text: bSpec.phaseLine,
          pitch: bSpec.voicePitch,
          rate: bSpec.voiceRate,
          accentColor: bSpec.emissive,
          interrupt: true,
          onPlayCount: () => this.bumpVoiceStat(),
        });
      }
    }

    if (e.hp <= 0) {
      this.handleEnemyKilled(e);
    }
  }

  private handleEnemyKilled(e: EnemyEntity) {
    this.entityGroup.remove(e.rig.root);
    if (e.telegraphMesh) this.fxGroup.remove(e.telegraphMesh);
    this.spawnBurst(e.pos.x, 1.4, e.pos.z, e.isBoss ? '#facc15' : '#7cdb2e', e.isBoss ? 38 : 16, 11);
    this.spawnRing(e.pos.x, e.pos.z, e.isBoss ? '#facc15' : '#ef4444', e.isBoss ? 12 : 4.5);
    audioEngine.playEnemyKo();
    this.shakeIntensity = Math.max(this.shakeIntensity, e.isBoss ? 0.85 : 0.25);

    const save = this.getSave();
    save.stats.totalKills += 1;
    this.score += e.isBoss ? 1000 : 120;
    if (this.activeAlienId) {
      save.stats.alienKills[this.activeAlienId] = (save.stats.alienKills[this.activeAlienId] ?? 0) + 1;
    }

    if (e.isBoss && e.bossId) {
      save.stats.bossesDefeated += 1;
      save.stats.bossKillsById[e.bossId] = (save.stats.bossKillsById[e.bossId] ?? 0) + 1;
      if (this.levelElapsed < 75) {
        save.stats.bossFastKills[e.bossId] = (save.stats.bossFastKills[e.bossId] ?? 0) + 1;
      }
      if (this.activeAlienId && DEFAULT_UNLOCKED_ALIENS.includes(this.activeAlienId)) {
        save.stats.bossClassicKills[e.bossId] = (save.stats.bossClassicKills[e.bossId] ?? 0) + 1;
      }
      const bSpec = this.currentLevel.boss;
      if (bSpec) {
        voiceEngine.speak({
          speaker: bSpec.name,
          text: bSpec.defeatLine,
          pitch: bSpec.voicePitch,
          rate: bSpec.voiceRate,
          accentColor: '#facc15',
          interrupt: true,
          onPlayCount: () => this.bumpVoiceStat(),
        });
      }
    }

    this.callbacks.onStatsMutated('kill');
  }

  private pushDamageNumber(x: number, y: number, z: number, value: number, crit: boolean, color: string) {
    _proj.set(x, y, z).project(this.camera);
    const sx = (_proj.x * 0.5 + 0.5) * (this.container.clientWidth || window.innerWidth);
    const sy = (-_proj.y * 0.5 + 0.5) * (this.container.clientHeight || window.innerHeight);
    const id = this.nextDmgId++;
    this.damageNumbers.push({
      id,
      value,
      x: sx + (Math.random() - 0.5) * 26,
      y: sy,
      crit,
      color,
    });
    if (this.damageNumbers.length > 14) {
      this.damageNumbers.shift();
    }
    window.setTimeout(() => {
      this.damageNumbers = this.damageNumbers.filter((d) => d.id !== id);
    }, 680);
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number, speed: number) {
    const cap = 90;
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= cap) break;
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.7) * speed;
      const vel = new THREE.Vector3(Math.cos(a) * spd, 2.5 + Math.random() * 5.5, Math.sin(a) * spd);
      this.fxGroup.add(mesh);
      this.particles.push({ mesh, vel, life: 0.45 + Math.random() * 0.25, maxLife: 0.6, scale: 0.7 + Math.random() * 0.8 });
    }
  }

  private spawnRing(x: number, z: number, color: string, maxScale: number) {
    const mesh = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.08, z);
    this.fxGroup.add(mesh);
    this.rings.push({ mesh, life: 0.42, maxLife: 0.42, maxScale });
  }

  public setTouchMove(x: number, y: number) {
    this.touchMove.x = Math.max(-1, Math.min(1, x));
    this.touchMove.y = Math.max(-1, Math.min(1, y));
  }

  public triggerJump() {
    if (this.mode !== 'playing' || this.dialSlowMo) return;
    this.jumpBufferTimer = JUMP_BUFFER;
  }

  public triggerDash() {
    if (this.mode !== 'playing' || this.cooldowns.dash > 0) return;
    this.cooldowns.dash = 0.85;
    this.dashTimer = 0.2;
    this.playerInvuln = Math.max(this.playerInvuln, 0.3);
    this.dashDir.set(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    audioEngine.playAttack('dash_strike');
    this.spawnBurst(this.playerPos.x, 1.0, this.playerPos.z, '#7cdb2e', 10, 6);
    const save = this.getSave();
    save.stats.totalDashes += 1;
    this.callbacks.onStatsMutated('dash');
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('contextmenu', this.onContextMenu);
  }

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private onBlur = () => {
    this.keys.clear();
    this.pointerDown = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    audioEngine.unlock();
    if (this.mode !== 'playing' || this.dialSlowMo) return;
    if (e.button === 0) {
      this.pointerDown = true;
      this.lastPointerX = e.clientX;
      this.triggerAbility('primary');
    } else if (e.button === 2) {
      this.triggerAbility('special');
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.pointerDown || this.mode !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    this.lastPointerX = e.clientX;
    this.cameraYaw -= dx * 0.0045;
  };

  private onPointerUp = () => {
    this.pointerDown = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      if (this.mode === 'playing') e.preventDefault();
    }

    if (e.repeat) return;
    this.keys.add(code);

    if (this.mode !== 'playing') return;

    if (code === 'Escape' || code === 'KeyP') {
      this.callbacks.onRequestPauseToggle();
      return;
    }
    if (code === 'KeyQ' || code === 'Tab') {
      this.callbacks.onRequestDialToggle();
      return;
    }
    if (this.dialSlowMo) return;

    if (code === 'Space') {
      this.jumpBufferTimer = JUMP_BUFFER;
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.triggerDash();
    } else if (code === 'KeyJ') {
      this.triggerAbility('primary');
    } else if (code === 'KeyK') {
      this.triggerAbility('special');
    } else if (code === 'KeyE' || code === 'KeyL') {
      this.triggerAbility('ultimate');
    } else if (code === 'KeyR') {
      this.triggerAbility('evolved');
    } else if (code.startsWith('Digit')) {
      const n = code === 'Digit0' ? 9 : parseInt(code.slice(5), 10) - 1;
      if (n >= 0 && n <= 9) {
        const playlist = getActivePlaylist(this.getSave());
        const targetId = playlist.alienIds[n];
        if (targetId) this.transformTo(targetId);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private scheduleNextTick() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.worldTime += dt;

    if (this.mode === 'title') {
      this.updateTitle(dt);
    } else if (this.mode === 'playing') {
      const scaledDt = this.dialSlowMo ? dt * 0.14 : dt;
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateGameplay(scaledDt);
      }
      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.065) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  private updateTitle(dt: number) {
    this.titleSwapTimer += dt;
    if (this.titleSwapTimer > 3.8 && this.titleRigs.length > 0) {
      this.titleSwapTimer = 0;
      this.titleRigs[this.titleAlienIdx].root.visible = false;
      this.titleAlienIdx = (this.titleAlienIdx + 1) % this.titleRigs.length;
      this.titleRigs[this.titleAlienIdx].root.visible = true;
    }

    const activeRig = this.titleRigs[this.titleAlienIdx];
    if (activeRig) {
      activeRig.root.rotation.y = this.worldTime * 0.48;
      animateCharacterRig(activeRig, this.worldTime, 0, 0, 'idle');
    }
    if (this.titleRingMesh) {
      this.titleRingMesh.rotation.z = this.worldTime * 0.8;
      this.titleRingMesh.position.y = 0.6 + Math.sin(this.worldTime * 2) * 0.12;
    }
    if (this.titleStars) {
      this.titleStars.rotation.y = this.worldTime * 0.06;
    }

    // Offset camera so hero sits comfortably on the right side leaving calm negative space on left for SVG title lockup
    const camAng = Math.sin(this.worldTime * 0.22) * 0.28 + 0.12;
    this.camera.position.set(Math.sin(camAng) * 7.6 - 1.5, 2.75, Math.cos(camAng) * 7.6);
    this.camera.lookAt(-1.4, 1.55, 0);
  }

  private updateGameplay(dt: number) {
    const save = this.getSave();
    this.levelElapsed += dt;

    // Cooldowns & timers
    this.cooldowns.primary = Math.max(0, this.cooldowns.primary - dt);
    this.cooldowns.special = Math.max(0, this.cooldowns.special - dt);
    this.cooldowns.ultimate = Math.max(0, this.cooldowns.ultimate - dt);
    this.cooldowns.evolved = Math.max(0, this.cooldowns.evolved - dt);
    this.cooldowns.dash = Math.max(0, this.cooldowns.dash - dt);
    this.playerAttackAnim = Math.max(0, this.playerAttackAnim - dt * 3.8);
    this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);
    this.playerInvuln = Math.max(0, this.playerInvuln - dt);
    this.playerSquash = THREE.MathUtils.damp(this.playerSquash, 1, 14, dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Omnitrix Energy management
    if (save.upgrades.masterControl) {
      this.omnitrixEnergy = this.maxOmnitrixEnergy;
      this.isRecharging = false;
    } else if (this.activeAlienId) {
      this.omnitrixEnergy -= dt * 2.1;
      if (this.omnitrixEnergy <= 0) {
        this.omnitrixEnergy = 0;
        this.isRecharging = true;
        this.transformTo(null);
      }
    } else {
      this.omnitrixEnergy = Math.min(this.maxOmnitrixEnergy, this.omnitrixEnergy + dt * 16);
      if (this.isRecharging && this.omnitrixEnergy >= this.maxOmnitrixEnergy * 0.45) {
        this.isRecharging = false;
      }
    }

    // Movement vector (camera relative + mobile virtual thumbstick)
    let ix = this.touchMove.x;
    let iz = this.touchMove.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    if (this.arenaMotes) {
      this.arenaMotes.rotation.y = this.worldTime * 0.04;
    }

    const spec = this.activeAlienId ? getAlienById(this.activeAlienId) : null;
    const baseSpeed = spec ? 7.2 + (spec.stats.speed / 100) * 6.8 : 8.2;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.playerVel.x = this.dashDir.x * (baseSpeed * 2.25);
      this.playerVel.z = this.dashDir.z * (baseSpeed * 2.25);
    } else if (ix !== 0 || iz !== 0) {
      const len = Math.hypot(ix, iz);
      ix /= len;
      iz /= len;
      const sin = Math.sin(this.cameraYaw);
      const cos = Math.cos(this.cameraYaw);
      const mx = ix * cos + iz * sin;
      const mz = -ix * sin + iz * cos;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, mx * baseSpeed, 14, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, mz * baseSpeed, 14, dt);
      const targetYaw = Math.atan2(mx, mz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 14);
    } else {
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 14, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 14, dt);
    }

    // Coyote time + buffered jump
    if (this.onGround) this.coyoteTimer = COYOTE_TIME;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.playerVel.y = spec?.visual.floating ? JUMP_VEL * 1.15 : JUMP_VEL;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.playerSquash = 0.78;
      save.stats.totalJumps += 1;
    }

    this.playerVel.y += GRAVITY * dt;
    this.playerPos.addScaledVector(this.playerVel, dt);
    if (this.playerPos.y <= 0) {
      if (!this.onGround && this.playerVel.y < -8) {
        this.playerSquash = 1.24;
      }
      this.playerPos.y = 0;
      this.playerVel.y = 0;
      this.onGround = true;
    }

    // Arena radial clamp
    const distFromCenter = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (distFromCenter > ARENA_RADIUS - 1.1) {
      const s = (ARENA_RADIUS - 1.1) / distFromCenter;
      this.playerPos.x *= s;
      this.playerPos.z *= s;
    }

    if (this.playerRig) {
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
      this.playerRig.root.scale.set(
        this.playerSquash,
        1 / Math.max(0.75, this.playerSquash),
        this.playerSquash
      );
      const speedRatio = Math.hypot(this.playerVel.x, this.playerVel.z) / baseSpeed;
      animateCharacterRig(this.playerRig, this.worldTime, speedRatio, this.playerAttackAnim);
      this.applyHitFlash(this.playerRig, this.playerHitFlash > 0);
    }

    // Transform beam fade
    if (this.transformFlashMesh.visible) {
      const mat = this.transformFlashMesh.material as THREE.MeshBasicMaterial;
      mat.opacity -= dt * 2.4;
      if (mat.opacity <= 0) {
        this.transformFlashMesh.visible = false;
      }
    }
    this.flashLight.intensity = THREE.MathUtils.damp(this.flashLight.intensity, 0, 8, dt);

    // Update enemies
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    for (const e of this.enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      e.squash = THREE.MathUtils.damp(e.squash, 1, 14, dt);

      _v2.subVectors(this.playerPos, e.pos);
      _v2.y = 0;
      const dist = _v2.length();
      if (dist > 0.01) _v2.divideScalar(dist);

      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphMesh) {
          const mat = e.telegraphMesh.material as THREE.MeshBasicMaterial;
          e.telegraphMesh.position.set(e.pos.x, 0.06, e.pos.z);
          const pct = 1 - e.telegraphTimer / e.telegraphMax;
          e.telegraphMesh.scale.setScalar(0.5 + pct * 0.65);
          mat.opacity = 0.25 + pct * 0.55;
        }
        if (e.telegraphTimer <= 0) {
          if (e.telegraphMesh) (e.telegraphMesh.material as THREE.MeshBasicMaterial).opacity = 0;
          // Boss slam impact!
          this.spawnRing(e.pos.x, e.pos.z, '#ef4444', 6.4);
          this.spawnBurst(e.pos.x, 1.0, e.pos.z, '#ef4444', 18, 9);
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
          if (dist < 5.6) {
            this.damagePlayer(e.damage);
          }
          if (e.bossPhase === 2) {
            // Fire radial orb volley in Phase 2
            const count = 6;
            for (let k = 0; k < count; k++) {
              const ang = (k / count) * Math.PI * 2 + this.worldTime;
              this.spawnEnemyProjectile(e.pos.x, e.pos.z, Math.cos(ang) * 14, Math.sin(ang) * 14, Math.round(e.damage * 0.72), '#ef4444');
            }
          }
          e.attackCd = e.bossPhase === 2 ? 1.85 : 2.55;
        }
      } else if (e.stunTimer <= 0) {
        const moveDist = e.isBoss ? 4.4 : 2.5;
        if (dist > moveDist) {
          e.vel.x = THREE.MathUtils.damp(e.vel.x, _v2.x * e.speed, 6, dt);
          e.vel.z = THREE.MathUtils.damp(e.vel.z, _v2.z * e.speed, 6, dt);
        } else {
          e.vel.x = THREE.MathUtils.damp(e.vel.x, 0, 8, dt);
          e.vel.z = THREE.MathUtils.damp(e.vel.z, 0, 8, dt);
        }

        e.attackCd -= dt;
        if (e.attackCd <= 0) {
          if (e.isBoss && dist < 8.5) {
            e.telegraphTimer = e.bossPhase === 2 ? 0.68 : 0.92;
            e.telegraphMax = e.telegraphTimer;
          } else if (e.isBoss) {
            this.spawnEnemyProjectile(e.pos.x, e.pos.z, _v2.x * 16, _v2.z * 16, e.damage, '#f97316');
            e.attackCd = e.bossPhase === 2 ? 1.3 : 1.9;
          } else if (dist < 3.4) {
            this.damagePlayer(e.damage);
            e.attackCd = 1.65;
          } else if (dist < 14 && Math.random() < 0.35) {
            this.spawnEnemyProjectile(e.pos.x, e.pos.z, _v2.x * 12, _v2.z * 12, e.damage, '#ef4444');
            e.attackCd = 2.6;
          } else {
            e.attackCd = 0.8;
          }
        }
      }

      e.pos.addScaledVector(e.vel, dt);
      const ed = Math.hypot(e.pos.x, e.pos.z);
      if (ed > ARENA_RADIUS - 1.2) {
        const s = (ARENA_RADIUS - 1.2) / ed;
        e.pos.x *= s;
        e.pos.z *= s;
      }

      e.rig.root.position.copy(e.pos);
      e.rig.root.rotation.y = Math.atan2(_v2.x, _v2.z);
      e.rig.root.scale.set(e.squash, 1 / Math.max(0.75, e.squash), e.squash);
      animateCharacterRig(e.rig, this.worldTime + e.id, Math.hypot(e.vel.x, e.vel.z) / e.speed, 0);
      this.applyHitFlash(e.rig, e.hitFlash > 0);
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      let hit = false;
      if (p.fromPlayer) {
        for (const e of this.enemies) {
          if (Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < e.radius + p.radius) {
            this.damageEnemy(e, p.damage, p.color, false);
            hit = true;
            break;
          }
        }
      } else {
        if (Math.hypot(this.playerPos.x - p.pos.x, this.playerPos.z - p.pos.z) < 1.15 + p.radius && this.playerPos.y < 2.2) {
          this.damagePlayer(p.damage);
          hit = true;
        }
      }

      if (hit || p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 18 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      const s = Math.max(0.01, (pt.life / pt.maxLife) * pt.scale);
      pt.mesh.scale.setScalar(s);
      if (pt.life <= 0) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Update rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const pct = 1 - Math.max(0, r.life / r.maxLife);
      r.mesh.scale.setScalar(0.6 + pct * r.maxScale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - pct) * 0.85;
      if (r.life <= 0) {
        this.fxGroup.remove(r.mesh);
        this.rings.splice(i, 1);
      }
    }

    // Wave / Boss progression
    if (this.enemies.length === 0) {
      if (this.waveIndex + 1 < this.currentLevel.waves.length) {
        this.waveIndex += 1;
        this.spawnWave(this.waveIndex);
      } else if (this.currentLevel.boss && !this.bossSpawned) {
        this.spawnBoss();
      } else {
        this.finishLevelVictory();
        return;
      }
    }

    // Smooth third-person spring camera
    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 10, dt);
    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity;

    const camDist = 11.2;
    const targetCamX = this.playerPos.x + Math.sin(this.cameraYaw) * camDist;
    const targetCamZ = this.playerPos.z + Math.cos(this.cameraYaw) * camDist;
    const targetCamY = this.playerPos.y + 6.4;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX + sx, 7, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY + sy, 7, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 7, dt);
    this.camera.lookAt(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
  }

  private spawnEnemyProjectile(x: number, z: number, vx: number, vz: number, damage: number, color: string) {
    const mesh = new THREE.Mesh(this.projGeo, new THREE.MeshBasicMaterial({ color }));
    mesh.position.set(x, 1.35, z);
    this.fxGroup.add(mesh);
    this.projectiles.push({
      mesh,
      pos: new THREE.Vector3(x, 1.35, z),
      vel: new THREE.Vector3(vx, 0, vz),
      fromPlayer: false,
      damage,
      life: 2.2,
      radius: 0.55,
      color,
    });
  }

  private damagePlayer(rawDmg: number) {
    if (this.playerInvuln > 0 || this.mode !== 'playing') return;
    const spec = this.activeAlienId ? getAlienById(this.activeAlienId) : null;
    const defFactor = spec ? 1 - (spec.stats.defense / 100) * 0.45 : 1;
    const dmg = Math.max(4, Math.round(rawDmg * defFactor));
    this.playerHp = Math.max(0, this.playerHp - dmg);
    this.damageTakenThisLevel += dmg;
    this.playerInvuln = 0.52;
    this.playerHitFlash = 0.2;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
    audioEngine.playHit(true);
    this.pushDamageNumber(this.playerPos.x, 2.3, this.playerPos.z, dmg, false, '#ef4444');

    if (this.playerHp <= 0) {
      this.mode = 'gameover';
      audioEngine.playRevertBeep();
      this.callbacks.onGameOver();
      this.emitHud();
    }
  }

  private applyHitFlash(rig: CharacterRig, flashing: boolean) {
    for (const m of rig.hitMeshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      if (mat && mat.emissive) {
        if (flashing) {
          mat.emissive.setHex(0xffffff);
          mat.emissiveIntensity = 0.65;
        } else if (mat.emissive.getHex() === 0xffffff) {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }
    }
  }

  private finishLevelVictory() {
    this.mode = 'victory';
    const noHit = this.damageTakenThisLevel === 0;
    let rank: 'S' | 'A' | 'B' | 'C' = 'B';
    if (this.levelElapsed < 90 || (this.damageTakenThisLevel < this.playerMaxHp * 0.3 && this.levelElapsed < 140)) {
      rank = 'S';
    } else if (this.damageTakenThisLevel < this.playerMaxHp * 0.6) {
      rank = 'A';
    } else if (this.damageTakenThisLevel > this.playerMaxHp * 0.9) {
      rank = 'C';
    }
    const reward = this.currentLevel.rewardCores + (rank === 'S' ? 60 : rank === 'A' ? 30 : 0);
    this.lastRank = rank;
    this.lastRewardCores = reward;

    audioEngine.playVictoryFanfare();
    voiceEngine.speak({
      speaker: this.currentLevel.introSpeaker,
      text: this.currentLevel.victoryLine,
      pitch: this.currentLevel.era === 'classic' ? 1.15 : 0.96,
      rate: 1.04,
      accentColor: '#7cdb2e',
      interrupt: true,
      onPlayCount: () => this.bumpVoiceStat(),
    });

    this.callbacks.onLevelComplete(this.currentLevel, rank, reward, this.levelElapsed, noHit);
    this.emitHud();
  }

  private emitHud() {
    const save = this.getSave();
    const playlist = getActivePlaylist(save);
    const spec = this.activeAlienId ? getAlienById(this.activeAlienId) : null;
    const boss = this.enemies.find((e) => e.isBoss);

    this.callbacks.onHudUpdate({
      mode: this.mode,
      levelId: this.currentLevel.id,
      levelTitle: this.currentLevel.title,
      levelNumber: this.currentLevel.number,
      era: this.currentLevel.era,
      hp: Math.round(this.playerHp),
      maxHp: this.playerMaxHp,
      omnitrixEnergy: Math.round(this.omnitrixEnergy),
      maxOmnitrixEnergy: this.maxOmnitrixEnergy,
      isRecharging: this.isRecharging,
      activeAlienId: this.activeAlienId,
      activeAlienName: spec ? spec.name : 'Ben Tennyson',
      activeAlienColor: spec ? spec.visual.emissive : '#7cdb2e',
      activePlaylistName: playlist.name,
      activePlaylistIds: playlist.alienIds,
      combo: this.combo,
      score: this.score,
      waveIndex: this.waveIndex + 1,
      waveTotal: this.currentLevel.waves.length + (this.currentLevel.boss ? 1 : 0),
      enemiesRemaining: this.enemies.length,
      elapsedTime: this.levelElapsed,
      bossName: boss?.bossName ?? null,
      bossTitle: boss?.bossTitle ?? null,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss?.maxHp ?? 0,
      bossPhase: boss?.bossPhase ?? 1,
      cooldowns: { ...this.cooldowns },
      maxCooldowns: { ...this.maxCooldowns },
      evolvedUnlocked: Boolean(this.activeAlienId && save.unlockedEvolvedIds.includes(this.activeAlienId)),
      masterControl: save.upgrades.masterControl,
      damageNumbers: [...this.damageNumbers],
      lastRank: this.lastRank,
      lastRewardCores: this.lastRewardCores,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('contextmenu', this.onContextMenu);

    this.clearEntities();
    this.disposeEnv();
    this.particleGeo.dispose();
    this.projGeo.dispose();
    this.ringGeo.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
