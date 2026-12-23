import type {
  BiomeMode,
  BlockDef,
  CheckpointDef,
  CoinDef,
  EnemyDef,
  GemDef,
  HazardDef,
  LevelData,
  PlatformDef,
  SceneryPropDef,
  SingleBiome,
  SpringDef,
} from './types';
import { resolveBiomeAtX } from './biomes';

const LEVEL_NAMES: string[] = [
  'Langkah Pertama',
  'Lembah Daun',
  'Jembatan Kuno',
  'Batu Berbisik',
  'Lorong Lumut',
  'Bukit Angin',
  'Tangga Langit',
  'Surya Pagi',
  'Celah Senja',
  'Gerbang Rimba',
  'Puncak Batu',
  'Jurang Koral',
  'Tebing Elang',
  'Rel Lembah',
  'Kubah Awan',
  'Ngaraian Merah',
  'Jalur Gema',
  'Benteng Purba',
  'Kaki Gunung',
  'Cahaya Puncak',
  'Embun Beku',
  'Padang Kristal',
  'Danau Kaca',
  'Jembatan Es',
  'Tundra Putih',
  'Bukit Aurora',
  'Lembah Gletser',
  'Pilar Frost',
  'Badai Halus',
  'Istana Salju',
  'Simpang Tiga',
  'Rimba Berbatu',
  'Senja Membeku',
  'Lintas Alam',
  'Arus Langit',
  'Negeri Awan',
  'Gerbang Ganda',
  'Tanjakan Emas',
  'Lompatan Cepat',
  'Pesta Permata',
  'Batas Horizon',
  'Mahkota Gunung',
  'Kilau Bintang',
  'Jalan Angkasa',
  'Tantangan Besar',
  'Misi Puncak',
  'Pelangi Abadi',
  'Cakra Nusantara',
  'Ujian Legenda',
  'Puncak Rimbo',
];

function createRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function enemyKindForBiome(biome: SingleBiome): 'beetle' | 'rockcrab' | 'snowgolem' {
  if (biome === 'hutan') return 'beetle';
  if (biome === 'pegunungan') return 'rockcrab';
  return 'snowgolem';
}

export function generateLevel(levelNumber: number, biomeMode: BiomeMode): LevelData {
  const clamped = Math.max(1, Math.min(50, Math.round(levelNumber)));
  const difficulty = (clamped - 1) / 49; // 0..1
  const biomeSeedOffset =
    biomeMode === 'hutan' ? 101 : biomeMode === 'pegunungan' ? 211 : biomeMode === 'salju' ? 307 : 409;
  const rng = createRng(clamped * 7919 + biomeSeedOffset * 31);

  const platforms: PlatformDef[] = [];
  const blocks: BlockDef[] = [];
  const enemies: EnemyDef[] = [];
  const coins: CoinDef[] = [];
  const gems: GemDef[] = [];
  const springs: SpringDef[] = [];
  const hazards: HazardDef[] = [];
  const checkpoints: CheckpointDef[] = [];
  const scenery: SceneryPropDef[] = [];

  const targetSegments = 7 + Math.floor(difficulty * 7); // 7 to 14 modular chunks
  const estLength = 78 + targetSegments * 14;
  const zoneBreaks: [number, number] = [estLength * 0.34, estLength * 0.68];

  const getBiome = (x: number): SingleBiome => resolveBiomeAtX(biomeMode, x, zoneBreaks);

  let cursorX = -6;
  let currentY = 0;

  // Starting safe runway
  const startWidth = 18;
  platforms.push({
    id: 'p_start',
    x: cursorX + startWidth / 2,
    y: -1.5,
    width: startWidth,
    height: 3,
    depth: 5.4,
    biome: getBiome(0),
    kind: 'ground',
  });
  // Introductory coin arc and question block right in front of the player
  for (let i = 0; i < 4; i++) {
    coins.push({ id: `c_intro_${i}`, x: 5.5 + i * 1.4, y: 1.4 + (i === 1 || i === 2 ? 0.6 : 0) });
  }
  blocks.push({
    id: 'b_intro_q',
    x: 8.8,
    y: 3.4,
    kind: 'question',
    reward: 'coin',
    biome: getBiome(8.8),
  });
  cursorX += startWidth;

  const gemSpots: { x: number; y: number }[] = [];
  let checkpointPlaced = false;
  const midTargetX = estLength * 0.48;

  for (let seg = 0; seg < targetSegments; seg++) {
    // Decide gap width — always comfortably jumpable (max gap 4.6, normal 2.2..3.8)
    const maxGap = 2.6 + difficulty * 1.8;
    const hasGap = seg > 0 || rng() > 0.3;
    const gap = hasGap ? 2.0 + rng() * (maxGap - 1.6) : 0;
    cursorX += gap;

    // Slight vertical pacing
    const deltaY = rng() > 0.62 ? (rng() > 0.45 ? 1.0 : -0.9) : 0;
    currentY = Math.max(-1.2, Math.min(2.6, currentY + deltaY));
    const segBiome = getBiome(cursorX + 6);

    // Choose modular chunk archetype
    const roll = rng();

    if (roll < 0.22 && seg > 0) {
      // Archetype A: Elevated Moving Platform Bridge
      const bridgeLen = 9 + rng() * 4;
      const moveX = cursorX + bridgeLen / 2;
      platforms.push({
        id: `p_mov_${seg}`,
        x: moveX,
        y: currentY - 0.3,
        width: 4.4,
        height: 0.7,
        depth: 3.8,
        biome: segBiome,
        kind: 'moving',
        moveAxis: rng() > 0.55 ? 'y' : 'x',
        moveRange: 1.8 + rng() * 1.2,
        moveSpeed: 1.3 + difficulty * 0.9,
        movePhase: rng() * Math.PI * 2,
      });
      // Gem spot floating above moving platform
      gemSpots.push({ x: moveX, y: currentY + 3.0 });
      coins.push({ id: `c_mov_${seg}_1`, x: moveX - 2.2, y: currentY + 1.8 });
      coins.push({ id: `c_mov_${seg}_2`, x: moveX + 2.2, y: currentY + 1.8 });
      cursorX += bridgeLen;
    } else if (roll < 0.42) {
      // Archetype B: Mario-style Block Row + Enemy Patrol
      const width = 13 + rng() * 5;
      const cx = cursorX + width / 2;
      platforms.push({
        id: `p_blk_${seg}`,
        x: cx,
        y: currentY - 1.5,
        width,
        height: 3,
        depth: 5.2,
        biome: segBiome,
        kind: 'ground',
      });

      const rowY = currentY + 3.3;
      const rowLen = 4 + Math.floor(rng() * 2);
      const startBX = cx - (rowLen * 1.2) / 2;
      for (let b = 0; b < rowLen; b++) {
        const isQ = b === 1 || (b === rowLen - 2 && rng() > 0.4);
        const reward =
          isQ && seg === 2
            ? 'berry'
            : isQ && seg === Math.floor(targetSegments * 0.65)
            ? 'feather'
            : isQ && rng() > 0.7
            ? 'multi_coin'
            : 'coin';
        blocks.push({
          id: `b_${seg}_${b}`,
          x: startBX + b * 1.25,
          y: rowY,
          kind: isQ ? 'question' : 'brick',
          reward: isQ ? reward : undefined,
          biome: segBiome,
        });
      }
      // Coins floating above the brick row
      for (let i = 0; i < 3; i++) {
        coins.push({
          id: `c_row_${seg}_${i}`,
          x: cx - 1.8 + i * 1.8,
          y: rowY + 1.75,
        });
      }
      gemSpots.push({ x: cx, y: rowY + 2.9 });

      // Enemy patrolling underneath
      enemies.push({
        id: `e_${seg}_1`,
        x: cx + 1.5,
        y: currentY,
        minX: cursorX + 1.5,
        maxX: cursorX + width - 1.5,
        speed: 1.9 + difficulty * 1.8,
        kind: enemyKindForBiome(segBiome),
      });
      if (difficulty > 0.4 && width > 14) {
        enemies.push({
          id: `e_${seg}_2`,
          x: cx - 2.6,
          y: currentY,
          minX: cursorX + 1.2,
          maxX: cursorX + width - 1.2,
          speed: 2.2 + difficulty * 1.8,
          kind: enemyKindForBiome(segBiome),
        });
      }
      cursorX += width;
    } else if (roll < 0.62) {
      // Archetype C: Spring Pad High-Road + Pillar Steps
      const width = 12 + rng() * 4;
      const cx = cursorX + width / 2;
      platforms.push({
        id: `p_spr_${seg}`,
        x: cx,
        y: currentY - 1.5,
        width,
        height: 3,
        depth: 5.2,
        biome: segBiome,
        kind: 'ground',
      });
      const sx = cursorX + 2.6;
      springs.push({
        id: `sp_${seg}`,
        x: sx,
        y: currentY,
        power: 19.5,
      });
      // Floating bonus platform above reachable by spring
      const hiX = sx + 5.2;
      const hiY = currentY + 4.4;
      platforms.push({
        id: `p_hi_${seg}`,
        x: hiX,
        y: hiY - 0.35,
        width: 5.6,
        height: 0.7,
        depth: 3.6,
        biome: segBiome,
        kind: 'floating',
      });
      for (let i = 0; i < 4; i++) {
        coins.push({ id: `c_hi_${seg}_${i}`, x: hiX - 2.1 + i * 1.4, y: hiY + 1.1 });
      }
      gemSpots.push({ x: hiX, y: hiY + 2.2 });

      // Lower hazard or enemy
      if (difficulty > 0.2 && width > 12) {
        hazards.push({
          id: `hz_${seg}`,
          x: cx + 2.4,
          y: currentY,
          width: 2.2,
          biome: segBiome,
        });
      } else {
        enemies.push({
          id: `e_spr_${seg}`,
          x: cx + 2.0,
          y: currentY,
          minX: cursorX + 4.4,
          maxX: cursorX + width - 1.4,
          speed: 2.0 + difficulty * 1.6,
          kind: enemyKindForBiome(segBiome),
        });
      }
      cursorX += width;
    } else if (roll < 0.8) {
      // Archetype D: Stepped Stone Pillars (classic pipe-style jumps)
      const pillars = 3;
      for (let k = 0; k < pillars; k++) {
        const pw = 3.2;
        const py = currentY + (k === 1 ? 1.3 : k === 2 ? 0.4 : 0);
        const px = cursorX + pw / 2;
        platforms.push({
          id: `p_pil_${seg}_${k}`,
          x: px,
          y: py - 2.5,
          width: pw,
          height: 5,
          depth: 4.4,
          biome: segBiome,
          kind: 'pillar',
        });
        coins.push({ id: `c_pil_${seg}_${k}`, x: px, y: py + 1.6 });
        if (k === 1) {
          gemSpots.push({ x: px, y: py + 3.0 });
        }
        cursorX += pw + (k < pillars - 1 ? 2.1 + rng() * 1.2 : 0);
      }
    } else {
      // Archetype E: Stair Pyramid & Runway
      const width = 15 + rng() * 4;
      const cx = cursorX + width / 2;
      platforms.push({
        id: `p_pyr_${seg}`,
        x: cx,
        y: currentY - 1.5,
        width,
        height: 3,
        depth: 5.4,
        biome: segBiome,
        kind: 'ground',
      });
      const steps = 3;
      for (let s = 0; s < steps; s++) {
        const sh = (s + 1) * 1.1;
        platforms.push({
          id: `p_step_${seg}_${s}`,
          x: cursorX + 3.0 + s * 1.3,
          y: currentY + sh / 2,
          width: 1.3,
          height: sh,
          depth: 4.4,
          biome: segBiome,
          kind: 'step',
        });
      }
      coins.push({ id: `c_pyr_${seg}_0`, x: cursorX + 6.4, y: currentY + 4.4 });
      coins.push({ id: `c_pyr_${seg}_1`, x: cursorX + 8.0, y: currentY + 4.8 });
      coins.push({ id: `c_pyr_${seg}_2`, x: cursorX + 9.6, y: currentY + 4.2 });
      enemies.push({
        id: `e_pyr_${seg}`,
        x: cursorX + width - 3.6,
        y: currentY,
        minX: cursorX + 7.2,
        maxX: cursorX + width - 1.2,
        speed: 2.1 + difficulty * 1.7,
        kind: enemyKindForBiome(segBiome),
      });
      cursorX += width;
    }

    // Place checkpoint midway on a solid platform
    if (!checkpointPlaced && cursorX >= midTargetX) {
      const lastPlat = platforms[platforms.length - 1];
      if (lastPlat && (lastPlat.kind === 'ground' || lastPlat.kind === 'pillar')) {
        checkpoints.push({
          id: 'cp_mid',
          x: lastPlat.x,
          y: lastPlat.y + lastPlat.height / 2,
          biome: lastPlat.biome,
        });
        checkpointPlaced = true;
      }
    }
  }

  // Final Goal Runway
  cursorX += 2.2;
  const endWidth = 18;
  const goalY = Math.max(0, currentY * 0.5);
  const goalPlatX = cursorX + endWidth / 2;
  platforms.push({
    id: 'p_goal',
    x: goalPlatX,
    y: goalY - 1.5,
    width: endWidth,
    height: 3,
    depth: 5.8,
    biome: getBiome(goalPlatX),
    kind: 'ground',
  });
  const goalX = cursorX + 9.5;
  const levelLength = cursorX + endWidth;

  // Pick 3 evenly spread gem medallion locations
  if (gemSpots.length >= 3) {
    const idx1 = 0;
    const idx2 = Math.floor(gemSpots.length / 2);
    const idx3 = gemSpots.length - 1;
    [gemSpots[idx1], gemSpots[idx2], gemSpots[idx3]].forEach((g, i) => {
      gems.push({ id: `gem_${i}`, x: g.x, y: g.y, index: i as 0 | 1 | 2 });
    });
  } else {
    for (let i = 0; i < 3; i++) {
      gems.push({
        id: `gem_${i}`,
        x: 16 + ((levelLength - 30) / 3) * i,
        y: 3.6,
        index: i as 0 | 1 | 2,
      });
    }
  }

  // Generate lush outdoor scenery behind & in front of the track
  const totalSpan = levelLength + 40;
  for (let sx = -18; sx < totalSpan; sx += 4.2 + rng() * 2.8) {
    const b = getBiome(sx);
    // Back grove trees / rocks / crystals
    const zBack = -5.8 - rng() * 14;
    const kind =
      b === 'hutan'
        ? rng() > 0.25
          ? 'tree'
          : 'bush'
        : b === 'pegunungan'
        ? rng() > 0.35
          ? 'rock'
          : 'arch'
        : rng() > 0.38
        ? 'tree'
        : 'crystal';

    scenery.push({
      x: sx,
      y: -1.6 - rng() * 1.4,
      z: zBack,
      scale: 0.85 + rng() * 1.15,
      rotY: rng() * Math.PI * 2,
      biome: b,
      kind,
    });

    // Distant majestic peaks
    if (rng() > 0.55) {
      scenery.push({
        x: sx + (rng() - 0.5) * 6,
        y: -8,
        z: -24 - rng() * 22,
        scale: 1.4 + rng() * 1.6,
        rotY: rng() * Math.PI * 2,
        biome: b,
        kind: 'peak',
      });
    }

    // Floating sky clouds
    if (rng() > 0.58) {
      scenery.push({
        x: sx,
        y: 11 + rng() * 8,
        z: -12 - rng() * 18,
        scale: 0.8 + rng() * 0.9,
        rotY: rng() * Math.PI,
        biome: b,
        kind: 'cloud',
      });
    }
  }

  const defaultRoadId =
    biomeMode === 'hutan'
      ? ((clamped - 1) % 14) + 1
      : biomeMode === 'pegunungan'
      ? 15 + ((clamped - 1) % 14)
      : biomeMode === 'salju'
      ? 29 + ((clamped - 1) % 14)
      : 43 + ((clamped - 1) % 8);

  return {
    levelNumber: clamped,
    title: LEVEL_NAMES[clamped - 1] ?? `Level ${clamped}`,
    biomeMode,
    recommendedRoadId: defaultRoadId,
    length: levelLength,
    spawnX: 0,
    spawnY: 0.2,
    goalX,
    goalY,
    timeLimit: Math.round(95 + targetSegments * 7),
    platforms,
    blocks,
    enemies,
    coins,
    gems,
    springs,
    hazards,
    checkpoints,
    scenery,
    zoneBreaks: [levelLength * 0.34, levelLength * 0.68],
  };
}

export function getLevelTitle(levelNumber: number): string {
  return LEVEL_NAMES[Math.max(0, Math.min(49, levelNumber - 1))] ?? `Level ${levelNumber}`;
}
