import {
  DEFAULT_CUSTOM_PLAYLIST,
  DEFAULT_UNLOCKED_ALIENS,
  OFFICIAL_PLAYLISTS,
} from '../data/aliens';
import type { GameSaveData, PlaylistDef } from '../data/types';

const SAVE_KEY = 'ben10_omniverse_chronology_v1';

export function createDefaultSave(): GameSaveData {
  return {
    dnaCores: 150,
    unlockedAlienIds: [...DEFAULT_UNLOCKED_ALIENS],
    unlockedPlaylistIds: [OFFICIAL_PLAYLISTS[0].id],
    unlockedCustomSlots: 1,
    unlockedEvolvedIds: [],
    activePlaylistId: OFFICIAL_PLAYLISTS[0].id,
    customPlaylists: [
      {
        ...DEFAULT_CUSTOM_PLAYLIST,
        alienIds: [...DEFAULT_CUSTOM_PLAYLIST.alienIds],
      },
    ],
    unlockedAchievementIds: [],
    completedLevelIds: [],
    upgrades: {
      maxHpLevel: 0,
      damageLevel: 0,
      energyLevel: 0,
      masterControl: false,
    },
    stats: {
      totalKills: 0,
      totalTransforms: 0,
      totalAbilities: 0,
      totalUltimates: 0,
      totalEvolvedUsed: 0,
      totalDashes: 0,
      totalJumps: 0,
      totalDamageDealt: 0,
      highestCombo: 0,
      bossesDefeated: 0,
      levelsCompleted: 0,
      sRanksEarned: 0,
      museumInspections: 0,
      voiceLinesPlayed: 0,
      alienTransforms: {},
      alienKills: {},
      alienAbilities: {},
      museumViewedAliens: [],
      eraVisitedMuseum: [],
      bossKillsById: {},
      bossFastKills: {},
      bossClassicKills: {},
      levelRanks: {},
      levelFastClears: [],
      levelNoHitClears: [],
      turntableToggled: 0,
      poseChanges: 0,
      customPlaylistsCreated: 1,
      customPlaylistsFilled: 0,
    },
    muted: false,
    voiceEnabled: true,
  };
}

export function loadSaveData(): GameSaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<GameSaveData>;
    const base = createDefaultSave();
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      stats: {
        ...base.stats,
        ...(parsed.stats ?? {}),
        alienTransforms: { ...(parsed.stats?.alienTransforms ?? {}) },
        alienKills: { ...(parsed.stats?.alienKills ?? {}) },
        alienAbilities: { ...(parsed.stats?.alienAbilities ?? {}) },
        bossKillsById: { ...(parsed.stats?.bossKillsById ?? {}) },
        bossFastKills: { ...(parsed.stats?.bossFastKills ?? {}) },
        bossClassicKills: { ...(parsed.stats?.bossClassicKills ?? {}) },
        levelRanks: { ...(parsed.stats?.levelRanks ?? {}) },
        museumViewedAliens: [...(parsed.stats?.museumViewedAliens ?? [])],
        eraVisitedMuseum: [...(parsed.stats?.eraVisitedMuseum ?? [])],
        levelFastClears: [...(parsed.stats?.levelFastClears ?? [])],
        levelNoHitClears: [...(parsed.stats?.levelNoHitClears ?? [])],
      },
      customPlaylists:
        Array.isArray(parsed.customPlaylists) && parsed.customPlaylists.length > 0
          ? parsed.customPlaylists
          : base.customPlaylists,
      unlockedAlienIds: Array.isArray(parsed.unlockedAlienIds)
        ? parsed.unlockedAlienIds
        : base.unlockedAlienIds,
      unlockedPlaylistIds: Array.isArray(parsed.unlockedPlaylistIds)
        ? parsed.unlockedPlaylistIds
        : base.unlockedPlaylistIds,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(save: GameSaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAllAvailablePlaylists(save: GameSaveData): PlaylistDef[] {
  return [...OFFICIAL_PLAYLISTS, ...save.customPlaylists];
}

export function getActivePlaylist(save: GameSaveData): PlaylistDef {
  const all = getAllAvailablePlaylists(save);
  return all.find((p) => p.id === save.activePlaylistId) ?? OFFICIAL_PLAYLISTS[0];
}
