import * as THREE from 'three';

export function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise2D(x * freq, z * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return value;
}

interface LandLobe {
  x: number;
  z: number;
  rx: number;
  rz: number;
  rot: number;
  height: number;
}

/**
 * Vast unified Pelagos continent (~2.5x larger), anchored by Valenport's Golden Horn
 * peninsula in the south, Reef Trade City in the far northwest, Solstice Harbor in
 * the northeast, and the Alpine peaks of Frostcrown Spire in the north.
 */
const LAND_LOBES: LandLobe[] = [
  // South-Central Valenport Capital Peninsula & Aqueduct Foothills
  { x: -50, z: 40, rx: 56, rz: 42, rot: -0.22, height: 2.85 },
  // Galata / Pera Opposing Headland on the SW bank of the Golden Horn
  { x: -83, z: 51, rx: 22, rz: 16, rot: 0.25, height: 2.35 },
  // Western Cape (Mistwatch Lighthouse)
  { x: -96, z: 42, rx: 26, rz: 19, rot: 0.24, height: 2.4 },
  // Southern Pearl Spit (Shellcove)
  { x: -48, z: 72, rx: 22, rz: 16, rot: 0.08, height: 1.9 },
  // Far Northwestern Reef Cove Peninsula (Reef Trade City)
  { x: -102, z: -16, rx: 36, rz: 28, rot: 0.22, height: 3.1 },
  // Northwestern Fjord Coast (Tidehollow)
  { x: -108, z: -44, rx: 28, rz: 22, rot: -0.25, height: 2.9 },
  // Northwestern Mirror Lake Basin (Glass-Tide Cathedral)
  { x: -68, z: -46, rx: 36, rz: 30, rot: 0.14, height: 4.6 },
  // North-Central Alpine Highlands (Frostcrown Spire base & Frostveil)
  { x: -16, z: -46, rx: 52, rz: 36, rot: 0.12, height: 5.8 },
  // Central Sweeping River Valley & Reedford Crossing
  { x: -12, z: 16, rx: 54, rz: 40, rot: -0.35, height: 2.9 },
  // East-Central Caravan Basin (Lumenbrook & Gloomwake Hills)
  { x: 28, z: 4, rx: 52, rz: 38, rot: 0.24, height: 3.3 },
  // Southeastern Peninsula (Amberfin Pier)
  { x: 46, z: 36, rx: 32, rz: 24, rot: -0.28, height: 2.4 },
  // Far Northeastern Sunlit Headlands & Waterfront Peninsula (Solstice Harbor)
  { x: 42, z: -20, rx: 35, rz: 30, rot: -0.22, height: 3.2 },
  { x: 60, z: -24, rx: 16, rz: 14, rot: -0.25, height: 2.3 },
  { x: 24, z: -48, rx: 34, rz: 26, rot: 0.35, height: 4.1 },
  // Eastern Salt Cliffs (Saltwind Reach peninsula)
  { x: 78, z: -4, rx: 21, rz: 17, rot: -0.3, height: 2.6 },
  // Hidden Offshore Smuggler's Cove Island (far southwest off Mistwatch)
  { x: -124, z: 62, rx: 12.5, rz: 9.5, rot: -0.38, height: 2.1 },
  // Scenic Outer Sea Stacks & Islets
  { x: 108, z: -38, rx: 14, rz: 11, rot: -0.45, height: 2.5 },
  { x: -136, z: -30, rx: 15, rz: 12, rot: 0.2, height: 2.4 },
  { x: -10, z: 72, rx: 16, rz: 12, rot: 0.35, height: 2.1 },
];

function smoothEllipticalLobe(wx: number, wz: number, lobe: LandLobe): number {
  const dx = wx - lobe.x;
  const dz = wz - lobe.z;
  const cosR = Math.cos(lobe.rot);
  const sinR = Math.sin(lobe.rot);
  const lx = (dx * cosR - dz * sinR) / lobe.rx;
  const lz = (dx * sinR + dz * cosR) / lobe.rz;
  const normSq = lx * lx + lz * lz;
  if (normSq >= 1.35) return 0;
  const falloff = Math.max(0, 1 - normSq * 0.74);
  return falloff * falloff * (3 - 2 * falloff);
}

function flattenTerrace(
  h: number,
  x: number,
  z: number,
  tx: number,
  tz: number,
  radius: number,
  targetH: number,
  strength = 0.9
): number {
  const d = Math.hypot(x - tx, z - tz);
  if (d >= radius) return h;
  const blend = 1 - d / radius;
  return THREE.MathUtils.lerp(h, targetH, blend * blend * strength);
}

/**
 * Computes minimum distance and progress `t` to a polyline spine for carving
 * curved Constantinople Golden Horn estuaries and fjords.
 */
function distanceToSpine(
  x: number,
  z: number,
  pts: Array<[number, number, number]>
): { dist: number; halfWidth: number; depth: number } {
  let bestDist = 9999;
  let bestHW = 4;
  let bestDepth = 5;

  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, aw] = pts[i];
    const [bx, bz, bw] = pts[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const lenSq = vx * vx + vz * vz || 1;
    const u = THREE.MathUtils.clamp(((x - ax) * vx + (z - az) * vz) / lenSq, 0, 1);
    const px = ax + vx * u;
    const pz = az + vz * u;
    const d = Math.hypot(x - px, z - pz);
    const hw = THREE.MathUtils.lerp(aw, bw, u);
    const normalized = d / hw;
    if (normalized < bestDist / bestHW) {
      bestDist = d;
      bestHW = hw;
      // Deeper toward the harbor mouth (i=0), gently shallower at inner horn tip
      const tGlobal = (i + u) / (pts.length - 1);
      bestDepth = THREE.MathUtils.lerp(7.4, 4.6, tGlobal);
    }
  }
  return { dist: bestDist, halfWidth: bestHW, depth: bestDepth };
}

// Solstice Harbor Open Eastern Gulf Spine: sweeps directly from the open NE ocean
// right up against Solstice Harbor's seawalls and pier ([64, -26]).
const SOLSTICE_GULF_SPINE: Array<[number, number, number]> = [
  [102, -52, 24.0],
  [88, -42, 18.0],
  [77, -33, 12.5],
  [74.2, -31.2, 5.8],
];

// Golden Horn Estuary Spine: wide sea mouth SW of Valenport curving deep NW between
// Valenport's triangular peninsula and the Galata/Pera headland.
const GOLDEN_HORN_SPINE: Array<[number, number, number]> = [
  [-63.5, 67.5, 9.5], // Outer Golden Horn mouth opening to southern sea
  [-67.5, 57.5, 7.6], // Inner chain entrance between Seraglio Point & Galata
  [-72.0, 48.5, 6.2], // Main sheltered Golden Horn anchorage beside Valenport sea-walls
  [-76.5, 39.5, 4.9], // Upper curved Horn (crossed by arched stone bridge)
  [-80.5, 30.5, 3.6], // Inner Horn freshwater basin
];

/**
 * Computes organic elevation across the 540x440 Pelagos continent, including
 * the Golden Horn estuary, Valenport's peninsula, Alpine Frostcrown peaks,
 * and Glass-Tide Cathedral mirror-lake crater.
 */
export function getTerrainHeight(x: number, z: number, _chaosUnlocked = false): number {
  const warpX =
    (fbm2D(x * 0.01 + 3.1, z * 0.01 - 1.7, 3) - 0.5) * 28.0 +
    (fbm2D(x * 0.036 - 2.3, z * 0.036 + 4.1, 2) - 0.5) * 7.5;
  const warpZ =
    (fbm2D(x * 0.01 - 5.4, z * 0.01 + 2.8, 3) - 0.5) * 28.0 +
    (fbm2D(x * 0.036 + 6.2, z * 0.036 - 1.9, 2) - 0.5) * 7.5;

  const wx = x + warpX;
  const wz = z + warpZ;

  let landMask = 0;
  let elevSum = 0;
  let weightSum = 0.0001;

  for (let i = 0; i < LAND_LOBES.length; i++) {
    const lobe = LAND_LOBES[i];
    const m = smoothEllipticalLobe(wx, wz, lobe);
    if (m > 0) {
      landMask = Math.max(landMask, m);
      const w = m * m + 0.01;
      elevSum += lobe.height * (0.48 + 0.52 * m) * w;
      weightSum += w;
    }
  }

  const ridgeNoise = 1 - Math.abs(fbm2D(x * 0.019 + 11.2, z * 0.019 - 4.3, 4) * 2 - 1);
  const detailNoise = fbm2D(x * 0.045 - 7.1, z * 0.045 + 9.3, 3) - 0.5;

  let h = -3.9;
  if (landMask > 0.06) {
    const baseElev = elevSum / weightSum;
    const ridgeBoost = Math.pow(ridgeNoise, 2) * 3.4 * Math.max(0, landMask - 0.25);
    h = -2.2 + landMask * (2.3 + baseElev) + ridgeBoost + detailNoise * 1.25;
  } else {
    h = -3.9 + detailNoise * 0.65;
  }

  // --- 1. Sculpt High Alpine Mountain Citadel Peak: Frostcrown Spire at [-16, -54] ---
  const dFrost = Math.hypot(x + 16, z + 54);
  if (dFrost < 31.0) {
    const norm = 1 - dFrost / 31.0;
    const peakShape = Math.pow(norm, 1.28);
    const angle = Math.atan2(z + 54, x + 16);
    const crag =
      (Math.sin(angle * 6.0 + 0.7) * 0.7 + (fbm2D(x * 0.085, z * 0.085, 2) - 0.5) * 1.85) *
      (1 - norm * 0.45);
    h += peakShape * 14.5 + crag * norm * 2.6;

    // Upper Citadel Summit Terrace
    if (dFrost < 6.4) {
      const flatBlend = 1 - dFrost / 6.4;
      h = THREE.MathUtils.lerp(h, 18.2, flatBlend * flatBlend * 0.94);
    }
  }

  // --- 2. Sculpt Water/Ice Lore Location: Glass-Tide Cathedral Mirror Basin at [-68, -46] ---
  const dCath = Math.hypot(x + 68, z + 46);
  if (dCath < 17.5) {
    if (dCath < 9.2) {
      const bowl = 1 - dCath / 9.2;
      h = THREE.MathUtils.lerp(h, -0.35, Math.min(1, bowl * 1.25));
    } else {
      const rim = Math.sin(((dCath - 9.2) / 8.3) * Math.PI);
      const angle = Math.atan2(z + 46, x + 68);
      const southGap = angle > 1.0 && angle < 2.2 ? 0.15 : 1.0;
      h += rim * 3.8 * southGap;
    }
  }

  // --- 3. Sculpt Constantinople-Style Golden Horn Estuary & Walled Port Bays ---
  if (x > -92 && x < -48 && z > 22 && z < 78) {
    const horn = distanceToSpine(x, z, GOLDEN_HORN_SPINE);
    if (horn.dist < horn.halfWidth) {
      const cut = 1 - horn.dist / horn.halfWidth;
      const smoothCut = cut * cut * (3 - 2 * cut);
      h -= smoothCut * horn.depth;
    }
  }

  // Solstice Harbor terrace flattened slightly west-biased before carving the open eastern Gulf
  h = flattenTerrace(h, x, z, 63.0, -25.5, 9.2, 1.85, 0.92);

  // Solstice Harbor Open Sea Gulf & Eastern/Western Port Anchorages
  if (x > 58 && z < -12) {
    const gulf = distanceToSpine(x, z, SOLSTICE_GULF_SPINE);
    if (gulf.dist < gulf.halfWidth) {
      const cut = 1 - gulf.dist / gulf.halfWidth;
      const smoothCut = cut * cut * (3 - 2 * cut);
      h -= smoothCut * 7.2;
    }
  }
  const reefLagoonDist = Math.hypot(x + 116, z + 10);
  if (reefLagoonDist < 11.5) {
    const cut = 1 - reefLagoonDist / 11.5;
    h -= cut * cut * 5.6;
  }
  const amberBayDist = Math.hypot(x - 56, z - 46);
  if (amberBayDist < 9.5) {
    const cut = 1 - amberBayDist / 9.5;
    h -= cut * cut * 4.8;
  }

  // --- 4. Shape Valenport Triangular Peninsula, Galata Bank & City Terraces ---
  // Valenport Capital Citadel Peninsula (bordered on W/SW by Golden Horn)
  h = flattenTerrace(h, x, z, -56.5, 46.5, 11.8, 1.95, 0.94);
  // Seraglio Point (Eastern Golden Horn Chain Tower promontory)
  h = flattenTerrace(h, x, z, -54.5, 58.5, 4.6, 1.42, 0.92);
  // Galata / Pera Opposing Fortified Headland & Chain Tower promontory
  h = flattenTerrace(h, x, z, -79.5, 54.0, 6.2, 1.68, 0.92);
  h = flattenTerrace(h, x, z, -75.0, 56.5, 4.2, 1.42, 0.92);

  h = flattenTerrace(h, x, z, -106, -16, 9.6, 1.85, 0.92); // Reef Trade City

  // 8 Minor Settlements + Smuggler's Cove
  h = flattenTerrace(h, x, z, -96, 42, 5.2, 2.05, 0.9); // Mistwatch
  h = flattenTerrace(h, x, z, -114, -44, 5.2, 1.9, 0.9); // Tidehollow
  h = flattenTerrace(h, x, z, -26, -24, 5.6, 2.8, 0.9); // Frostveil Outpost
  h = flattenTerrace(h, x, z, -14, 18, 5.2, 1.6, 0.9); // Reedford
  h = flattenTerrace(h, x, z, 24, 6, 5.4, 1.85, 0.9); // Lumenbrook
  h = flattenTerrace(h, x, z, -48, 76, 5.0, 1.25, 0.88); // Shellcove
  h = flattenTerrace(h, x, z, 82, -6, 5.2, 1.95, 0.9); // Saltwind Reach
  h = flattenTerrace(h, x, z, 46, 38, 5.0, 1.5, 0.88); // Amberfin Pier
  h = flattenTerrace(h, x, z, -124, 62, 4.6, 1.4, 0.88); // Smuggler's Cove

  // 4 Enemy Darkness Outposts
  h = flattenTerrace(h, x, z, -34, 16, 5.5, 2.15, 0.92); // Ashen Fang Camp
  h = flattenTerrace(h, x, z, -84, -10, 5.5, 2.35, 0.92); // Dreadreef Encampment
  h = flattenTerrace(h, x, z, 12, -38, 5.6, 3.25, 0.92); // Rimeblight Outpost
  h = flattenTerrace(h, x, z, 38, 12, 5.6, 2.45, 0.92); // Gloomwake Bastion

  // --- 5. Carve Meltwater River running south from Frostcrown past Reedford to the southern sea ---
  if (z > -38 && z < 78 && x > -34 && x < 24) {
    const riverX = -11.5 + Math.sin(z * 0.08 + 0.4) * 8.5 + (z + 20) * 0.06;
    const dRiver = Math.abs(x - riverX);
    const dReed = Math.hypot(x + 14, z - 18);
    const dFrost = Math.hypot(x + 16, z + 54);
    const dAsh = Math.hypot(x + 34, z - 16);
    if (dRiver < 3.6 && dReed > 4.2 && dFrost > 16 && dAsh > 5.0) {
      const cut = 1 - dRiver / 3.6;
      h -= cut * cut * 3.5;
    }
  }

  return h;
}
