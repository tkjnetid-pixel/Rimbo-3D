import * as THREE from 'three';
import type { PlatformDef, RoadModel, SingleBiome } from './types';
import { BIOME_PALETTES } from './biomes';
import { getRoadSideTexture, getRoadTopTexture } from './roads';

export interface HeroRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tail: THREE.Mesh;
  scarfTail: THREE.Mesh;
  shieldAura: THREE.Mesh;
  featherWingL: THREE.Mesh;
  featherWingR: THREE.Mesh;
}

/**
 * Original hero character "Bimo" — an energetic red-panda / forest fox explorer
 * with aviator goggles, teal explorer cap, crimson scarf, canvas backpack,
 * articulated limbs, and striped fluffy tail. Pivot sits flush at bottom-center (y = 0).
 */
export function buildHeroModel(): HeroRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furOrange = new THREE.MeshStandardMaterial({ color: 0xe66a2e, roughness: 0.78, metalness: 0.02 });
  const furCream = new THREE.MeshStandardMaterial({ color: 0xf7e8d0, roughness: 0.82, metalness: 0.0 });
  const furDark = new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.85, metalness: 0.0 });
  const capTeal = new THREE.MeshStandardMaterial({ color: 0x168077, roughness: 0.55, metalness: 0.08 });
  const tunicTeal = new THREE.MeshStandardMaterial({ color: 0x1d6c87, roughness: 0.62, metalness: 0.05 });
  const scarfRed = new THREE.MeshStandardMaterial({ color: 0xd9383a, roughness: 0.7, metalness: 0.0 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xf0be4a, roughness: 0.28, metalness: 0.85 });
  const lensGlass = new THREE.MeshPhysicalMaterial({
    color: 0x7be0ff,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  const backpackMat = new THREE.MeshStandardMaterial({ color: 0x8f6638, roughness: 0.84, metalness: 0.04 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x4d311f, roughness: 0.65, metalness: 0.08 });

  // Torso (explorer vest)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.56, 14), tunicTeal);
  torso.position.y = 0.68;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Cream belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), furCream);
  belly.scale.set(0.85, 0.9, 0.52);
  belly.position.set(0.16, 0.65, 0);
  bodyGroup.add(belly);

  // Leather belt with brass buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.39, 0.1, 14), bootMat);
  belt.position.y = 0.5;
  bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.16), brass);
  buckle.position.set(0.38, 0.5, 0);
  bodyGroup.add(buckle);

  // Backpack on back (-X side since hero faces +X)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.46), backpackMat);
  pack.position.set(-0.36, 0.72, 0);
  pack.castShadow = true;
  bodyGroup.add(pack);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.48, 10), scarfRed);
  bedroll.rotation.x = Math.PI / 2;
  bedroll.position.set(-0.38, 0.96, 0);
  bodyGroup.add(bedroll);

  // Scarf collar & fluttering tail
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.08, 8, 18), scarfRed);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 0.96;
  bodyGroup.add(scarfRing);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.18), scarfRed);
  scarfTail.position.set(-0.46, 0.92, 0.12);
  scarfTail.rotation.z = 0.18;
  bodyGroup.add(scarfTail);

  // Fluffy fox tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 10), furOrange);
  tail.position.set(-0.46, 0.48, 0);
  tail.rotation.z = 1.15;
  tail.castShadow = true;
  bodyGroup.add(tail);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), furCream);
  tailTip.position.set(0, 0.25, 0);
  tail.add(tailTip);

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0.02, 1.28, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 14), furOrange);
  head.scale.set(1.04, 0.94, 1.0);
  head.castShadow = true;
  headGroup.add(head);

  // Cream snout & cheek puffs
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), furCream);
  snout.scale.set(1.1, 0.72, 0.95);
  snout.position.set(0.3, -0.09, 0);
  headGroup.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), furDark);
  nose.position.set(0.46, -0.05, 0);
  headGroup.add(nose);

  // Expressive eyes
  const eyeGeo = new THREE.SphereGeometry(0.065, 10, 10);
  const shineGeo = new THREE.SphereGeometry(0.025, 8, 8);
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.14, 0.14].forEach((zOff) => {
    const eye = new THREE.Mesh(eyeGeo, furDark);
    eye.position.set(0.33, 0.06, zOff);
    headGroup.add(eye);
    const shine = new THREE.Mesh(shineGeo, shineMat);
    shine.position.set(0.385, 0.085, zOff + (zOff > 0 ? -0.02 : 0.02));
    headGroup.add(shine);
  });

  // Pointed ears with dark tips
  const earGeo = new THREE.ConeGeometry(0.13, 0.28, 8);
  const earTipGeo = new THREE.ConeGeometry(0.075, 0.14, 8);
  [-0.24, 0.24].forEach((zOff) => {
    const ear = new THREE.Mesh(earGeo, furOrange);
    ear.position.set(-0.04, 0.34, zOff);
    ear.rotation.x = zOff > 0 ? 0.38 : -0.38;
    ear.rotation.z = 0.12;
    headGroup.add(ear);
    const tip = new THREE.Mesh(earTipGeo, furDark);
    tip.position.y = 0.1;
    ear.add(tip);
  });

  // Explorer Cap + Visor
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capTeal
  );
  capDome.position.set(-0.03, 0.12, 0);
  capDome.rotation.z = 0.12;
  capDome.castShadow = true;
  headGroup.add(capDome);

  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.52), capTeal);
  capBrim.position.set(0.28, 0.22, 0);
  capBrim.rotation.z = -0.14;
  headGroup.add(capBrim);

  // Brass emblem on cap
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12), brass);
  badge.rotation.z = Math.PI / 2;
  badge.position.set(0.33, 0.32, 0);
  headGroup.add(badge);

  // Aviator goggles perched on cap
  [-0.14, 0.14].forEach((zOff) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 8, 14), brass);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0.3, 0.28, zOff);
    headGroup.add(ring);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12), lensGlass);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(0.31, 0.28, zOff);
    headGroup.add(lens);
  });

  // Arms
  const makeArm = (sideZ: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(0.02, 0.88, sideZ);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 6, 10), furOrange);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    g.add(sleeve);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), furCream);
    glove.position.y = -0.32;
    g.add(glove);
    return g;
  };
  const leftArm = makeArm(0.4);
  const rightArm = makeArm(-0.4);
  bodyGroup.add(leftArm, rightArm);

  // Legs (boots touch y = 0)
  const makeLeg = (sideZ: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(0, 0.42, sideZ);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 6, 10), furDark);
    thigh.position.y = -0.14;
    thigh.castShadow = true;
    g.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.22), bootMat);
    boot.position.set(0.05, -0.33, 0);
    boot.castShadow = true;
    g.add(boot);
    return g;
  };
  const leftLeg = makeLeg(0.19);
  const rightLeg = makeLeg(-0.19);
  bodyGroup.add(leftLeg, rightLeg);

  // Power-up visuals: Shield aura (Berry) & Wing feathers (Feather)
  const shieldAura = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 18, 16),
    new THREE.MeshBasicMaterial({
      color: 0x45f5b3,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      wireframe: false,
    })
  );
  shieldAura.position.y = 0.88;
  shieldAura.visible = false;
  root.add(shieldAura);

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xfff5c0,
    emissive: 0xd9a129,
    emissiveIntensity: 0.35,
    roughness: 0.4,
    side: THREE.DoubleSide,
  });
  const wingGeo = new THREE.ConeGeometry(0.22, 0.55, 6);
  const featherWingL = new THREE.Mesh(wingGeo, wingMat);
  featherWingL.position.set(-0.28, 1.0, 0.44);
  featherWingL.rotation.set(0.8, 0, 0.9);
  featherWingL.visible = false;
  const featherWingR = new THREE.Mesh(wingGeo, wingMat);
  featherWingR.position.set(-0.28, 1.0, -0.44);
  featherWingR.rotation.set(-0.8, 0, 0.9);
  featherWingR.visible = false;
  bodyGroup.add(featherWingL, featherWingR);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tail,
    scarfTail,
    shieldAura,
    featherWingL,
    featherWingR,
  };
}

/**
 * Multi-part biome enemy builder (beetle, rockcrab, snowgolem).
 */
export function buildEnemyModel(kind: 'beetle' | 'rockcrab' | 'snowgolem'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'beetle') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshStandardMaterial({ color: 0x7a3a26, roughness: 0.35, metalness: 0.2 })
    );
    shell.position.y = 0.26;
    shell.scale.set(1.15, 0.95, 0.95);
    shell.castShadow = true;
    g.add(shell);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xf2b138, roughness: 0.45 })
    );
    stripe.position.y = 0.62;
    g.add(stripe);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.42, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0x2e221d, roughness: 0.8 })
    );
    base.position.y = 0.18;
    g.add(base);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    [-0.16, 0.16].forEach((z) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
      e.position.set(0.42, 0.4, z);
      g.add(e);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), pupilMat);
      p.position.set(0.49, 0.4, z);
      g.add(p);
    });
  } else if (kind === 'rockcrab') {
    const body = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.46, 0),
      new THREE.MeshStandardMaterial({ color: 0x8a5136, roughness: 0.88, metalness: 0.08 })
    );
    body.position.y = 0.42;
    body.scale.set(1.1, 0.85, 1.0);
    body.castShadow = true;
    g.add(body);

    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.35, 5),
      new THREE.MeshStandardMaterial({ color: 0xd97336, roughness: 0.5 })
    );
    crest.position.y = 0.8;
    g.add(crest);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe48f });
    [-0.18, 0.18].forEach((z) => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), eyeMat);
      e.position.set(0.42, 0.46, z);
      g.add(e);
    });
    const clawGeo = new THREE.BoxGeometry(0.26, 0.18, 0.18);
    const clawMat = new THREE.MeshStandardMaterial({ color: 0x5c3626, roughness: 0.7 });
    [-0.48, 0.48].forEach((z) => {
      const c = new THREE.Mesh(clawGeo, clawMat);
      c.position.set(0.24, 0.28, z);
      g.add(c);
    });
  } else {
    // snowgolem
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6f4fc, roughness: 0.72, metalness: 0.05 });
    const iceMat = new THREE.MeshStandardMaterial({ color: 0x4dbde8, roughness: 0.25, metalness: 0.35 });
    const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), snowMat);
    bottom.position.y = 0.38;
    bottom.castShadow = true;
    g.add(bottom);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), snowMat);
    top.position.y = 0.86;
    top.castShadow = true;
    g.add(top);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 6), iceMat);
    horn.position.y = 1.18;
    g.add(horn);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0d2b45 });
    [-0.11, 0.11].forEach((z) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      e.position.set(0.24, 0.9, z);
      g.add(e);
    });
  }

  return g;
}

/**
 * Builds a styled 3D road platform using the selected RoadModel (1..50).
 */
export function buildRoadPlatform(
  plat: PlatformDef,
  road: RoadModel,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(plat.x, plat.y, 0);

  const topTex = getRoadTopTexture(road, maxAnisotropy).clone();
  topTex.needsUpdate = true;
  topTex.repeat.set(Math.max(1, plat.width / 3.2), Math.max(1, plat.depth / 3.2));

  const sideTex = getRoadSideTexture(road, maxAnisotropy).clone();
  sideTex.needsUpdate = true;
  sideTex.repeat.set(Math.max(1, plat.width / 3.4), Math.max(1, plat.height / 2.8));

  const emissive = road.emissiveColor ? new THREE.Color(road.emissiveColor) : new THREE.Color(0x000000);
  const emissiveIntensity = road.emissiveColor ? 0.32 : 0;

  const topMat = new THREE.MeshStandardMaterial({
    map: topTex,
    roughness: road.roughness,
    metalness: road.metalness,
    emissive,
    emissiveIntensity,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    roughness: Math.min(0.95, road.roughness + 0.12),
    metalness: road.metalness * 0.5,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: road.trimColor,
    roughness: Math.max(0.2, road.roughness - 0.12),
    metalness: road.metalness,
    emissive: road.edgeStyle === 'glow' ? emissive : new THREE.Color(0x000000),
    emissiveIntensity: road.edgeStyle === 'glow' ? 0.6 : 0,
  });

  // Main slab
  const materials = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
  const body = new THREE.Mesh(new THREE.BoxGeometry(plat.width, plat.height, plat.depth), materials);
  body.receiveShadow = true;
  body.castShadow = plat.kind !== 'ground';
  group.add(body);

  const topY = plat.height / 2;

  // Distinct edge geometry trim per road edgeStyle
  if (road.edgeStyle === 'grass_lip' || road.edgeStyle === 'snow_cap') {
    const lipH = 0.24;
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(plat.width + 0.18, lipH, plat.depth + 0.24),
      trimMat
    );
    lip.position.y = topY - lipH / 2 + 0.04;
    lip.receiveShadow = true;
    group.add(lip);
  } else if (road.edgeStyle === 'rail') {
    const railZ = -plat.depth / 2 + 0.2;
    const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.9, 6);
    const count = Math.max(2, Math.floor(plat.width / 2.8) + 1);
    for (let i = 0; i < count; i++) {
      const px = -plat.width / 2 + 0.4 + (i / (count - 1)) * (plat.width - 0.8);
      const post = new THREE.Mesh(postGeo, trimMat);
      post.position.set(px, topY + 0.45, railZ);
      group.add(post);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(plat.width - 0.4, 0.11, 0.11), trimMat);
    bar.position.set(0, topY + 0.82, railZ);
    group.add(bar);
  } else if (road.edgeStyle === 'bollard') {
    const count = Math.max(2, Math.floor(plat.width / 3.4) + 1);
    const geo = new THREE.CylinderGeometry(0.14, 0.18, 0.46, 8);
    for (let i = 0; i < count; i++) {
      const px = -plat.width / 2 + 0.5 + (i / (count - 1)) * (plat.width - 1.0);
      const b = new THREE.Mesh(geo, trimMat);
      b.position.set(px, topY + 0.23, -plat.depth / 2 + 0.25);
      group.add(b);
    }
  } else if (road.edgeStyle === 'glow') {
    const stripGeo = new THREE.BoxGeometry(plat.width + 0.08, 0.14, 0.18);
    const fStrip = new THREE.Mesh(stripGeo, trimMat);
    fStrip.position.set(0, topY - 0.08, plat.depth / 2 + 0.04);
    const bStrip = new THREE.Mesh(stripGeo, trimMat);
    bStrip.position.set(0, topY - 0.08, -plat.depth / 2 - 0.04);
    group.add(fStrip, bStrip);
  } else if (road.edgeStyle === 'logs') {
    const logGeo = new THREE.CylinderGeometry(0.18, 0.18, plat.width + 0.2, 8);
    [-1, 1].forEach((s) => {
      const log = new THREE.Mesh(logGeo, trimMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, topY - 0.04, s * (plat.depth / 2 + 0.04));
      group.add(log);
    });
  } else if (road.edgeStyle === 'stepped') {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(plat.width + 0.28, 0.22, plat.depth + 0.34),
      trimMat
    );
    step.position.y = topY - 0.16;
    group.add(step);
  }

  // Deep under-pillar extension for non-floating ground platforms so world never looks paper-thin
  if (plat.kind === 'ground') {
    const skirtMat = new THREE.MeshStandardMaterial({ color: road.sideColor, roughness: 0.92 });
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(plat.width - 0.2, 14, plat.depth - 0.3),
      skirtMat
    );
    skirt.position.y = -plat.height / 2 - 7;
    group.add(skirt);
  } else if (plat.kind === 'pillar') {
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(plat.width + 0.35, 0.55, plat.depth + 0.35),
      trimMat
    );
    collar.position.y = topY - 0.27;
    collar.castShadow = true;
    collar.receiveShadow = true;
    group.add(collar);
  }

  return group;
}

const questionTexCache = new Map<string, THREE.CanvasTexture>();
function getQuestionTexture(): THREE.CanvasTexture {
  const existing = questionTexCache.get('q');
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2b129';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#995c0c';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);
  ctx.fillStyle = '#472804';
  ctx.beginPath();
  ctx.arc(18, 18, 5, 0, Math.PI * 2);
  ctx.arc(110, 18, 5, 0, Math.PI * 2);
  ctx.arc(18, 110, 5, 0, Math.PI * 2);
  ctx.arc(110, 110, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9e6';
  ctx.font = 'bold 80px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  questionTexCache.set('q', tex);
  return tex;
}

export function buildInteractiveBlock(kind: 'question' | 'brick' | 'solid', biome: SingleBiome): THREE.Mesh {
  const pal = BIOME_PALETTES[biome];
  const geo = new THREE.BoxGeometry(1.12, 1.12, 1.12);
  let mat: THREE.MeshStandardMaterial;
  if (kind === 'question') {
    mat = new THREE.MeshStandardMaterial({
      map: getQuestionTexture(),
      roughness: 0.35,
      metalness: 0.25,
      emissive: 0x7a4c00,
      emissiveIntensity: 0.2,
    });
  } else {
    mat = new THREE.MeshStandardMaterial({
      color: kind === 'brick' ? (biome === 'salju' ? 0x6ba8c9 : pal.rockPrimary) : 0x5c5c5c,
      roughness: 0.78,
      metalness: 0.08,
    });
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildUsedBlockMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0x7a6d5e, roughness: 0.85, metalness: 0.1 });
}

export function buildCoinMesh(): THREE.Group {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffcf40,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x6e4b00,
    emissiveIntensity: 0.22,
  });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.11, 16), gold);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({ color: 0xfff5c0, roughness: 0.2, metalness: 0.9 })
  );
  star.scale.set(1, 1, 0.7);
  g.add(star);
  return g;
}

export function buildGemMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x22e3c8,
    emissive: 0x0a6e60,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 1,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), mat);
  crystal.scale.set(0.88, 1.25, 0.88);
  g.add(crystal);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.055, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xffe073, roughness: 0.25, metalness: 0.85 })
  );
  g.add(ring);
  return g;
}

export function buildSpringPad(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.82, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.5, metalness: 0.6 })
  );
  base.position.y = 0.11;
  g.add(base);

  const coil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10),
    new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.28, metalness: 0.85 })
  );
  coil.position.y = 0.3;
  g.add(coil);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.18, 16),
    new THREE.MeshStandardMaterial({
      color: 0xe6453a,
      roughness: 0.38,
      metalness: 0.15,
      emissive: 0x5c110c,
      emissiveIntensity: 0.2,
    })
  );
  pad.position.y = 0.48;
  pad.castShadow = true;
  g.add(pad);
  return g;
}

export function buildHazardSpikes(width: number, biome: SingleBiome): THREE.Group {
  const g = new THREE.Group();
  const color = biome === 'salju' ? 0x70d9ff : biome === 'pegunungan' ? 0xf06d35 : 0xd64545;
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.32,
    metalness: 0.55,
    emissive: biome === 'pegunungan' ? 0x6b2005 : 0x000000,
    emissiveIntensity: 0.4,
  });
  const count = Math.max(3, Math.floor(width * 2));
  const geo = new THREE.ConeGeometry(0.24, 0.72, 6);
  for (let i = 0; i < count; i++) {
    const spike = new THREE.Mesh(geo, mat);
    spike.position.x = -width / 2 + 0.28 + (i / (count - 1)) * (width - 0.56);
    spike.position.y = 0.36;
    spike.castShadow = true;
    g.add(spike);
  }
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.18, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.75 })
  );
  base.position.y = 0.09;
  g.add(base);
  return g;
}

export function buildCheckpointTotem(biome: SingleBiome): { group: THREE.Group; orb: THREE.Mesh } {
  const group = new THREE.Group();
  const pal = BIOME_PALETTES[biome];
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 2.4, 8),
    new THREE.MeshStandardMaterial({ color: pal.trunkColor, roughness: 0.85 })
  );
  pole.position.y = 1.2;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.16, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x8a6d43, roughness: 0.7 })
  );
  arm.position.set(0.32, 2.1, 0);
  group.add(arm);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({
      color: 0xaab4bd,
      roughness: 0.25,
      metalness: 0.3,
      emissive: 0x222629,
      emissiveIntensity: 0.2,
    })
  );
  orb.position.set(0.65, 1.65, 0);
  group.add(orb);
  return { group, orb };
}

export function buildGoalArchway(biome: SingleBiome): { group: THREE.Group; flag: THREE.Mesh } {
  const group = new THREE.Group();
  const pal = BIOME_PALETTES[biome];
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xdfd8cc, roughness: 0.72, metalness: 0.05 });
  const trimMat = new THREE.MeshStandardMaterial({ color: pal.accentCrystal, roughness: 0.3, metalness: 0.75 });

  [-2.1, 2.1].forEach((z) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.2, 0.85), stoneMat);
    pillar.position.set(0, 2.6, z);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.4, 1.15), trimMat);
    cap.position.set(0, 5.3, z);
    group.add(cap);
  });

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 5.6), stoneMat);
  lintel.position.set(0, 5.5, 0);
  lintel.castShadow = true;
  group.add(lintel);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), trimMat);
  crest.position.set(0, 6.45, 0);
  group.add(crest);

  // Flag pole on the side
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 6.8, 10),
    new THREE.MeshStandardMaterial({ color: 0xf0be4a, roughness: 0.25, metalness: 0.85 })
  );
  pole.position.set(0, 3.4, 1.2);
  group.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.85, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0xe6453a,
      roughness: 0.65,
      emissive: 0x5c110c,
      emissiveIntensity: 0.25,
    })
  );
  flag.position.set(0.8, 6.0, 1.2);
  group.add(flag);

  return { group, flag };
}

export function buildSceneryProp(
  kind: 'tree' | 'rock' | 'crystal' | 'bush' | 'peak' | 'arch' | 'cloud',
  biome: SingleBiome
): THREE.Group {
  const g = new THREE.Group();
  const pal = BIOME_PALETTES[biome];

  if (kind === 'tree') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 2.4, 7),
      new THREE.MeshStandardMaterial({ color: pal.trunkColor, roughness: 0.9 })
    );
    trunk.position.y = 1.2;
    g.add(trunk);

    const f1 = new THREE.Mesh(
      new THREE.ConeGeometry(1.65, 2.5, 7),
      new THREE.MeshStandardMaterial({ color: pal.foliagePrimary, roughness: 0.82 })
    );
    f1.position.y = 2.9;
    g.add(f1);

    const f2 = new THREE.Mesh(
      new THREE.ConeGeometry(1.25, 2.1, 7),
      new THREE.MeshStandardMaterial({
        color: biome === 'salju' ? pal.foliageSecondary : pal.foliageSecondary,
        roughness: 0.78,
      })
    );
    f2.position.y = 4.2;
    g.add(f2);
  } else if (kind === 'bush') {
    const mat = new THREE.MeshStandardMaterial({ color: pal.foliageSecondary, roughness: 0.85 });
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 - i * 0.08, 0), mat);
      s.position.set((i - 1) * 0.55, 0.45, (i % 2) * 0.25);
      g.add(s);
    }
  } else if (kind === 'rock') {
    const mat = new THREE.MeshStandardMaterial({ color: pal.rockPrimary, roughness: 0.9 });
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), mat);
    main.position.y = 1.1;
    main.scale.set(1.2, 1.4, 0.9);
    g.add(main);
    const sub = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({ color: pal.rockSecondary, roughness: 0.88 })
    );
    sub.position.set(1.1, 0.6, 0.3);
    g.add(sub);
  } else if (kind === 'arch') {
    const mat = new THREE.MeshStandardMaterial({ color: pal.rockPrimary, roughness: 0.88 });
    [-1.4, 1.4].forEach((x) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.6, 0.9), mat);
      p.position.set(x, 1.8, 0);
      g.add(p);
    });
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 1.0), mat);
    top.position.y = 3.7;
    g.add(top);
  } else if (kind === 'crystal') {
    const mat = new THREE.MeshPhysicalMaterial({
      color: pal.accentCrystal,
      roughness: 0.16,
      metalness: 0.2,
      clearcoat: 1,
      emissive: biome === 'salju' ? 0x165e85 : 0x000000,
      emissiveIntensity: 0.28,
    });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 6), mat);
    c1.position.y = 1.4;
    g.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.8, 6), mat);
    c2.position.set(0.55, 0.9, 0.2);
    c2.rotation.z = -0.35;
    g.add(c2);
  } else if (kind === 'peak') {
    const body = new THREE.Mesh(
      new THREE.ConeGeometry(8.5, 19, 6),
      new THREE.MeshStandardMaterial({ color: pal.distantMountain, roughness: 0.95 })
    );
    body.position.y = 9.5;
    g.add(body);
    if (biome === 'salju' || biome === 'pegunungan') {
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(3.6, 7.6, 6),
        new THREE.MeshStandardMaterial({ color: biome === 'salju' ? 0xf2faff : 0xe3dfd8, roughness: 0.85 })
      );
      cap.position.y = 15.6;
      g.add(cap);
    }
  } else if (kind === 'cloud') {
    const mat = new THREE.MeshStandardMaterial({
      color: pal.cloudColor,
      roughness: 0.95,
      metalness: 0,
    });
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(i === 1 ? 1.55 : 1.15, 10, 8),
        mat
      );
      puff.position.set((i - 1) * 1.45, i === 1 ? 0.4 : 0, 0);
      puff.scale.set(1.2, 0.72, 0.9);
      g.add(puff);
    }
  }

  return g;
}
