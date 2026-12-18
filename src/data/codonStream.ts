import { ALIENS, ALIEN_MAP } from './aliens';
import type { AlienSpec, ArchetypeId, EraId } from './types';

export const TOTAL_CODON_ALIENS = 10000;

const PREFIXES = [
  'Astro', 'Aero', 'Pyro', 'Cryo', 'Volt', 'Geo', 'Nova', 'Omni', 'Xen', 'Hyper',
  'Chrono', 'Shadow', 'Pulse', 'Magna', 'Hydro', 'Terra', 'Sonic', 'Apex', 'Nebula', 'Solar',
  'Lunar', 'Quark', 'Prism', 'Iron', 'Gale', 'Thorn', 'Blaze', 'Vortex', 'Phantom', 'Plasma',
  'Obsidian', 'Titan', 'Aero', 'Flux', 'Bio', 'Echo', 'Cobalt', 'Star', 'Abyss', 'Cyber',
];

const ROOTS = [
  'fang', 'strike', 'jaw', 'claw', 'shell', 'wing', 'core', 'surge', 'fist', 'blade',
  'horn', 'coil', 'blast', 'shift', 'drift', 'crush', 'spark', 'thorn', 'shard', 'wave',
  'flare', 'scale', 'pulse', 'spike', 'wing', 'maw', 'titan', 'glide', 'morph', 'bolt',
  'hound', 'brute', 'stalker', 'viper', 'drone', 'knight', 'wraith', 'drake', 'golem', 'rex',
];

const HOMEWORLD_PARTS = [
  'Zylos', 'Vexar', 'Khoros', 'Pyros', 'Galvan', 'Petropia', 'Kinet', 'Vulpin', 'Anur', 'Tesslos',
  'Aldabra', 'Keplorr', 'Polyom', 'Kiusana', 'Arburia', 'Methanos', 'Sonorosia', 'Terradino', 'Prypiatos', 'Lepidop',
];

const PALETTES: Array<[string, string, string, string]> = [
  ['#1e293b', '#38bdf8', '#e0f2fe', '#0ea5e9'],
  ['#2e1065', '#a855f7', '#f5d0fe', '#c084fc'],
  ['#14532d', '#7cdb2e', '#ecfccb', '#84cc16'],
  ['#7f1d1d', '#f97316', '#fed7aa', '#ef4444'],
  ['#172554', '#3b82f6', '#dbeafe', '#60a5fa'],
  ['#422006', '#eab308', '#fef9c3', '#facc15'],
  ['#083344', '#14b8a6', '#ccfbf1', '#2dd4bf'],
  ['#3f1d38', '#ec4899', '#fce7f3', '#f472b6'],
  ['#27272a', '#22c55e', '#bbf7d0', '#4ade80'],
  ['#312e81', '#818cf8', '#e0e7ff', '#6366f1'],
];

const ARCHETYPES: ArchetypeId[] = [
  'fire', 'brute', 'crystal', 'speedster', 'beast', 'tiny', 'insect', 'aquatic',
  'liquid', 'ghost', 'roller', 'plant', 'colossus', 'sonic', 'flyer', 'armored',
  'cosmic', 'drill', 'turtle', 'electric',
];

const ERAS: EraId[] = ['classic', 'alien_force', 'ultimate_alien', 'omniverse'];

const ROLES = [
  'Striker', 'Vanguard', 'Speedster', 'Artillery', 'Controller', 'Brawler', 'Titan', 'Phantom',
];

const cachedGenerated = new Map<string, AlienSpec>();

function hashInt(n: number): number {
  let x = (n + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

export function getCodonAlienIdByIndex(index: number): string {
  if (index >= 0 && index < ALIENS.length) return ALIENS[index].id;
  return `codon_${index + 1}`;
}

export function getCodonAlienIndexFromId(id: string): number {
  const coreIdx = ALIENS.findIndex((a) => a.id === id);
  if (coreIdx >= 0) return coreIdx;
  if (id.startsWith('codon_')) {
    const n = parseInt(id.slice(6), 10);
    if (!Number.isNaN(n) && n >= 1 && n <= TOTAL_CODON_ALIENS) return n - 1;
  }
  return -1;
}

export function getAlienById(id: string): AlienSpec | undefined {
  if (ALIEN_MAP[id]) return ALIEN_MAP[id];
  if (cachedGenerated.has(id)) return cachedGenerated.get(id);
  const idx = getCodonAlienIndexFromId(id);
  if (idx < 0 || idx >= TOTAL_CODON_ALIENS) return undefined;
  const spec = buildCodonAlien(idx);
  cachedGenerated.set(id, spec);
  return spec;
}

export function buildCodonAlien(index: number): AlienSpec {
  if (index < ALIENS.length) return ALIENS[index];

  const h1 = hashInt(index * 17 + 3);
  const h2 = hashInt(index * 31 + 11);
  const h3 = hashInt(index * 53 + 29);

  const pref = PREFIXES[h1 % PREFIXES.length];
  const root = ROOTS[(h1 >>> 6) % ROOTS.length];
  const numTag = index + 1;
  const series = Math.floor(index / 100);
  const name = `${pref}${root} ${series > 0 ? `#${numTag}` : ''}`.trim();
  const species = `${HOMEWORLD_PARTS[h2 % HOMEWORLD_PARTS.length]}-${((h2 >>> 5) % 90) + 10}`;
  const homeworld = `${HOMEWORLD_PARTS[(h2 >>> 9) % HOMEWORLD_PARTS.length]} ${['I', 'II', 'IV', 'V', 'Prime', 'B', 'X'][h3 % 7]}`;
  const era = ERAS[Math.floor((index / TOTAL_CODON_ALIENS) * 4) % 4];
  const archetype = ARCHETYPES[(h1 >>> 12) % ARCHETYPES.length];
  const pal = PALETTES[(h2 >>> 14) % PALETTES.length];
  const role = ROLES[h3 % ROLES.length];

  const power = 55 + ((h1 >>> 2) % 44);
  const speed = 50 + ((h2 >>> 3) % 49);
  const defense = 48 + ((h3 >>> 4) % 49);
  const energy = 60 + ((h1 >>> 8) % 39);
  const range = 45 + ((h2 >>> 10) % 54);
  const baseDmg = 20 + Math.round(power * 0.16);
  const unlockCost = Math.min(250, 25 + Math.floor(index / 250) * 5);

  const id = `codon_${numTag}`;
  return {
    id,
    name,
    species,
    homeworld,
    era,
    playlistIndex: Math.floor(index / 10),
    playlistSlot: index % 10,
    unlockCost,
    unlockHint: `Decode DNA #${numTag} (${unlockCost} Cores)`,
    role: `Codon ${role}`,
    stats: { power, speed, defense, energy, range },
    visual: {
      archetype,
      primary: pal[0],
      secondary: pal[1],
      accent: pal[2],
      emissive: pal[3],
      skinMetalness: 0.15 + ((h3 >>> 2) % 60) / 100,
      skinRoughness: 0.2 + ((h1 >>> 4) % 65) / 100,
      heightScale: 0.72 + ((h2 % 68) / 100),
      widthScale: 0.82 + ((h3 % 48) / 100),
      omnitrixPlacement: (['chest', 'shoulder', 'forehead'] as const)[h1 % 3],
      extraArms: (h1 & 15) === 0,
      hasWings: (h2 & 7) === 1,
      hasTail: (h3 & 3) === 1,
      hasHorns: (h1 & 7) === 2,
      hasSpikes: (h2 & 7) === 3,
      hasCrystals: archetype === 'crystal' || (h3 & 15) === 4,
      hasShell: archetype === 'roller' || archetype === 'turtle',
      hasHalo: archetype === 'cosmic' || (h1 & 15) === 5,
      hasFlameHead: archetype === 'fire' || (h2 & 15) === 6,
      hasVisor: archetype === 'speedster' || (h3 & 7) === 5,
      floating: archetype === 'ghost' || archetype === 'flyer' || archetype === 'cosmic',
    },
    abilities: {
      primary: {
        id: `${id}_p`,
        name: `${pref} Strike`,
        keyLabel: 'J',
        kind: range > 70 ? 'projectile' : 'melee',
        damage: baseDmg,
        cooldown: 0.32,
        energyCost: 0,
        range: range > 70 ? 18 : 5.2,
        radius: 3.0,
        color: pal[3],
        description: `Primary ${archetype} offensive strike from the Codon Stream.`,
      },
      special: {
        id: `${id}_s`,
        name: `${root[0].toUpperCase() + root.slice(1)} Burst`,
        keyLabel: 'K',
        kind: (h2 % 2 === 0 ? 'aoe_burst' : 'dash_strike'),
        damage: Math.round(baseDmg * 1.75),
        cooldown: 3.5,
        energyCost: 8,
        range: 10,
        radius: 5.8,
        color: pal[1],
        description: `Special maneuver channeling ${species} bio-energy.`,
      },
      ultimate: {
        id: `${id}_u`,
        name: `Codon ${role} Nova`,
        keyLabel: 'E',
        kind: (h3 % 2 === 0 ? 'beam' : 'slam'),
        damage: Math.round(baseDmg * 3.1),
        cooldown: 8.8,
        energyCost: 22,
        range: 18,
        radius: 7.5,
        color: pal[2],
        description: `High-output Omnitrix surge releasing peak ${species} power.`,
      },
      evolved: {
        id: `${id}_ev`,
        name: `Apex ${pref} Overdrive`,
        keyLabel: 'R',
        kind: 'aoe_burst',
        damage: Math.round(baseDmg * 4.5),
        cooldown: 11.5,
        energyCost: 28,
        range: 14,
        radius: 9.5,
        color: pal[3],
        description: `Evolved DNA synthesis shattering nearby shields.`,
        unlockCost: 80,
      },
    },
    voice: {
      pitch: 0.52 + ((h1 % 90) / 100),
      rate: 0.88 + ((h2 % 38) / 100),
      preferredGender: h3 % 2 === 0 ? 'male' : 'neutral',
      toneTag: `${species} harmonic profile`,
      transformLine: `${name}! Codon sample locked!`,
      attackLine: 'Strike!',
      ultimateLine: `${pref} overdrive!`,
      victoryLine: `Sample ${numTag} victorious.`,
      museumIntro: `Codon Stream entry ${numTag}: ${species} from ${homeworld}. Rare ${archetype} transformation cataloged by Azmuth.`,
    },
    museum: {
      summary: `Recovered from the Primus Codon Stream, ${name} channels ${archetype} biology native to ${homeworld}.`,
      firstAppearance: `Codon Stream Archive #${numTag}`,
      biology: `Cataloged ${species} physiology tuned for ${role.toLowerCase()} encounters across ${era.replace('_', ' ')} arenas.`,
      strengths: [`High ${power >= speed ? 'attack power' : 'mobility'}`, `Balanced ${archetype} kit`],
      weaknesses: ['Vulnerable while recharging Omnitrix'],
    },
  };
}

export function getCodonPage(page: number, pageSize = 48, era: 'all' | EraId = 'all', search = ''): { items: AlienSpec[]; total: number } {
  const q = search.trim().toLowerCase();
  // Fast path without search/filter: slice exact 10,000 range instantly!
  if (era === 'all' && !q) {
    const start = Math.max(0, page * pageSize);
    const end = Math.min(TOTAL_CODON_ALIENS, start + pageSize);
    const items: AlienSpec[] = [];
    for (let i = start; i < end; i++) {
      items.push(getAlienById(getCodonAlienIdByIndex(i))!);
    }
    return { items, total: TOTAL_CODON_ALIENS };
  }

  // Filter across core 40 + sampled index windows for instant UI responsiveness
  const matched: AlienSpec[] = [];
  if (q.match(/^\d+$/)) {
    const num = parseInt(q, 10) - 1;
    if (num >= 0 && num < TOTAL_CODON_ALIENS) {
      const sp = getAlienById(getCodonAlienIdByIndex(num));
      if (sp) matched.push(sp);
    }
  } else {
    const startIdx = era === 'classic' ? 0 : era === 'alien_force' ? 2500 : era === 'ultimate_alien' ? 5000 : era === 'omniverse' ? 7500 : 0;
    const endIdx = era === 'all' ? TOTAL_CODON_ALIENS : startIdx + 2500;
    // Always include matching core 40 aliens first
    for (const a of ALIENS) {
      if (era !== 'all' && a.era !== era) continue;
      if (!q || a.name.toLowerCase().includes(q) || a.species.toLowerCase().includes(q)) {
        matched.push(a);
      }
    }
    // Then scan range up to reasonable cap when searching
    const scanCap = q ? Math.min(endIdx, startIdx + 1200) : Math.min(endIdx, startIdx + page * pageSize + pageSize + 120);
    const scanStart = Math.max(ALIENS.length, startIdx);
    for (let i = scanStart; i < scanCap; i++) {
      const sp = buildCodonAlien(i);
      if (era !== 'all' && sp.era !== era) continue;
      if (!q || sp.name.toLowerCase().includes(q) || sp.species.toLowerCase().includes(q) || sp.visual.archetype.includes(q)) {
        matched.push(sp);
      }
      if (matched.length >= page * pageSize + pageSize + 60) break;
    }
  }

  const start = page * pageSize;
  const total = q ? matched.length : era === 'all' ? TOTAL_CODON_ALIENS : 2500;
  return { items: matched.slice(start, start + pageSize), total };
}
