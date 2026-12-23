export type BiomeMode = 'hutan' | 'pegunungan' | 'salju' | 'gabungan';

export type SingleBiome = 'hutan' | 'pegunungan' | 'salju';

export type RoadCategory = 'Hutan' | 'Pegunungan' | 'Salju' | 'Spesial';

export type RoadPattern =
  | 'cobble'
  | 'planks'
  | 'brick'
  | 'stripes'
  | 'checker'
  | 'hex'
  | 'chevron'
  | 'moss'
  | 'crystal'
  | 'weave'
  | 'grate'
  | 'strata'
  | 'runes'
  | 'pebble'
  | 'ice'
  | 'marble'
  | 'diamond'
  | 'log'
  | 'wave'
  | 'slate';

export type RoadEdgeStyle =
  | 'smooth'
  | 'grass_lip'
  | 'snow_cap'
  | 'rail'
  | 'bollard'
  | 'arch'
  | 'stepped'
  | 'glow'
  | 'logs'
  | 'craggy';

export interface RoadModel {
  id: number; // 1 to 50
  name: string;
  category: RoadCategory;
  pattern: RoadPattern;
  edgeStyle: RoadEdgeStyle;
  topColor: string;
  accentColor: string;
  sideColor: string;
  trimColor: string;
  roughness: number;
  metalness: number;
  emissiveColor?: string;
}

export type GameScreen = 'menu' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
  biome: SingleBiome;
  kind: 'ground' | 'bridge' | 'pillar' | 'floating' | 'moving' | 'step';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface BlockDef {
  id: string;
  x: number;
  y: number;
  kind: 'question' | 'brick' | 'solid';
  reward?: 'coin' | 'multi_coin' | 'berry' | 'feather';
  biome: SingleBiome;
}

export interface EnemyDef {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
  kind: 'beetle' | 'rockcrab' | 'snowgolem';
}

export interface CoinDef {
  id: string;
  x: number;
  y: number;
}

export interface GemDef {
  id: string;
  x: number;
  y: number;
  index: 0 | 1 | 2;
}

export interface SpringDef {
  id: string;
  x: number;
  y: number;
  power: number;
}

export interface HazardDef {
  id: string;
  x: number;
  y: number;
  width: number;
  biome: SingleBiome;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  biome: SingleBiome;
}

export interface SceneryPropDef {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  biome: SingleBiome;
  kind: 'tree' | 'rock' | 'crystal' | 'bush' | 'peak' | 'arch' | 'cloud';
}

export interface LevelData {
  levelNumber: number; // 1 to 50
  title: string;
  biomeMode: BiomeMode;
  recommendedRoadId: number;
  length: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  timeLimit: number;
  platforms: PlatformDef[];
  blocks: BlockDef[];
  enemies: EnemyDef[];
  coins: CoinDef[];
  gems: GemDef[];
  springs: SpringDef[];
  hazards: HazardDef[];
  checkpoints: CheckpointDef[];
  scenery: SceneryPropDef[];
  zoneBreaks: [number, number]; // x positions for Combined mode transitions
}

export interface HudSnapshot {
  screen: GameScreen;
  levelNumber: number;
  levelTitle: string;
  biomeMode: BiomeMode;
  activeBiome: SingleBiome;
  roadId: number;
  score: number;
  coins: number;
  lives: number;
  maxLives: number;
  gems: [boolean, boolean, boolean];
  timeLeft: number;
  progress: number; // 0..1
  hasShield: boolean;
  hasFeather: boolean;
  combo: number;
  muted: boolean;
  checkpointReached: boolean;
  newRecord: boolean;
}

export interface LevelRecord {
  completed: boolean;
  bestScore: number;
  gems: [boolean, boolean, boolean];
}

export interface SavedProgress {
  selectedRoadId: number;
  selectedBiome: BiomeMode;
  currentLevel: number;
  muted: boolean;
  showTouchControls: 'auto' | 'on' | 'off';
  cameraStyle: 'classic' | 'wide';
  records: Record<string, LevelRecord>; // key: `${biome}:${levelNumber}`
}
