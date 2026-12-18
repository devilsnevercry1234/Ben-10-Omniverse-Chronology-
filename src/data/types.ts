export type EraId = 'classic' | 'alien_force' | 'ultimate_alien' | 'omniverse';

export type ArchetypeId =
  | 'fire'
  | 'brute'
  | 'crystal'
  | 'speedster'
  | 'beast'
  | 'tiny'
  | 'insect'
  | 'aquatic'
  | 'liquid'
  | 'ghost'
  | 'roller'
  | 'plant'
  | 'colossus'
  | 'sonic'
  | 'flyer'
  | 'armored'
  | 'cosmic'
  | 'drill'
  | 'turtle'
  | 'electric';

export type AttackKind =
  | 'melee'
  | 'projectile'
  | 'beam'
  | 'slam'
  | 'dash_strike'
  | 'aoe_burst'
  | 'vortex';

export interface AlienAbility {
  id: string;
  name: string;
  keyLabel: string;
  kind: AttackKind;
  damage: number;
  cooldown: number;
  energyCost: number;
  range: number;
  radius: number;
  color: string;
  description: string;
  unlockCost?: number;
}

export interface AlienVoiceProfile {
  pitch: number;
  rate: number;
  preferredGender: 'male' | 'female' | 'neutral';
  toneTag: string;
  transformLine: string;
  attackLine: string;
  ultimateLine: string;
  victoryLine: string;
  museumIntro: string;
}

export interface AlienVisualSpec {
  archetype: ArchetypeId;
  primary: string;
  secondary: string;
  accent: string;
  emissive: string;
  skinMetalness: number;
  skinRoughness: number;
  heightScale: number;
  widthScale: number;
  omnitrixPlacement: 'chest' | 'belt' | 'shoulder' | 'forehead' | 'wrist';
  extraArms?: boolean;
  hasWings?: boolean;
  hasTail?: boolean;
  hasHorns?: boolean;
  hasSpikes?: boolean;
  hasCrystals?: boolean;
  hasShell?: boolean;
  hasHalo?: boolean;
  hasFlameHead?: boolean;
  hasVisor?: boolean;
  floating?: boolean;
}

export interface AlienSpec {
  id: string;
  name: string;
  species: string;
  homeworld: string;
  era: EraId;
  playlistIndex: number; // 0..3
  playlistSlot: number; // 0..9
  unlockCost: number; // 0 for starter classic 10
  unlockHint: string;
  role: string;
  stats: {
    power: number; // 1..100
    speed: number;
    defense: number;
    energy: number;
    range: number;
  };
  visual: AlienVisualSpec;
  abilities: {
    primary: AlienAbility;
    special: AlienAbility;
    ultimate: AlienAbility;
    evolved: AlienAbility;
  };
  voice: AlienVoiceProfile;
  museum: {
    summary: string;
    firstAppearance: string;
    biology: string;
    strengths: string[];
    weaknesses: string[];
  };
}

export interface PlaylistDef {
  id: string;
  name: string;
  era: EraId | 'custom';
  isCustom: boolean;
  unlockCost: number;
  unlockRequirement?: string;
  alienIds: string[]; // length 10
  description: string;
}

export type ArenaTheme =
  | 'canyon_desert'
  | 'rushmore_base'
  | 'null_void'
  | 'space_cruiser'
  | 'bellwood_quarry'
  | 'weather_tower'
  | 'soledad_portal'
  | 'orbital_dock'
  | 'forge_creation'
  | 'undertown'
  | 'galvan_core'
  | 'time_citadel';

export interface BossSpec {
  id: string;
  name: string;
  title: string;
  era: EraId;
  primary: string;
  secondary: string;
  accent: string;
  emissive: string;
  scale: number;
  maxHp: number;
  damage: number;
  speed: number;
  archetype: 'warlord' | 'mutant' | 'scientist' | 'commander' | 'hunter' | 'corrupted' | 'chrono';
  voicePitch: number;
  voiceRate: number;
  introLine: string;
  phaseLine: string;
  defeatLine: string;
}

export interface EnemyWave {
  count: number;
  enemyType: 'drone' | 'mech' | 'dn_alien' | 'mutant_hound' | 'chrono_bot';
  hp: number;
  damage: number;
  speed: number;
}

export interface StoryLevel {
  id: string;
  number: number; // 1..12
  era: EraId;
  title: string;
  location: string;
  description: string;
  theme: ArenaTheme;
  fogColor: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  rewardCores: number;
  unlockPlaylistId?: string;
  unlockAlienIds?: string[];
  waves: EnemyWave[];
  boss?: BossSpec;
  introSpeaker: string;
  introLine: string;
  victoryLine: string;
}

export type AchievementCategory =
  | 'transformations'
  | 'story'
  | 'bosses'
  | 'combat'
  | 'collector'
  | 'museum';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  target: number;
  rewardCores: number;
  statKey: string;
}

export interface GameStats {
  totalKills: number;
  totalTransforms: number;
  totalAbilities: number;
  totalUltimates: number;
  totalEvolvedUsed: number;
  totalDashes: number;
  totalJumps: number;
  totalDamageDealt: number;
  highestCombo: number;
  bossesDefeated: number;
  levelsCompleted: number;
  sRanksEarned: number;
  museumInspections: number;
  voiceLinesPlayed: number;
  alienTransforms: Record<string, number>;
  alienKills: Record<string, number>;
  alienAbilities: Record<string, number>;
  museumViewedAliens: string[];
  eraVisitedMuseum: string[];
  bossKillsById: Record<string, number>;
  bossFastKills: Record<string, number>;
  bossClassicKills: Record<string, number>;
  levelRanks: Record<string, 'S' | 'A' | 'B' | 'C'>;
  levelFastClears: string[];
  levelNoHitClears: string[];
  turntableToggled: number;
  poseChanges: number;
  customPlaylistsCreated: number;
  customPlaylistsFilled: number;
}

export interface UpgradesState {
  maxHpLevel: number; // 0..10
  damageLevel: number; // 0..10
  energyLevel: number; // 0..10
  masterControl: boolean;
}

export interface GameSaveData {
  dnaCores: number;
  unlockedAlienIds: string[];
  unlockedPlaylistIds: string[];
  unlockedCustomSlots: number; // starts at 1, max 6
  unlockedEvolvedIds: string[];
  activePlaylistId: string;
  customPlaylists: PlaylistDef[];
  unlockedAchievementIds: string[];
  completedLevelIds: string[];
  upgrades: UpgradesState;
  stats: GameStats;
  muted: boolean;
  voiceEnabled: boolean;
}

export type GameMode =
  | 'title'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'gameover'
  | 'museum';

export interface FloatingDamage {
  id: number;
  value: number;
  x: number;
  y: number;
  crit: boolean;
  color: string;
}

export interface HudSnapshot {
  mode: GameMode;
  levelId: string;
  levelTitle: string;
  levelNumber: number;
  era: EraId;
  hp: number;
  maxHp: number;
  omnitrixEnergy: number;
  maxOmnitrixEnergy: number;
  isRecharging: boolean;
  activeAlienId: string | null; // null = Ben Tennyson
  activeAlienName: string;
  activeAlienColor: string;
  activePlaylistName: string;
  activePlaylistIds: string[];
  combo: number;
  score: number;
  waveIndex: number;
  waveTotal: number;
  enemiesRemaining: number;
  elapsedTime: number;
  bossName: string | null;
  bossTitle: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  cooldowns: {
    primary: number;
    special: number;
    ultimate: number;
    evolved: number;
    dash: number;
  };
  maxCooldowns: {
    primary: number;
    special: number;
    ultimate: number;
    evolved: number;
    dash: number;
  };
  evolvedUnlocked: boolean;
  masterControl: boolean;
  damageNumbers: FloatingDamage[];
  lastRank?: 'S' | 'A' | 'B' | 'C';
  lastRewardCores?: number;
}

export interface SubtitleState {
  speaker: string;
  text: string;
  accentColor: string;
  id: number;
}
