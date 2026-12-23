import type { BiomeMode, LevelRecord, SavedProgress } from './types';

const STORAGE_KEY = 'rimbo3d_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  selectedRoadId: 1,
  selectedBiome: 'hutan',
  currentLevel: 1,
  muted: false,
  showTouchControls: 'auto',
  cameraStyle: 'classic',
  records: {},
};

export function loadProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, records: {} };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      selectedRoadId:
        typeof parsed.selectedRoadId === 'number' &&
        parsed.selectedRoadId >= 1 &&
        parsed.selectedRoadId <= 50
          ? parsed.selectedRoadId
          : 1,
      selectedBiome:
        parsed.selectedBiome === 'hutan' ||
        parsed.selectedBiome === 'pegunungan' ||
        parsed.selectedBiome === 'salju' ||
        parsed.selectedBiome === 'gabungan'
          ? parsed.selectedBiome
          : 'hutan',
      currentLevel:
        typeof parsed.currentLevel === 'number' &&
        parsed.currentLevel >= 1 &&
        parsed.currentLevel <= 50
          ? parsed.currentLevel
          : 1,
      muted: Boolean(parsed.muted),
      showTouchControls:
        parsed.showTouchControls === 'on' || parsed.showTouchControls === 'off'
          ? parsed.showTouchControls
          : 'auto',
      cameraStyle: parsed.cameraStyle === 'wide' ? 'wide' : 'classic',
      records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
    };
  } catch {
    return { ...DEFAULT_PROGRESS, records: {} };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordKey(biome: BiomeMode, levelNumber: number): string {
  return `${biome}:${levelNumber}`;
}

export function getLevelRecord(
  progress: SavedProgress,
  biome: BiomeMode,
  levelNumber: number
): LevelRecord {
  return (
    progress.records[recordKey(biome, levelNumber)] ?? {
      completed: false,
      bestScore: 0,
      gems: [false, false, false],
    }
  );
}

export function countTotalGems(progress: SavedProgress): number {
  let total = 0;
  for (const key of Object.keys(progress.records)) {
    const rec = progress.records[key];
    if (rec?.gems) {
      if (rec.gems[0]) total++;
      if (rec.gems[1]) total++;
      if (rec.gems[2]) total++;
    }
  }
  return total;
}
