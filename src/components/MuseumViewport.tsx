import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Lock,
  Play,
  RotateCw,
  Search,
  Volume2,
  Zap,
} from 'lucide-react';
import { ALIENS, ERA_LABELS } from '../data/aliens';
import {
  TOTAL_CODON_ALIENS,
  getAlienById,
  getCodonPage,
} from '../data/codonStream';
import type { AlienSpec, EraId, GameSaveData } from '../data/types';
import { animateCharacterRig, buildAlienModel, type CharacterRig } from '../game/models';
import { applyStudioEnvironment, detectSoftwareGl, getOmnitrixDialTexture } from '../game/textures';
import { voiceEngine } from '../game/voiceEngine';
import { AlienEmblem } from './AlienEmblem';

interface MuseumViewportProps {
  save: GameSaveData;
  onClose: () => void;
  onUnlockAlien: (alienId: string) => void;
  onUnlockEvolved: (alienId: string) => void;
  onMuseumEvent: (type: 'view' | 'pose' | 'turntable' | 'voice', alien?: AlienSpec) => void;
}

export function MuseumViewport({
  save,
  onClose,
  onUnlockAlien,
  onUnlockEvolved,
  onMuseumEvent,
}: MuseumViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedEra, setSelectedEra] = useState<'all' | EraId>('all');
  const [selectedId, setSelectedId] = useState<string>(save.unlockedAlienIds[0] ?? ALIENS[0].id);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [pose, setPose] = useState<'idle' | 'attack' | 'special' | 'transform'>('idle');
  const [turntable, setTurntable] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [dossierTab, setDossierTab] = useState<'lore' | 'abilities'>('lore');

  const pageSize = 36;
  const unlockedSet = useMemo(() => new Set(save.unlockedAlienIds), [save.unlockedAlienIds]);
  const evolvedSet = useMemo(() => new Set(save.unlockedEvolvedIds), [save.unlockedEvolvedIds]);

  const poseRef = useRef(pose);
  const turntableRef = useRef(turntable);
  const rigRef = useRef<CharacterRig | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    poseRef.current = pose;
    requestRenderRef.current();
  }, [pose]);

  useEffect(() => {
    turntableRef.current = turntable;
    requestRenderRef.current();
  }, [turntable]);

  const { items: pageAliens, total: totalMatched } = useMemo(
    () => getCodonPage(page, pageSize, selectedEra, search.replace(/^#/, '')),
    [page, selectedEra, search]
  );
  const totalPages = Math.max(1, Math.ceil(totalMatched / pageSize));
  const selectedAlien = useMemo(
    () => getAlienById(selectedId) ?? ALIENS[0],
    [selectedId]
  );
  const isUnlocked = unlockedSet.has(selectedAlien.id);
  const isEvolvedUnlocked = evolvedSet.has(selectedAlien.id);

  // Mount Three.js museum stage once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#09100e');
    scene.fog = new THREE.FogExp2('#09100e', 0.042);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      100
    );
    camera.position.set(0, 2.35, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.35, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.8;
    controls.maxDistance = 11;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    const disposeEnv = applyStudioEnvironment(renderer, scene);

    // 3-point museum studio lighting
    const hemi = new THREE.HemisphereLight('#a9cce3', '#1f2924', 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff2dc', 2.3);
    key.position.set(5, 9, 6);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#7cdb2e', 1.4);
    rim.position.set(-5, 5, -6);
    scene.add(rim);
    rimLightRef.current = rim;

    // Gallery floor & illuminated plinth
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(30, 48),
      new THREE.MeshStandardMaterial({ color: '#0d1512', roughness: 0.72, metalness: 0.18 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.25, 0.28, 36),
      new THREE.MeshStandardMaterial({ color: '#1b2420', roughness: 0.28, metalness: 0.82 })
    );
    plinth.position.y = 0.14;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(1.62, 36),
      new THREE.MeshBasicMaterial({
        map: getOmnitrixDialTexture(renderer),
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    dial.rotation.x = -Math.PI / 2;
    dial.position.y = 0.285;
    scene.add(dial);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#7cdb2e',
      transparent: true,
      opacity: 0.85,
    });
    ringMatRef.current = ringMat;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.032, 8, 64), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.3;
    scene.add(ring);

    const modelGroup = new THREE.Group();
    modelGroup.position.y = 0.28;
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    let frameId = 0;
    let disposed = false;
    let last = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (turntableRef.current && modelGroupRef.current) {
        modelGroupRef.current.rotation.y += dt * 0.48;
      }
      if (rigRef.current) {
        animateCharacterRig(rigRef.current, elapsed, 0, 0, poseRef.current);
      }
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    requestRenderRef.current = () => {
      renderer.render(scene, camera);
    };

    const onResize = () => {
      if (disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      disposeEnv();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Swap 3D specimen when selectedAlien changes
  useEffect(() => {
    const group = modelGroupRef.current;
    if (!group) return;
    group.clear();

    const rig = buildAlienModel(selectedAlien);
    if (!isUnlocked) {
      rig.hitMeshes.forEach((m) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.color.set('#1f2933');
        mat.metalness = 0.2;
        mat.roughness = 0.7;
        mat.emissive.set('#000000');
      });
    }
    group.add(rig.root);
    rigRef.current = rig;

    if (ringMatRef.current) {
      ringMatRef.current.color.set(isUnlocked ? selectedAlien.visual.emissive : '#4b5563');
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.set(isUnlocked ? selectedAlien.visual.emissive : '#64748b');
    }

    if (isUnlocked) {
      onMuseumEvent('view', selectedAlien);
    }
    requestRenderRef.current();
  }, [selectedAlien.id, isUnlocked]);

  const speakMuseumLine = (kind: 'intro' | 'transform' | 'ultimate') => {
    const text =
      kind === 'intro'
        ? selectedAlien.voice.museumIntro
        : kind === 'transform'
        ? selectedAlien.voice.transformLine
        : selectedAlien.voice.ultimateLine;
    voiceEngine.speak({
      speaker: selectedAlien.name,
      text,
      pitch: selectedAlien.voice.pitch,
      rate: selectedAlien.voice.rate,
      accentColor: selectedAlien.visual.emissive,
      interrupt: true,
    });
    onMuseumEvent('voice', selectedAlien);
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#09100e]">
      {/* Isolated Full-Viewport 3D Museum Stage */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Top minimal bar */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 flex items-center justify-between p-5">
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0d1612]/90 border border-[#7cdb2e]/30 text-sm font-semibold text-[#eef6f1] hover:border-[#7cdb2e] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 text-[#7cdb2e]" />
            Back
          </button>
          <div>
            <h2 className="font-display text-lg font-bold tracking-wide text-[#eef6f1] leading-none">
              Omnitrix 3D Museum
            </h2>
            <p className="text-xs text-[#9cb5a5] mt-1 font-mono-num">
              {save.unlockedAlienIds.length.toLocaleString()} / {TOTAL_CODON_ALIENS.toLocaleString()} Unlocked · Drag to Orbit · Scroll to Zoom
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 text-xs">
          <span className="font-mono-num font-bold text-[#a3e635] px-3 py-1.5 rounded-lg bg-[#0d1612]/90 border border-white/10">
            {save.dnaCores.toLocaleString()} DNA Cores
          </span>
        </div>
      </div>

      {/* Collapsible specimen inspector drawer bottom-center */}
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-4 w-[min(980px,95vw)] transition-transform duration-200 ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-36px)]'
        }`}
      >
        <div className="flex justify-center mb-1">
          <button
            onClick={() => setDockOpen((v) => !v)}
            className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg bg-[#0d1612]/95 border border-b-0 border-white/15 text-xs font-semibold text-[#c7ddd0] hover:text-white cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            {dockOpen ? 'Hide Controls' : 'Show Museum Dock'}
          </button>
        </div>

        <div className="pointer-events-auto rounded-xl bg-[#0c1411]/95 border border-white/12 p-4 shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Specimen Identity & Controls */}
            <div className="lg:col-span-5 flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <AlienEmblem alien={selectedAlien} size={46} locked={!isUnlocked} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-xl font-bold text-white leading-none">
                        {selectedAlien.name}
                      </h3>
                      {!isUnlocked && <Lock className="w-3.5 h-3.5 text-amber-400" />}
                    </div>
                    <p className="text-xs text-[#9eb5a6] mt-1">
                      {selectedAlien.species} · {selectedAlien.homeworld} · {ERA_LABELS[selectedAlien.era]}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action poses & turntable */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(['idle', 'attack', 'special', 'transform'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setPose(p);
                      onMuseumEvent('pose', selectedAlien);
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-semibold capitalize cursor-pointer transition-colors ${
                      pose === p
                        ? 'bg-[#7cdb2e] text-[#07110a]'
                        : 'bg-white/8 text-[#cfe0d5] hover:bg-white/15'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setTurntable((v) => !v);
                    onMuseumEvent('turntable', selectedAlien);
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                    turntable ? 'bg-white/20 text-white' : 'bg-white/8 text-[#9cb5a5]'
                  }`}
                >
                  <RotateCw className="w-3 h-3" />
                  Turntable
                </button>
              </div>

              {/* Voice lines */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => speakMuseumLine('intro')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#182920] border border-[#7cdb2e]/35 text-xs font-semibold text-[#bef264] hover:border-[#7cdb2e] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Lore Voice
                </button>
                <button
                  onClick={() => speakMuseumLine('transform')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#182920] border border-white/15 text-xs font-semibold text-[#eef6f1] hover:border-[#7cdb2e]/60 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  Transform Line
                </button>
                <button
                  onClick={() => speakMuseumLine('ultimate')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#182920] border border-white/15 text-xs font-semibold text-[#eef6f1] hover:border-[#7cdb2e]/60 cursor-pointer"
                >
                  <Zap className="w-3 h-3" />
                  Ultimate Call
                </button>
              </div>

              {!isUnlocked && (
                <button
                  disabled={save.dnaCores < selectedAlien.unlockCost}
                  onClick={() => onUnlockAlien(selectedAlien.id)}
                  className="w-full py-2 rounded-lg text-xs font-bold bg-[#7cdb2e] text-[#07110a] disabled:opacity-40 cursor-pointer"
                >
                  Unlock {selectedAlien.name} ({selectedAlien.unlockCost} DNA Cores)
                </button>
              )}
            </div>

            {/* Right: Lore / Abilities dossier */}
            <div className="lg:col-span-7 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/6">
                  <button
                    onClick={() => setDossierTab('lore')}
                    className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      dossierTab === 'lore' ? 'bg-[#7cdb2e] text-[#07110a]' : 'text-[#b7cbbe]'
                    }`}
                  >
                    Dossier & Stats
                  </button>
                  <button
                    onClick={() => setDossierTab('abilities')}
                    className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      dossierTab === 'abilities' ? 'bg-[#7cdb2e] text-[#07110a]' : 'text-[#b7cbbe]'
                    }`}
                  >
                    Abilities & Evolved
                  </button>
                </div>

                {/* Era filter */}
                <div className="flex items-center gap-1 text-[11px]">
                  {(['all', 'classic', 'alien_force', 'ultimate_alien', 'omniverse'] as const).map((era) => (
                    <button
                      key={era}
                      onClick={() => {
                        setSelectedEra(era);
                        setPage(0);
                      }}
                      className={`px-2 py-0.5 rounded cursor-pointer whitespace-nowrap ${
                        selectedEra === era
                          ? 'bg-white/20 text-white font-semibold'
                          : 'text-[#8ba294] hover:text-white'
                      }`}
                    >
                      {era === 'all' ? 'All' : era === 'classic' ? 'Classic' : era === 'alien_force' ? 'AF' : era === 'ultimate_alien' ? 'UA' : 'OV'}
                    </button>
                  ))}
                </div>
              </div>

              {dossierTab === 'lore' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5">
                    <p className="text-[#dce9e1] leading-relaxed">{selectedAlien.museum.summary}</p>
                    <p className="text-[#9cb5a5]">
                      <span className="text-[#eef6f1] font-semibold">Debut:</span> {selectedAlien.museum.firstAppearance}
                    </p>
                    <p className="text-[#9cb5a5]">
                      <span className="text-[#eef6f1] font-semibold">Voice:</span> {selectedAlien.voice.toneTag}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {(['power', 'speed', 'defense', 'energy', 'range'] as const).map((stat) => (
                      <div key={stat} className="flex items-center gap-2">
                        <span className="w-16 capitalize text-[#9cb5a5]">{stat}</span>
                        <div className="flex-1 h-1.5 rounded bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded"
                            style={{
                              width: `${selectedAlien.stats[stat]}%`,
                              backgroundColor: selectedAlien.visual.emissive,
                            }}
                          />
                        </div>
                        <span className="w-7 text-right font-mono-num text-white">
                          {selectedAlien.stats[stat]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                  {(['primary', 'special', 'ultimate', 'evolved'] as const).map((slot) => {
                    const ab = selectedAlien.abilities[slot];
                    const lockedEv = slot === 'evolved' && !isEvolvedUnlocked;
                    return (
                      <div
                        key={slot}
                        className="p-2 rounded-lg bg-white/5 border border-white/10 flex flex-col justify-between gap-1.5"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-mono-num font-bold text-[#a3e635]">{ab.keyLabel}</span>
                            <span className="text-[10px] text-[#8ea697]">{ab.damage} DMG</span>
                          </div>
                          <div className="font-semibold text-white mt-0.5 truncate">{ab.name}</div>
                          <p className="text-[11px] text-[#9cb5a5] line-clamp-2 mt-0.5">{ab.description}</p>
                        </div>
                        {lockedEv && (
                          <button
                            disabled={save.dnaCores < (ab.unlockCost ?? 120) || !isUnlocked}
                            onClick={() => onUnlockEvolved(selectedAlien.id)}
                            className="w-full py-1 rounded bg-[#7cdb2e] text-[#07110a] font-bold text-[10px] disabled:opacity-40 cursor-pointer"
                          >
                            Unlock ({ab.unlockCost ?? 120})
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Search & Pagination Controls for 10,000-Alien Codon Stream */}
          <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#8ea697] absolute left-2.5" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search name, species, or #1–10000..."
                className="pl-8 pr-3 py-1 w-60 rounded-lg bg-white/6 border border-white/12 text-xs text-white focus:outline-none focus:border-[#7cdb2e]"
              />
            </div>

            <div className="flex items-center gap-2 font-mono-num text-[11px] text-[#9cb5a5]">
              <span>
                Page {Math.min(page + 1, totalPages)} / {totalPages} ({totalMatched.toLocaleString()})
              </span>
              <button
                disabled={page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1 rounded bg-white/8 hover:bg-white/16 disabled:opacity-35 text-white cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="p-1 rounded bg-white/8 hover:bg-white/16 disabled:opacity-35 text-white cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Horizontal scrollable alien roster strip */}
          <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1">
            {pageAliens.length === 0 ? (
              <div className="text-xs text-[#8ea697] py-3 px-2">No matching Codon Stream entries found.</div>
            ) : (
              pageAliens.map((alien) => {
                const unlocked = unlockedSet.has(alien.id);
                const active = alien.id === selectedAlien.id;
                return (
                  <button
                    key={alien.id}
                    onClick={() => setSelectedId(alien.id)}
                    className={`shrink-0 flex flex-col items-center gap-1 p-1.5 rounded-lg border transition-colors cursor-pointer w-[72px] ${
                      active
                        ? 'bg-[#1a2e22] border-[#7cdb2e]'
                        : 'bg-white/4 border-transparent hover:border-white/25'
                    }`}
                  >
                    <AlienEmblem alien={alien} size={34} locked={!unlocked} />
                    <span className={`text-[10px] truncate w-full text-center ${active ? 'text-white font-semibold' : 'text-[#9fb5a8]'}`}>
                      {alien.name}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
