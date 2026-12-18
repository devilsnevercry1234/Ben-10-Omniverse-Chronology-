import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Play,
  Plus,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, getAchievementProgress } from '../data/achievements';
import {
  CUSTOM_SLOT_UNLOCK_COSTS,
  ERA_LABELS,
  OFFICIAL_PLAYLISTS,
} from '../data/aliens';
import {
  TOTAL_CODON_ALIENS,
  getAlienById,
  getCodonPage,
} from '../data/codonStream';
import { STORY_LEVELS } from '../data/story';
import type {
  AchievementCategory,
  AlienSpec,
  EraId,
  GameSaveData,
} from '../data/types';
import { AlienEmblem } from './AlienEmblem';

// ============================================================
// STORY MODE MODAL
// ============================================================
export function StoryModal({
  save,
  onStartLevel,
  onClose,
}: {
  save: GameSaveData;
  onStartLevel: (levelId: string) => void;
  onClose: () => void;
}) {
  const [eraFilter, setEraFilter] = useState<'all' | EraId>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 18;

  const completedSet = useMemo(() => new Set(save.completedLevelIds), [save.completedLevelIds]);

  const filteredLevels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STORY_LEVELS.filter((l) => {
      if (eraFilter !== 'all' && l.era !== eraFilter) return false;
      if (q) {
        const hay = `${l.number} ${l.title} ${l.location} ${l.boss?.name ?? ''} ${l.boss?.title ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [eraFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredLevels.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageLevels = filteredLevels.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 animate-modal-in">
      <div className="w-[min(1080px,96vw)] max-h-[88vh] flex flex-col rounded-2xl bg-[#0b1310] border border-white/15 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Story Mode · Classic to Omniverse
            </h2>
            <p className="text-xs text-[#9cb5a5] mt-0.5 font-mono-num">
              {save.completedLevelIds.length} / {STORY_LEVELS.length} Levels Completed · Every level ends with a villain boss battle
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-white/8 hover:bg-white/16 text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 border-b border-white/10">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(['all', 'classic', 'alien_force', 'ultimate_alien', 'omniverse'] as const).map((era) => (
              <button
                key={era}
                onClick={() => {
                  setEraFilter(era);
                  setPage(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  eraFilter === era ? 'bg-[#7cdb2e] text-[#07110a]' : 'bg-white/6 text-[#b6ccbe] hover:bg-white/12'
                }`}
              >
                {era === 'all' ? `All ${STORY_LEVELS.length} Levels` : ERA_LABELS[era]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8ea697] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search level or boss..."
                className="pl-8 pr-3 py-1.5 w-48 rounded-lg bg-white/6 border border-white/15 text-xs text-white focus:outline-none focus:border-[#7cdb2e]"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs font-mono-num text-[#9cb5a5]">
              <span>
                {safePage + 1}/{totalPages}
              </span>
              <button
                disabled={safePage <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded bg-white/8 hover:bg-white/16 disabled:opacity-35 text-white cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="p-1.5 rounded bg-white/8 hover:bg-white/16 disabled:opacity-35 text-white cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pageLevels.length === 0 ? (
            <div className="col-span-full text-center py-10 text-sm text-[#8ea697]">
              No levels match &ldquo;{search}&rdquo;.
            </div>
          ) : (
            pageLevels.map((lvl) => {
              const completed = completedSet.has(lvl.id);
              const rank = save.stats.levelRanks[lvl.id];
              return (
                <div
                  key={lvl.id}
                  className="flex flex-col justify-between p-4 rounded-xl bg-[#101c17] border border-white/10 hover:border-[#7cdb2e]/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#9ab3a3]">
                      <span>
                        Level {lvl.number} · {ERA_LABELS[lvl.era]}
                      </span>
                      {rank && (
                        <span className="font-bold text-[#a3e635]">Rank {rank}</span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-1.5 leading-tight">
                      {lvl.title}
                    </h3>
                    <p className="text-xs text-[#8ea697] mt-0.5">{lvl.location}</p>
                    <p className="text-xs text-[#cde0d4] mt-2 leading-relaxed line-clamp-2">{lvl.description}</p>
                    {lvl.boss && (
                      <div className="mt-2.5 text-xs text-amber-300 font-semibold">
                        Boss: {lvl.boss.name} — <span className="text-amber-200/80 font-normal">{lvl.boss.title}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-num text-[#a3e635]">
                      +{lvl.rewardCores} Cores
                    </span>
                    <button
                      onClick={() => onStartLevel(lvl.id)}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#7cdb2e] text-[#07110a] font-bold text-xs hover:bg-[#91e845] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {completed ? 'Replay' : 'Play'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// PLAYLIST & CUSTOM DECK BUILDER MODAL
// ============================================================
export function PlaylistModal({
  save,
  onSetActivePlaylist,
  onUnlockPlaylist,
  onUnlockCustomSlot,
  onUpdateCustomSlotAlien,
  onRenameCustomPlaylist,
  onClose,
}: {
  save: GameSaveData;
  onSetActivePlaylist: (id: string) => void;
  onUnlockPlaylist: (id: string) => void;
  onUnlockCustomSlot: () => void;
  onUpdateCustomSlotAlien: (playlistId: string, slotIdx: number, alienId: string) => void;
  onRenameCustomPlaylist: (playlistId: string, name: string) => void;
  onClose: () => void;
}) {
  const [selectedPlId, setSelectedPlId] = useState(save.activePlaylistId);
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerPage, setPickerPage] = useState(0);
  const pickerPageSize = 36;

  const unlockedSet = useMemo(() => new Set(save.unlockedAlienIds), [save.unlockedAlienIds]);

  const pickerResults = useMemo(() => {
    const q = pickerSearch.trim().replace(/^#/, '').toLowerCase();
    if (!q) {
      const start = pickerPage * pickerPageSize;
      const ids = save.unlockedAlienIds.slice(start, start + pickerPageSize);
      const items: AlienSpec[] = [];
      for (const id of ids) {
        const sp = getAlienById(id);
        if (sp) items.push(sp);
      }
      return { items, total: save.unlockedAlienIds.length };
    }
    const { items, total } = getCodonPage(pickerPage, pickerPageSize, 'all', q);
    return {
      items: items.filter((a) => unlockedSet.has(a.id)),
      total,
    };
  }, [pickerSearch, pickerPage, save.unlockedAlienIds, unlockedSet]);

  const pickerTotalPages = Math.max(1, Math.ceil(pickerResults.total / pickerPageSize));

  const allPlaylists = [...OFFICIAL_PLAYLISTS, ...save.customPlaylists];
  const currentPl = allPlaylists.find((p) => p.id === selectedPlId) ?? OFFICIAL_PLAYLISTS[0];
  const isUnlocked = currentPl.isCustom || save.unlockedPlaylistIds.includes(currentPl.id);
  const nextCustomCost = CUSTOM_SLOT_UNLOCK_COSTS[save.unlockedCustomSlots];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 animate-modal-in">
      <div className="w-[min(1080px,96vw)] max-h-[88vh] flex flex-col rounded-2xl bg-[#0b1310] border border-white/15 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Omnitrix Playlists (10 Aliens Each)
            </h2>
            <p className="text-xs text-[#9cb5a5] mt-0.5 font-mono-num">
              {save.unlockedPlaylistIds.length}/{OFFICIAL_PLAYLISTS.length} Official Playlists · {save.customPlaylists.length}/6 Custom Decks · {save.dnaCores} DNA Cores
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-white/8 hover:bg-white/16 text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left sidebar: playlist selector */}
          <div className="lg:col-span-4 border-r border-white/10 p-4 space-y-2 bg-[#090f0c]">
            <div className="text-xs font-semibold text-[#9cb5a5] px-1">Official Era Playlists</div>
            {OFFICIAL_PLAYLISTS.map((pl) => {
              const unlocked = save.unlockedPlaylistIds.includes(pl.id);
              const active = save.activePlaylistId === pl.id;
              return (
                <button
                  key={pl.id}
                  onClick={() => {
                    setSelectedPlId(pl.id);
                    setEditingSlot(null);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    selectedPlId === pl.id
                      ? 'bg-[#15261d] border-[#7cdb2e]'
                      : 'bg-white/4 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-white">{pl.name}</span>
                    {!unlocked ? (
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                    ) : active ? (
                      <span className="text-[10px] font-bold text-[#a3e635]">Active</span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-[#9cb5a5] mt-1">{pl.description}</p>
                </button>
              );
            })}

            <div className="pt-3 text-xs font-semibold text-[#9cb5a5] px-1">Custom Playlists</div>
            {save.customPlaylists.map((pl) => (
              <button
                key={pl.id}
                onClick={() => {
                  setSelectedPlId(pl.id);
                  setEditingSlot(null);
                }}
                className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  selectedPlId === pl.id
                    ? 'bg-[#15261d] border-[#7cdb2e]'
                    : 'bg-white/4 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-white">{pl.name}</span>
                  {save.activePlaylistId === pl.id && (
                    <span className="text-[10px] font-bold text-[#a3e635]">Active</span>
                  )}
                </div>
                <p className="text-[11px] text-[#9cb5a5] mt-0.5">Custom 10-alien selection</p>
              </button>
            ))}

            {save.unlockedCustomSlots < 6 && (
              <button
                disabled={save.dnaCores < nextCustomCost}
                onClick={onUnlockCustomSlot}
                className="w-full py-2.5 rounded-xl border border-dashed border-[#7cdb2e]/50 text-xs font-semibold text-[#bef264] flex items-center justify-center gap-1.5 hover:bg-[#15261d] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Unlock Custom Deck {save.unlockedCustomSlots + 1} ({nextCustomCost} Cores)
              </button>
            )}
          </div>

          {/* Right: 10-alien grid & customizer */}
          <div className="lg:col-span-8 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                {currentPl.isCustom ? (
                  <input
                    value={currentPl.name}
                    onChange={(e) => onRenameCustomPlaylist(currentPl.id, e.target.value)}
                    className="font-display text-2xl font-bold text-white bg-white/6 border border-white/15 rounded-lg px-3 py-1 focus:outline-none focus:border-[#7cdb2e]"
                  />
                ) : (
                  <h3 className="font-display text-2xl font-bold text-white">{currentPl.name}</h3>
                )}
                <p className="text-xs text-[#9cb5a5] mt-1">
                  {currentPl.isCustom
                    ? 'Click any of the 10 slots below to swap in any unlocked alien.'
                    : currentPl.unlockRequirement}
                </p>
              </div>

              {isUnlocked ? (
                <button
                  onClick={() => onSetActivePlaylist(currentPl.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    save.activePlaylistId === currentPl.id
                      ? 'bg-white/15 text-[#a3e635]'
                      : 'bg-[#7cdb2e] text-[#07110a] hover:bg-[#91e845]'
                  }`}
                >
                  {save.activePlaylistId === currentPl.id ? 'Equipped' : 'Equip Playlist'}
                </button>
              ) : (
                <button
                  disabled={save.dnaCores < currentPl.unlockCost}
                  onClick={() => onUnlockPlaylist(currentPl.id)}
                  className="px-4 py-2 rounded-lg bg-[#7cdb2e] text-[#07110a] text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Unlock Playlist ({currentPl.unlockCost} Cores)
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {currentPl.alienIds.map((alienId, idx) => {
                const alien = getAlienById(alienId);
                if (!alien) return null;
                const unlocked = unlockedSet.has(alienId);
                return (
                  <button
                    key={`${alienId}-${idx}`}
                    onClick={() => {
                      if (currentPl.isCustom) {
                        setEditingSlot(editingSlot === idx ? null : idx);
                        setPickerPage(0);
                      }
                    }}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-colors ${
                      currentPl.isCustom ? 'cursor-pointer' : 'cursor-default'
                    } ${
                      editingSlot === idx
                        ? 'bg-[#1a3324] border-[#7cdb2e]'
                        : 'bg-[#101c17] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <span className="font-mono-num text-[10px] text-[#9cb5a5]">Slot {idx === 9 ? 0 : idx + 1}</span>
                    <AlienEmblem alien={alien} size={46} locked={!unlocked} />
                    <span className="font-semibold text-xs text-white truncate w-full">{alien.name}</span>
                    <span className="text-[10px] text-[#8ea697] truncate w-full">{alien.role}</span>
                  </button>
                );
              })}
            </div>

            {currentPl.isCustom && editingSlot !== null && (
              <div className="p-4 rounded-xl bg-[#0f1a15] border border-[#7cdb2e]/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#bef264]">
                    Pick an unlocked alien for Slot {editingSlot === 9 ? 0 : editingSlot + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3 h-3 text-[#8ea697] absolute left-2 top-1/2 -translate-y-1/2" />
                      <input
                        value={pickerSearch}
                        onChange={(e) => {
                          setPickerSearch(e.target.value);
                          setPickerPage(0);
                        }}
                        placeholder="Search or #1–10000..."
                        className="pl-7 pr-2 py-1 w-40 rounded bg-white/6 border border-white/15 text-[11px] text-white focus:outline-none focus:border-[#7cdb2e]"
                      />
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-mono-num text-[#9cb5a5]">
                      <span>{Math.min(pickerPage + 1, pickerTotalPages)}/{pickerTotalPages}</span>
                      <button
                        disabled={pickerPage <= 0}
                        onClick={() => setPickerPage((p) => Math.max(0, p - 1))}
                        className="p-1 rounded bg-white/8 disabled:opacity-35 text-white cursor-pointer"
                      >
                        <ChevronLeft className="w-3 h-3" />
                      </button>
                      <button
                        disabled={pickerPage >= pickerTotalPages - 1}
                        onClick={() => setPickerPage((p) => Math.min(pickerTotalPages - 1, p + 1))}
                        className="p-1 rounded bg-white/8 disabled:opacity-35 text-white cursor-pointer"
                      >
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      onClick={() => setEditingSlot(null)}
                      className="text-xs text-[#9cb5a5] hover:text-white cursor-pointer ml-1"
                    >
                      Done
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-52 overflow-y-auto pr-1">
                  {pickerResults.items.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        onUpdateCustomSlotAlien(currentPl.id, editingSlot, a.id);
                        setEditingSlot(null);
                      }}
                      className="flex flex-col items-center gap-1 p-2 rounded-lg bg-white/5 hover:bg-[#1e3528] border border-transparent hover:border-[#7cdb2e] cursor-pointer"
                    >
                      <AlienEmblem alien={a} size={32} />
                      <span className="text-[10px] text-white truncate w-full text-center">{a.name}</span>
                    </button>
                  ))}
                  {pickerResults.items.length === 0 && (
                    <div className="col-span-full text-center text-xs text-[#8ea697] py-4">
                      No unlocked aliens match your search.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ACHIEVEMENTS HUB (250 ACHIEVEMENTS)
// ============================================================
export function AchievementsModal({
  save,
  onClose,
}: {
  save: GameSaveData;
  onClose: () => void;
}) {
  const [cat, setCat] = useState<'all' | AchievementCategory>('all');
  const [search, setSearch] = useState('');
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);

  const unlockedSet = useMemo(() => new Set(save.unlockedAchievementIds), [save.unlockedAchievementIds]);
  const pct = Math.round((save.unlockedAchievementIds.length / ACHIEVEMENTS.length) * 100);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ACHIEVEMENTS.filter((a) => {
      if (cat !== 'all' && a.category !== cat) return false;
      if (onlyUnlocked && !unlockedSet.has(a.id)) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cat, search, onlyUnlocked, unlockedSet]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 animate-modal-in">
      <div className="w-[min(1040px,96vw)] max-h-[88vh] flex flex-col rounded-2xl bg-[#0b1310] border border-white/15 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-[#a3e635]" />
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Achievements Archive
              </h2>
              <p className="text-xs text-[#9cb5a5] font-mono-num">
                {save.unlockedAchievementIds.length} / {ACHIEVEMENTS.length} Unlocked ({pct}%)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-white/8 hover:bg-white/16 text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(['all', 'transformations', 'story', 'bosses', 'combat', 'collector', 'museum'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                  cat === c ? 'bg-[#7cdb2e] text-[#07110a]' : 'bg-white/6 text-[#b6ccbe] hover:bg-white/12'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-[#b6ccbe] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyUnlocked}
                onChange={(e) => setOnlyUnlocked(e.target.checked)}
                className="accent-[#7cdb2e]"
              />
              Unlocked Only
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8ea697] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${ACHIEVEMENTS.length}...`}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-white/6 border border-white/15 text-xs text-white focus:outline-none focus:border-[#7cdb2e]"
              />
            </div>
          </div>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((ach) => {
            const done = unlockedSet.has(ach.id);
            const prog = Math.min(ach.target, getAchievementProgress(save, ach));
            const ratio = Math.round((prog / ach.target) * 100);
            return (
              <div
                key={ach.id}
                className={`p-3.5 rounded-xl border ${
                  done
                    ? 'bg-[#13241a] border-[#7cdb2e]/50'
                    : 'bg-white/4 border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm text-white flex items-center gap-1.5">
                      {done && <Check className="w-3.5 h-3.5 text-[#a3e635] shrink-0" />}
                      {ach.title}
                    </div>
                    <p className="text-xs text-[#9cb5a5] mt-1">{ach.description}</p>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-[#a3e635] shrink-0">
                    +{ach.rewardCores}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded bg-[#7cdb2e]"
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[10px] text-[#b6ccbe]">
                    {prog}/{ach.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// OMNITRIX LAB / UPGRADES & ABILITIES MODAL
// ============================================================
export function UpgradesModal({
  save,
  onUpgradeStat,
  onUnlockMasterControl,
  onUnlockAlien,
  onUnlockBatchAliens,
  onUnlockAll10000,
  onUnlockEvolved,
  onClose,
}: {
  save: GameSaveData;
  onUpgradeStat: (stat: 'maxHpLevel' | 'damageLevel' | 'energyLevel') => void;
  onUnlockMasterControl: () => void;
  onUnlockAlien: (alienId: string) => void;
  onUnlockBatchAliens: (count: number) => void;
  onUnlockAll10000: () => void;
  onUnlockEvolved: (alienId: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'core' | 'evolved' | 'aliens'>('core');
  const [alienEra, setAlienEra] = useState<'all' | EraId>('all');
  const [alienSearch, setAlienSearch] = useState('');
  const [alienPage, setAlienPage] = useState(0);
  const [evolvedPage, setEvolvedPage] = useState(0);
  const pageSize = 36;

  const unlockedSet = useMemo(() => new Set(save.unlockedAlienIds), [save.unlockedAlienIds]);
  const evolvedSet = useMemo(() => new Set(save.unlockedEvolvedIds), [save.unlockedEvolvedIds]);

  const codonPage = useMemo(
    () => getCodonPage(alienPage, pageSize, alienEra, alienSearch.replace(/^#/, '')),
    [alienPage, alienEra, alienSearch]
  );
  const alienTotalPages = Math.max(1, Math.ceil(codonPage.total / pageSize));

  const evolvedTotalPages = Math.max(1, Math.ceil(save.unlockedAlienIds.length / pageSize));
  const safeEvolvedPage = Math.min(evolvedPage, evolvedTotalPages - 1);
  const evolvedPageAliens = useMemo(() => {
    const ids = save.unlockedAlienIds.slice(safeEvolvedPage * pageSize, safeEvolvedPage * pageSize + pageSize);
    const list: AlienSpec[] = [];
    for (const id of ids) {
      const sp = getAlienById(id);
      if (sp) list.push(sp);
    }
    return list;
  }, [save.unlockedAlienIds, safeEvolvedPage]);

  const statRows: Array<['maxHpLevel' | 'damageLevel' | 'energyLevel', string, string]> = [
    ['maxHpLevel', 'Max Vitality', '+30 HP per level'],
    ['damageLevel', 'Attack Output', '+12% damage per level'],
    ['energyLevel', 'Omnitrix Capacitor', '+18 max energy per level'],
  ];

  const allUnlocked = save.unlockedAlienIds.length >= TOTAL_CODON_ALIENS;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 animate-modal-in">
      <div className="w-[min(1040px,96vw)] max-h-[88vh] flex flex-col rounded-2xl bg-[#0b1310] border border-white/15 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#a3e635]" />
              Omnitrix Upgrades & Codon Stream
            </h2>
            <p className="text-xs text-[#9cb5a5] font-mono-num mt-0.5">
              Available Balance: <span className="text-[#a3e635] font-bold">{save.dnaCores.toLocaleString()} DNA Cores</span>
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-white/8 hover:bg-white/16 text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-6 py-3 border-b border-white/10">
          <button
            onClick={() => setTab('core')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'core' ? 'bg-[#7cdb2e] text-[#07110a]' : 'bg-white/6 text-[#b6ccbe]'
            }`}
          >
            Core Upgrades & Master Control
          </button>
          <button
            onClick={() => setTab('evolved')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'evolved' ? 'bg-[#7cdb2e] text-[#07110a]' : 'bg-white/6 text-[#b6ccbe]'
            }`}
          >
            Evolved Abilities (R Key)
          </button>
          <button
            onClick={() => setTab('aliens')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'aliens' ? 'bg-[#7cdb2e] text-[#07110a]' : 'bg-white/6 text-[#b6ccbe]'
            }`}
          >
            Codon Stream ({save.unlockedAlienIds.length.toLocaleString()}/{TOTAL_CODON_ALIENS.toLocaleString()})
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {tab === 'core' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {statRows.map(([key, label, desc]) => {
                  const lvl = save.upgrades[key];
                  const cost = 80 + lvl * 55;
                  return (
                    <div key={key} className="p-4 rounded-xl bg-[#101c17] border border-white/10 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-white">{label}</span>
                          <span className="font-mono-num text-xs text-[#a3e635]">Lv {lvl}/10</span>
                        </div>
                        <p className="text-xs text-[#9cb5a5] mt-1">{desc}</p>
                        <div className="mt-3 h-1.5 rounded bg-white/10 overflow-hidden">
                          <div className="h-full bg-[#7cdb2e]" style={{ width: `${lvl * 10}%` }} />
                        </div>
                      </div>
                      <button
                        disabled={lvl >= 10 || save.dnaCores < cost}
                        onClick={() => onUpgradeStat(key)}
                        className="w-full py-2 rounded-lg bg-[#7cdb2e] text-[#07110a] font-bold text-xs disabled:opacity-40 cursor-pointer"
                      >
                        {lvl >= 10 ? 'Max Level' : `Upgrade (${cost} Cores)`}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="p-5 rounded-xl bg-[#14251c] border border-[#7cdb2e]/40 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">Master Control</h3>
                  <p className="text-xs text-[#cde0d4] mt-1">
                    Eliminates Omnitrix timeout energy drain completely — stay transformed infinitely and switch aliens mid-combo!
                  </p>
                </div>
                {save.upgrades.masterControl ? (
                  <span className="px-4 py-2 rounded-lg bg-[#7cdb2e]/20 text-[#bef264] font-bold text-xs">
                    Active
                  </span>
                ) : (
                  <button
                    disabled={save.dnaCores < 600}
                    onClick={onUnlockMasterControl}
                    className="px-5 py-2.5 rounded-lg bg-[#7cdb2e] text-[#07110a] font-bold text-xs disabled:opacity-40 cursor-pointer"
                  >
                    Unlock Master Control (600 Cores)
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'evolved' && (
            <div className="space-y-4">
              {evolvedTotalPages > 1 && (
                <div className="flex items-center justify-between text-xs font-mono-num text-[#9cb5a5]">
                  <span>
                    Showing {safeEvolvedPage * pageSize + 1}–{Math.min(save.unlockedAlienIds.length, (safeEvolvedPage + 1) * pageSize)} of {save.unlockedAlienIds.length.toLocaleString()} unlocked forms
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={safeEvolvedPage <= 0}
                      onClick={() => setEvolvedPage((p) => Math.max(0, p - 1))}
                      className="p-1.5 rounded bg-white/8 disabled:opacity-35 text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span>{safeEvolvedPage + 1}/{evolvedTotalPages}</span>
                    <button
                      disabled={safeEvolvedPage >= evolvedTotalPages - 1}
                      onClick={() => setEvolvedPage((p) => Math.min(evolvedTotalPages - 1, p + 1))}
                      className="p-1.5 rounded bg-white/8 disabled:opacity-35 text-white cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {evolvedPageAliens.map((a) => {
                  const owned = evolvedSet.has(a.id);
                  const cost = a.abilities.evolved.unlockCost ?? 120;
                  return (
                    <div key={a.id} className="p-3.5 rounded-xl bg-[#101c17] border border-white/10 flex flex-col justify-between gap-2.5">
                      <div className="flex items-start gap-2.5">
                        <AlienEmblem alien={a} size={38} />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-white truncate">{a.name}</div>
                          <div className="text-xs text-[#a3e635] truncate">{a.abilities.evolved.name}</div>
                          <p className="text-[11px] text-[#9cb5a5] mt-0.5 line-clamp-2">{a.abilities.evolved.description}</p>
                        </div>
                      </div>
                      <button
                        disabled={owned || save.dnaCores < cost}
                        onClick={() => onUnlockEvolved(a.id)}
                        className="w-full py-1.5 rounded-lg bg-[#7cdb2e] text-[#07110a] font-bold text-xs disabled:opacity-40 cursor-pointer"
                      >
                        {owned ? 'Unlocked (Press R)' : `Unlock (${cost} Cores)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'aliens' && (
            <div className="space-y-4">
              {/* Codon Stream Batch Unlock Banner */}
              <div className="p-4 rounded-xl bg-[#13241a] border border-[#7cdb2e]/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-lg font-bold text-white">
                    Primus Codon Stream · {TOTAL_CODON_ALIENS.toLocaleString()} Playable Forms
                  </div>
                  <p className="text-xs text-[#b7d0bf]">
                    Decode random DNA samples or activate Ben 10,000 Mode to unlock all {TOTAL_CODON_ALIENS.toLocaleString()} forms for Custom Playlists and the 3D Museum.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    disabled={allUnlocked || save.dnaCores < 150}
                    onClick={() => onUnlockBatchAliens(10)}
                    className="px-3.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 text-white font-semibold text-xs disabled:opacity-40 cursor-pointer"
                  >
                    Decode 10 Random (150 Cores)
                  </button>
                  <button
                    disabled={allUnlocked}
                    onClick={onUnlockAll10000}
                    className="px-4 py-2 rounded-lg bg-[#7cdb2e] hover:bg-[#91e845] text-[#07110a] font-bold text-xs disabled:opacity-40 cursor-pointer"
                  >
                    {allUnlocked ? 'All 10,000 Unlocked' : 'Unlock All 10,000 (Ben 10,000 Mode)'}
                  </button>
                </div>
              </div>

              {/* Filter & Pagination Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(['all', 'classic', 'alien_force', 'ultimate_alien', 'omniverse'] as const).map((era) => (
                    <button
                      key={era}
                      onClick={() => {
                        setAlienEra(era);
                        setAlienPage(0);
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        alienEra === era ? 'bg-white/20 text-white' : 'bg-white/6 text-[#9cb5a5] hover:text-white'
                      }`}
                    >
                      {era === 'all' ? 'All Eras' : ERA_LABELS[era]}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#8ea697] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={alienSearch}
                      onChange={(e) => {
                        setAlienSearch(e.target.value);
                        setAlienPage(0);
                      }}
                      placeholder="Name, species, or #1–10000..."
                      className="pl-8 pr-3 py-1.5 w-52 rounded-lg bg-white/6 border border-white/15 text-xs text-white focus:outline-none focus:border-[#7cdb2e]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-mono-num text-[#9cb5a5]">
                    <span>
                      {Math.min(alienPage + 1, alienTotalPages)}/{alienTotalPages}
                    </span>
                    <button
                      disabled={alienPage <= 0}
                      onClick={() => setAlienPage((p) => Math.max(0, p - 1))}
                      className="p-1.5 rounded bg-white/8 disabled:opacity-35 text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={alienPage >= alienTotalPages - 1}
                      onClick={() => setAlienPage((p) => Math.min(alienTotalPages - 1, p + 1))}
                      className="p-1.5 rounded bg-white/8 disabled:opacity-35 text-white cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {codonPage.items.map((a) => {
                  const unlocked = unlockedSet.has(a.id);
                  return (
                    <div key={a.id} className="p-2.5 rounded-xl bg-[#101c17] border border-white/10 flex flex-col items-center gap-1.5 text-center">
                      <AlienEmblem alien={a} size={38} locked={!unlocked} />
                      <div className="font-bold text-[11px] text-white truncate w-full">{a.name}</div>
                      <div className="text-[10px] text-[#9cb5a5] truncate w-full">{ERA_LABELS[a.era]}</div>
                      {unlocked ? (
                        <span className="text-[10px] font-bold text-[#a3e635]">Unlocked</span>
                      ) : (
                        <button
                          disabled={save.dnaCores < a.unlockCost}
                          onClick={() => onUnlockAlien(a.id)}
                          className="w-full py-1 rounded bg-[#7cdb2e] text-[#07110a] font-bold text-[10px] disabled:opacity-40 cursor-pointer"
                        >
                          Unlock ({a.unlockCost})
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
