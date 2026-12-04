import { FPS } from "./design-tokens";

export const TOTAL_DURATION_FRAMES = 1440; // 60.0s @ 24 fps
export const NARRATION_START_FRAME = Math.round(1.5 * FPS); // 36

export const secToFrame = (sec: number) => Math.round(sec * FPS);

/**
 * Exact spoken windows extracted from public/audio/narration/subtitles.vtt
 * for speech-aware ducking of ambient/score beds.
 */
export const SPEECH_WINDOWS: Array<{ start: number; end: number }> = [
  { start: secToFrame(1.5), end: secToFrame(15.84) },   // Scene 1 hook
  { start: secToFrame(16.98), end: secToFrame(20.02) }, // Depth charge impact
  { start: secToFrame(21.18), end: secToFrame(26.92) }, // Savitsky yakin WW3
  { start: secToFrame(27.98), end: secToFrame(34.86) }, // Dua kunci T-5 + satu perintah lagi
  { start: secToFrame(34.86), end: secToFrame(40.56) }, // Semua mata tertuju -> Vasili Arkhipov
  // Pre-climax breath/stillness: 40.56s .. 42.44s (frames 973 .. 1019)
  { start: secToFrame(42.44), end: secToFrame(57.31) }, // Climax refusal -> surface payoff
];

/**
 * VTT-locked action & SFX keyframes (in frames @ 24 fps).
 */
export const CUES = {
  openingTitleEnd: secToFrame(4.2),
  heroStopsAtConsole: secToFrame(6.2),
  wipeSweatStart: secToFrame(11.4),
  depthCharge1: secToFrame(16.55), // right before "Ledakan kapal perang Amerika..."
  savitskySlamsTable: secToFrame(18.0),
  savitskyTurnsToPanel: secToFrame(25.2),
  t5ShieldOpen: secToFrame(27.55), // right before "Dua kunci peluncur..."
  t5KeyTwoTurned: secToFrame(29.85),
  savitskyExtendsKey3: secToFrame(32.5),
  depthCharge2: secToFrame(36.7), // during "Semua mata tertuju..."
  climaxStillnessStart: secToFrame(40.56), // end of "Vasili Arkhipov."
  arkhipovRefusalHand: secToFrame(42.2),   // "Dengan tenang, ia menolak."
  ballastWheelGrab: secToFrame(43.8),
  ballastAirBlast: secToFrame(44.7),      // "Satu suara menghentikan kiamat."
  surfaceBreachStart: secToFrame(47.75),  // "Malam itu, B-59 muncul ke permukaan."
  searchlightSweepHit: secToFrame(52.8),
  endTitleIn: secToFrame(54.8),
} as const;

export type ShotId =
  | "S1A"
  | "S1B"
  | "S1C"
  | "S2A"
  | "S2B"
  | "S2C"
  | "S3A"
  | "S3B"
  | "S4A"
  | "S4B"
  | "S5A"
  | "S5B"
  | "S6A"
  | "S6B"
  | "S6C";

export interface ShotSpec {
  id: ShotId;
  start: number;
  end: number;
  zone: "interior" | "surface";
  fov: number;
}

export const SHOTS: ShotSpec[] = [
  { id: "S1A", start: 0, end: 132, zone: "interior", fov: 28 },     // 5.50s walk down corridor
  { id: "S1B", start: 132, end: 264, zone: "interior", fov: 36 },   // 5.50s arrives console, sonar & depth gauge
  { id: "S1C", start: 264, end: 396, zone: "interior", fov: 48 },   // 5.50s sweating heat + overhead steam leak
  { id: "S2A", start: 396, end: 516, zone: "interior", fov: 34 },   // 5.00s Depth charge 1 + power brownout
  { id: "S2B", start: 516, end: 604, zone: "interior", fov: 46 },   // 3.67s Savitsky shouts near periscope
  { id: "S2C", start: 604, end: 662, zone: "interior", fov: 42 },   // 2.42s Maslennikov steps to T-5 console
  { id: "S3A", start: 662, end: 756, zone: "interior", fov: 48 },   // 3.92s OTS Arkhipov -> shield open & 2 keys armed
  { id: "S3B", start: 756, end: 838, zone: "interior", fov: 62 },   // 3.42s Tight on ARMED 2/3 & Savitsky thrusts key 3
  { id: "S4A", start: 838, end: 916, zone: "interior", fov: 82 },   // 3.25s 82mm telephoto on Arkhipov under pressure
  { id: "S4B", start: 916, end: 986, zone: "interior", fov: 88 },   // 2.92s Depth charge 2 jolt -> breath stillness
  { id: "S5A", start: 986, end: 1072, zone: "interior", fov: 44 },  // 3.58s Refusal: Arkhipov gently pushes key hand down
  { id: "S5B", start: 1072, end: 1146, zone: "interior", fov: 38 }, // 3.08s Spins ballast wheel -> massive air blast
  { id: "S6A", start: 1146, end: 1260, zone: "surface", fov: 28 },  // 4.75s B-59 surfaces through night waves
  { id: "S6B", start: 1260, end: 1356, zone: "surface", fov: 46 },  // 4.00s Searchlight sweep over Arkhipov on bridge
  { id: "S6C", start: 1356, end: 1440, zone: "surface", fov: 24 },  // 3.50s Wide crane pullback over calm Sargasso Sea
];
