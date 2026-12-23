import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Compass,
  Feather,
  Gamepad2,
  Gem,
  Heart,
  Home,
  Layers,
  Map,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Shield,
  Snowflake,
  Trees,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PlatformerEngine } from './game/engine';
import { BIOME_MODES, BIOME_PALETTES } from './game/biomes';
import { getLevelTitle } from './game/levels';
import { ROAD_MODELS, getRoadById } from './game/roads';
import {
  countTotalGems,
  getLevelRecord,
  loadProgress,
  recordKey,
  saveProgress,
} from './game/storage';
import type {
  BiomeMode,
  HudSnapshot,
  RoadCategory,
  SavedProgress,
} from './game/types';
import { RoadSwatch } from './components/RoadSwatch';
import { TouchControls } from './components/TouchControls';

type ModalType = 'none' | 'levels' | 'roads';

const LEVEL_RANGES: Array<[number, number, string]> = [
  [1, 10, '1–10'],
  [11, 20, '11–20'],
  [21, 30, '21–30'],
  [31, 40, '31–40'],
  [41, 50, '41–50'],
];

const ROAD_CATEGORIES: Array<'Semua' | RoadCategory> = [
  'Semua',
  'Hutan',
  'Pegunungan',
  'Salju',
  'Spesial',
];

function BiomeIcon({ id, className = 'w-4 h-4' }: { id: BiomeMode; className?: string }) {
  if (id === 'hutan') return <Trees className={className} />;
  if (id === 'pegunungan') return <Mountain className={className} />;
  if (id === 'salju') return <Snowflake className={className} />;
  return <Compass className={className} />;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PlatformerEngine | null>(null);

  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const progressRef = useRef<SavedProgress>(progress);
  progressRef.current = progress;

  const [hud, setHud] = useState<HudSnapshot>({
    screen: 'menu',
    levelNumber: progress.currentLevel,
    levelTitle: getLevelTitle(progress.currentLevel),
    biomeMode: progress.selectedBiome,
    activeBiome: progress.selectedBiome === 'gabungan' ? 'hutan' : progress.selectedBiome,
    roadId: progress.selectedRoadId,
    score: 0,
    coins: 0,
    lives: 3,
    maxLives: 3,
    gems: [false, false, false],
    timeLeft: 120,
    progress: 0,
    hasShield: false,
    hasFeather: false,
    combo: 0,
    muted: progress.muted,
    checkpointReached: false,
    newRecord: false,
  });

  const [modal, setModal] = useState<ModalType>('none');
  const [levelRangeIdx, setLevelRangeIdx] = useState(() =>
    Math.floor((progress.currentLevel - 1) / 10)
  );
  const [roadFilter, setRoadFilter] = useState<'Semua' | RoadCategory>('Semua');
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissRotatePrompt, setDismissRotatePrompt] = useState(false);
  const [lastNewRecord, setLastNewRecord] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const lockLandscape = useCallback(async () => {
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        }
      }
    } catch {
      // Fullscreen may be blocked inside embedded iframes or non-gesture calls
    }

    try {
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      if (orient && typeof orient.lock === 'function') {
        await orient.lock('landscape');
      }
    } catch {
      // Orientation lock requires fullscreen or installed PWA on Android Chrome
    }
  }, []);

  useEffect(() => {
    const checkViewport = () => {
      const touch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth <= 900;
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth <= 900;
      setIsTouchDevice(touch);
      setIsPortraitMobile(touch && portrait);
      if (!portrait) {
        setDismissRotatePrompt(false);
      }
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);

    // Attempt automatic landscape lock on first mobile touch gesture
    const handleFirstTouch = () => {
      if (window.innerWidth <= 900) {
        void lockLandscape();
      }
      window.removeEventListener('pointerdown', handleFirstTouch);
    };
    window.addEventListener('pointerdown', handleFirstTouch, { passive: true });

    // Try locking immediately on mount (works in installed Android PWA / WebView)
    if (window.innerWidth <= 900) {
      void lockLandscape();
    }

    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
      window.removeEventListener('pointerdown', handleFirstTouch);
    };
  }, [lockLandscape]);

  const persist = useCallback((updater: (prev: SavedProgress) => SavedProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  // Initialize Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initial = progressRef.current;
    const engine = new PlatformerEngine(
      container,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onLevelComplete: ({ levelNumber, biomeMode, score, gems }) => {
          const prevRec = getLevelRecord(progressRef.current, biomeMode, levelNumber);
          const isNew = score > prevRec.bestScore;
          setLastNewRecord(isNew);
          persist((prev) => {
            const key = recordKey(biomeMode, levelNumber);
            const cur = prev.records[key] ?? {
              completed: false,
              bestScore: 0,
              gems: [false, false, false] as [boolean, boolean, boolean],
            };
            return {
              ...prev,
              currentLevel: Math.min(50, levelNumber + 1),
              records: {
                ...prev.records,
                [key]: {
                  completed: true,
                  bestScore: Math.max(cur.bestScore, score),
                  gems: [
                    cur.gems[0] || gems[0],
                    cur.gems[1] || gems[1],
                    cur.gems[2] || gems[2],
                  ],
                },
              },
            };
          });
        },
        onContextLost: () => setContextLost(true),
      },
      {
        biomeMode: initial.selectedBiome,
        roadId: initial.selectedRoadId,
        levelNumber: initial.currentLevel,
        muted: initial.muted,
        cameraStyle: initial.cameraStyle,
      }
    );

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [persist]);

  const currentRoad = useMemo(() => getRoadById(progress.selectedRoadId), [progress.selectedRoadId]);
  const totalGems = useMemo(() => countTotalGems(progress), [progress]);
  const completedInBiome = useMemo(() => {
    let n = 0;
    for (let i = 1; i <= 50; i++) {
      if (getLevelRecord(progress, progress.selectedBiome, i).completed) n++;
    }
    return n;
  }, [progress]);

  const filteredRoads = useMemo(() => {
    if (roadFilter === 'Semua') return ROAD_MODELS;
    return ROAD_MODELS.filter((r) => r.category === roadFilter);
  }, [roadFilter]);

  const activeRange = LEVEL_RANGES[levelRangeIdx] ?? LEVEL_RANGES[0];
  const levelNumbers = useMemo(() => {
    const arr: number[] = [];
    for (let i = activeRange[0]; i <= activeRange[1]; i++) arr.push(i);
    return arr;
  }, [activeRange]);

  const handleSelectBiome = (biome: BiomeMode) => {
    persist((prev) => ({ ...prev, selectedBiome: biome }));
    engineRef.current?.setBiomePreview(biome, progress.currentLevel);
  };

  const handleSelectRoad = (roadId: number) => {
    persist((prev) => ({ ...prev, selectedRoadId: roadId }));
    engineRef.current?.setRoadModel(roadId);
  };

  const handlePlay = (lvl?: number) => {
    const targetLevel = lvl ?? progress.currentLevel;
    setLastNewRecord(false);
    setModal('none');
    if (isTouchDevice) {
      void lockLandscape();
    }
    persist((prev) => ({ ...prev, currentLevel: targetLevel }));
    engineRef.current?.startPlay(targetLevel, progress.selectedBiome, progress.selectedRoadId);
  };

  const handleToggleMute = () => {
    const next = !hud.muted;
    persist((prev) => ({ ...prev, muted: next }));
    engineRef.current?.setMuted(next);
  };

  const handleToggleTouch = () => {
    persist((prev) => {
      const next =
        prev.showTouchControls === 'on'
          ? 'off'
          : prev.showTouchControls === 'off'
          ? 'auto'
          : 'on';
      return { ...prev, showTouchControls: next };
    });
  };

  const handleTouchControl = useCallback(
    (control: 'left' | 'right' | 'jump' | 'dash', pressed: boolean) => {
      engineRef.current?.setTouchInput(control, pressed);
    },
    []
  );

  const showTouch =
    hud.screen === 'playing' &&
    modal === 'none' &&
    (progress.showTouchControls === 'on' ||
      (progress.showTouchControls === 'auto' && isTouchDevice));

  const activeBiomePalette = BIOME_PALETTES[hud.activeBiome];

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#1b382e]">
      {/* Dedicated isolated WebGL canvas container (zero sibling React churn inside) */}
      <div ref={mountRef} className="absolute inset-0 z-0" />

      {/* Fallback message only if WebGL context is lost */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#122620]/95 p-6 text-center">
          <div className="max-w-sm space-y-4 rounded-2xl border border-white/15 bg-[#1b362d] p-6">
            <h2 className="font-display text-xl font-bold">Grafis 3D Terhenti</h2>
            <p className="text-sm text-white/75">
              Konteks WebGL terputus. Muat ulang halaman untuk melanjutkan permainan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-[#d95030] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      )}

      {/* === MENU SCREEN (3D live preview visible right behind) === */}
      {hud.screen === 'menu' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between safe-top safe-bottom safe-x py-4">
          {/* Top quiet header */}
          <div className="flex items-start justify-between gap-4">
            <div className="pointer-events-auto rounded-2xl bg-[#0d1f19]/75 px-4 py-2.5 border border-white/15">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-none">
                Rimbo 3D
              </h1>
              <p className="mt-1 text-xs text-white/75">
                50 Level · 50 Model Jalan · {completedInBiome}/50 Selesai · {totalGems} Permata
              </p>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              {isTouchDevice && (
                <button
                  type="button"
                  onClick={() => void lockLandscape()}
                  title="Mode Landscape"
                  aria-label="Aktifkan mode landscape layar penuh"
                  className="flex h-11 items-center gap-1.5 rounded-xl bg-[#0d1f19]/75 px-3 text-xs font-medium text-white border border-white/15 hover:bg-[#163329] whitespace-nowrap shrink-0"
                >
                  <RotateCw className="h-4 w-4 text-[#34d399]" />
                  <span className="hidden sm:inline">Landscape</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleTouch}
                title="Kontrol Sentuh Android"
                aria-label="Atur kontrol sentuh Android"
                className="flex h-11 items-center gap-1.5 rounded-xl bg-[#0d1f19]/75 px-3 text-xs font-medium text-white border border-white/15 hover:bg-[#163329] whitespace-nowrap shrink-0"
              >
                <Gamepad2 className="h-4 w-4 text-[#fbbf24]" />
                <span className="hidden sm:inline">
                  Sentuh: {progress.showTouchControls === 'auto' ? 'Auto' : progress.showTouchControls === 'on' ? 'Aktif' : 'Mati'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={hud.muted ? 'Aktifkan suara' : 'Bisukan suara'}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d1f19]/75 text-white border border-white/15 hover:bg-[#163329]"
              >
                {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Bottom unified dock so Bimo & road model stay unobstructed in the center */}
          <div className="pointer-events-auto mx-auto w-full max-w-3xl rounded-3xl border border-white/15 bg-[#0c1c17]/84 p-3.5 sm:p-4 shadow-2xl">
            {/* Biome Mode Segmented Control */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              {BIOME_MODES.map((m) => {
                const active = progress.selectedBiome === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectBiome(m.id)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-left transition-all border min-h-[44px] ${
                      active
                        ? 'border-white/60 text-white shadow-md'
                        : 'border-white/10 bg-white/5 text-white/80 hover:bg-white/10'
                    }`}
                    style={active ? { background: m.gradient } : undefined}
                  >
                    <BiomeIcon id={m.id} className="h-4 w-4 shrink-0" />
                    <span className="truncate text-xs sm:text-sm font-semibold whitespace-nowrap">
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Action row: Level picker, 50 Road Models picker, and Primary Play CTA */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1">
                <button
                  type="button"
                  onClick={() => {
                    setLevelRangeIdx(Math.floor((progress.currentLevel - 1) / 10));
                    setModal('levels');
                  }}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/15 whitespace-nowrap"
                >
                  <Map className="h-4 w-4 text-[#fbbf24] shrink-0" />
                  <span className="truncate">Level {progress.currentLevel}/50</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModal('roads')}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/15 whitespace-nowrap"
                >
                  <Layers className="h-4 w-4 text-[#38bdf8] shrink-0" />
                  <span className="truncate">
                    #{currentRoad.id} {currentRoad.name}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => handlePlay(progress.currentLevel)}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#e0522b] px-7 py-3 text-base font-bold text-white shadow-lg hover:bg-[#eb5f38] active:scale-[0.98] transition-transform whitespace-nowrap shrink-0"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Mainkan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === IN-GAME HUD (minimal, no backdrop-blur) === */}
      {hud.screen !== 'menu' && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 safe-top safe-x">
          <div className="flex items-start justify-between gap-2">
            {/* Top-left: Level & Progress */}
            <div className="rounded-xl border border-white/15 bg-[#0c1c17]/78 px-3 py-2 min-w-[130px] sm:min-w-[175px]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white leading-none">
                <BiomeIcon id={hud.activeBiome} className="h-3.5 w-3.5 shrink-0" />
                <span className="whitespace-nowrap">
                  Lvl {hud.levelNumber}
                </span>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="truncate text-white/80 font-normal">
                  {activeBiomePalette.label}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${Math.round(hud.progress * 100)}%`,
                    backgroundColor: activeBiomePalette.accentHex,
                  }}
                />
              </div>
            </div>

            {/* Top-center: Lives, Gems, Coins, Score */}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-white/15 bg-[#0c1c17]/78 px-3 py-2 text-xs sm:text-sm">
              <div className="flex items-center gap-0.5" aria-label={`Nyawa ${hud.lives}`}>
                {Array.from({ length: hud.maxLives }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 ${
                      i < hud.lives ? 'fill-[#ef4444] text-[#ef4444]' : 'text-white/25'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-0.5" aria-label="Permata level">
                {hud.gems.map((got, i) => (
                  <Gem
                    key={i}
                    className={`h-4 w-4 ${
                      got ? 'fill-[#2dd4bf] text-[#2dd4bf]' : 'text-white/25'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1 font-hud font-bold text-[#fcd34d]">
                <Coins className="h-3.5 w-3.5" />
                <span>{hud.coins}</span>
              </div>
              <div className="hidden sm:flex items-center gap-1 font-hud font-bold text-white">
                <span>{hud.score.toLocaleString('id-ID')}</span>
              </div>
              <div
                className={`font-hud font-bold ${
                  hud.timeLeft <= 20 ? 'text-[#f87171]' : 'text-white/85'
                }`}
              >
                {hud.timeLeft}s
              </div>
              {(hud.hasShield || hud.hasFeather) && (
                <div className="flex items-center gap-1">
                  {hud.hasShield && <Shield className="h-4 w-4 text-[#34d399]" />}
                  {hud.hasFeather && <Feather className="h-4 w-4 text-[#fde68a]" />}
                </div>
              )}
            </div>

            {/* Top-right: Quick buttons */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setModal('roads')}
                aria-label="Ganti model jalan"
                title="Ganti Model Jalan"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0c1c17]/78 text-[#38bdf8] hover:bg-[#163329]"
              >
                <Layers className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={hud.muted ? 'Aktifkan suara' : 'Bisukan suara'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0c1c17]/78 text-white hover:bg-[#163329]"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPaused(hud.screen !== 'paused')}
                aria-label="Jeda permainan"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0c1c17]/78 text-white hover:bg-[#163329]"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Subtle keyboard hint on desktop */}
          {!showTouch && hud.screen === 'playing' && (
            <div className="mt-2 hidden lg:flex justify-center">
              <span className="rounded-lg bg-[#0c1c17]/55 px-2.5 py-1 text-[11px] text-white/70">
                Panah / A-D Jalan · Spasi Lompat (2x) · Shift Lari · P Jeda
              </span>
            </div>
          )}
        </div>
      )}

      {/* === ANDROID MULTI-TOUCH CONTROLS === */}
      {showTouch && <TouchControls onControl={handleTouchControl} />}

      {/* === PAUSE OVERLAY === */}
      {hud.screen === 'paused' && modal === 'none' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-xs rounded-3xl border border-white/15 bg-[#10241d] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Dijeda</h2>
            <p className="mt-1 text-xs text-white/70">
              Level {hud.levelNumber} · {hud.levelTitle}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.setPaused(false)}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#10b981] font-bold text-[#052e1e]"
              >
                <Play className="h-4 w-4 fill-current" />
                Lanjutkan
              </button>
              <button
                type="button"
                onClick={() => setModal('roads')}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 text-sm font-semibold text-white"
              >
                <Layers className="h-4 w-4 text-[#38bdf8]" />
                Model Jalan (#{currentRoad.id})
              </button>
              <button
                type="button"
                onClick={() => {
                  persist((p) => ({
                    ...p,
                    cameraStyle: p.cameraStyle === 'classic' ? 'wide' : 'classic',
                  }));
                  const nextStyle = progress.cameraStyle === 'classic' ? 'wide' : 'classic';
                  engineRef.current?.setCameraStyle(nextStyle);
                }}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 text-sm font-semibold text-white"
              >
                Kamera: {progress.cameraStyle === 'classic' ? 'Klasik' : 'Lebar'}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartLevel()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 text-sm font-semibold text-white"
              >
                <RotateCcw className="h-4 w-4" />
                Ulangi Level
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToMenu()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/10 text-sm font-medium text-white/80 hover:bg-white/5"
              >
                <Home className="h-4 w-4" />
                Menu Utama
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === VICTORY OVERLAY === */}
      {hud.screen === 'victory' && modal === 'none' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#10241d] p-6 text-center shadow-2xl">
            <Trophy className="mx-auto h-11 w-11 text-[#fbbf24]" />
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              Level {hud.levelNumber} Selesai!
            </h2>
            <p className="mt-1 text-xs text-white/75">
              {hud.levelTitle} · {lastNewRecord ? 'Rekor Baru!' : 'Kerja Bagus!'}
            </p>

            <div className="mt-4 flex items-center justify-center gap-3">
              {hud.gems.map((got, i) => (
                <Gem
                  key={i}
                  className={`h-8 w-8 ${
                    got ? 'fill-[#2dd4bf] text-[#2dd4bf]' : 'text-white/20'
                  }`}
                />
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-3 text-center">
              <div>
                <div className="text-[11px] text-white/60">Skor</div>
                <div className="font-hud text-lg font-bold text-white">
                  {hud.score.toLocaleString('id-ID')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-white/60">Koin</div>
                <div className="font-hud text-lg font-bold text-[#fcd34d]">{hud.coins}</div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {hud.levelNumber < 50 && (
                <button
                  type="button"
                  onClick={() => handlePlay(hud.levelNumber + 1)}
                  className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#e0522b] font-bold text-white hover:bg-[#eb5f38]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Level Berikutnya ({hud.levelNumber + 1})
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.restartLevel()}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 text-sm font-semibold text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  Ulangi
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 text-sm font-semibold text-white"
                >
                  <Home className="h-4 w-4" />
                  Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === GAME OVER OVERLAY === */}
      {hud.screen === 'gameover' && modal === 'none' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-xs rounded-3xl border border-white/15 bg-[#241614] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-extrabold text-white">Gagal!</h2>
            <p className="mt-1 text-xs text-white/75">
              Level {hud.levelNumber} · {hud.timeLeft <= 0 ? 'Waktu habis' : 'Nyawa habis'}
            </p>
            <div className="mt-4 rounded-xl bg-white/5 p-3">
              <div className="text-[11px] text-white/60">Skor Akhir</div>
              <div className="font-hud text-xl font-bold text-white">
                {hud.score.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.restartLevel()}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#e0522b] font-bold text-white"
              >
                <RotateCcw className="h-4 w-4" />
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToMenu()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 text-sm font-semibold text-white"
              >
                <Home className="h-4 w-4" />
                Menu Utama
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: 50 ROAD MODELS SELECTOR === */}
      {modal === 'roads' && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4">
          <div className="flex max-h-[86dvh] w-full max-w-3xl flex-col rounded-t-3xl sm:rounded-3xl border border-white/15 bg-[#0f211b] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Pilih Model Jalan (50)
                </h2>
                <p className="text-xs text-white/65">
                  Aktif: #{currentRoad.id} {currentRoad.name} · {currentRoad.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Tutup pilihan model jalan"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Category filter tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5 sm:px-5">
              {ROAD_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setRoadFilter(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 min-h-[36px] ${
                    roadFilter === cat
                      ? 'bg-[#e0522b] text-white'
                      : 'bg-white/8 text-white/75 hover:bg-white/15'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Grid of textured road previews */}
            <div className="custom-scroll grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 overflow-y-auto p-4 sm:p-5">
              {filteredRoads.map((road) => {
                const selected = progress.selectedRoadId === road.id;
                return (
                  <button
                    key={road.id}
                    type="button"
                    onClick={() => handleSelectRoad(road.id)}
                    className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-transform active:scale-[0.98] ${
                      selected
                        ? 'border-[#fbbf24] bg-[#1a382e]'
                        : 'border-white/12 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="relative h-14 w-full overflow-hidden">
                      <RoadSwatch road={road} />
                      {selected && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#fbbf24] text-[#1a1303]">
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <div className="px-2.5 py-2">
                      <div className="truncate text-xs font-semibold text-white">
                        {road.id}. {road.name}
                      </div>
                      <div className="text-[11px] text-white/60">{road.category}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: 50 LEVELS SELECTOR === */}
      {modal === 'levels' && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4">
          <div className="flex max-h-[86dvh] w-full max-w-3xl flex-col rounded-t-3xl sm:rounded-3xl border border-white/15 bg-[#0f211b] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Pilih Level (50)
                </h2>
                <p className="text-xs text-white/65">
                  Lokasi: {BIOME_MODES.find((b) => b.id === progress.selectedBiome)?.label} · {completedInBiome}/50 Selesai
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Tutup pilihan level"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Range tabs 1-10 .. 41-50 */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5 sm:px-5">
              {LEVEL_RANGES.map((r, idx) => (
                <button
                  key={r[2]}
                  type="button"
                  onClick={() => setLevelRangeIdx(idx)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold font-hud whitespace-nowrap shrink-0 min-h-[36px] ${
                    levelRangeIdx === idx
                      ? 'bg-[#10b981] text-[#052e1e]'
                      : 'bg-white/8 text-white/75 hover:bg-white/15'
                  }`}
                >
                  Level {r[2]}
                </button>
              ))}
            </div>

            {/* 10 level cards in selected range */}
            <div className="custom-scroll grid grid-cols-2 sm:grid-cols-5 gap-2.5 overflow-y-auto p-4 sm:p-5">
              {levelNumbers.map((num) => {
                const rec = getLevelRecord(progress, progress.selectedBiome, num);
                const isCurrent = progress.currentLevel === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handlePlay(num)}
                    className={`flex flex-col items-start justify-between rounded-2xl border p-3 text-left transition-transform active:scale-[0.97] min-h-[96px] ${
                      rec.completed
                        ? 'border-[#34d399]/60 bg-[#16382b]'
                        : isCurrent
                        ? 'border-[#fbbf24] bg-[#213325]'
                        : 'border-white/12 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-hud text-lg font-bold text-white leading-none">
                        {num}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[0, 1, 2].map((gi) => (
                          <Gem
                            key={gi}
                            className={`h-3.5 w-3.5 ${
                              rec.gems[gi]
                                ? 'fill-[#2dd4bf] text-[#2dd4bf]'
                                : 'text-white/20'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="mt-2 w-full">
                      <div className="truncate text-xs font-medium text-white/90">
                        {getLevelTitle(num)}
                      </div>
                      <div className="font-hud text-[11px] text-white/55">
                        {rec.bestScore > 0 ? rec.bestScore.toLocaleString('id-ID') : 'Belum main'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* === PORTRAIT MOBILE LANDSCAPE PROMPT === */}
      {isPortraitMobile && !dismissRotatePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1c17]/94 p-6 text-center">
          <div className="w-full max-w-xs space-y-4 rounded-3xl border border-white/15 bg-[#122b23] p-6 shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1d4537] text-[#34d399]">
              <RotateCw className="h-8 w-8" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Gunakan Mode Landscape
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                Putar HP Anda ke posisi mendatar agar tampilan Rimbo 3D lebih luas dan kontrol sentuh lebih nyaman.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void lockLandscape()}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#e0522b] px-4 py-2.5 text-sm font-bold text-white active:scale-[0.98]"
              >
                <RotateCw className="h-4 w-4" />
                Putar ke Landscape
              </button>
              <button
                type="button"
                onClick={() => setDismissRotatePrompt(true)}
                className="flex min-h-[42px] w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 hover:bg-white/10"
              >
                Lanjutkan Saja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
