import { getAllVillainSeeds } from './villains';
import type { ArenaTheme, EnemyWave, EraId, StoryLevel } from './types';

const THEMES: ArenaTheme[] = [
  'canyon_desert',
  'rushmore_base',
  'null_void',
  'space_cruiser',
  'bellwood_quarry',
  'weather_tower',
  'soledad_portal',
  'orbital_dock',
  'forge_creation',
  'undertown',
  'galvan_core',
  'time_citadel',
];

const THEME_PALETTES: Record<
  ArenaTheme,
  {
    fog: string;
    skyTop: string;
    skyBottom: string;
    ground: string;
    accent: string;
    sun: string;
    sunInt: number;
    hemiSky: string;
    hemiGround: string;
    location: string;
  }
> = {
  canyon_desert: { fog: '#2a1c14', skyTop: '#16131f', skyBottom: '#7c4529', ground: '#63412b', accent: '#7cdb2e', sun: '#ffd49e', sunInt: 2.3, hemiSky: '#88a8cc', hemiGround: '#4a3120', location: 'Yosemite Red Mesa' },
  rushmore_base: { fog: '#1e252a', skyTop: '#101d2c', skyBottom: '#4b5563', ground: '#4a4f54', accent: '#f59e0b', sun: '#ffe6bd', sunInt: 2.1, hemiSky: '#90b4d8', hemiGround: '#323638', location: 'Mt. Rushmore Bunker' },
  null_void: { fog: '#1f1229', skyTop: '#0d0714', skyBottom: '#4f2144', ground: '#3e293b', accent: '#e879f9', sun: '#f6a8d0', sunInt: 2.0, hemiSky: '#b574a8', hemiGround: '#241822', location: 'Null Void Sector' },
  space_cruiser: { fog: '#0d151a', skyTop: '#04070d', skyBottom: '#1c2f2d', ground: '#242d33', accent: '#7cdb2e', sun: '#e2f1ff', sunInt: 2.2, hemiSky: '#5d8bb0', hemiGround: '#1a2024', location: 'Chimean Cruiser Deck' },
  bellwood_quarry: { fog: '#182422', skyTop: '#0c1a26', skyBottom: '#2d4742', ground: '#4e483c', accent: '#22c55e', sun: '#c4e0ff', sunInt: 2.0, hemiSky: '#69a297', hemiGround: '#332f28', location: 'Bellwood Quarry' },
  weather_tower: { fog: '#192638', skyTop: '#0c1426', skyBottom: '#355375', ground: '#36414f', accent: '#38bdf8', sun: '#e0f2fe', sunInt: 2.1, hemiSky: '#80bfff', hemiGround: '#1e293b', location: 'Highbreed Weather Spire' },
  soledad_portal: { fog: '#241a18', skyTop: '#160d14', skyBottom: '#6d3528', ground: '#523c31', accent: '#10b981', sun: '#ffc694', sunInt: 2.3, hemiSky: '#a87d68', hemiGround: '#36241d', location: 'Los Soledad Ruins' },
  orbital_dock: { fog: '#101a26', skyTop: '#050912', skyBottom: '#1c3148', ground: '#273545', accent: '#10b981', sun: '#e0f2fe', sunInt: 2.2, hemiSky: '#6096ba', hemiGround: '#1a232e', location: 'Plumber Orbital Dock' },
  forge_creation: { fog: '#120f26', skyTop: '#03020a', skyBottom: '#321c52', ground: '#1f1b38', accent: '#a855f7', sun: '#e9d5ff', sunInt: 2.4, hemiSky: '#818cf8', hemiGround: '#19142b', location: 'Forge of Creation' },
  undertown: { fog: '#192115', skyTop: '#0b1209', skyBottom: '#2f4022', ground: '#3a3d30', accent: '#a3e635', sun: '#d9f99d', sunInt: 2.1, hemiSky: '#789e52', hemiGround: '#24261f', location: 'Undertown Crossroads' },
  galvan_core: { fog: '#210e11', skyTop: '#0b0405', skyBottom: '#4c161b', ground: '#271c1d', accent: '#ef4444', sun: '#ffb3b3', sunInt: 2.2, hemiSky: '#a84f56', hemiGround: '#1a1213', location: 'Galvan Helix Core' },
  time_citadel: { fog: '#211c0c', skyTop: '#0b0803', skyBottom: '#524214', ground: '#332a15', accent: '#facc15', sun: '#fef08a', sunInt: 2.4, hemiSky: '#d4af37', hemiGround: '#1f1a0d', location: 'Chronosapien Citadel' },
};

const MISSION_TITLES = [
  'Ambush', 'Siege', 'Showdown', 'Incursion', 'Breakout', 'Rift',
  'Assassination Attempt', 'Protocol Breach', 'Confrontation', 'Reckoning',
  'Pursuit', 'Overdrive', 'Crisis', 'Skirmish', 'Gauntlet',
];

const ALL_BOSSES = getAllVillainSeeds(120);

function generateStoryLevels(): StoryLevel[] {
  const levels: StoryLevel[] = [];
  const eras: EraId[] = ['classic', 'alien_force', 'ultimate_alien', 'omniverse'];

  for (let i = 0; i < 120; i++) {
    const number = i + 1;
    const era = eras[Math.floor(i / 30)];
    const boss = ALL_BOSSES[i];
    const theme = THEMES[(Math.floor(i / 30) * 3 + (i % 3) + Math.floor(i / 10)) % THEMES.length];
    const pal = THEME_PALETTES[theme];
    const id = `lvl_${String(number).padStart(3, '0')}`;

    const enemyType1: EnemyWave['enemyType'] =
      era === 'classic' ? (i % 2 === 0 ? 'drone' : 'mech')
      : era === 'alien_force' ? (i % 2 === 0 ? 'dn_alien' : 'drone')
      : era === 'ultimate_alien' ? (i % 2 === 0 ? 'mech' : 'dn_alien')
      : i % 2 === 0 ? 'chrono_bot' : 'mutant_hound';

    const waveCount = number % 10 === 0 ? 2 : 1;
    const baseEnemyHp = Math.round(48 + number * 4.2);
    const baseEnemyDmg = Math.round(6 + number * 0.24);
    const waves: EnemyWave[] = Array.from({ length: waveCount }, (_, wIdx) => ({
      count: Math.min(8, 3 + Math.floor(number / 28) + wIdx),
      enemyType: wIdx === 0 ? enemyType1 : 'mech',
      hp: baseEnemyHp + wIdx * 24,
      damage: baseEnemyDmg + wIdx * 2,
      speed: Math.min(7.2, 4.6 + number * 0.02),
    }));

    const introSpeaker =
      era === 'classic'
        ? number % 3 === 0 ? 'Grandpa Max' : 'Ben Tennyson (Classic)'
        : era === 'alien_force'
        ? number % 3 === 0 ? 'Kevin Levin' : 'Ben Tennyson (Alien Force)'
        : era === 'ultimate_alien'
        ? number % 3 === 0 ? 'Gwen Tennyson' : 'Ben Tennyson (Ultimate)'
        : number % 3 === 0 ? 'Rook Blonko' : 'Ben Tennyson (Omniverse)';

    levels.push({
      id,
      number,
      era,
      title: `${boss.name}: ${MISSION_TITLES[i % MISSION_TITLES.length]}`,
      location: `${pal.location} · Sector ${(i % 10) + 1}`,
      description: `Clear hostile forces in ${pal.location} and defeat ${boss.name} (${boss.title}) at the end of the stage.`,
      theme,
      fogColor: pal.fog,
      skyTop: pal.skyTop,
      skyBottom: pal.skyBottom,
      groundColor: pal.ground,
      accentColor: pal.accent,
      sunColor: pal.sun,
      sunIntensity: pal.sunInt,
      hemiSky: pal.hemiSky,
      hemiGround: pal.hemiGround,
      rewardCores: 75 + Math.round(number * 4.5),
      unlockPlaylistId:
        number === 10 ? 'pl_af' : number === 31 ? 'pl_ua' : number === 61 ? 'pl_ov' : undefined,
      unlockAlienIds:
        number === 2 ? ['cannonbolt'] :
        number === 5 ? ['wildvine'] :
        number === 15 ? ['waybig'] :
        number === 30 ? ['swampfire', 'echoecho'] :
        number === 45 ? ['humungousaur', 'jetray'] :
        number === 60 ? ['alienx'] :
        number === 90 ? ['feedback', 'atomix'] :
        undefined,
      waves,
      boss,
      introSpeaker,
      introLine: `Watch out—${boss.name} is leading the assault! It’s hero time!`,
      victoryLine: `${boss.name} is down! Sector secured and DNA Cores collected.`,
    });
  }

  return levels;
}

export const STORY_LEVELS: StoryLevel[] = generateStoryLevels();
export const LEVEL_MAP: Record<string, StoryLevel> = Object.fromEntries(
  STORY_LEVELS.map((l) => [l.id, l])
);
