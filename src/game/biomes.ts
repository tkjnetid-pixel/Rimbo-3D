import type { BiomeMode, SingleBiome } from './types';

export interface BiomePalette {
  id: SingleBiome;
  label: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  rimColor: string;
  rimIntensity: number;
  foliagePrimary: string;
  foliageSecondary: string;
  trunkColor: string;
  rockPrimary: string;
  rockSecondary: string;
  accentCrystal: string;
  distantMountain: string;
  cloudColor: string;
  particleColor: string;
  accentHex: string;
}

export const BIOME_PALETTES: Record<SingleBiome, BiomePalette> = {
  hutan: {
    id: 'hutan',
    label: 'Hutan',
    skyTop: '#2f82b8',
    skyBottom: '#b9e3c6',
    fogColor: '#a6d9b8',
    fogNear: 28,
    fogFar: 98,
    hemiSky: '#a8e4ff',
    hemiGround: '#3d5c32',
    hemiIntensity: 1.05,
    sunColor: '#fff1cc',
    sunIntensity: 2.35,
    rimColor: '#98f5be',
    rimIntensity: 0.75,
    foliagePrimary: '#2f7a3e',
    foliageSecondary: '#4ca64e',
    trunkColor: '#69442a',
    rockPrimary: '#6d7569',
    rockSecondary: '#536252',
    accentCrystal: '#e6b83c',
    distantMountain: '#4e8473',
    cloudColor: '#f5fbf7',
    particleColor: '#fff2a6',
    accentHex: '#2f7a3e',
  },
  pegunungan: {
    id: 'pegunungan',
    label: 'Pegunungan',
    skyTop: '#31598f',
    skyBottom: '#f2c9a0',
    fogColor: '#dfc2a3',
    fogNear: 30,
    fogFar: 105,
    hemiSky: '#cde0ff',
    hemiGround: '#754e35',
    hemiIntensity: 0.98,
    sunColor: '#ffdcb0',
    sunIntensity: 2.55,
    rimColor: '#ffb57a',
    rimIntensity: 0.8,
    foliagePrimary: '#7d6c38',
    foliageSecondary: '#9c8346',
    trunkColor: '#5c3c28',
    rockPrimary: '#8c624a',
    rockSecondary: '#69534b',
    accentCrystal: '#e07a3d',
    distantMountain: '#7d6870',
    cloudColor: '#fff2e6',
    particleColor: '#f7d9b0',
    accentHex: '#c25e2a',
  },
  salju: {
    id: 'salju',
    label: 'Salju',
    skyTop: '#2f6da8',
    skyBottom: '#dff1fc',
    fogColor: '#d2eaf9',
    fogNear: 26,
    fogFar: 94,
    hemiSky: '#d9f2ff',
    hemiGround: '#6c8aa3',
    hemiIntensity: 1.15,
    sunColor: '#f5fbff',
    sunIntensity: 2.25,
    rimColor: '#8cdfff',
    rimIntensity: 0.95,
    foliagePrimary: '#2a5f66',
    foliageSecondary: '#d8eef7',
    trunkColor: '#4c3e3a',
    rockPrimary: '#7f98ad',
    rockSecondary: '#c7dfed',
    accentCrystal: '#57d4ff',
    distantMountain: '#84a5c2',
    cloudColor: '#f7fbff',
    particleColor: '#ffffff',
    accentHex: '#0284c7',
  },
};

export interface BiomeModeInfo {
  id: BiomeMode;
  label: string;
  subtitle: string;
  accent: string;
  gradient: string;
}

export const BIOME_MODES: BiomeModeInfo[] = [
  {
    id: 'hutan',
    label: 'Hutan',
    subtitle: 'Rimba hijau & jembatan kayu',
    accent: '#2f7a3e',
    gradient: 'linear-gradient(135deg, #1f5432 0%, #4ca64e 100%)',
  },
  {
    id: 'pegunungan',
    label: 'Pegunungan',
    subtitle: 'Tebing batu & lembah senja',
    accent: '#c25e2a',
    gradient: 'linear-gradient(135deg, #6e3b25 0%, #d98245 100%)',
  },
  {
    id: 'salju',
    label: 'Salju',
    subtitle: 'Gletser biru & puncak es',
    accent: '#0284c7',
    gradient: 'linear-gradient(135deg, #1e4b7a 0%, #6ac2eb 100%)',
  },
  {
    id: 'gabungan',
    label: 'Gabungan',
    subtitle: 'Hutan → Pegunungan → Salju',
    accent: '#0f766e',
    gradient: 'linear-gradient(135deg, #2f7a3e 0%, #c25e2a 52%, #0284c7 100%)',
  },
];

export function resolveBiomeAtX(
  biomeMode: BiomeMode,
  x: number,
  zoneBreaks: [number, number]
): SingleBiome {
  if (biomeMode !== 'gabungan') return biomeMode;
  if (x < zoneBreaks[0]) return 'hutan';
  if (x < zoneBreaks[1]) return 'pegunungan';
  return 'salju';
}
