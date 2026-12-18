import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Gamepad2,
  Layers,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AlienEmblem, OmnitrixLogo } from './components/AlienEmblem';
import {
  AchievementsModal,
  PlaylistModal,
  StoryModal,
  UpgradesModal,
} from './components/Modals';
import { MuseumViewport } from './components/MuseumViewport';
import { OmnitrixDial } from './components/OmnitrixDial';
import { TouchControls } from './components/TouchControls';
import { ACHIEVEMENTS, evaluateNewAchievements } from './data/achievements';
import {
  CUSTOM_SLOT_UNLOCK_COSTS,
  ERA_LABELS,
  OFFICIAL_PLAYLISTS,
} from './data/aliens';
import {
  TOTAL_CODON_ALIENS,
  getAlienById,
  getCodonAlienIdByIndex,
} from './data/codonStream';
import { STORY_LEVELS } from './data/story';
import type {
  AchievementDef,
  AlienSpec,
  GameSaveData,
  HudSnapshot,
  StoryLevel,
  SubtitleState,
} from './data/types';
import { audioEngine } from './game/audio';
import { Ben10GameEngine } from './game/engine';
import {
  getActivePlaylist,
  loadSaveData,
  persistSaveData,
} from './game/save';
import { voiceEngine } from './game/voiceEngine';

type OpenModal = null | 'story' | 'playlists' | 'achievements' | 'upgrades';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Ben10GameEngine | null>(null);
  const saveRef = useRef<GameSaveData>(loadSaveData());

  const [save, setSave] = useState<GameSaveData>(saveRef.current);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [modal, setModal] = useState<OpenModal>(null);
  const [dialOpen, setDialOpen] = useState(false);
  const [museumOpen, setMuseumOpen] = useState(false);
  const [subtitle, setSubtitle] = useState<SubtitleState | null>(null);
  const [toast, setToast] = useState<AchievementDef | null>(null);
  const [showTouch, setShowTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 900 ||
      'ontouchstart' in window
    );
  });
  const toastQueueRef = useRef<AchievementDef[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const unlockedAlienSet = useMemo(
    () => new Set(save.unlockedAlienIds),
    [save.unlockedAlienIds]
  );

  const flushToastQueue = useCallback(() => {
    if (toastTimerRef.current !== null) return;
    const next = toastQueueRef.current.shift();
    if (!next) return;
    setToast(next);
    audioEngine.playAchievementChime();
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
      flushToastQueue();
    }, 3200);
  }, []);

  const commitSave = useCallback(
    (mutate?: (draft: GameSaveData) => void) => {
      const prevAlienLen = saveRef.current.unlockedAlienIds.length;
      if (mutate) mutate(saveRef.current);
      const unlocked = evaluateNewAchievements(saveRef.current);
      if (unlocked.length > 0) {
        toastQueueRef.current.push(...unlocked);
        flushToastQueue();
      }
      persistSaveData(saveRef.current);
      const aliensChanged = saveRef.current.unlockedAlienIds.length !== prevAlienLen;
      setSave((prev) => ({
        ...saveRef.current,
        unlockedAlienIds: aliensChanged
          ? [...saveRef.current.unlockedAlienIds]
          : prev.unlockedAlienIds,
        unlockedPlaylistIds: [...saveRef.current.unlockedPlaylistIds],
        unlockedEvolvedIds: [...saveRef.current.unlockedEvolvedIds],
        unlockedAchievementIds: [...saveRef.current.unlockedAchievementIds],
        completedLevelIds: [...saveRef.current.completedLevelIds],
        customPlaylists: saveRef.current.customPlaylists.map((p) => ({
          ...p,
          alienIds: [...p.alienIds],
        })),
        upgrades: { ...saveRef.current.upgrades },
      }));
    },
    [flushToastQueue]
  );

  // Sync audio/voice toggles
  useEffect(() => {
    audioEngine.setMuted(save.muted);
    voiceEngine.setEnabled(save.voiceEnabled);
  }, [save.muted, save.voiceEnabled]);

  // Mount subtitle listener & game engine once
  useEffect(() => {
    voiceEngine.setSubtitleListener(setSubtitle);

    const container = mountRef.current;
    if (!container) return;

    const engine = new Ben10GameEngine(container, () => saveRef.current, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onStatsMutated: () => {
        commitSave();
      },
      onLevelComplete: (
        level: StoryLevel,
        rank: 'S' | 'A' | 'B' | 'C',
        reward: number,
        elapsed: number,
        noHit: boolean
      ) => {
        setDialOpen(false);
        commitSave((d) => {
          d.dnaCores += reward;
          if (!d.completedLevelIds.includes(level.id)) {
            d.completedLevelIds.push(level.id);
            d.stats.levelsCompleted = d.completedLevelIds.length;
          }
          const prevRank = d.stats.levelRanks[level.id];
          const order = { S: 4, A: 3, B: 2, C: 1 };
          if (!prevRank || order[rank] > order[prevRank]) {
            d.stats.levelRanks[level.id] = rank;
          }
          if (rank === 'S') d.stats.sRanksEarned += 1;
          if (elapsed < 90 && !d.stats.levelFastClears.includes(level.id)) {
            d.stats.levelFastClears.push(level.id);
          }
          if (noHit && !d.stats.levelNoHitClears.includes(level.id)) {
            d.stats.levelNoHitClears.push(level.id);
          }
          if (level.unlockPlaylistId && !d.unlockedPlaylistIds.includes(level.unlockPlaylistId)) {
            d.unlockedPlaylistIds.push(level.unlockPlaylistId);
          }
          if (level.unlockAlienIds) {
            for (const aid of level.unlockAlienIds) {
              if (!d.unlockedAlienIds.includes(aid)) {
                d.unlockedAlienIds.push(aid);
              }
            }
          }
        });
      },
      onGameOver: () => {
        setDialOpen(false);
      },
      onRequestDialToggle: () => {
        setDialOpen((prev) => {
          const next = !prev;
          engineRef.current?.setDialOpen(next);
          return next;
        });
      },
      onRequestPauseToggle: () => {
        setDialOpen((prev) => {
          if (prev) {
            engineRef.current?.setDialOpen(false);
            return false;
          }
          setHud((h) => {
            if (!h) return h;
            if (h.mode === 'playing') {
              engineRef.current?.setMode('paused');
            } else if (h.mode === 'paused') {
              engineRef.current?.setMode('playing');
            }
            return h;
          });
          return false;
        });
      },
    });
    engineRef.current = engine;

    return () => {
      voiceEngine.setSubtitleListener(null);
      voiceEngine.stop();
      engine.dispose();
      engineRef.current = null;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [commitSave]);

  const startLevel = (levelId: string) => {
    setModal(null);
    setMuseumOpen(false);
    setDialOpen(false);
    engineRef.current?.startLevel(levelId);
  };

  const handlePlayNext = () => {
    const nextLvl =
      STORY_LEVELS.find((l) => !save.completedLevelIds.includes(l.id)) ?? STORY_LEVELS[0];
    startLevel(nextLvl.id);
  };

  // Enter/Space quick start on Title screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hud?.mode === 'title' && !modal && !museumOpen && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handlePlayNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud?.mode, modal, museumOpen, save.completedLevelIds]);

  const returnToTitle = () => {
    setModal(null);
    setDialOpen(false);
    setMuseumOpen(false);
    voiceEngine.stop();
    engineRef.current?.showTitle();
  };

  const toggleMute = () => commitSave((d) => { d.muted = !d.muted; });
  const toggleVoice = () => commitSave((d) => { d.voiceEnabled = !d.voiceEnabled; });

  const unlockAlien = (alienId: string) => {
    const spec = getAlienById(alienId);
    if (!spec) return;
    commitSave((d) => {
      if (d.unlockedAlienIds.includes(alienId)) return;
      if (d.dnaCores < spec.unlockCost) return;
      d.dnaCores -= spec.unlockCost;
      d.unlockedAlienIds.push(alienId);
    });
  };

  const unlockBatchAliens = (count: number) => {
    const batchCost = 150;
    commitSave((d) => {
      if (d.dnaCores < batchCost || d.unlockedAlienIds.length >= TOTAL_CODON_ALIENS) return;
      const owned = new Set(d.unlockedAlienIds);
      const added: string[] = [];
      let attempts = 0;
      while (added.length < count && owned.size < TOTAL_CODON_ALIENS && attempts < count * 40) {
        attempts += 1;
        const idx = Math.floor(Math.random() * TOTAL_CODON_ALIENS);
        const id = getCodonAlienIdByIndex(idx);
        if (!owned.has(id)) {
          owned.add(id);
          added.push(id);
        }
      }
      if (added.length < count && owned.size < TOTAL_CODON_ALIENS) {
        for (let i = 0; i < TOTAL_CODON_ALIENS && added.length < count; i++) {
          const id = getCodonAlienIdByIndex(i);
          if (!owned.has(id)) {
            owned.add(id);
            added.push(id);
          }
        }
      }
      if (added.length > 0) {
        d.dnaCores -= batchCost;
        d.unlockedAlienIds.push(...added);
      }
    });
  };

  const unlockAll10000 = () => {
    commitSave((d) => {
      if (d.unlockedAlienIds.length >= TOTAL_CODON_ALIENS) return;
      const allIds: string[] = new Array(TOTAL_CODON_ALIENS);
      for (let i = 0; i < TOTAL_CODON_ALIENS; i++) {
        allIds[i] = getCodonAlienIdByIndex(i);
      }
      d.unlockedAlienIds = allIds;
    });
  };

  const unlockEvolved = (alienId: string) => {
    const spec = getAlienById(alienId);
    if (!spec) return;
    const cost = spec.abilities.evolved.unlockCost ?? 120;
    commitSave((d) => {
      if (d.unlockedEvolvedIds.includes(alienId)) return;
      if (d.dnaCores < cost) return;
      d.dnaCores -= cost;
      d.unlockedEvolvedIds.push(alienId);
    });
  };

  const unlockPlaylist = (playlistId: string) => {
    const pl = OFFICIAL_PLAYLISTS.find((p) => p.id === playlistId);
    if (!pl) return;
    commitSave((d) => {
      if (d.unlockedPlaylistIds.includes(playlistId)) return;
      if (d.dnaCores < pl.unlockCost) return;
      d.dnaCores -= pl.unlockCost;
      d.unlockedPlaylistIds.push(playlistId);
      for (const aid of pl.alienIds) {
        if (!d.unlockedAlienIds.includes(aid)) d.unlockedAlienIds.push(aid);
      }
    });
  };

  const unlockCustomSlot = () => {
    const idx = saveRef.current.unlockedCustomSlots;
    if (idx >= 6) return;
    const cost = CUSTOM_SLOT_UNLOCK_COSTS[idx];
    commitSave((d) => {
      if (d.dnaCores < cost) return;
      d.dnaCores -= cost;
      d.unlockedCustomSlots += 1;
      const newNum = d.unlockedCustomSlots;
      d.customPlaylists.push({
        id: `custom_${newNum}`,
        name: `Custom Deck ${newNum}`,
        era: 'custom',
        isCustom: true,
        unlockCost: 0,
        alienIds: [...OFFICIAL_PLAYLISTS[0].alienIds],
        description: 'Custom 10-alien Omnitrix selection.',
      });
      d.stats.customPlaylistsCreated = d.customPlaylists.length;
    });
  };

  const activePlaylist = getActivePlaylist(save);
  const currentSpec = hud?.activeAlienId ? getAlienById(hud.activeAlienId) : null;
  const isTitle = !hud || hud.mode === 'title';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070b0d]">
      {/* Isolated full-viewport 3D WebGL canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* ============================================================
          TITLE SCREEN OVERLAY
          ============================================================ */}
      {isTitle && !museumOpen && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-8 lg:p-14 bg-gradient-to-r from-[#060c09]/88 via-[#060c09]/35 to-transparent">
          {/* Minimal top utility strip */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-xs font-mono-num text-[#b4ccb9]">
              <OmnitrixLogo className="w-7 h-7" />
              <span>{save.unlockedAlienIds.length.toLocaleString()}/{TOTAL_CODON_ALIENS.toLocaleString()} Aliens</span>
              <span aria-hidden="true">·</span>
              <span>{save.completedLevelIds.length}/{STORY_LEVELS.length} Levels</span>
              <span aria-hidden="true">·</span>
              <span>{save.unlockedAchievementIds.length}/{ACHIEVEMENTS.length} Achievements</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#a3e635] font-semibold">{save.dnaCores.toLocaleString()} DNA Cores</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onClick={toggleVoice}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d1612]/90 border border-white/15 text-xs text-[#dce9e1] hover:border-[#7cdb2e] cursor-pointer"
                title="Toggle character voice acting"
              >
                {save.voiceEnabled ? <Mic className="w-3.5 h-3.5 text-[#7cdb2e]" /> : <MicOff className="w-3.5 h-3.5 text-rose-400" />}
                <span>Voices {save.voiceEnabled ? 'On' : 'Off'}</span>
              </button>
              <button
                onClick={toggleMute}
                className="p-2 rounded-lg bg-[#0d1612]/90 border border-white/15 text-[#dce9e1] hover:border-[#7cdb2e] cursor-pointer"
                aria-label="Toggle audio"
              >
                {save.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#7cdb2e]" />}
              </button>
            </div>
          </div>

          {/* Left-anchored bespoke SVG Title Lockup + Primary CTA */}
          <div className="pointer-events-auto max-w-lg space-y-6">
            <div>
              <svg
                viewBox="0 0 460 128"
                className="w-[min(430px,84vw)] h-auto"
                role="img"
                aria-label="Ben 10: Omniverse Chronology"
              >
                <defs>
                  <linearGradient id="omniGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#a3e635" />
                    <stop offset="100%" stopColor="#22c55e" />
                  </linearGradient>
                </defs>
                <rect x="2" y="10" width="8" height="104" rx="2" fill="url(#omniGrad)" />
                <text
                  x="24"
                  y="74"
                  fill="#eef6f1"
                  fontFamily="Oxanium, sans-serif"
                  fontWeight="800"
                  fontSize="74"
                  letterSpacing="-1"
                >
                  BEN
                </text>
                <text
                  x="184"
                  y="74"
                  fill="url(#omniGrad)"
                  fontFamily="Oxanium, sans-serif"
                  fontWeight="800"
                  fontSize="74"
                  letterSpacing="-2"
                >
                  10
                </text>
                <text
                  x="26"
                  y="108"
                  fill="#a9c2b2"
                  fontFamily="Oxanium, sans-serif"
                  fontWeight="600"
                  fontSize="21"
                  letterSpacing="5.5"
                >
                  OMNIVERSE CHRONOLOGY
                </text>
              </svg>

              <p className="text-sm text-[#b9d0c1] mt-3 max-w-md leading-relaxed">
                Battle through {STORY_LEVELS.length} boss-capped levels from Classic to Omniverse, unlock all {TOTAL_CODON_ALIENS.toLocaleString()} Codon Stream aliens, customize 10-alien playlists, and inspect every form in the 3D Museum.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={handlePlayNext}
                className="flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#7cdb2e] hover:bg-[#91e845] text-[#07110a] font-display font-extrabold text-base tracking-wide shadow-lg cursor-pointer transition-colors"
              >
                <Play className="w-5 h-5 fill-current" />
                {save.completedLevelIds.length > 0 ? 'Continue Story' : 'Start Story Mode'}
              </button>
              <button
                onClick={() => setModal('story')}
                className="px-5 py-3.5 rounded-xl bg-[#101c17]/92 border border-white/20 hover:border-[#7cdb2e] text-white font-semibold text-sm cursor-pointer transition-colors"
              >
                Select Level
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => setModal('playlists')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0d1612]/90 border border-white/15 hover:border-[#7cdb2e]/70 text-xs font-semibold text-[#dce9e1] cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-[#7cdb2e]" />
                Playlists ({save.unlockedPlaylistIds.length}/4)
              </button>
              <button
                onClick={() => {
                  setMuseumOpen(true);
                  engineRef.current?.setMode('museum');
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0d1612]/90 border border-white/15 hover:border-[#7cdb2e]/70 text-xs font-semibold text-[#dce9e1] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#7cdb2e]" />
                3D Museum
              </button>
              <button
                onClick={() => setModal('upgrades')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0d1612]/90 border border-white/15 hover:border-[#7cdb2e]/70 text-xs font-semibold text-[#dce9e1] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#7cdb2e]" />
                Abilities
              </button>
              <button
                onClick={() => setModal('achievements')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0d1612]/90 border border-white/15 hover:border-[#7cdb2e]/70 text-xs font-semibold text-[#dce9e1] cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-[#7cdb2e]" />
                Achievements
              </button>
            </div>
          </div>

          {/* Flat control hint + transparent voice note */}
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#8ea697]">
            <span className="font-mono-num">
              WASD Move · Space Jump · Shift Dash · J/K/E/R Abilities · 1–0 Transform · Q Omnitrix Dial · Esc Pause
            </span>
            <span>
              Character voice lines use in-browser synthesized voice acting.
            </span>
          </div>
        </div>
      )}

      {/* ============================================================
          ACTIVE COMBAT HUD (Low-occlusion, NO backdrop-filter)
          ============================================================ */}
      {hud && hud.mode === 'playing' && !museumOpen && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4">
          {/* Floating projected damage numbers */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {hud.damageNumbers.map((d) => (
              <span
                key={d.id}
                className="animate-dmg absolute font-display font-extrabold text-lg tabular-nums drop-shadow"
                style={{ left: d.x, top: d.y, color: d.crit ? '#fef08a' : d.color }}
              >
                {d.value}
              </span>
            ))}
          </div>

          {/* Top Row */}
          <div className="flex items-start justify-between gap-4">
            {/* Top-left: Player & Omnitrix Status */}
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#0a120e]/88 border border-white/12">
              {currentSpec ? (
                <AlienEmblem alien={currentSpec} size={44} />
              ) : (
                <OmnitrixLogo className="w-11 h-11" color={hud.isRecharging ? '#ef4444' : '#7cdb2e'} />
              )}
              <div className="w-44 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display font-bold text-sm text-white truncate">
                    {hud.activeAlienName}
                  </span>
                  <span className="font-mono-num text-xs text-[#cde0d4]">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="h-2 rounded bg-white/12 overflow-hidden">
                  <div
                    className="h-full transition-all duration-100"
                    style={{
                      width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%`,
                      backgroundColor: hud.hp / hud.maxHp < 0.3 ? '#ef4444' : '#22c55e',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono-num text-[#9ab3a3]">
                  <span>{hud.masterControl ? 'Master Control' : hud.isRecharging ? 'Recharging' : 'Omnitrix'}</span>
                  <span>{hud.masterControl ? 'INF' : `${hud.omnitrixEnergy}%`}</span>
                </div>
                <div className="h-1.5 rounded bg-white/10 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: hud.masterControl ? '100%' : `${(hud.omnitrixEnergy / hud.maxOmnitrixEnergy) * 100}%`,
                      backgroundColor: hud.isRecharging ? '#ef4444' : '#a3e635',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Top-center: Boss Bar */}
            {hud.bossName && (
              <div className="w-[min(420px,45vw)] px-4 py-2.5 rounded-xl bg-[#160b0d]/92 border border-red-500/45">
                <div className="flex items-baseline justify-between">
                  <span className="font-display font-bold text-sm text-white">
                    {hud.bossName} · <span className="text-red-300 font-normal text-xs">{hud.bossTitle}</span>
                  </span>
                  <span className="font-mono-num text-xs text-red-200">
                    Phase {hud.bossPhase} · {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 rounded bg-black/50 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-600 to-amber-400 transition-all duration-100"
                    style={{ width: `${(hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Top-right: Level, Combo, Utility */}
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="px-3.5 py-2 rounded-xl bg-[#0a120e]/88 border border-white/12 text-right font-mono-num">
                <div className="text-xs font-bold text-white">
                  L{hud.levelNumber} · Wave {hud.waveIndex}/{hud.waveTotal}
                </div>
                <div className="text-[11px] text-[#9cb5a5]">
                  {hud.enemiesRemaining} Left · <span className="text-[#a3e635]">{save.dnaCores} Cores</span>
                </div>
                {hud.combo > 1 && (
                  <div className="text-xs font-extrabold text-amber-300 mt-0.5">
                    {hud.combo}x Combo
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowTouch((v) => !v)}
                className={`p-2.5 rounded-xl bg-[#0a120e]/88 border text-white hover:border-[#7cdb2e] cursor-pointer ${
                  showTouch ? 'border-[#7cdb2e] text-[#a3e635]' : 'border-white/12'
                }`}
                aria-label="Toggle Touch Controls"
                title="Toggle Mobile Touch Controls"
              >
                <Gamepad2 className="w-4 h-4" />
              </button>
              <button
                onClick={toggleMute}
                className="p-2.5 rounded-xl bg-[#0a120e]/88 border border-white/12 text-white hover:border-[#7cdb2e] cursor-pointer"
                aria-label="Toggle Mute"
              >
                {save.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#7cdb2e]" />}
              </button>
              <button
                onClick={() => engineRef.current?.setMode('paused')}
                className="p-2.5 rounded-xl bg-[#0a120e]/88 border border-white/12 text-white hover:border-[#7cdb2e] cursor-pointer"
                aria-label="Pause"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Row: Compact Abilities & Quick-Transform Strip */}
          <div className="flex flex-col items-center gap-2">
            <div className="pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0a120e]/90 border border-white/12">
              {/* Omnitrix Dial Button */}
              <button
                onClick={() => {
                  setDialOpen(true);
                  engineRef.current?.setDialOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14251c] border border-[#7cdb2e]/60 text-xs font-bold text-[#bef264] hover:bg-[#1e382a] cursor-pointer"
              >
                <OmnitrixLogo className="w-5 h-5" />
                <span>Dial (Q)</span>
              </button>

              <div className="h-6 w-px bg-white/15" />

              {/* Ability keys */}
              {(['primary', 'special', 'ultimate', 'evolved'] as const).map((slot) => {
                const cd = hud.cooldowns[slot];
                const label = slot === 'primary' ? 'J' : slot === 'special' ? 'K' : slot === 'ultimate' ? 'E' : 'R';
                const name = currentSpec ? currentSpec.abilities[slot].name : slot === 'primary' ? 'Strike' : slot === 'special' ? 'Burst' : '—';
                const locked = slot === 'evolved' && !hud.evolvedUnlocked;
                return (
                  <button
                    key={slot}
                    onClick={() => engineRef.current?.triggerAbility(slot)}
                    disabled={locked}
                    className={`relative px-3 py-1 rounded-lg border text-left min-w-[78px] transition-colors cursor-pointer ${
                      locked
                        ? 'bg-white/4 border-white/10 opacity-45 cursor-not-allowed'
                        : cd > 0.05
                        ? 'bg-[#121a16] border-white/10 text-[#8ea697]'
                        : 'bg-[#15241c] border-white/20 hover:border-[#7cdb2e] text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className="font-bold text-[#a3e635]">{label}</span>
                      <span>{locked ? 'Lock' : cd > 0.05 ? cd.toFixed(1) : 'Rdy'}</span>
                    </div>
                    <div className="text-[11px] font-semibold truncate">{name}</div>
                  </button>
                );
              })}

              <div className="h-6 w-px bg-white/15 hidden sm:block" />

              {/* Quick 1-0 alien slots */}
              <div className="hidden lg:flex items-center gap-1">
                {activePlaylist.alienIds.slice(0, 10).map((aid, idx) => {
                  const a = getAlienById(aid);
                  if (!a) return null;
                  const unlocked = unlockedAlienSet.has(aid);
                  const active = hud.activeAlienId === aid;
                  return (
                    <button
                      key={`${aid}-${idx}`}
                      title={`${idx === 9 ? 0 : idx + 1}: ${a.name}`}
                      onClick={() => unlocked && engineRef.current?.transformTo(aid)}
                      className={`relative p-0.5 rounded-full border cursor-pointer transition-transform ${
                        active
                          ? 'border-[#a3e635] scale-110'
                          : unlocked
                          ? 'border-white/15 hover:border-[#7cdb2e]'
                          : 'border-white/5 opacity-35'
                      }`}
                    >
                      <AlienEmblem alien={a} size={28} locked={!unlocked} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MOBILE TOUCH CONTROLS
          ============================================================ */}
      {hud?.mode === 'playing' && !museumOpen && !dialOpen && showTouch && (
        <TouchControls
          onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onAbility={(slot) => engineRef.current?.triggerAbility(slot)}
          onJump={() => engineRef.current?.triggerJump()}
          onDash={() => engineRef.current?.triggerDash()}
          onDial={() => {
            setDialOpen(true);
            engineRef.current?.setDialOpen(true);
          }}
          evolvedUnlocked={hud.evolvedUnlocked}
        />
      )}

      {/* ============================================================
          OMNITRIX DIAL WHEEL
          ============================================================ */}
      {dialOpen && hud?.mode === 'playing' && (
        <OmnitrixDial
          save={save}
          activeAlienId={hud.activeAlienId}
          onSelectAlien={(id) => engineRef.current?.transformTo(id)}
          onSelectPlaylist={(plId) => {
            commitSave((d) => {
              d.activePlaylistId = plId;
            });
          }}
          onClose={() => {
            setDialOpen(false);
            engineRef.current?.setDialOpen(false);
          }}
        />
      )}

      {/* ============================================================
          PAUSE MODAL
          ============================================================ */}
      {hud?.mode === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 animate-modal-in">
          <div className="w-[min(420px,92vw)] rounded-2xl bg-[#0c1511] border border-white/15 p-6 text-center space-y-5 shadow-2xl">
            <OmnitrixLogo className="w-14 h-14 mx-auto" />
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
              <p className="text-xs text-[#9cb5a5] mt-1">
                Level {hud.levelNumber}: {hud.levelTitle} · {ERA_LABELS[hud.era]}
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => engineRef.current?.setMode('playing')}
                className="w-full py-2.5 rounded-xl bg-[#7cdb2e] text-[#07110a] font-bold text-sm cursor-pointer"
              >
                Resume Battle
              </button>
              <button
                onClick={() => startLevel(hud.levelId)}
                className="w-full py-2.5 rounded-xl bg-white/8 text-white font-semibold text-sm hover:bg-white/16 cursor-pointer"
              >
                Restart Level
              </button>
              <button
                onClick={() => setModal('playlists')}
                className="w-full py-2.5 rounded-xl bg-white/8 text-white font-semibold text-sm hover:bg-white/16 cursor-pointer"
              >
                Change Playlist
              </button>
              <button
                onClick={returnToTitle}
                className="w-full py-2 rounded-xl text-[#9cb5a5] hover:text-white text-sm cursor-pointer"
              >
                Return to Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          VICTORY MODAL
          ============================================================ */}
      {hud?.mode === 'victory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 animate-modal-in">
          <div className="w-[min(460px,92vw)] rounded-2xl bg-[#0c1511] border border-[#7cdb2e]/50 p-7 text-center space-y-5 shadow-2xl">
            <div className="font-display text-5xl font-extrabold text-[#a3e635]">
              Rank {hud.lastRank ?? 'A'}
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Level Cleared!</h2>
              <p className="text-sm text-[#cde0d4] mt-1">{hud.levelTitle}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 py-3 border-y border-white/10 font-mono-num">
              <div>
                <div className="text-[11px] text-[#9cb5a5]">Score</div>
                <div className="text-lg font-bold text-white">{hud.score}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#9cb5a5]">Time</div>
                <div className="text-lg font-bold text-white">{Math.round(hud.elapsedTime)}s</div>
              </div>
              <div>
                <div className="text-[11px] text-[#9cb5a5]">Reward</div>
                <div className="text-lg font-bold text-[#a3e635]">+{hud.lastRewardCores ?? 0}</div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={handlePlayNext}
                className="w-full py-3 rounded-xl bg-[#7cdb2e] text-[#07110a] font-bold text-sm cursor-pointer"
              >
                Next Story Level
              </button>
              <button
                onClick={() => setModal('story')}
                className="w-full py-2.5 rounded-xl bg-white/8 text-white font-semibold text-sm hover:bg-white/16 cursor-pointer"
              >
                Story Map
              </button>
              <button
                onClick={returnToTitle}
                className="w-full py-2 text-xs text-[#9cb5a5] hover:text-white cursor-pointer"
              >
                Return to Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          GAME OVER MODAL
          ============================================================ */}
      {hud?.mode === 'gameover' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 animate-modal-in">
          <div className="w-[min(420px,92vw)] rounded-2xl bg-[#160c0e] border border-red-500/45 p-7 text-center space-y-5 shadow-2xl">
            <h2 className="font-display text-3xl font-extrabold text-red-400">Omnitrix Timed Out</h2>
            <p className="text-sm text-[#e2d4d6]">
              Overwhelmed on Level {hud.levelNumber}: {hud.levelTitle}. Upgrade stats or switch aliens to counter the boss!
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => startLevel(hud.levelId)}
                className="w-full py-3 rounded-xl bg-[#7cdb2e] text-[#07110a] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Retry Level
              </button>
              <button
                onClick={() => setModal('upgrades')}
                className="w-full py-2.5 rounded-xl bg-white/8 text-white font-semibold text-sm cursor-pointer"
              >
                Upgrade Omnitrix
              </button>
              <button
                onClick={returnToTitle}
                className="w-full py-2 text-xs text-[#b5a3a6] hover:text-white cursor-pointer"
              >
                Return to Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          3D MUSEUM MODE
          ============================================================ */}
      {museumOpen && (
        <MuseumViewport
          save={save}
          onClose={() => {
            setMuseumOpen(false);
            engineRef.current?.showTitle();
          }}
          onUnlockAlien={unlockAlien}
          onUnlockEvolved={unlockEvolved}
          onMuseumEvent={(type, alien?: AlienSpec) => {
            commitSave((d) => {
              if (type === 'view' && alien) {
                d.stats.museumInspections += 1;
                if (!d.stats.museumViewedAliens.includes(alien.id)) {
                  d.stats.museumViewedAliens.push(alien.id);
                }
                if (!d.stats.eraVisitedMuseum.includes(alien.era)) {
                  d.stats.eraVisitedMuseum.push(alien.era);
                }
              } else if (type === 'pose') {
                d.stats.poseChanges += 1;
              } else if (type === 'turntable') {
                d.stats.turntableToggled += 1;
              } else if (type === 'voice') {
                d.stats.voiceLinesPlayed += 1;
              }
            });
          }}
        />
      )}

      {/* ============================================================
          MODALS (Story / Playlists / Achievements / Upgrades)
          ============================================================ */}
      {modal === 'story' && (
        <StoryModal
          save={save}
          onStartLevel={startLevel}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'playlists' && (
        <PlaylistModal
          save={save}
          onSetActivePlaylist={(id) => commitSave((d) => { d.activePlaylistId = id; })}
          onUnlockPlaylist={unlockPlaylist}
          onUnlockCustomSlot={unlockCustomSlot}
          onUpdateCustomSlotAlien={(plId, slotIdx, alienId) => {
            commitSave((d) => {
              const target = d.customPlaylists.find((p) => p.id === plId);
              if (target) target.alienIds[slotIdx] = alienId;
            });
          }}
          onRenameCustomPlaylist={(plId, name) => {
            commitSave((d) => {
              const target = d.customPlaylists.find((p) => p.id === plId);
              if (target) target.name = name;
            });
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'achievements' && (
        <AchievementsModal save={save} onClose={() => setModal(null)} />
      )}
      {modal === 'upgrades' && (
        <UpgradesModal
          save={save}
          onUpgradeStat={(stat) => {
            const lvl = saveRef.current.upgrades[stat];
            if (lvl >= 10) return;
            const cost = 80 + lvl * 55;
            commitSave((d) => {
              if (d.dnaCores < cost) return;
              d.dnaCores -= cost;
              d.upgrades[stat] += 1;
            });
          }}
          onUnlockMasterControl={() => {
            commitSave((d) => {
              if (d.upgrades.masterControl || d.dnaCores < 600) return;
              d.dnaCores -= 600;
              d.upgrades.masterControl = true;
            });
          }}
          onUnlockAlien={unlockAlien}
          onUnlockBatchAliens={unlockBatchAliens}
          onUnlockAll10000={unlockAll10000}
          onUnlockEvolved={unlockEvolved}
          onClose={() => setModal(null)}
        />
      )}

      {/* ============================================================
          LIVE VOICED SUBTITLE BANNER
          ============================================================ */}
      {subtitle && (
        <div
          key={subtitle.id}
          className="pointer-events-none fixed left-1/2 -translate-x-1/2 bottom-20 z-50 max-w-[min(620px,90vw)] px-5 py-2.5 rounded-xl bg-[#070d0a]/92 border border-white/15 shadow-xl text-center animate-modal-in"
        >
          <div className="text-[11px] font-display font-bold tracking-wide" style={{ color: subtitle.accentColor }}>
            {subtitle.speaker}
          </div>
          <div className="text-sm text-white mt-0.5">{subtitle.text}</div>
        </div>
      )}

      {/* ============================================================
          ACHIEVEMENT UNLOCK TOAST
          ============================================================ */}
      {toast && (
        <div className="pointer-events-none fixed top-20 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-[#102016]/96 border border-[#7cdb2e] shadow-2xl animate-toast-in">
          <Trophy className="w-5 h-5 text-[#a3e635] shrink-0" />
          <div>
            <div className="text-[10px] font-mono-num font-bold text-[#a3e635]">
              Achievement Unlocked · +{toast.rewardCores} Cores
            </div>
            <div className="text-sm font-bold text-white">{toast.title}</div>
          </div>
        </div>
      )}
    </div>
  );
}
