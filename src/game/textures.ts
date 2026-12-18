import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ArenaTheme } from '../data/types';

export function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): () => void {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRt = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRt.texture;
  pmrem.dispose();
  return () => {
    envRt.dispose();
  };
}

let cachedContactShadow: THREE.CanvasTexture | null = null;
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadow) return cachedContactShadow;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.24)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedContactShadow = tex;
  return tex;
}

let cachedOmnitrixDial: THREE.CanvasTexture | null = null;
export function getOmnitrixDialTexture(
  renderer?: THREE.WebGLRenderer,
  color = '#7cdb2e'
): THREE.CanvasTexture {
  if (cachedOmnitrixDial && color === '#7cdb2e') return cachedOmnitrixDial;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0e1410';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#d4dde0';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#090d0b';
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(46, 56);
  ctx.lineTo(210, 56);
  ctx.lineTo(138, 128);
  ctx.lineTo(210, 200);
  ctx.lineTo(46, 200);
  ctx.lineTo(118, 128);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0a0f0c';
  ctx.beginPath();
  ctx.moveTo(30, 74);
  ctx.lineTo(100, 128);
  ctx.lineTo(30, 182);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(226, 74);
  ctx.lineTo(156, 128);
  ctx.lineTo(226, 182);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) {
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }
  if (color === '#7cdb2e') cachedOmnitrixDial = tex;
  return tex;
}

export interface GroundPbrMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

/**
 * Generates a full modern PBR texture triplet (Albedo sRGB + Sobel Normal Map + Roughness Map)
 * so ground arenas, sci-fi plating, canyons, and ruins show crisp 3D depth under lighting.
 */
export function createGroundPbrMaps(
  theme: ArenaTheme,
  baseColor: string,
  accentColor: string,
  renderer: THREE.WebGLRenderer
): GroundPbrMaps {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  const rough = new Uint8Array(size * size * 4);

  const isTech =
    theme === 'space_cruiser' ||
    theme === 'orbital_dock' ||
    theme === 'galvan_core' ||
    theme === 'time_citadel' ||
    theme === 'weather_tower' ||
    theme === 'rushmore_base';

  let seed = theme.length * 4999 + 17;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (isTech) {
    // Sci-fi beveled alloy plating with recessed seams and glowing micro-trims
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        const gx = x % 64;
        const gy = y % 64;
        const isSeam = gx < 3 || gy < 3 || gx > 61 || gy > 61;
        const isBevel = !isSeam && (gx < 6 || gy < 6 || gx > 58 || gy > 58);
        const micro = (Math.sin(x * 0.6) * Math.cos(y * 0.6)) * 0.05;
        height[idx] = isSeam ? 0.05 : isBevel ? 0.55 : 0.85 + micro;

        const rv = isSeam ? 215 : isBevel ? 92 : 122 + Math.round((rand() - 0.5) * 18);
        rough[idx * 4] = rv;
        rough[idx * 4 + 1] = rv;
        rough[idx * 4 + 2] = rv;
        rough[idx * 4 + 3] = 255;
      }
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.52)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.5;
    for (let i = 32; i < size; i += 64) {
      ctx.strokeRect(i - 22, i - 22, 44, 44);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let x = 8; x < size; x += 64) {
      for (let y = 8; y < size; y += 64) {
        ctx.fillRect(x, y, 2.5, 2.5);
        ctx.fillRect(x + 48, y, 2.5, 2.5);
        ctx.fillRect(x, y + 48, 2.5, 2.5);
        ctx.fillRect(x + 48, y + 48, 2.5, 2.5);
      }
    }
  } else {
    // Organic layered terrain strata + mineral pebbles + cracks
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        const n1 = Math.sin(x * 0.08 + Math.cos(y * 0.06) * 2.1);
        const n2 = Math.cos(y * 0.14 - x * 0.07);
        const n3 = (Math.sin(x * 0.45) * Math.sin(y * 0.45)) * 0.35;
        const h = 0.5 + 0.22 * n1 + 0.18 * n2 + 0.12 * n3;
        height[idx] = Math.max(0, Math.min(1, h));
        const rv = Math.round(165 + (1 - h) * 75);
        rough[idx * 4] = rv;
        rough[idx * 4 + 1] = rv;
        rough[idx * 4 + 2] = rv;
        rough[idx * 4 + 3] = 255;
      }
    }
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 2 + rand() * 10;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      const x = rand() * size;
      const y = rand() * size;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 60, y + (rand() - 0.5) * 60);
      ctx.stroke();
    }
    if (theme === 'forge_creation' || theme === 'null_void') {
      ctx.fillStyle = accentColor;
      ctx.globalAlpha = 0.42;
      for (let i = 0; i < 36; i++) {
        ctx.fillRect(rand() * size, rand() * size, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Build Sobel tangent-space Normal Map from heightfield (linear space!)
  const normalData = new Uint8Array(size * size * 4);
  const strength = isTech ? 2.8 : 2.1;
  const sampleH = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1);
      const tc = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const ml = sampleH(x - 1, y);
      const mr = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const bc = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const o = (y * size + x) * 4;
      normalData[o] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normalData[o + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normalData[o + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      normalData[o + 3] = 255;
    }
  }

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(14, 14);
  map.anisotropy = maxAniso;

  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(14, 14);
  normalMap.anisotropy = maxAniso;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(rough, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(14, 14);
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

export function createSurfaceNormalMap(pattern: 'scales' | 'rock' | 'panel' = 'panel'): THREE.DataTexture {
  const size = 128;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (pattern === 'scales') {
        h[i] = 0.5 + 0.45 * Math.sin(x * 0.4) * Math.sin(y * 0.4);
      } else if (pattern === 'rock') {
        h[i] = 0.5 + 0.3 * Math.sin(x * 0.25 + y * 0.1) + 0.2 * Math.cos(y * 0.32);
      } else {
        const gx = x % 32;
        const gy = y % 32;
        h[i] = gx < 2 || gy < 2 ? 0.1 : 0.9;
      }
    }
  }
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = h[y * size + ((x + size - 1) % size)];
      const r = h[y * size + ((x + 1) % size)];
      const u = h[((y + size - 1) % size) * size + x];
      const d = h[((y + 1) % size) * size + x];
      const dx = (r - l) * 2.5;
      const dy = (d - u) * 2.5;
      const len = 1 / Math.hypot(dx, dy, 1);
      const o = (y * size + x) * 4;
      data[o] = Math.round((-dx * len * 0.5 + 0.5) * 255);
      data[o + 1] = Math.round((-dy * len * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round((len * 0.5 + 0.5) * 255);
      data[o + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyDome(topHex: string, bottomHex: string, accentHex = '#7cdb2e'): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.5, bottomHex);
  grad.addColorStop(0.75, bottomHex);
  grad.addColorStop(1, topHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 48; i++) {
    ctx.fillRect((i * 19) % 64, (i * 11) % 120, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(150, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  g.add(dome);

  // Distant sci-fi planet / moon orb for cinematic horizon scale
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(16, 20, 16),
    new THREE.MeshStandardMaterial({
      color: bottomHex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.25,
      roughness: 0.8,
      metalness: 0.1,
      fog: false,
    })
  );
  moon.position.set(48, 38, -96);
  g.add(moon);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(21, 26, 40),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  ring.position.copy(moon.position);
  ring.rotation.set(1.2, 0.3, 0.2);
  g.add(ring);

  return g;
}
