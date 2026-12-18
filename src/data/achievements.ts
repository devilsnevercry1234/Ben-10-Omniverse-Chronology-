import { ALIENS } from './aliens';
import { STORY_LEVELS } from './story';
import type { AchievementDef, GameSaveData } from './types';

function buildAchievements(): AchievementDef[] {
  const list: AchievementDef[] = [];

  // 1. TRANSFORMATION MASTERY (40 iconic aliens * 2 = 80 achievements)
  for (const alien of ALIENS) {
    list.push({
      id: `ach_tf_${alien.id}`,
      title: `${alien.name} Activated`,
      description: `Transform into ${alien.name} (${alien.species}) in combat.`,
      category: 'transformations',
      target: 1,
      rewardCores: 15,
      statKey: `alien_tf:${alien.id}`,
    });
    list.push({
      id: `ach_ko_${alien.id}`,
      title: `${alien.name} Champion`,
      description: `Defeat 10 enemies while transformed as ${alien.name}.`,
      category: 'transformations',
      target: 10,
      rewardCores: 30,
      statKey: `alien_ko:${alien.id}`,
    });
  }

  // 2. STORY PROGRESSION MILESTONES (120 levels covered cleanly!)
  const levelMilestones = [1, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
  for (const num of levelMilestones) {
    const id = `lvl_${String(num).padStart(3, '0')}`;
    list.push({
      id: `ach_lvl_cnt_${num}`,
      title: num === 120 ? 'Omniverse Complete (120)' : `Story Milestone: ${num} Levels`,
      description: `Clear ${num} levels across the 120-level Story Mode campaign.`,
      category: 'story',
      target: num,
      rewardCores: 25 + Math.round(num * 1.5),
      statKey: 'levelsCompleted',
    });
    list.push({
      id: `ach_lvl_clear_${id}`,
      title: `Conquered Stage ${num}`,
      description: `Defeat the boss guarding Story Level ${num}.`,
      category: 'story',
      target: 1,
      rewardCores: 30 + Math.round(num * 0.5),
      statKey: `lvl_clear:${id}`,
    });
  }

  const eras: Array<[string, string]> = [
    ['classic', 'Classic Era Champion (1–30)'],
    ['alien_force', 'Alien Force Veteran (31–60)'],
    ['ultimate_alien', 'Ultimate Alien Master (61–90)'],
    ['omniverse', 'Omniverse Sovereign (91–120)'],
  ];
  for (const [eraId, title] of eras) {
    list.push({
      id: `ach_era_${eraId}`,
      title,
      description: `Clear every level in the ${title.split(' (')[0]} saga.`,
      category: 'story',
      target: 1,
      rewardCores: 250,
      statKey: `era_clear:${eraId}`,
    });
  }

  // S-rank milestones
  [1, 5, 10, 25, 50, 100, 120].forEach((n) => {
    list.push({
      id: `ach_srank_${n}`,
      title: `S-Rank Ace ${n}`,
      description: `Earn ${n} S-Rank clears across Story Mode.`,
      category: 'story',
      target: n,
      rewardCores: 30 + n,
      statKey: 'sRanksEarned',
    });
  });

  // 3. BOSS SLAYING (All-Villain Campaign milestones)
  const bossTiers = [1, 3, 5, 10, 15, 20, 30, 45, 60, 75, 90, 105, 120];
  bossTiers.forEach((n) => {
    list.push({
      id: `ach_boss_total_${n}`,
      title: n === 120 ? 'All 120 Villains Defeated' : `Villain Hunter: ${n}`,
      description: `Defeat ${n} stage bosses from across Ben 10 history.`,
      category: 'bosses',
      target: n,
      rewardCores: 20 + n * 2,
      statKey: 'bossesDefeated',
    });
  });

  // Signature villain takedowns
  const signatureBossLevels = [
    [2, 'Dr. Animo'], [11, 'Kevin 11'], [12, 'Hex'], [13, 'Charmcaster'],
    [19, 'Zs’Skayr'], [24, 'Driscoll'], [30, 'Vilgax (Classic)'],
    [35, 'Albedo'], [39, 'Highbreed Commander'], [51, 'Vilgax (Conqueror)'],
    [61, 'Aggregor'], [67, 'Diagon'], [69, 'Ultimate Kevin'],
    [91, 'Khyber'], [92, 'Malware'], [93, 'Dr. Psychobos'], [94, 'Maltruant'],
    [100, 'Princess Looma'], [102, 'Emperor Milleous'], [120, 'Omniverse Finale Boss'],
  ] as const;
  for (const [lvlNum, label] of signatureBossLevels) {
    const id = `lvl_${String(lvlNum).padStart(3, '0')}`;
    list.push({
      id: `ach_sig_boss_${lvlNum}`,
      title: `Overthrew ${label}`,
      description: `Vanquish the villain guarding Story Level ${lvlNum}.`,
      category: 'bosses',
      target: 1,
      rewardCores: 55,
      statKey: `lvl_clear:${id}`,
    });
  }

  // 4. COMBAT FEATS
  [1, 10, 25, 50, 100, 200, 350, 500, 750, 1000, 1500, 2500].forEach((n) => {
    list.push({
      id: `ach_kills_${n}`,
      title: n === 1 ? 'First Takedown' : `Eliminated ${n}`,
      description: `Defeat ${n} villains and minions across combat.`,
      category: 'combat',
      target: n,
      rewardCores: Math.min(200, 12 + Math.round(n * 0.1)),
      statKey: 'totalKills',
    });
  });

  [5, 10, 15, 25, 40, 60, 80, 100, 150].forEach((n) => {
    list.push({
      id: `ach_combo_${n}`,
      title: `${n}x Combo Master`,
      description: `Reach a ${n}-hit attack combo.`,
      category: 'combat',
      target: n,
      rewardCores: 15 + Math.round(n * 0.5),
      statKey: 'highestCombo',
    });
  });

  [1, 5, 15, 30, 60, 100, 200].forEach((n) => {
    list.push({
      id: `ach_ult_${n}`,
      title: n === 1 ? 'Ultimate Debut' : `Ultimate Surge ${n}`,
      description: `Fire ${n} Ultimate Abilities (E key).`,
      category: 'combat',
      target: n,
      rewardCores: 15 + Math.round(n * 0.5),
      statKey: 'totalUltimates',
    });
  });

  [1, 5, 15, 30, 60].forEach((n) => {
    list.push({
      id: `ach_evo_${n}`,
      title: n === 1 ? 'Omni-Enhanced Strike' : `Evolved Fury ${n}`,
      description: `Use ${n} Evolved Abilities (R key).`,
      category: 'combat',
      target: n,
      rewardCores: 25 + n,
      statKey: 'totalEvolvedUsed',
    });
  });

  [10, 50, 150, 300, 600].forEach((n) => {
    list.push({
      id: `ach_dash_${n}`,
      title: `Phantom Reflexes ${n}`,
      description: `Perform ${n} tactical dashes in battle.`,
      category: 'combat',
      target: n,
      rewardCores: 20,
      statKey: 'totalDashes',
    });
  });

  [25, 100, 300, 600, 1200].forEach((n) => {
    list.push({
      id: `ach_abil_${n}`,
      title: `Ability Virtuoso ${n}`,
      description: `Execute ${n} total attacks and specials.`,
      category: 'combat',
      target: n,
      rewardCores: 25,
      statKey: 'totalAbilities',
    });
  });

  [5000, 25000, 100000, 500000].forEach((n) => {
    list.push({
      id: `ach_dmg_${n}`,
      title: `Damage: ${n.toLocaleString()}`,
      description: `Deal ${n.toLocaleString()} cumulative damage.`,
      category: 'combat',
      target: n,
      rewardCores: 35,
      statKey: 'totalDamageDealt',
    });
  });

  // 5. COLLECTOR — UP TO ALL 10,000 ALIENS!
  [12, 20, 30, 40, 50, 100, 250, 500, 1000, 2500, 5000, 7500, 10000].forEach((n) => {
    list.push({
      id: `ach_col_aliens_${n}`,
      title: n === 10000 ? 'Ben 10,000: Full Codon Stream!' : `Roster: ${n.toLocaleString()} Aliens`,
      description: `Unlock ${n.toLocaleString()} playable aliens inside the Omnitrix.`,
      category: 'collector',
      target: n,
      rewardCores: n === 10000 ? 2000 : n >= 1000 ? 300 : 40,
      statKey: 'unlockedAliensCount',
    });
  });

  [5, 25, 50, 100, 250, 500].forEach((n) => {
    list.push({
      id: `ach_tf_total_${n}`,
      title: `Dial Spinner ${n}`,
      description: `Transform ${n} times using the Omnitrix.`,
      category: 'collector',
      target: n,
      rewardCores: 20,
      statKey: 'totalTransforms',
    });
  });

  [1, 3, 5, 10, 20, 40].forEach((n) => {
    list.push({
      id: `ach_evo_unlock_${n}`,
      title: `Evolutionary Tier ${n}`,
      description: `Unlock ${n} Evolved Abilities.`,
      category: 'collector',
      target: n,
      rewardCores: 35,
      statKey: 'unlockedEvolvedCount',
    });
  });

  [2, 3, 4].forEach((n) => {
    list.push({
      id: `ach_pl_unlock_${n}`,
      title: `Playlist Access ${n}`,
      description: `Unlock ${n} official 10-alien playlists.`,
      category: 'collector',
      target: n,
      rewardCores: 40,
      statKey: 'unlockedPlaylistsCount',
    });
  });

  [2, 3, 4, 5, 6].forEach((n) => {
    list.push({
      id: `ach_custom_slot_${n}`,
      title: `Deck Architect ${n}`,
      description: `Unlock ${n} custom 10-alien playlist slots.`,
      category: 'collector',
      target: n,
      rewardCores: 35,
      statKey: 'unlockedCustomSlots',
    });
  });

  list.push(
    {
      id: 'ach_master_control',
      title: 'Master Control Unlocked',
      description: 'Unlock infinite transformation energy with Master Control.',
      category: 'collector',
      target: 1,
      rewardCores: 150,
      statKey: 'masterControl',
    },
    {
      id: 'ach_upgrade_hp5',
      title: 'Reinforced Physique',
      description: 'Upgrade Max Vitality to Level 5.',
      category: 'collector',
      target: 5,
      rewardCores: 35,
      statKey: 'maxHpLevel',
    },
    {
      id: 'ach_upgrade_dmg5',
      title: 'Apex Output',
      description: 'Upgrade Attack Output to Level 5.',
      category: 'collector',
      target: 5,
      rewardCores: 35,
      statKey: 'damageLevel',
    }
  );

  // 6. MUSEUM & VOICE EXPLORER
  [1, 3, 5, 10, 15, 20, 30, 40, 60, 100, 250].forEach((n) => {
    list.push({
      id: `ach_mus_view_${n}`,
      title: n >= 100 ? `Grand Curator ${n}` : `Archivist: ${n} Species`,
      description: `Inspect ${n} unlocked aliens in the 3D Museum.`,
      category: 'museum',
      target: n,
      rewardCores: 20 + Math.round(n * 0.5),
      statKey: 'museumViewedCount',
    });
  });

  [1, 5, 10, 25, 50, 100, 200].forEach((n) => {
    list.push({
      id: `ach_voice_${n}`,
      title: `Voice Archive ${n}`,
      description: `Play ${n} voiced character lines.`,
      category: 'museum',
      target: n,
      rewardCores: 15,
      statKey: 'voiceLinesPlayed',
    });
  });

  [5, 15, 30, 60].forEach((n) => {
    list.push({
      id: `ach_mus_insp_${n}`,
      title: `Spotlight Scholar ${n}`,
      description: `Open and inspect Museum entries ${n} times.`,
      category: 'museum',
      target: n,
      rewardCores: 20,
      statKey: 'museumInspections',
    });
  });

  [3, 10, 25].forEach((n) => {
    list.push({
      id: `ach_mus_pose_${n}`,
      title: `Action Diorama ${n}`,
      description: `Preview ${n} action poses inside the 3D Museum.`,
      category: 'museum',
      target: n,
      rewardCores: 15,
      statKey: 'poseChanges',
    });
  });

  [1, 5, 10].forEach((n) => {
    list.push({
      id: `ach_mus_turn_${n}`,
      title: `Turntable Director ${n}`,
      description: `Toggle the Museum turntable camera ${n} times.`,
      category: 'museum',
      target: n,
      rewardCores: 12,
      statKey: 'turntableToggled',
    });
  });

  ['classic', 'alien_force', 'ultimate_alien', 'omniverse'].forEach((eraId) => {
    list.push({
      id: `ach_mus_era_${eraId}`,
      title: `Gallery: ${eraId.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
      description: `Inspect an alien from the ${eraId.replace('_', ' ')} era in the Museum.`,
      category: 'museum',
      target: 1,
      rewardCores: 25,
      statKey: `mus_era:${eraId}`,
    });
  });

  return list;
}

export const ACHIEVEMENTS: AchievementDef[] = buildAchievements();

export function getAchievementProgress(save: GameSaveData, ach: AchievementDef): number {
  const k = ach.statKey;
  if (k.startsWith('alien_tf:')) {
    return save.stats.alienTransforms[k.slice(9)] ?? 0;
  }
  if (k.startsWith('alien_ko:')) {
    return save.stats.alienKills[k.slice(9)] ?? 0;
  }
  if (k.startsWith('lvl_clear:')) {
    return save.completedLevelIds.includes(k.slice(10)) ? 1 : 0;
  }
  if (k.startsWith('era_clear:')) {
    const eraId = k.slice(10);
    const eraLevels = STORY_LEVELS.filter((l) => l.era === eraId);
    return eraLevels.every((l) => save.completedLevelIds.includes(l.id)) ? 1 : 0;
  }
  if (k.startsWith('mus_era:')) {
    return save.stats.eraVisitedMuseum.includes(k.slice(8)) ? 1 : 0;
  }

  switch (k) {
    case 'totalKills': return save.stats.totalKills;
    case 'highestCombo': return save.stats.highestCombo;
    case 'totalUltimates': return save.stats.totalUltimates;
    case 'totalEvolvedUsed': return save.stats.totalEvolvedUsed;
    case 'totalDashes': return save.stats.totalDashes;
    case 'totalAbilities': return save.stats.totalAbilities;
    case 'unlockedAliensCount': return save.unlockedAlienIds.length;
    case 'totalTransforms': return save.stats.totalTransforms;
    case 'unlockedEvolvedCount': return save.unlockedEvolvedIds.length;
    case 'unlockedPlaylistsCount': return save.unlockedPlaylistIds.length;
    case 'unlockedCustomSlots': return save.unlockedCustomSlots;
    case 'masterControl': return save.upgrades.masterControl ? 1 : 0;
    case 'maxHpLevel': return save.upgrades.maxHpLevel;
    case 'damageLevel': return save.upgrades.damageLevel;
    case 'museumViewedCount': return save.stats.museumViewedAliens.length;
    case 'voiceLinesPlayed': return save.stats.voiceLinesPlayed;
    case 'museumInspections': return save.stats.museumInspections;
    case 'poseChanges': return save.stats.poseChanges;
    case 'turntableToggled': return save.stats.turntableToggled;
    case 'totalDamageDealt': return Math.round(save.stats.totalDamageDealt);
    case 'totalJumps': return save.stats.totalJumps;
    case 'bossesDefeated': return save.stats.bossesDefeated;
    case 'levelsCompleted': return save.completedLevelIds.length;
    case 'sRanksEarned': return save.stats.sRanksEarned;
    default: return 0;
  }
}

export function evaluateNewAchievements(save: GameSaveData): AchievementDef[] {
  const newlyUnlocked: AchievementDef[] = [];
  const unlockedSet = new Set(save.unlockedAchievementIds);
  for (const ach of ACHIEVEMENTS) {
    if (unlockedSet.has(ach.id)) continue;
    const progress = getAchievementProgress(save, ach);
    if (progress >= ach.target) {
      unlockedSet.add(ach.id);
      save.unlockedAchievementIds.push(ach.id);
      save.dnaCores += ach.rewardCores;
      newlyUnlocked.push(ach);
    }
  }
  return newlyUnlocked;
}
