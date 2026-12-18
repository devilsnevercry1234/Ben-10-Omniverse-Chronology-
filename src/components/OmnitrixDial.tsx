import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { getAlienById } from '../data/codonStream';
import type { GameSaveData } from '../data/types';
import { audioEngine } from '../game/audio';
import { getActivePlaylist, getAllAvailablePlaylists } from '../game/save';
import { AlienEmblem, OmnitrixLogo } from './AlienEmblem';

interface OmnitrixDialProps {
  save: GameSaveData;
  activeAlienId: string | null;
  onSelectAlien: (alienId: string | null) => void;
  onSelectPlaylist: (playlistId: string) => void;
  onClose: () => void;
}

export function OmnitrixDial({
  save,
  activeAlienId,
  onSelectAlien,
  onSelectPlaylist,
  onClose,
}: OmnitrixDialProps) {
  const activePlaylist = getActivePlaylist(save);
  const allPlaylists = getAllAvailablePlaylists(save).filter(
    (p) => p.isCustom || save.unlockedPlaylistIds.includes(p.id)
  );
  const [hoverId, setHoverId] = useState<string | null>(activeAlienId ?? activePlaylist.alienIds[0]);
  const hovered = hoverId ? getAlienById(hoverId) : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 animate-modal-in"
      onClick={onClose}
    >
      <div
        className="relative w-[min(560px,94vw)] flex flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Playlist quick switch */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {allPlaylists.map((pl) => (
            <button
              key={pl.id}
              onClick={() => {
                audioEngine.playDialClick();
                onSelectPlaylist(pl.id);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                pl.id === activePlaylist.id
                  ? 'bg-[#7cdb2e] text-[#07110a]'
                  : 'bg-[#101a15] text-[#b4ccb9] border border-white/15 hover:border-[#7cdb2e]/60'
              }`}
            >
              {pl.name}
            </button>
          ))}
        </div>

        {/* Radial 10-Alien Dial Ring */}
        <div className="relative w-[360px] h-[360px] sm:w-[410px] sm:h-[410px] flex items-center justify-center">
          <div className="absolute inset-4 rounded-full border-2 border-[#7cdb2e]/45 bg-[#08100c]/92 shadow-2xl" />
          <div className="absolute inset-16 rounded-full border border-[#7cdb2e]/25" />

          {/* Center Core */}
          <button
            onClick={() => {
              onSelectAlien(null);
              onClose();
            }}
            className="relative z-10 flex flex-col items-center justify-center w-28 h-28 rounded-full bg-[#0c1610] border-2 border-[#7cdb2e] hover:scale-105 transition-transform cursor-pointer"
          >
            <OmnitrixLogo className="w-12 h-12" />
            <span className="mt-1 text-[10px] font-bold text-[#bef264] tracking-wide">
              {activeAlienId ? 'Revert' : 'Ben'}
            </span>
          </button>

          {/* 10 Alien Slots */}
          {activePlaylist.alienIds.slice(0, 10).map((alienId, idx) => {
            const alien = getAlienById(alienId);
            if (!alien) return null;
            const unlocked = save.unlockedAlienIds.includes(alienId);
            const isCurrent = alienId === activeAlienId;
            const angle = (idx / 10) * Math.PI * 2 - Math.PI / 2;
            const r = 148;
            const x = Math.cos(angle) * r;
            const y = Math.sin(angle) * r;

            return (
              <button
                key={`${alienId}-${idx}`}
                onMouseEnter={() => {
                  setHoverId(alienId);
                  audioEngine.playDialClick();
                }}
                onClick={() => {
                  if (!unlocked) return;
                  onSelectAlien(alienId);
                  onClose();
                }}
                style={{
                  transform: `translate(${x}px, ${y}px)`,
                }}
                className={`absolute flex flex-col items-center justify-center w-16 h-16 rounded-full border-2 transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-[#1a3122] border-[#a3e635] scale-110'
                    : unlocked
                    ? 'bg-[#0e1813] border-white/25 hover:border-[#7cdb2e] hover:scale-105'
                    : 'bg-[#0b100e] border-white/10 opacity-50 cursor-not-allowed'
                }`}
              >
                <AlienEmblem alien={alien} size={42} locked={!unlocked} />
                {!unlocked && (
                  <Lock className="w-3 h-3 text-amber-400 absolute bottom-1 right-1" />
                )}
                <span className="font-mono-num text-[9px] text-white/75 absolute -top-2 bg-[#0b1410] px-1 rounded border border-white/15">
                  {idx === 9 ? 0 : idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* Hovered alien readout */}
        <div className="w-full rounded-xl bg-[#0c1511]/95 border border-white/15 p-3 flex items-center justify-between gap-3">
          {hovered ? (
            <div className="flex items-center gap-3">
              <AlienEmblem
                alien={hovered}
                size={40}
                locked={!save.unlockedAlienIds.includes(hovered.id)}
              />
              <div>
                <div className="font-display font-bold text-white leading-none">
                  {hovered.name}
                  <span className="ml-2 text-xs font-normal text-[#9ab3a3]">
                    {hovered.species}
                  </span>
                </div>
                <div className="text-xs text-[#9cb5a5] mt-1">
                  {hovered.role} · {hovered.abilities.primary.name} / {hovered.abilities.ultimate.name}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#9cb5a5]">Select a transformation</div>
          )}
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/8 text-white hover:bg-white/16 cursor-pointer"
            aria-label="Close dial"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
