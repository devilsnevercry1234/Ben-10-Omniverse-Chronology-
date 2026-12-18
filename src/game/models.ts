import * as THREE from 'three';
import type { AlienSpec, BossSpec, EraId } from '../data/types';
import { createSurfaceNormalMap, getContactShadowTexture, getOmnitrixDialTexture } from './textures';

let sharedNormalRock: THREE.DataTexture | null = null;
let sharedNormalPanel: THREE.DataTexture | null = null;
function getSharedNormal(kind: 'rock' | 'panel' = 'rock'): THREE.DataTexture {
  if (kind === 'panel') {
    if (!sharedNormalPanel) sharedNormalPanel = createSurfaceNormalMap('panel');
    return sharedNormalPanel;
  }
  if (!sharedNormalRock) sharedNormalRock = createSurfaceNormalMap('rock');
  return sharedNormalRock;
}

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  extraArms?: THREE.Group[];
  wings?: THREE.Group[];
  tail?: THREE.Group;
  halo?: THREE.Object3D;
  flame?: THREE.Object3D;
  hitMeshes: THREE.Mesh[];
  emissiveColor: number;
  baseScale: number;
  floating: boolean;
}

function makeMat(
  color: string | number,
  roughness = 0.55,
  metalness = 0.15,
  emissive?: string | number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive !== undefined ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity,
  });
  if (emissiveIntensity === 0) {
    mat.normalMap = getSharedNormal(metalness > 0.45 ? 'panel' : 'rock');
    mat.normalScale = new THREE.Vector2(0.45, 0.45);
  }
  return mat;
}

function addContactShadow(parent: THREE.Group, radius = 0.85) {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  parent.add(shadow);
}

function createOmnitrixBadge(radius = 0.14): THREE.Group {
  const g = new THREE.Group();
  const bezel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.15, radius * 1.2, 0.06, 16),
    makeMat('#dce4e8', 0.25, 0.82)
  );
  bezel.rotation.x = Math.PI / 2;
  g.add(bezel);

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 20),
    new THREE.MeshBasicMaterial({ map: getOmnitrixDialTexture() })
  );
  face.position.z = 0.036;
  g.add(face);
  return g;
}

export function buildBenModel(era: EraId = 'classic'): CharacterRig {
  const root = new THREE.Group();
  addContactShadow(root, 0.7);
  const body = new THREE.Group();
  body.position.y = 0.95;
  root.add(body);

  const hitMeshes: THREE.Mesh[] = [];
  const register = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    hitMeshes.push(m);
    return m;
  };

  const jacketColor =
    era === 'classic' ? '#e5e7eb' : era === 'alien_force' ? '#166534' : '#15803d';
  const stripeColor = era === 'classic' ? '#111827' : '#e5e7eb';
  const pantsColor = era === 'classic' ? '#2c4a34' : '#1d3557';
  const skinMat = makeMat('#e3b490', 0.7, 0.04);
  const shirtMat = makeMat(jacketColor, 0.62, 0.06);
  const stripeMat = makeMat(stripeColor, 0.55, 0.08);
  const pantsMat = makeMat(pantsColor, 0.8, 0.05);
  const shoeMat = makeMat('#111827', 0.5, 0.1);
  const hairMat = makeMat('#4b2e19', 0.86, 0.04);

  // Torso
  const torso = register(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.34), shirtMat));
  torso.position.y = 0.36;
  body.add(torso);

  const stripe = register(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.73, 0.36), stripeMat));
  stripe.position.y = 0.36;
  body.add(stripe);

  // Number "10" / badge accent for AF/UA/OV
  if (era !== 'classic') {
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.12, 0.04),
      makeMat('#7cdb2e', 0.25, 0.3, '#7cdb2e', 0.8)
    );
    badge.position.set(0.17, 0.56, 0.18);
    body.add(badge);
  }

  // Head
  const head = new THREE.Group();
  head.position.y = 0.88;
  body.add(head);

  const skull = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat));
  skull.scale.set(0.95, 1.08, 0.96);
  head.add(skull);

  const hair = register(new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat));
  hair.position.set(0, 0.06, -0.02);
  hair.rotation.x = -0.22;
  head.add(hair);

  // Eyes (green Ben Tennyson eyes!)
  const eyeMat = makeMat('#22c55e', 0.2, 0.1, '#22c55e', 0.4);
  [-0.08, 0.08].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), eyeMat);
    eye.position.set(x, 0.02, 0.21);
    head.add(eye);
  });

  // Arms
  const makeArm = (side: number, withWatch: boolean) => {
    const armG = new THREE.Group();
    armG.position.set(side * 0.4, 0.64, 0);
    const sleeve = register(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.085, 0.28, 10), shirtMat));
    sleeve.position.y = -0.14;
    armG.add(sleeve);
    const forearm = register(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.34, 10), skinMat));
    forearm.position.y = -0.44;
    armG.add(forearm);
    const hand = register(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skinMat));
    hand.position.y = -0.62;
    armG.add(hand);

    if (withWatch) {
      const band = register(new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.16, 12), makeMat('#111827', 0.45, 0.55)));
      band.position.y = -0.48;
      armG.add(band);
      const watch = createOmnitrixBadge(0.09);
      watch.position.set(0, -0.48, 0.095);
      armG.add(watch);
    }
    body.add(armG);
    return armG;
  };
  const leftArm = makeArm(-1, true);
  const rightArm = makeArm(1, false);

  // Legs
  const makeLeg = (side: number) => {
    const legG = new THREE.Group();
    legG.position.set(side * 0.17, 0.0, 0);
    const legMesh = register(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.78, 10), pantsMat));
    legMesh.position.y = -0.39;
    legG.add(legMesh);
    const shoe = register(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.34), shoeMat));
    shoe.position.set(0, -0.85, 0.06);
    legG.add(shoe);
    body.add(legG);
    return legG;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hitMeshes,
    emissiveColor: 0x7cdb2e,
    baseScale: 1,
    floating: false,
  };
}

export function buildAlienModel(spec: AlienSpec): CharacterRig {
  const v = spec.visual;
  const root = new THREE.Group();
  const scale = v.heightScale;
  const width = v.widthScale;
  addContactShadow(root, Math.max(0.75, 0.9 * width * Math.sqrt(scale)));

  const body = new THREE.Group();
  const hipHeight = v.floating ? 1.25 * scale : 0.92 * scale;
  body.position.y = hipHeight;
  root.add(body);

  const hitMeshes: THREE.Mesh[] = [];
  const register = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    hitMeshes.push(m);
    return m;
  };

  const primaryMat = makeMat(v.primary, v.skinRoughness, v.skinMetalness);
  const secondaryMat = makeMat(v.secondary, Math.max(0.2, v.skinRoughness - 0.15), Math.min(0.9, v.skinMetalness + 0.15));
  const accentMat = makeMat(v.accent, 0.25, 0.35, v.emissive, 0.45);
  const emissiveMat = makeMat(v.emissive, 0.18, 0.1, v.emissive, 1.35);

  const torsoW = 0.66 * width * Math.min(1.25, scale);
  const torsoH = 0.8 * scale;
  const torsoD = 0.42 * width;

  // 1. Primary silhouette torso
  let torsoMesh: THREE.Mesh;
  if (v.hasShell || v.archetype === 'roller' || v.archetype === 'turtle') {
    torsoMesh = register(new THREE.Mesh(new THREE.SphereGeometry(torsoW * 0.68, 16, 14), primaryMat));
    torsoMesh.scale.set(1.0, 1.02, 0.9);
    const shell = register(new THREE.Mesh(new THREE.SphereGeometry(torsoW * 0.72, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), secondaryMat));
    shell.rotation.x = Math.PI * 0.48;
    shell.position.set(0, torsoH * 0.42, -torsoD * 0.34);
    body.add(shell);
  } else if (v.archetype === 'crystal') {
    torsoMesh = register(new THREE.Mesh(new THREE.OctahedronGeometry(torsoW * 0.68, 1), primaryMat));
    torsoMesh.scale.set(1.02, 1.25, 0.72);
  } else if (v.archetype === 'ghost') {
    torsoMesh = register(new THREE.Mesh(new THREE.ConeGeometry(torsoW * 0.62, torsoH * 1.45, 12), primaryMat));
    torsoMesh.rotation.x = Math.PI;
    torsoMesh.position.y = torsoH * 0.25;
  } else if (v.archetype === 'beast') {
    torsoMesh = register(new THREE.Mesh(new THREE.BoxGeometry(torsoW * 1.05, torsoH * 0.7, torsoD * 1.85), primaryMat));
    torsoMesh.position.set(0, torsoH * 0.22, 0);
  } else {
    torsoMesh = register(new THREE.Mesh(new THREE.CylinderGeometry(torsoW * 0.62, torsoW * 0.44, torsoH, 10), primaryMat));
  }
  if (v.archetype !== 'ghost' && v.archetype !== 'beast') {
    torsoMesh.position.y = torsoH * 0.46;
  }
  body.add(torsoMesh);

  // Chest armor / stripe / energy core detail
  if (v.archetype === 'fire' || v.archetype === 'cosmic' || v.archetype === 'liquid' || v.archetype === 'electric') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(torsoW * 0.26, 0), emissiveMat);
    core.position.set(0, torsoH * 0.56, torsoD * 0.34);
    body.add(core);
  }
  const chestBand = register(new THREE.Mesh(new THREE.BoxGeometry(torsoW * 0.96, torsoH * 0.16, torsoD * 1.12), secondaryMat));
  chestBand.position.set(0, torsoH * 0.14, 0);
  body.add(chestBand);

  // Shoulder pauldrons for strong heroic silhouettes
  [-1, 1].forEach((side) => {
    const pauldron = register(
      new THREE.Mesh(
        v.hasCrystals
          ? new THREE.ConeGeometry(0.18 * width * scale, 0.44 * scale, 6)
          : new THREE.SphereGeometry(0.2 * width * scale, 12, 10),
        v.hasCrystals ? accentMat : secondaryMat
      )
    );
    pauldron.position.set(side * torsoW * 0.66, torsoH * 0.76, 0);
    if (v.hasCrystals) pauldron.rotation.z = -side * 0.55;
    body.add(pauldron);
  });

  // 2. Head group
  const head = new THREE.Group();
  head.position.set(
    0,
    v.archetype === 'beast' ? torsoH * 0.42 : torsoH * 1.02,
    v.archetype === 'beast' ? torsoD * 0.92 : 0.04
  );
  body.add(head);

  const headRadius = v.archetype === 'tiny' ? 0.3 * scale * 1.45 : 0.24 * Math.min(1.3, scale) * Math.max(0.88, width * 0.85);
  const skull = register(
    new THREE.Mesh(
      v.archetype === 'crystal'
        ? new THREE.ConeGeometry(headRadius * 1.05, headRadius * 2.4, 6)
        : new THREE.SphereGeometry(headRadius, 14, 12),
      primaryMat
    )
  );
  if (v.archetype === 'speedster') skull.scale.set(0.88, 0.95, 1.42);
  if (v.archetype === 'tiny') skull.scale.set(1.25, 0.92, 0.95);
  if (v.archetype === 'brute') skull.scale.set(1.05, 0.96, 1.05);
  head.add(skull);

  // Eyes / Visor
  if (v.hasVisor) {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(headRadius * 1.4, headRadius * 0.52, headRadius * 0.82),
      emissiveMat
    );
    visor.position.set(0, headRadius * 0.08, headRadius * 0.72);
    head.add(visor);
  } else if (v.archetype === 'liquid' || v.archetype === 'ghost') {
    const singleEye = new THREE.Mesh(new THREE.SphereGeometry(headRadius * 0.36, 12, 10), emissiveMat);
    singleEye.position.set(0, headRadius * 0.06, headRadius * 0.84);
    head.add(singleEye);
  } else if (v.archetype !== 'beast') {
    const eyeSize = v.archetype === 'tiny' ? headRadius * 0.28 : headRadius * 0.2;
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeSize, 10, 8), emissiveMat);
      eye.position.set(s * headRadius * 0.42, headRadius * 0.14, headRadius * 0.8);
      head.add(eye);
      if (v.extraArms && spec.id === 'fourarms') {
        const lowerEye = new THREE.Mesh(new THREE.SphereGeometry(eyeSize * 0.7, 8, 8), emissiveMat);
        lowerEye.position.set(s * headRadius * 0.52, -headRadius * 0.16, headRadius * 0.72);
        head.add(lowerEye);
      }
    });
  }

  // Head extras: flames, horns, spikes, crystals, halo
  let flame: THREE.Object3D | undefined;
  if (v.hasFlameHead) {
    const fg = new THREE.Group();
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(headRadius * 0.9, headRadius * 1.8, 8), emissiveMat);
    f1.position.y = headRadius * 1.1;
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(headRadius * 0.55, headRadius * 1.4, 7), accentMat);
    f2.position.set(headRadius * 0.4, headRadius * 0.9, -headRadius * 0.2);
    f2.rotation.z = -0.3;
    const f3 = f2.clone();
    f3.position.x = -headRadius * 0.4;
    f3.rotation.z = 0.3;
    fg.add(f1, f2, f3);
    head.add(fg);
    flame = fg;
  }

  if (v.hasHorns) {
    [-1, 1].forEach((s) => {
      const horn = register(new THREE.Mesh(new THREE.ConeGeometry(headRadius * 0.22, headRadius * 1.35, 6), secondaryMat));
      horn.position.set(s * headRadius * 0.65, headRadius * 0.95, 0);
      horn.rotation.z = -s * 0.36;
      head.add(horn);
    });
  }

  if (v.hasSpikes) {
    for (let i = 0; i < 4; i++) {
      const spike = register(new THREE.Mesh(new THREE.ConeGeometry(0.1 * scale, 0.34 * scale, 5), accentMat));
      spike.position.set(0, torsoH * (0.78 - i * 0.16), -torsoD * 0.62);
      spike.rotation.x = -1.1;
      body.add(spike);
    }
  }

  let halo: THREE.Object3D | undefined;
  if (v.hasHalo) {
    const hg = new THREE.Mesh(
      new THREE.TorusGeometry(headRadius * 1.55, 0.045, 8, 28),
      emissiveMat
    );
    hg.rotation.x = Math.PI / 2;
    hg.position.set(0, headRadius * 1.7, 0);
    head.add(hg);
    halo = hg;
  }

  // 3. Arms + Extra Arms (Four Arms, Spidermonkey)
  const makeArm = (side: number, yOffset = 0, zOffset = 0, lenScale = 1) => {
    const armG = new THREE.Group();
    armG.position.set(side * (torsoW * 0.62 + 0.08), torsoH * 0.72 + yOffset, zOffset);
    const armR = 0.115 * width * Math.min(1.25, scale);
    const upper = register(new THREE.Mesh(new THREE.CylinderGeometry(armR * 1.05, armR * 0.88, 0.42 * scale * lenScale, 8), primaryMat));
    upper.position.y = -0.2 * scale * lenScale;
    armG.add(upper);

    const forearmMat = v.archetype === 'drill' ? accentMat : secondaryMat;
    const lower = register(
      new THREE.Mesh(
        v.archetype === 'drill'
          ? new THREE.ConeGeometry(armR * 1.35, 0.56 * scale * lenScale, 8)
          : new THREE.CylinderGeometry(armR * 1.02, armR * 1.15, 0.42 * scale * lenScale, 8),
        forearmMat
      )
    );
    if (v.archetype === 'drill') lower.rotation.x = Math.PI;
    lower.position.y = -0.56 * scale * lenScale;
    armG.add(lower);

    const fist = register(
      new THREE.Mesh(
        v.hasCrystals
          ? new THREE.OctahedronGeometry(armR * 1.3, 0)
          : new THREE.DodecahedronGeometry(armR * 1.25, 0),
        v.hasCrystals ? accentMat : primaryMat
      )
    );
    fist.position.y = -0.78 * scale * lenScale;
    armG.add(fist);

    body.add(armG);
    return armG;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const extraArms: THREE.Group[] = [];
  if (v.extraArms) {
    extraArms.push(makeArm(-1, -0.32 * scale, -0.06, 0.9));
    extraArms.push(makeArm(1, -0.32 * scale, -0.06, 0.9));
  }

  // 4. Wings
  const wings: THREE.Group[] = [];
  if (v.hasWings) {
    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * torsoW * 0.42, torsoH * 0.7, -torsoD * 0.45);
      const wingMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.95 * scale, 0.52 * scale, 0.06),
        new THREE.MeshStandardMaterial({
          color: v.accent,
          emissive: new THREE.Color(v.emissive),
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.86,
          roughness: 0.3,
          metalness: 0.25,
        })
      );
      wingMesh.position.set(side * 0.48 * scale, 0.14 * scale, 0);
      wingMesh.rotation.z = side * 0.22;
      wg.add(wingMesh);
      body.add(wg);
      wings.push(wg);
    });
  }

  // 5. Tail
  let tail: THREE.Group | undefined;
  if (v.hasTail) {
    const tg = new THREE.Group();
    tg.position.set(0, 0.12 * scale, -torsoD * 0.55);
    const tailSeg = register(new THREE.Mesh(new THREE.ConeGeometry(0.14 * scale, 1.15 * scale, 8), secondaryMat));
    tailSeg.rotation.x = -Math.PI * 0.62;
    tailSeg.position.set(0, -0.1 * scale, -0.52 * scale);
    tg.add(tailSeg);
    body.add(tg);
    tail = tg;
  }

  // 6. Legs
  const makeLeg = (side: number) => {
    const legG = new THREE.Group();
    if (v.archetype === 'ghost') {
      return legG;
    }
    legG.position.set(side * torsoW * 0.32, 0, v.archetype === 'beast' ? -torsoD * 0.52 : 0);
    const legR = 0.12 * width * Math.min(1.25, scale);
    const legLen = 0.78 * scale;
    const mesh = register(new THREE.Mesh(new THREE.CylinderGeometry(legR * 1.12, legR * 0.9, legLen, 8), primaryMat));
    mesh.position.y = -legLen * 0.48;
    legG.add(mesh);

    const foot = register(
      new THREE.Mesh(
        v.archetype === 'speedster'
          ? new THREE.SphereGeometry(legR * 1.25, 10, 10)
          : new THREE.BoxGeometry(legR * 2.1, legR * 1.2, legR * 3.0),
        secondaryMat
      )
    );
    foot.position.set(0, -legLen * 0.96, 0.08 * scale);
    legG.add(foot);
    body.add(legG);
    return legG;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // 7. Omnitrix badge!
  const badge = createOmnitrixBadge(Math.max(0.08, 0.125 * Math.min(1.4, scale)));
  if (v.omnitrixPlacement === 'forehead') {
    badge.position.set(0, headRadius * 0.48, headRadius * 0.95);
    head.add(badge);
  } else if (v.omnitrixPlacement === 'shoulder') {
    badge.position.set(-torsoW * 0.66, torsoH * 0.78, 0.2 * scale);
    body.add(badge);
  } else {
    badge.position.set(0, torsoH * 0.56, torsoD * 0.56 + 0.04);
    body.add(badge);
  }

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    extraArms: extraArms.length ? extraArms : undefined,
    wings: wings.length ? wings : undefined,
    tail,
    halo,
    flame,
    hitMeshes,
    emissiveColor: new THREE.Color(v.emissive).getHex(),
    baseScale: 1,
    floating: Boolean(v.floating),
  };
}

export function buildEnemyModel(
  type: 'drone' | 'mech' | 'dn_alien' | 'mutant_hound' | 'chrono_bot'
): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const hitMeshes: THREE.Mesh[] = [];
  const reg = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    hitMeshes.push(m);
    return m;
  };

  let emissiveColor = 0xef4444;
  let floating = false;

  if (type === 'drone') {
    floating = true;
    addContactShadow(root, 0.68);
    body.position.y = 1.45;
    const shell = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 1), makeMat('#374151', 0.3, 0.78)));
    const ring = reg(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 8, 20), makeMat('#1f2937', 0.35, 0.85)));
    ring.rotation.x = Math.PI / 2;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), makeMat('#ef4444', 0.15, 0.1, '#ef4444', 1.8));
    eye.position.z = 0.45;
    body.add(shell, ring, eye);
  } else if (type === 'chrono_bot') {
    emissiveColor = 0xfacc15;
    floating = true;
    addContactShadow(root, 0.72);
    body.position.y = 1.3;
    const core = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 1.15, 8), makeMat('#292524', 0.25, 0.82)));
    const gear = reg(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 6, 12), makeMat('#eab308', 0.22, 0.88)));
    gear.rotation.x = Math.PI / 2;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.2), makeMat('#fde047', 0.2, 0.2, '#facc15', 1.6));
    eye.position.set(0, 0.28, 0.42);
    body.add(core, gear, eye);
  } else if (type === 'mutant_hound') {
    emissiveColor = 0xa855f7;
    addContactShadow(root, 0.78);
    body.position.y = 0.72;
    const torso = reg(new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 1.25), makeMat('#581c87', 0.75, 0.1)));
    const snout = reg(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 6), makeMat('#3b0764', 0.75, 0.1)));
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.22, 0.86);
    const spine = reg(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 5), makeMat('#e879f9', 0.3, 0.2, '#d946ef', 0.8)));
    spine.position.set(0, 0.48, 0);
    body.add(torso, snout, spine);
  } else {
    // mech or dn_alien
    const isDn = type === 'dn_alien';
    emissiveColor = isDn ? 0x38bdf8 : 0xef4444;
    addContactShadow(root, 0.88);
    body.position.y = 0.96;
    const torso = reg(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.96, 0.58),
        makeMat(isDn ? '#d1d5db' : '#334155', isDn ? 0.65 : 0.32, isDn ? 0.1 : 0.78)
      )
    );
    torso.position.y = 0.48;
    const headMesh = reg(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 10),
        makeMat(isDn ? '#374151' : '#1e293b', 0.4, 0.55)
      )
    );
    headMesh.position.y = 1.15;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, 0.18),
      makeMat(isDn ? '#38bdf8' : '#ef4444', 0.2, 0.1, isDn ? '#38bdf8' : '#ef4444', 1.5)
    );
    visor.position.set(0, 1.16, 0.22);
    body.add(torso, headMesh, visor);
  }

  root.add(body);
  const empty = new THREE.Group();
  const makeLimb = (x: number, y: number, r: number, h: number, col: string) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    const m = reg(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, h, 8), makeMat(col, 0.42, 0.55)));
    m.position.y = -h * 0.5;
    g.add(m);
    body.add(g);
    return g;
  };
  const isHumanoid = type === 'mech' || type === 'dn_alien';
  const leftArm = isHumanoid ? makeLimb(-0.6, 0.84, 0.14, 0.78, '#1f2937') : empty;
  const rightArm = isHumanoid ? makeLimb(0.6, 0.84, 0.14, 0.78, '#1f2937') : empty;
  const leftLeg = isHumanoid ? makeLimb(-0.24, 0.0, 0.15, 0.9, '#1f2937') : empty;
  const rightLeg = isHumanoid ? makeLimb(0.24, 0.0, 0.15, 0.9, '#1f2937') : empty;

  return {
    root,
    body,
    head: empty,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hitMeshes,
    emissiveColor,
    baseScale: 1,
    floating,
  };
}

export function buildBossModel(spec: BossSpec): CharacterRig {
  const root = new THREE.Group();
  const s = spec.scale;
  addContactShadow(root, 1.35 * (s / 1.5));

  const body = new THREE.Group();
  body.position.y = 1.0 * s;
  root.add(body);

  const hitMeshes: THREE.Mesh[] = [];
  const reg = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    hitMeshes.push(m);
    return m;
  };

  const pMat = makeMat(spec.primary, 0.42, 0.55);
  const sMat = makeMat(spec.secondary, 0.35, 0.65);
  const aMat = makeMat(spec.accent, 0.28, 0.45, spec.emissive, 0.55);
  const eMat = makeMat(spec.emissive, 0.18, 0.1, spec.emissive, 1.6);

  // Towering broad torso
  const torso = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.62 * s, 0.42 * s, 0.92 * s, 10), pMat));
  torso.position.y = 0.48 * s;
  body.add(torso);

  const armorPlate = reg(new THREE.Mesh(new THREE.BoxGeometry(0.95 * s, 0.42 * s, 0.56 * s), sMat));
  armorPlate.position.y = 0.66 * s;
  body.add(armorPlate);

  // Core reactor / emblem
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.2 * s, 0), eMat);
  core.position.set(0, 0.62 * s, 0.32 * s);
  body.add(core);

  // Shoulder spikes / pauldrons
  [-1, 1].forEach((side) => {
    const sh = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 * s, 0), sMat));
    sh.position.set(side * 0.64 * s, 0.86 * s, 0);
    body.add(sh);
    const spike = reg(new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.48 * s, 6), aMat));
    spike.position.set(side * 0.68 * s, 1.15 * s, 0);
    spike.rotation.z = -side * 0.4;
    body.add(spike);
  });

  // Head
  const head = new THREE.Group();
  head.position.y = 1.14 * s;
  body.add(head);
  const skull = reg(new THREE.Mesh(new THREE.SphereGeometry(0.26 * s, 14, 12), pMat));
  head.add(skull);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36 * s, 0.1 * s, 0.16 * s), eMat);
  visor.position.set(0, 0.04 * s, 0.22 * s);
  head.add(visor);

  if (spec.archetype === 'warlord') {
    // Tentacle chin crown like Vilgax
    for (let i = -2; i <= 2; i++) {
      const t = reg(new THREE.Mesh(new THREE.ConeGeometry(0.065 * s, 0.34 * s, 6), pMat));
      t.position.set(i * 0.08 * s, -0.18 * s, 0.16 * s);
      t.rotation.x = 0.5;
      head.add(t);
    }
  } else if (spec.archetype === 'chrono') {
    // Clockwork crown halo
    const clockRing = new THREE.Mesh(new THREE.TorusGeometry(0.55 * s, 0.055 * s, 8, 24), eMat);
    clockRing.position.set(0, 0.6 * s, -0.35 * s);
    body.add(clockRing);
  }

  // Arms
  const makeBossArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.68 * s, 0.78 * s, 0);
    const arm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.19 * s, 0.85 * s, 9), sMat));
    arm.position.y = -0.4 * s;
    const fist = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 * s, 0), aMat));
    fist.position.y = -0.84 * s;
    g.add(arm, fist);
    body.add(g);
    return g;
  };
  const leftArm = makeBossArm(-1);
  const rightArm = makeBossArm(1);

  // Legs
  const makeBossLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.28 * s, 0.02 * s, 0);
    const leg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.15 * s, 0.9 * s, 9), pMat));
    leg.position.y = -0.45 * s;
    const boot = reg(new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.18 * s, 0.45 * s), sMat));
    boot.position.set(0, -0.92 * s, 0.08 * s);
    g.add(leg, boot);
    body.add(g);
    return g;
  };
  const leftLeg = makeBossLeg(-1);
  const rightLeg = makeBossLeg(1);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hitMeshes,
    emissiveColor: new THREE.Color(spec.emissive).getHex(),
    baseScale: 1,
    floating: false,
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  t: number,
  speedRatio: number,
  attackAnim: number,
  pose: 'idle' | 'attack' | 'special' | 'transform' = 'idle'
) {
  const move = Math.min(1, speedRatio);
  const bob = rig.floating
    ? Math.sin(t * 2.8) * 0.14
    : Math.abs(Math.sin(t * (2.6 + move * 7.8))) * (0.04 + move * 0.1);

  rig.body.position.y = (rig.floating ? 1.2 : 0.94) + bob;

  if (pose === 'transform') {
    rig.leftArm.rotation.x = -1.9;
    rig.leftArm.rotation.z = -0.4;
    rig.rightArm.rotation.x = -1.9;
    rig.rightArm.rotation.z = 0.4;
    rig.body.rotation.x = -0.16;
  } else if (pose === 'special') {
    rig.leftArm.rotation.x = -1.55;
    rig.rightArm.rotation.x = -1.55;
    rig.leftArm.rotation.z = 0.3;
    rig.rightArm.rotation.z = -0.3;
    rig.body.rotation.x = 0.12;
  } else if (pose === 'attack' || attackAnim > 0.01) {
    const swing = pose === 'attack' ? Math.sin(t * 4) * 0.4 - 1.1 : -Math.sin(attackAnim * Math.PI) * 1.9;
    rig.rightArm.rotation.x = swing;
    rig.leftArm.rotation.x = pose === 'attack' ? -0.7 : 0.45 * Math.sin(attackAnim * Math.PI);
    rig.body.rotation.y = pose === 'attack' ? 0.25 : Math.sin(attackAnim * Math.PI) * 0.35;
    rig.body.rotation.x = 0.14;
  } else {
    rig.leftArm.rotation.x = Math.sin(t * 9.5) * 0.65 * move + Math.sin(t * 2.1) * 0.05;
    rig.rightArm.rotation.x = -Math.sin(t * 9.5) * 0.65 * move - Math.sin(t * 2.1) * 0.05;
    rig.leftArm.rotation.z = -0.12;
    rig.rightArm.rotation.z = 0.12;
    rig.body.rotation.x = move * 0.14;
    rig.body.rotation.y = 0;
  }

  rig.leftLeg.rotation.x = -Math.sin(t * 9.5) * 0.72 * move;
  rig.rightLeg.rotation.x = Math.sin(t * 9.5) * 0.72 * move;

  if (rig.extraArms) {
    rig.extraArms.forEach((a, idx) => {
      a.rotation.x = (idx % 2 === 0 ? -1 : 1) * Math.sin(t * 9.5) * 0.5 * move + (pose === 'special' ? -1.4 : 0);
      a.rotation.z = idx % 2 === 0 ? -0.35 : 0.35;
    });
  }
  if (rig.wings) {
    rig.wings.forEach((w, idx) => {
      const s = idx === 0 ? -1 : 1;
      w.rotation.y = s * (0.28 + Math.sin(t * 11) * 0.25);
    });
  }
  if (rig.tail) {
    rig.tail.rotation.y = Math.sin(t * 6) * 0.3;
  }
  if (rig.halo) {
    rig.halo.rotation.z = t * 1.4;
  }
  if (rig.flame) {
    rig.flame.scale.y = 0.9 + Math.sin(t * 14) * 0.18;
    rig.flame.rotation.y = t * 2.5;
  }
}
