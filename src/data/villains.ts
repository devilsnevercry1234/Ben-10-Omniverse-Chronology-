import type { BossSpec, EraId } from './types';

type Archetype = BossSpec['archetype'];

interface VillainSeed {
  id: string;
  name: string;
  title: string;
  era: EraId;
  primary: string;
  secondary: string;
  accent: string;
  emissive: string;
  archetype: Archetype;
  pitch: number;
  intro: string;
  phase: string;
  defeat: string;
}

const CORE_VILLAINS: VillainSeed[] = [
  // ================= CLASSIC ERA (30) =================
  { id: 'vilgax_drone_prime', name: 'Goliath Sentry', title: 'Vilgax Vanguard Mech', era: 'classic', primary: '#2d3748', secondary: '#111827', accent: '#ef4444', emissive: '#ff3b30', archetype: 'warlord', pitch: 0.55, intro: 'Target acquired. Retrieving Omnitrix.', phase: 'Shields overloading! Engaging heavy cannons!', defeat: 'System failure...' },
  { id: 'dr_animo', name: 'Dr. Animo', title: 'Transmodulator Genius', era: 'classic', primary: '#4b5563', secondary: '#65a30d', accent: '#facc15', emissive: '#a3e635', archetype: 'scientist', pitch: 1.08, intro: 'Behold evolutionary genius! My mutants shall crush you!', phase: 'Transmodulator at maximum output!', defeat: 'My brilliant research—ruined again!' },
  { id: 'rojo', name: 'Rojo', title: 'Cyber-Drone Outlaw', era: 'classic', primary: '#7f1d1d', secondary: '#1f2937', accent: '#f97316', emissive: '#ef4444', archetype: 'hunter', pitch: 1.15, intro: 'This alien armor makes me unstoppable, kid!', phase: 'Booster drones firing full blast!', defeat: 'No! My suit!' },
  { id: 'kraab', name: 'Kraab', title: 'Crustacean Bounty Hunter', era: 'classic', primary: '#b45309', secondary: '#292524', accent: '#facc15', emissive: '#fb923c', archetype: 'hunter', pitch: 0.62, intro: 'The bounty on the Omnitrix pays handsomely.', phase: 'Plasma pincers unlocked!', defeat: 'Impossible... my shell!' },
  { id: 'sixsix', name: 'SixSix', title: 'Sotoraggian Mercenary', era: 'classic', primary: '#4c1d95', secondary: '#18181b', accent: '#22c55e', emissive: '#a855f7', archetype: 'hunter', pitch: 0.85, intro: 'SixSix speaks only through firepower!', phase: 'Deploying full arsenal!', defeat: 'Retreating to orbit!' },
  { id: 'tetrax_test', name: 'Hoverboard Raider', title: 'Petropian Duelist Drone', era: 'classic', primary: '#0f766e', secondary: '#134e4a', accent: '#5eead4', emissive: '#2dd4bf', archetype: 'warlord', pitch: 0.72, intro: 'Show me if you deserve the Omnitrix!', phase: 'Crystal resonance engaged!', defeat: 'Well fought, Ben Tennyson.' },
  { id: 'zombozo', name: 'Zombozo', title: 'Circus Fear Master', era: 'classic', primary: '#f8fafc', secondary: '#7e22ce', accent: '#ef4444', emissive: '#d946ef', archetype: 'corrupted', pitch: 1.02, intro: 'Step right up! Your fear feeds my show!', phase: 'Psyclown machine at maximum terror!', defeat: 'The curtain falls...' },
  { id: 'acid_breath', name: 'Acid Breath', title: 'Circus Freak', era: 'classic', primary: '#3f6212', secondary: '#1a2e05', accent: '#a3e635', emissive: '#84cc16', archetype: 'mutant', pitch: 0.74, intro: 'Hope you don’t mind a little acid bath!', phase: 'Corrosive mist expanding!', defeat: 'Gah... neutralized!' },
  { id: 'frightwig', name: 'Frightwig', title: 'Circus Freak', era: 'classic', primary: '#ea580c', secondary: '#1c1917', accent: '#facc15', emissive: '#fb923c', archetype: 'hunter', pitch: 1.25, intro: 'Let’s see if your hair can take a whipping!', phase: 'Iron braids spinning full speed!', defeat: 'Bad hair day!' },
  { id: 'thumbskull', name: 'Thumbskull', title: 'Circus Freak', era: 'classic', primary: '#52525b', secondary: '#18181b', accent: '#dc2626', emissive: '#f87171', archetype: 'mutant', pitch: 0.56, intro: 'I’ll squash you flat like a bug!', phase: 'Maximum brute charge!', defeat: 'Ouch... my thumb!' },
  { id: 'kevin_11', name: 'Kevin 11', title: 'Mutant Amalgam', era: 'classic', primary: '#232024', secondary: '#b92622', accent: '#26b8a2', emissive: '#ff6a14', archetype: 'mutant', pitch: 0.78, intro: 'I’ve got ALL your powers in one body, Tennyson!', phase: 'Watch me kick it into overdrive!', defeat: 'No... this isn’t over!' },
  { id: 'hex', name: 'Hex', title: 'Master of Magic', era: 'classic', primary: '#7f1d1d', secondary: '#18181b', accent: '#f59e0b', emissive: '#ef4444', archetype: 'scientist', pitch: 0.64, intro: 'Bow before the Staff of Ages!', phase: 'Charms of Bezel combined!', defeat: 'Impossible magic!' },
  { id: 'charmcaster', name: 'Charmcaster', title: 'Ledgerdomain Sorceress', era: 'classic', primary: '#6b21a8', secondary: '#1e1b4b', accent: '#f472b6', emissive: '#e879f9', archetype: 'scientist', pitch: 1.28, intro: 'Let’s summon some stone golems to play!', phase: 'Mana storm rising!', defeat: 'You got lucky this time!' },
  { id: 'enoch', name: 'Enoch', title: 'Forever Knight Leader', era: 'classic', primary: '#94a3b8', secondary: '#1e293b', accent: '#ef4444', emissive: '#38bdf8', archetype: 'commander', pitch: 0.58, intro: 'Alien technology belongs to the Forever Knights!', phase: 'Deploying knight energy lance!', defeat: 'The Order will remember this!' },
  { id: 'clancy', name: 'Clancy', title: 'Insect Lord', era: 'classic', primary: '#365314', secondary: '#1c1917', accent: '#facc15', emissive: '#84cc16', archetype: 'mutant', pitch: 0.9, intro: 'My swarm obeys every command!', phase: 'Plague mutation active!', defeat: 'My beauties—scattered!' },
  { id: 'sublimino', name: 'Sublimino', title: 'Hypnotist Mastermind', era: 'classic', primary: '#312e81', secondary: '#1e1b4b', accent: '#fde047', emissive: '#818cf8', archetype: 'scientist', pitch: 0.98, intro: 'Look closely into the swinging watch...', phase: 'Mass hypnosis overload!', defeat: 'Snap out of it!' },
  { id: 'megawhatt_king', name: 'Nosideen Surge', title: 'Megawhatt Overlord', era: 'classic', primary: '#0f172a', secondary: '#16a34a', accent: '#a3e635', emissive: '#4ade80', archetype: 'chrono', pitch: 1.38, intro: 'Zzzap! Let’s crank up the voltage!', phase: 'Splitting into hyper-charge!', defeat: 'Out of juice...' },
  { id: 'kangaroo_kommando', name: 'Kangaroo Kommando', title: 'Armored Showman', era: 'classic', primary: '#92400e', secondary: '#1f2937', accent: '#facc15', emissive: '#f59e0b', archetype: 'hunter', pitch: 0.92, intro: 'Lights, camera, knockout!', phase: 'Jet boots engaged!', defeat: 'Cut! Print!' },
  { id: 'zsskayr', name: 'Zs’Skayr', title: 'High Ectonurite', era: 'classic', primary: '#2e1065', secondary: '#09090b', accent: '#e879f9', emissive: '#a855f7', archetype: 'corrupted', pitch: 0.48, intro: 'I am free from your Omnitrix, Ben Tennyson!', phase: 'Behold my true nightmare form!', defeat: 'The light... it burns!' },
  { id: 'dr_viktor', name: 'Dr. Viktor', title: 'Transylian General', era: 'classic', primary: '#1e293b', secondary: '#15803d', accent: '#a3e635', emissive: '#84cc16', archetype: 'warlord', pitch: 0.5, intro: 'All hail the return of Zs’Skayr!', phase: 'Teslatic lightning coils full power!', defeat: 'Corrodium reserves depleted!' },
  { id: 'yenaldooshi', name: 'Yenaldooshi', title: 'Loboan Alpha', era: 'classic', primary: '#475569', secondary: '#0f172a', accent: '#4ade80', emissive: '#22c55e', archetype: 'mutant', pitch: 0.54, intro: 'Graaaoh! Feel the lunar howl!', phase: 'Sonic muzzle roar!', defeat: 'Back to the night...' },
  { id: 'the_mummy', name: 'The Mummy', title: 'Thep Khufan Sentinel', era: 'classic', primary: '#a16207', secondary: '#292524', accent: '#22c55e', emissive: '#a3e635', archetype: 'corrupted', pitch: 0.65, intro: 'Wrapped in eternal corrodium!', phase: 'Bandage vortex unleashed!', defeat: 'Unraveled...' },
  { id: 'vulkanus', name: 'Vulkanus', title: 'Detrovite Weapons Dealer', era: 'classic', primary: '#9a3412', secondary: '#27272a', accent: '#facc15', emissive: '#f97316', archetype: 'warlord', pitch: 0.52, intro: 'My exo-suit crushes fools twice your size!', phase: 'Heavy mining cannons firing!', defeat: 'My suit! My priceless profit!' },
  { id: 'driscoll', name: 'Driscoll', title: 'Forever King', era: 'classic', primary: '#334155', secondary: '#b91c1c', accent: '#facc15', emissive: '#ef4444', archetype: 'commander', pitch: 0.56, intro: 'I am the Forever King! Kneel before the Negative 10!', phase: 'Sub-Energy reactor activated!', defeat: 'The Sub-Energy is lost!' },
  { id: 'negative_10_mech', name: 'Negative 10 Titan', title: 'Combined Vault Mech', era: 'classic', primary: '#1e1b4b', secondary: '#991b1b', accent: '#facc15', emissive: '#ef4444', archetype: 'warlord', pitch: 0.5, intro: 'Ten villains forged into one engine of destruction!', phase: 'Overdrive vault core online!', defeat: 'Negative 10 defeated!' },
  { id: 'krakken_alpha', name: 'Leviathan Kraken', title: 'Lake Monster Matriarch', era: 'classic', primary: '#115e59', secondary: '#042f2e', accent: '#38bdf8', emissive: '#2dd4bf', archetype: 'mutant', pitch: 0.45, intro: 'Roaaar! Protect the deep!', phase: 'Tidal fury unleashed!', defeat: 'Returning to the depths...' },
  { id: 'mutated_kevin_max', name: 'Kevin 11,000', title: 'Future Amalgam Monster', era: 'classic', primary: '#18181b', secondary: '#7c2d12', accent: '#f97316', emissive: '#ef4444', archetype: 'mutant', pitch: 0.46, intro: 'I absorbed ten thousand aliens in the Null Void!', phase: 'Future magma armor engaged!', defeat: 'How did you hold back?!' },
  { id: 'eon_classic', name: 'Eon (Chronian)', title: 'Time Marauder', era: 'classic', primary: '#1e1b4b', secondary: '#6b21a8', accent: '#e879f9', emissive: '#d946ef', archetype: 'chrono', pitch: 0.62, intro: 'The Hands of Armageddon will open my era!', phase: 'Chrono-beam charging!', defeat: 'My timeline collapses!' },
  { id: 'vilgax_cyber', name: 'Vilgax (Cybernetic)', title: 'Conqueror Enforcer', era: 'classic', primary: '#1e293b', secondary: '#14532d', accent: '#ef4444', emissive: '#ef4444', archetype: 'warlord', pitch: 0.44, intro: 'Give me the Omnitrix and spare your planet!', phase: 'Steroid injectors maxed!', defeat: 'I will return for you!' },
  { id: 'vilgax_classic', name: 'Vilgax (Classic Apex)', title: 'Master of Chimean Fleet', era: 'classic', primary: '#263829', secondary: '#18181b', accent: '#dc2626', emissive: '#ff2e00', archetype: 'warlord', pitch: 0.42, intro: 'At long last, Tennyson—no more tricks!', phase: 'Behold true galactic might!', defeat: 'This victory is temporary!' },

  // ================= ALIEN FORCE ERA (30) =================
  { id: 'dnalien_alpha', name: 'DNAlien Alpha', title: 'Xenocite Swarm Leader', era: 'alien_force', primary: '#cbd5e1', secondary: '#334155', accent: '#38bdf8', emissive: '#0ea5e9', archetype: 'mutant', pitch: 0.88, intro: 'For the Highbreed empire!', phase: 'Slime barrage active!', defeat: 'Xenocite dislodged...' },
  { id: 'highbreed_scout', name: 'Highbreed Sentinel', title: 'Weather Tower Warden', era: 'alien_force', primary: '#f1f5f9', secondary: '#4c1d95', accent: '#ef4444', emissive: '#a855f7', archetype: 'commander', pitch: 0.54, intro: 'Impure species shall be purged!', phase: 'Atmospheric chill rising!', defeat: 'Tower failing!' },
  { id: 'darkstar', name: 'Michael Morningstar', title: 'Darkstar', era: 'alien_force', primary: '#18181b', secondary: '#ca8a04', accent: '#facc15', emissive: '#eab308', archetype: 'corrupted', pitch: 0.84, intro: 'Your lovely Omnitrix energy is mine!', phase: 'Dark energy wings expanding!', defeat: 'My radiance... fading!' },
  { id: 'ssserpent', name: 'Ssserpent', title: 'Serpentine Mercenary', era: 'alien_force', primary: '#15803d', secondary: '#052e16', accent: '#a3e635', emissive: '#4ade80', archetype: 'mutant', pitch: 0.96, intro: 'Ssstep into my venom coil!', phase: 'Hypersonic fang strike!', defeat: 'Ssslithering out...' },
  { id: 'albedo_af', name: 'Albedo', title: 'Red Ultimatrix Rival', era: 'alien_force', primary: '#991b1b', secondary: '#18181b', accent: '#ef4444', emissive: '#ff3b30', archetype: 'scientist', pitch: 0.96, intro: 'I built a superior copy of Azmuth’s watch!', phase: 'Red transformation surge!', defeat: 'No! My Galvan intellect!' },
  { id: 'sunder', name: 'Sunder', title: 'Dimensional Bounty Hunter', era: 'alien_force', primary: '#334155', secondary: '#0f172a', accent: '#38bdf8', emissive: '#7dd3fc', archetype: 'hunter', pitch: 0.66, intro: 'My energy axe slices through dimensions!', phase: 'Phase glider bombardment!', defeat: 'Dropped my axe!' },
  { id: 'sevenseven', name: 'SevenSeven', title: 'Sotoraggian Elite', era: 'alien_force', primary: '#581c87', secondary: '#1e1b4b', accent: '#facc15', emissive: '#c084fc', archetype: 'hunter', pitch: 0.8, intro: 'Twice the firepower of SixSix!', phase: 'Orbital laser lock!', defeat: 'Contract canceled!' },
  { id: 'elena_validus', name: 'Elena Validus', title: 'Nanochip Queen', era: 'alien_force', primary: '#0f172a', secondary: '#475569', accent: '#38bdf8', emissive: '#06b6d4', archetype: 'corrupted', pitch: 1.24, intro: 'The swarm will never let you go, Ben!', phase: 'Millions of chips converging!', defeat: 'Hive link broken...' },
  { id: 'highbreed_cmd', name: 'Highbreed Commander', title: 'Arbiter of Purity', era: 'alien_force', primary: '#e5e7eb', secondary: '#4c1d95', accent: '#ef4444', emissive: '#a855f7', archetype: 'commander', pitch: 0.52, intro: 'Primitive creature! Witness perfection!', phase: 'Deploying Highbreed claw fury!', defeat: 'Our empire... defeated!' },
  { id: 'forever_duke', name: 'Forever Duke', title: 'Dragon Hunter', era: 'alien_force', primary: '#64748b', secondary: '#0f172a', accent: '#f97316', emissive: '#ef4444', archetype: 'commander', pitch: 0.6, intro: 'This lance slays even star dragons!', phase: 'Charging plasma halberd!', defeat: 'Impossible valor!' },
  { id: 'jarek_tech', name: 'Vulkanus (AF Rig)', title: 'Baby-Suit Tycoon', era: 'alien_force', primary: '#c2410c', secondary: '#1f2937', accent: '#fde047', emissive: '#f97316', archetype: 'warlord', pitch: 0.64, intro: 'Pay up or get pulverized!', phase: 'Taydenite turret barrage!', defeat: 'My taydenite!' },
  { id: 'simian', name: 'Simian', title: 'Arachnichimp Conman', era: 'alien_force', primary: '#1d4ed8', secondary: '#0f172a', accent: '#ef4444', emissive: '#60a5fa', archetype: 'hunter', pitch: 1.06, intro: 'Nothing personal—just business!', phase: 'Web ambush frenzy!', defeat: 'Hey, watch the fur!' },
  { id: 'argit_mob', name: 'Argit & Tech Enforcer', title: 'Quill-Firing Hustler', era: 'alien_force', primary: '#44403c', secondary: '#ca8a04', accent: '#facc15', emissive: '#eab308', archetype: 'mutant', pitch: 1.12, intro: 'Wait, wait—let’s make a deal first!', phase: 'Sleeping quill volley!', defeat: 'Okay okay, you win!' },
  { id: 'atrocian_mech', name: 'Techadon Inspector', title: 'Weapons Factory Core', era: 'alien_force', primary: '#334155', secondary: '#1e293b', accent: '#f59e0b', emissive: '#facc15', archetype: 'warlord', pitch: 0.68, intro: 'Adaptive combat model deployed.', phase: 'Upgrading plating to Mk.II!', defeat: 'Blueprint compromised.' },
  { id: 'psyphon_af', name: 'Psyphon', title: 'Herald of Vilgax', era: 'alien_force', primary: '#1f2937', secondary: '#991b1b', accent: '#f97316', emissive: '#ef4444', archetype: 'corrupted', pitch: 0.82, intro: 'Master Vilgax demands your surrender!', phase: 'Energy amplifier maxed!', defeat: 'Forgive me, master!' },
  { id: 'incursean_vanguard', name: 'Commander Raff', title: 'Incursean Fleet Officer', era: 'alien_force', primary: '#166534', secondary: '#1f2937', accent: '#a3e635', emissive: '#22c55e', archetype: 'commander', pitch: 0.9, intro: 'Prepare to bow to Emperor Milleous!', phase: 'Orbital drop barrage!', defeat: 'Retreat to the cruiser!' },
  { id: 'charmcaster_af', name: 'Charmcaster (AF)', title: 'Adept of Mana', era: 'alien_force', primary: '#7e22ce', secondary: '#312e81', accent: '#f472b6', emissive: '#e879f9', archetype: 'scientist', pitch: 1.24, intro: 'My magic crushes alien tricks!', phase: 'Summoning Alpha Golem!', defeat: 'This isn’t finished!' },
  { id: 'hex_af', name: 'Hex (AF)', title: 'Keeper of Charms', era: 'alien_force', primary: '#991b1b', secondary: '#09090b', accent: '#facc15', emissive: '#ef4444', archetype: 'scientist', pitch: 0.6, intro: 'Absolute power belongs to Hex!', phase: 'Arcane shield surge!', defeat: 'My runes shattered!' },
  { id: 'zsskayr_af', name: 'Zs’Skayr (Reborn)', title: 'Ectonurite Sovereign', era: 'alien_force', primary: '#3b0764', secondary: '#18181b', accent: '#d946ef', emissive: '#a855f7', archetype: 'corrupted', pitch: 0.46, intro: 'Even Vilgax cannot contain my darkness!', phase: 'Shadow possession wave!', defeat: 'No! Not daylight!' },
  { id: 'highbreed_supreme', name: 'Highbreed General', title: 'Augment Fleet Chief', era: 'alien_force', primary: '#e2e8f0', secondary: '#6b21a8', accent: '#ef4444', emissive: '#c084fc', archetype: 'commander', pitch: 0.5, intro: 'The galaxy burns by Highbreed decree!', phase: 'Jumpgate overload!', defeat: 'We were... wrong...' },
  { id: 'vilgax_af', name: 'Vilgax (Conqueror)', title: 'Absorber of Ten Worlds', era: 'alien_force', primary: '#1f2937', secondary: '#b91c1c', accent: '#22c55e', emissive: '#ef4444', archetype: 'warlord', pitch: 0.42, intro: 'I have conquered ten worlds! Kneel, Tennyson!', phase: 'Shield of Ziegel activated!', defeat: 'How do you keep winning?!' },

  // ================= ULTIMATE ALIEN ERA (30) =================
  { id: 'aggregor', name: 'Aggregor', title: 'Osmosian Energy Hunter', era: 'ultimate_alien', primary: '#3f2e3a', secondary: '#b45309', accent: '#10b981', emissive: '#f59e0b', archetype: 'hunter', pitch: 0.56, intro: 'The Andromeda power belongs to me!', phase: 'Wait till you face all five elements!', defeat: 'Map of Infinity... lost!' },
  { id: 'ultimate_aggregor', name: 'Ultimate Aggregor', title: 'Andromeda Amalgam', era: 'ultimate_alien', primary: '#7c2d12', secondary: '#1e293b', accent: '#38bdf8', emissive: '#f97316', archetype: 'mutant', pitch: 0.48, intro: 'I am invincible! Five aliens as one!', phase: 'Reactor furnace overdrive!', defeat: 'Impossible power surge!' },
  { id: 'captain_nemesis', name: 'Captain Nemesis', title: 'Armored Celebrity Rival', era: 'ultimate_alien', primary: '#1e3a8a', secondary: '#94a3b8', accent: '#38bdf8', emissive: '#60a5fa', archetype: 'warlord', pitch: 0.78, intro: 'There’s only room for ONE hero here!', phase: 'Nano-shield overload!', defeat: 'The cameras... stop filming!' },
  { id: 'zombozo_ua', name: 'Zombozo (UA)', title: 'Nightmare Ringmaster', era: 'ultimate_alien', primary: '#f1f5f9', secondary: '#581c87', accent: '#dc2626', emissive: '#d946ef', archetype: 'corrupted', pitch: 0.98, intro: 'I brought back your worst nightmares!', phase: 'Circus dome collapse!', defeat: 'Encore canceled!' },
  { id: 'inspector_13', name: 'Inspector 13', title: 'Techadon Master', era: 'ultimate_alien', primary: '#475569', secondary: '#ca8a04', accent: '#facc15', emissive: '#eab308', archetype: 'scientist', pitch: 0.72, intro: 'Scanning Omnitrix blueprints for production.', phase: 'Weapon matrix spinning!', defeat: 'Data corrupted!' },
  { id: 'sir_george', name: 'Sir George', title: 'First Forever Knight', era: 'ultimate_alien', primary: '#94a3b8', secondary: '#0f172a', accent: '#38bdf8', emissive: '#bae6fd', archetype: 'commander', pitch: 0.54, intro: 'I wield Ascalon, blade of starfire!', phase: 'Ascalon energy arc!', defeat: 'You possess a true knight’s heart.' },
  { id: 'diagon', name: 'Diagon', title: 'Extra-Dimensional Tyrant', era: 'ultimate_alien', primary: '#450a0a', secondary: '#7f1d1d', accent: '#ef4444', emissive: '#ff2e00', archetype: 'chrono', pitch: 0.38, intro: 'A hundred dimensions kneel before Diagon!', phase: 'Esoterica storm consuming all!', defeat: 'Impossible! A mortal!' },
  { id: 'lucubra_prime', name: 'Lucubra Prime', title: 'Mind-Controlling Parasite', era: 'ultimate_alien', primary: '#7f1d1d', secondary: '#1c1917', accent: '#f97316', emissive: '#ef4444', archetype: 'corrupted', pitch: 0.65, intro: 'Your mind serves Diagon now!', phase: 'Telepathic rift expanding!', defeat: 'Severed!' },
  { id: 'ultimate_kevin', name: 'Ultimate Kevin', title: 'Overloaded Osmosian', era: 'ultimate_alien', primary: '#1f2937', secondary: '#7c3aed', accent: '#22c55e', emissive: '#c084fc', archetype: 'mutant', pitch: 0.58, intro: 'I absorbed EVERY alien you’ve got, Ben!', phase: 'More power! ALL THE POWER!', defeat: 'Ben... I’m sorry...' },
  { id: 'pandor_ua', name: 'P’andor', title: 'Uncontained Reactor', era: 'ultimate_alien', primary: '#dc2626', secondary: '#1c1917', accent: '#facc15', emissive: '#ff6a00', archetype: 'corrupted', pitch: 0.6, intro: 'Radiate! Burn! Consume!', phase: 'Supercritical blast!', defeat: 'Sealed back inside!' },
  { id: 'vilgax_diagon', name: 'Vilgax (Diagon Power)', title: 'Herald of the Flame', era: 'ultimate_alien', primary: '#7f1d1d', secondary: '#18181b', accent: '#facc15', emissive: '#ff4500', archetype: 'warlord', pitch: 0.4, intro: 'I absorbed Diagon’s power itself!', phase: 'Dimensional flame surge!', defeat: 'Ascalon... stripped me bare!' },
  { id: 'eon_ua', name: 'Eon (Ultimate)', title: 'Timeline Destroyer', era: 'ultimate_alien', primary: '#312e81', secondary: '#18181b', accent: '#e879f9', emissive: '#a855f7', archetype: 'chrono', pitch: 0.58, intro: 'Every alternate Ben falls before me!', phase: 'Temporal erasure wave!', defeat: 'Timeline snapped!' },
  { id: 'albedo_ultimate', name: 'Ultimate Albedo', title: 'Supreme Red Ultimatrix', era: 'ultimate_alien', primary: '#b91c1c', secondary: '#111827', accent: '#fca5a5', emissive: '#ef4444', archetype: 'scientist', pitch: 0.9, intro: 'Evolution favors the red Ultimatrix!', phase: 'Hyper-evolved barrage!', defeat: 'Azmuth will pay!' },
  { id: 'charmcaster_ua', name: 'Charmcaster (Queen)', title: 'Ruler of Ledgerdomain', era: 'ultimate_alien', primary: '#581c87', secondary: '#450a0a', accent: '#f472b6', emissive: '#e879f9', archetype: 'scientist', pitch: 1.2, intro: 'Alpha Rune, grant me absolute magic!', phase: 'Soul extraction field!', defeat: 'My kingdom...' },
  { id: 'addwaitya', name: 'Addwaitya', title: 'Geochelone Sorcerer', era: 'ultimate_alien', primary: '#365314', secondary: '#1e1b4b', accent: '#f472b6', emissive: '#a855f7', archetype: 'chrono', pitch: 0.48, intro: 'All mana belongs to Addwaitya!', phase: 'Runic turtle storm!', defeat: 'Impossible magic!' },

  // ================= OMNIVERSE ERA (30) =================
  { id: 'khyber', name: 'Khyber', title: 'The Huntsman', era: 'omniverse', primary: '#292524', secondary: '#4d7c0f', accent: '#dc2626', emissive: '#ef4444', archetype: 'hunter', pitch: 0.48, intro: 'The Omnitrix makes the finest trophy!', phase: 'Nemetrix predator engaged!', defeat: 'The prey bites back...' },
  { id: 'malware', name: 'Malware', title: 'Corrupted Mechamorph', era: 'omniverse', primary: '#111114', secondary: '#dc2626', accent: '#ff6a14', emissive: '#ef4444', archetype: 'corrupted', pitch: 0.5, intro: 'I am evolution! Give me the Omnitrix!', phase: 'Crimson tachyon core firing!', defeat: 'Circuitry crumbling...' },
  { id: 'dr_psychobos', name: 'Dr. Psychobos', title: 'Nemetrix Architect', era: 'omniverse', primary: '#c2410c', secondary: '#1c1917', accent: '#ef4444', emissive: '#fb923c', archetype: 'scientist', pitch: 0.88, intro: 'And I use the term loosely—superior!', phase: 'Cerebral lightning storm!', defeat: 'My Nemetrix calculations!' },
  { id: 'maltruant', name: 'Maltruant', title: 'Chronosapien Sovereign', era: 'omniverse', primary: '#1c1917', secondary: '#eab308', accent: '#7cdb2e', emissive: '#facc15', archetype: 'chrono', pitch: 0.46, intro: 'Time belongs to me, Tennyson!', phase: 'Annihilargh rewriting reality!', defeat: 'Holding back the dawn of time!' },
  { id: 'fistina', name: 'Fistina', title: 'Undertown Brawler', era: 'omniverse', primary: '#9333ea', secondary: '#1e1b4b', accent: '#f472b6', emissive: '#e879f9', archetype: 'hunter', pitch: 1.2, intro: 'Rocket fists coming right at ya!', phase: 'Double knuckle missile launch!', defeat: 'Ow! Need a repair!' },
  { id: 'bubble_helmet', name: 'Bubble Helmet', title: 'Smuggler Ace', era: 'omniverse', primary: '#0f766e', secondary: '#1f2937', accent: '#7dd3fc', emissive: '#38bdf8', archetype: 'hunter', pitch: 1.05, intro: 'Nobody messes with my cargo!', phase: 'Pressurized blaster rain!', defeat: 'Helmet cracked!' },
  { id: 'liam_ov', name: 'Liam', title: 'Undertown Rooster', era: 'omniverse', primary: '#92400e', secondary: '#fef3c7', accent: '#ef4444', emissive: '#fbbf24', archetype: 'mutant', pitch: 1.15, intro: 'Bawk! Try keeping up with my kicks!', phase: 'Talon cyclone kick!', defeat: 'Feathers everywhere!' },
  { id: 'fistrick', name: 'Fistrick', title: 'Bro-Tech Enforcer', era: 'omniverse', primary: '#334155', secondary: '#eab308', accent: '#facc15', emissive: '#f59e0b', archetype: 'warlord', pitch: 0.9, intro: 'You even lift, bro?!', phase: 'Turbo exo-rig engaged!', defeat: 'Whoa... totally un-bro!' },
  { id: 'billy_billions', name: 'Billy Billions', title: 'Boy Billionaire', era: 'omniverse', primary: '#1e40af', secondary: '#e2e8f0', accent: '#facc15', emissive: '#38bdf8', archetype: 'scientist', pitch: 1.32, intro: 'My giant robots cost more than Bellwood!', phase: 'Deploying Vengers mech!', defeat: 'Wait till my butler hears!' },
  { id: 'looma', name: 'Princess Looma', title: 'Red Wind Warlord', era: 'omniverse', primary: '#b91c1c', secondary: '#ca8a04', accent: '#facc15', emissive: '#ef4444', archetype: 'warlord', pitch: 1.08, intro: 'Show me Tetramand honor in combat!', phase: 'Four-arm warrior frenzy!', defeat: 'You are worthy, Ben!' },
  { id: 'attea', name: 'Empress Attea', title: 'Incursean Ruler', era: 'omniverse', primary: '#15803d', secondary: '#18181b', accent: '#a3e635', emissive: '#4ade80', archetype: 'commander', pitch: 1.24, intro: 'Earth belongs to the Incursean Empire!', phase: 'Royal frog guard volley!', defeat: 'Back to the flagship!' },
  { id: 'milleous', name: 'Emperor Milleous', title: 'Incursean Tyrant', era: 'omniverse', primary: '#14532d', secondary: '#334155', accent: '#facc15', emissive: '#22c55e', archetype: 'commander', pitch: 0.56, intro: 'Conquest Ray standing by!', phase: 'Orbital laser charging!', defeat: 'Impossible resistance!' },
  { id: 'lord_transyl', name: 'Lord Transyl', title: 'Vladat Sovereign', era: 'omniverse', primary: '#18181b', secondary: '#581c87', accent: '#22c55e', emissive: '#c084fc', archetype: 'corrupted', pitch: 0.52, intro: 'All Anur bows to Lord Transyl!', phase: 'Corruptura bat swarm!', defeat: 'Sunlight again!' },
  { id: 'kuphulu', name: 'Kuphulu', title: 'Thep Khufan Knight', era: 'omniverse', primary: '#a16207', secondary: '#1c1917', accent: '#4ade80', emissive: '#84cc16', archetype: 'corrupted', pitch: 0.62, intro: 'Bound in shadow for the Vladat king!', phase: 'Corrodium wrapstorm!', defeat: 'Back to dust...' },
  { id: 'crujo', name: 'Crujo', title: 'Loboan Enforcer', era: 'omniverse', primary: '#334155', secondary: '#09090b', accent: '#22c55e', emissive: '#4ade80', archetype: 'mutant', pitch: 0.54, intro: 'Howl before the pack!', phase: 'Lunar sonic burst!', defeat: 'Grr... retreating!' },
  { id: 'trombipulor', name: 'Trombipulor', title: 'Peanut Titan', era: 'omniverse', primary: '#64748b', secondary: '#1e293b', accent: '#f59e0b', emissive: '#fbbf24', archetype: 'warlord', pitch: 0.48, intro: 'Powered by pure roasted peanuts!', phase: 'Stampede charge!', defeat: 'Need more snacks!' },
  { id: 'thunderpig', name: 'Thunderpig', title: 'Cosmic Marauder', era: 'omniverse', primary: '#9f1239', secondary: '#1f2937', accent: '#38bdf8', emissive: '#60a5fa', archetype: 'warlord', pitch: 0.66, intro: 'Feel the electric hammer of Thunderpig!', phase: 'Meteor thunder smash!', defeat: 'Grounded!' },
  { id: 'nyancy_chan', name: 'Nyancy Chan', title: 'Feline Tamer', era: 'omniverse', primary: '#ec4899', secondary: '#1f2937', accent: '#facc15', emissive: '#f472b6', archetype: 'scientist', pitch: 1.38, intro: 'Come out and play, kitty!', phase: 'Claw frenzy unleashed!', defeat: 'Meow... not fair!' },
  { id: 'eighteight', name: 'EightEight', title: 'Sotoraggian Huntress', era: 'omniverse', primary: '#701a75', secondary: '#18181b', accent: '#f472b6', emissive: '#d946ef', archetype: 'hunter', pitch: 1.22, intro: 'Precision artillery online.', phase: 'Thermal blade charge!', defeat: 'Retreating!' },
  { id: 'mad_ben', name: 'Mad Ben', title: 'Wasteland Tyrant', era: 'omniverse', primary: '#7c2d12', secondary: '#1c1917', accent: '#f97316', emissive: '#ff5500', archetype: 'warlord', pitch: 0.9, intro: 'Bow to the king of the wasteland, mate!', phase: 'Spiked orange transformation!', defeat: 'My wasteland...!' },
  { id: 'benzarro', name: 'Benzarro', title: 'Zombie Ben', era: 'omniverse', primary: '#3f6212', secondary: '#1f2937', accent: '#a855f7', emissive: '#a855f7', archetype: 'corrupted', pitch: 0.56, intro: 'Mmm... Braaains... Omnitrix!', phase: 'Mutant viral burst!', defeat: 'Back to slumber...' },
  { id: 'nega_ben', name: 'Nega Ben', title: 'Monochrome Rival', era: 'omniverse', primary: '#27272a', secondary: '#09090b', accent: '#e4e4e7', emissive: '#94a3b8', archetype: 'hunter', pitch: 0.78, intro: 'Whatever. Let’s just end this.', phase: 'Shadow surge!', defeat: 'Figures.' },
  { id: 'bad_ben', name: 'Bad Ben', title: 'Inverted Evil Ben', era: 'omniverse', primary: '#14532d', secondary: '#09090b', accent: '#4ade80', emissive: '#22c55e', archetype: 'warlord', pitch: 0.94, intro: 'You’re just the weak version of me!', phase: 'Mint-green overdrive!', defeat: 'Not possible!' },
  { id: 'vilgax_ov', name: 'Vilgax (Chrono Bomb)', title: 'Omniverse Endgame', era: 'omniverse', primary: '#1e293b', secondary: '#991b1b', accent: '#facc15', emissive: '#ef4444', archetype: 'warlord', pitch: 0.42, intro: 'A Chronosapien Time Bomb erases every hero!', phase: 'Malware armor fused!', defeat: 'Even time betrays me!' },
  { id: 'exo_skull', name: 'Exo-Skull', title: 'Cybernetic Rhino', era: 'omniverse', primary: '#475569', secondary: '#1f2937', accent: '#ef4444', emissive: '#f97316', archetype: 'warlord', pitch: 0.52, intro: 'I’ll gore you straight into orbit!', phase: 'Turbo horn rocket!', defeat: 'Armor cracked!' },
  { id: 'subdora', name: 'Subdora', title: 'Time War Phantom', era: 'omniverse', primary: '#312e81', secondary: '#0f172a', accent: '#a855f7', emissive: '#c084fc', archetype: 'corrupted', pitch: 1.25, intro: 'Now you see me—now you’re erased!', phase: 'Dimensional ambush!', defeat: 'Slipped through time!' },
  { id: 'chadzmuth', name: 'Chadzmuth', title: 'Galvan Legal Master', era: 'omniverse', primary: '#64748b', secondary: '#0f172a', accent: '#7cdb2e', emissive: '#a3e635', archetype: 'scientist', pitch: 1.32, intro: 'Cease and desist—by force!', phase: 'Legal mech override!', defeat: 'Case dismissed!' },
];

export function getAllVillainSeeds(targetCount = 120): BossSpec[] {
  const result: BossSpec[] = [];
  const eras: EraId[] = ['classic', 'alien_force', 'ultimate_alien', 'omniverse'];

  for (let i = 0; i < targetCount; i++) {
    const eraIdx = Math.floor(i / 30);
    const era = eras[Math.min(3, eraIdx)];
    const eraPool = CORE_VILLAINS.filter((v) => v.era === era);
    const seed = eraPool[i % eraPool.length] ?? CORE_VILLAINS[i % CORE_VILLAINS.length];
    const loop = Math.floor(i % 30 >= eraPool.length ? 1 : 0);
    const variantSuffix =
      loop === 0 ? '' : [' (Apex)', ' (Cyber)', ' (Hyper)', ' (Omega)'][Math.min(3, Math.floor((i % 30) / eraPool.length))];

    const lvlNum = i + 1;
    const maxHp = Math.round(420 + lvlNum * 28 + (lvlNum % 10 === 0 ? 360 : 0));
    const dmg = Math.round(11 + lvlNum * 0.34);
    const spd = Math.min(7.8, 4.6 + lvlNum * 0.025);
    const scale = 1.38 + (lvlNum % 10 === 0 ? 0.36 : (lvlNum % 3) * 0.08);

    result.push({
      id: `${seed.id}_l${lvlNum}`,
      name: `${seed.name}${variantSuffix}`,
      title: lvlNum % 10 === 0 ? `Era Boss · ${seed.title}` : seed.title,
      era,
      primary: seed.primary,
      secondary: seed.secondary,
      accent: seed.accent,
      emissive: seed.emissive,
      scale,
      maxHp,
      damage: dmg,
      speed: spd,
      archetype: seed.archetype,
      voicePitch: seed.pitch,
      voiceRate: 0.92,
      introLine: seed.intro,
      phaseLine: seed.phase,
      defeatLine: seed.defeat,
    });
  }

  return result;
}

export const TOTAL_UNIQUE_CORE_VILLAINS = CORE_VILLAINS.length;
