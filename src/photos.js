// ─────────────────────────────────────────────────────────────────────────────
// PHOTOS CONFIGURATION
// ─────────────────────────────────────────────────────────────────────────────

// All portrait-leaning aspect ratios — matches reference image feel
export const ASPECT_RATIOS = [
  [3, 4],
  [2, 3],
  [3, 4],   // portrait-heavy weighting
  [4, 5],
  [2, 3],
]

export function makePlaceholderPhotos(count) {
  return Array.from({ length: count }, (_, i) => ({
    src: `https://picsum.photos/seed/globe${i + 5}/300/400`,
    aspectIndex: i % ASPECT_RATIOS.length,
    id: i,
  }))
}

// ─────────────────────────────────────────────────────────────────────────────
// LIVE CONFIG — read by engine every frame.
// [REBUILD] keys require engine.rebuildSphere() to take effect.
// ─────────────────────────────────────────────────────────────────────────────
export const CONFIG = {
  // Ring structure  [REBUILD]
  numRings:      5,     // 3–8 visible rings
  photosPerRing: 7,     // cards per ring
  ringTilt:      6,     // subtle random tilt per card in degrees (visual only)

  // Sphere geometry  [REBUILD]
  radius:        3.0,
  cardBaseSize:  0.55,  // base height of a card in world units

  // Depth cues  (live — no rebuild needed)
  minScale:      0.40,   // scale of furthest-back cards
  maxScale:      1.0,    // scale of front cards
  minOpacity:    0.25,   // back cards dim but stay visible (never disappear)
  maxOpacity:    1.0,

  // Background  [REBUILD]
  bgColor:       0x080810,

  // No-hand reset  (live)
  resetEase:      0.025,
  resetThreshold: 0.0006,

  // Rotation inertia  (live)
  inertiaDecay:   0.93,   // higher = coasts longer, feels heavier
  maxVelocity:    0.045,  // tighter cap = no wild spins

  // Hand tracking  (live)
  handSensitivity: 2.2,   // slightly reduced — more controlled
  handSmoothing:   0.70,  // higher = much smoother, absorbs jitter

  // Mouse drag  (live)
  mouseSensitivity: 0.004,

  // Camera — fixed, no zoom
  cameraZ: 9,

  // Computed by buildRings() — do not set manually
  rings: null,
}

// ─────────────────────────────────────────────────────────────────────────────
// buildRings — computes ring latitude positions and stores in CONFIG.rings.
// Called automatically; call again after changing numRings / photosPerRing.
// ─────────────────────────────────────────────────────────────────────────────
export function buildRings() {
  const n   = Math.max(1, Math.round(CONFIG.numRings))
  const ppr = Math.max(3, Math.round(CONFIG.photosPerRing))

  // Distribute rings by equal latitude steps.
  // For n rings we want good globe coverage: roughly -60° to +60°,
  // with rings denser near equator (where circumference is largest).
  // Simple equal-spacing is fine and matches the reference.
  let latitudes
  if (n === 1) {
    latitudes = [0]
  } else if (n === 2) {
    latitudes = [-32, 32]
  } else if (n === 3) {
    latitudes = [-52, 0, 52]
  } else if (n === 4) {
    latitudes = [-55, -18, 18, 55]
  } else if (n === 5) {
    latitudes = [-60, -28, 2, 32, 60]   // slight upward shift — visual weight
  } else if (n === 6) {
    latitudes = [-65, -38, -12, 14, 40, 65]
  } else {
    // General case: linear spread -65° to +65°
    const span = 130
    latitudes = Array.from({ length: n }, (_, i) => -65 + (span / (n - 1)) * i)
  }

  CONFIG.rings = latitudes.map((lat, i) => ({
    latitude:    lat,       // degrees from equator
    photoCount:  ppr,
    // Stagger phase so rings don't stack vertically at the same azimuth
    phaseOffset: (i * (360 / ppr) * 0.618) % 360,  // golden-ratio stagger
  }))
}

// Initialise on module load
buildRings()
