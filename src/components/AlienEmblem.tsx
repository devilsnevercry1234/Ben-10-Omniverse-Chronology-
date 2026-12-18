import type { AlienSpec } from '../data/types';

export function OmnitrixLogo({ className = 'w-8 h-8', color = '#7cdb2e' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#0d1410" stroke="#d9e3dc" strokeWidth="6" />
      <circle cx="50" cy="50" r="36" fill="#070c09" stroke="#24332a" strokeWidth="2" />
      <polygon points="22,20 78,20 55,50 78,80 22,80 45,50" fill={color} />
      <polygon points="14,32 36,50 14,68" fill="#0a100c" />
      <polygon points="86,32 64,50 86,68" fill="#0a100c" />
    </svg>
  );
}

export function AlienEmblem({
  alien,
  size = 40,
  locked = false,
}: {
  alien: AlienSpec;
  size?: number;
  locked?: boolean;
}) {
  const c = locked ? '#4b5563' : alien.visual.emissive;
  const p = locked ? '#1f2937' : alien.visual.primary;
  const a = alien.visual.archetype;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="#0b120e" stroke={c} strokeWidth="2.5" strokeOpacity={locked ? 0.45 : 0.9} />
      {a === 'fire' && (
        <path d="M32 10 L41 24 L37 28 L44 38 C44 46 39 52 32 52 C25 52 20 46 20 38 L27 28 L23 24 Z" fill={c} />
      )}
      {a === 'brute' && (
        <>
          <rect x="20" y="20" width="24" height="24" rx="5" fill={p} stroke={c} strokeWidth="2" />
          <rect x="10" y="22" width="8" height="18" rx="3" fill={c} />
          <rect x="46" y="22" width="8" height="18" rx="3" fill={c} />
        </>
      )}
      {a === 'crystal' && (
        <polygon points="32,9 48,26 42,52 22,52 16,26" fill={c} stroke={p} strokeWidth="2" />
      )}
      {a === 'speedster' && (
        <path d="M12 42 L34 18 L52 18 L36 32 L50 32 L22 50 L28 38 Z" fill={c} />
      )}
      {a === 'cosmic' && (
        <>
          <circle cx="32" cy="32" r="14" fill="#070710" stroke={c} strokeWidth="2.2" />
          <path d="M32 12 L35 28 L50 32 L35 36 L32 52 L29 36 L14 32 L29 28 Z" fill={c} />
        </>
      )}
      {a === 'electric' && (
        <polygon points="36,10 18,35 30,35 26,54 46,28 34,28" fill={c} />
      )}
      {a === 'ghost' && (
        <path d="M32 12 C21 12 17 22 17 34 L17 49 L25 43 L32 50 L39 43 L47 49 L47 34 C47 22 43 12 32 12 Z" fill={p} stroke={c} strokeWidth="2" />
      )}
      {a === 'roller' || a === 'turtle' ? (
        <>
          <circle cx="32" cy="32" r="18" fill={p} stroke={c} strokeWidth="2.5" />
          <path d="M14 32 Q32 18 50 32 Q32 46 14 32 Z" fill={c} fillOpacity="0.55" />
        </>
      ) : null}
      {!['fire', 'brute', 'crystal', 'speedster', 'cosmic', 'electric', 'ghost', 'roller', 'turtle'].includes(a) && (
        <>
          <polygon points="32,12 48,24 44,46 32,52 20,46 16,24" fill={p} stroke={c} strokeWidth="2.2" />
          <circle cx="32" cy="30" r="6" fill={c} />
        </>
      )}
    </svg>
  );
}
