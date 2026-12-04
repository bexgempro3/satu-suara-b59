export const FPS = 24;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/**
 * Metric scale constants (1 unit = 1m).
 * Universal prop pivot: bottom-center at y = 0, facing +Z.
 */
export const SCALE = {
  heroHeight: 1.78,
  legLength: 0.92,
  torsoHeight: 0.56,
  headHeight: 0.24,
  shoulderWidth: 0.44,
  hullRadius: 2.15,
  deckFloorY: 0,
  deckCeilingY: 2.95,
  surfaceWaterY: 5.2,
  bridgeDeckY: 6.15,
  conningTowerTopY: 7.55,
  periscopeHeight: 3.1,
} as const;

export const PALETTE = {
  // Act 1-2: 60% oppressive submarine hull steel & humid mist
  hullSteelDark: "#10181b",
  hullSteelMid: "#1e2c32",
  hullSteelRib: "#27373e",
  floorGrate: "#161d21",
  fogInterior: "#1a1312",

  // 30% aged brass, copper pipes, wood/skin/uniforms
  brassAged: "#8f6f3c",
  brassBright: "#c49d56",
  copperPipe: "#6e422e",
  uniformNavy: "#141a24",
  uniformLapel: "#1c2432",
  capVisor: "#0b0e13",
  skinWarm: "#d6a485",
  skinSweat: "#e4b89c",
  mapTableOak: "#473121",
  chartPaper: "#d9cdb2",

  // 10% motivated interior accents
  emergencyRed: "#ff2d1a",
  emergencyAmber: "#ff8c29",
  crtGreen: "#33f58e",
  panelSafeGreen: "#42f2a8",
  steamWhite: "#c8dbe2",

  // Act 3: Climax -> Payoff ocean surface shift
  oceanDeep: "#071220",
  oceanCrest: "#193148",
  oceanFoam: "#c7ddeb",
  skyNightHorizon: "#0c1829",
  skyNightZenith: "#03070e",
  searchlightBeam: "#dceeff",
  searchlightCore: "#fff1d4",
  destroyerSilhouette: "#0b1118",
} as const;

export const LIGHT_PRESETS = {
  interiorAmbient: 0.11,
  surfaceAmbient: 0.09,
} as const;
