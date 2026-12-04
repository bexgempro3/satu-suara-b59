import { Easing, interpolate } from "remotion";
import { FPS } from "../data/design-tokens";
import { CUES, SHOTS, ShotSpec } from "../data/timeline";
import { PoseKeyframe } from "../assets/characters/staggeredPose";

const EASE_SMOOTH = Easing.bezier(0.22, 1, 0.36, 1);

export function getActiveShot(frame: number): ShotSpec {
  for (const s of SHOTS) {
    if (frame >= s.start && frame < s.end) return s;
  }
  return SHOTS[SHOTS.length - 1];
}

export interface WorldActionState {
  zone: "interior" | "surface";
  hullShakeX: number;
  hullShakeY: number;
  hullRoll: number;
  lampSwing: number;
  emergencyIntensity: number;
  shieldOpenAngle: number;
  armedCount: number;
  ballastWheelSpin: number;
  airBlastStrength: number;
  subRiseY: number;
  cameraShakeX: number;
  cameraShakeY: number;
  cameraShakeRoll: number;
  warmth: number;
}

function impulseEnvelope(frame: number, triggerFrame: number, decayFrames: number): number {
  if (frame < triggerFrame) return 0;
  const df = frame - triggerFrame;
  if (df > decayFrames * 3) return 0;
  return Math.exp(-df / decayFrames);
}

export function getWorldActionState(frame: number): WorldActionState {
  const shot = getActiveShot(frame);
  const t = frame / FPS;

  const dc1 = impulseEnvelope(frame, CUES.depthCharge1, 14);
  const dc2 = impulseEnvelope(frame, CUES.depthCharge2, 11);

  const hullShakeX =
    Math.sin(frame * 1.9) * (dc1 * 0.065 + dc2 * 0.045) +
    Math.sin(t * 14) * 0.002;
  const hullShakeY =
    Math.cos(frame * 2.3) * (dc1 * 0.048 + dc2 * 0.032);
  const hullRoll =
    Math.sin(frame * 1.15) * (dc1 * 0.035 + dc2 * 0.025) +
    Math.sin(t * 0.45) * 0.006;

  // Swinging overhead emergency cage lamps
  const lampSwing =
    0.04 * Math.sin(t * 1.6) +
    dc1 * 0.32 * Math.sin((frame - CUES.depthCharge1) * 0.38) +
    dc2 * 0.24 * Math.sin((frame - CUES.depthCharge2) * 0.38);

  // Brief power brownout flicker on depth charge 1
  let emergencyIntensity = 0.96 + 0.04 * Math.sin(t * 5.2);
  if (frame >= CUES.depthCharge1 + 2 && frame < CUES.depthCharge1 + 24) {
    const df = frame - CUES.depthCharge1;
    emergencyIntensity = df % 5 < 2 ? 0.22 : 0.85;
  }

  // T-5 safety shield hinges upward at CUES.t5ShieldOpen
  const shieldOpenAngle = interpolate(
    frame,
    [CUES.t5ShieldOpen, CUES.t5ShieldOpen + 10],
    [0, 1.85],
    { easing: EASE_SMOOTH, extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // T-5 status lamps: 1 -> 2 armed -> 0 after refusal & ballast blow
  let armedCount = 0;
  if (frame >= CUES.t5ShieldOpen + 6) armedCount = 1;
  if (frame >= CUES.t5KeyTwoTurned) armedCount = 2;

  // Brass ballast wheel spins 2.5 rotations when Arkhipov opens it
  const ballastWheelSpin = interpolate(
    frame,
    [CUES.ballastWheelGrab + 6, CUES.ballastAirBlast + 28],
    [0, Math.PI * 5],
    { easing: EASE_SMOOTH, extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // White pressurized air blast
  const airBlastStrength = interpolate(
    frame,
    [CUES.ballastAirBlast - 2, CUES.ballastAirBlast + 10, 1146],
    [0, 1.35, 0.85],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Submarine surfaces out of the sea during S6A
  const subRiseY = interpolate(
    frame,
    [CUES.surfaceBreachStart, CUES.surfaceBreachStart + 64],
    [-1.45, 0.0],
    { easing: EASE_SMOOTH, extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const cameraShakeX = Math.sin(frame * 2.1) * (dc1 * 0.042 + dc2 * 0.028);
  const cameraShakeY = Math.cos(frame * 2.6) * (dc1 * 0.036 + dc2 * 0.022);
  const cameraShakeRoll = Math.sin(frame * 1.4) * (dc1 * 0.038 + dc2 * 0.02);

  // Color warmth evolves from hot red interior (0.85) -> cool moonlight ocean (0.28)
  const warmth =
    shot.zone === "surface"
      ? 0.28
      : interpolate(frame, [CUES.ballastAirBlast, 1146], [0.85, 0.48], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  return {
    zone: shot.zone,
    hullShakeX,
    hullShakeY,
    hullRoll,
    lampSwing,
    emergencyIntensity,
    shieldOpenAngle,
    armedCount,
    ballastWheelSpin,
    airBlastStrength,
    subRiseY,
    cameraShakeX,
    cameraShakeY,
    cameraShakeRoll,
    warmth,
  };
}

/**
 * Hero Vasili Arkhipov keyframe poses synced directly to VTT & action cues.
 */
export function getArkhipovKeys(subRiseY: number): PoseKeyframe[] {
  return [
    // S1A: Walks down aft corridor through hatch to starboard side of chart table
    { frame: 0, x: 0.45, y: 0, z: -4.6, yaw: 0.02, spinePitch: 0.04, headPitch: 0.05, headYaw: 0 },
    { frame: 132, x: 0.88, y: 0, z: -0.42, yaw: -1.15, spinePitch: 0.06, headPitch: 0.12, headYaw: -0.15 },
    // S1B: Reads sonar CRT & depth gauge
    { frame: 250, x: 0.88, y: 0, z: -0.35, yaw: -1.52, spinePitch: 0.11, headPitch: 0.14, headYaw: -0.05, rShoulderX: 0.1, rElbowX: -0.3 },
    // S1C: Wipes sweat from forehead in 50C heat
    { frame: 274, x: 0.88, y: 0, z: -0.35, yaw: -1.52, spinePitch: 0.05, headPitch: 0.06, rShoulderX: -1.72, rElbowX: -1.52, lShoulderX: 0.1, lElbowX: -0.25 },
    { frame: 330, x: 0.88, y: 0, z: -0.35, yaw: -1.48, spinePitch: 0.08, headPitch: 0.1, headYaw: 0.15, rShoulderX: -1.58, rElbowX: -1.42 },
    { frame: 388, x: 0.88, y: 0, z: -0.35, yaw: -1.45, spinePitch: 0.08, headPitch: 0.04, rShoulderX: 0.14, rElbowX: -0.28 },
    // S2A: Depth charge 1! Braces left arm onto overhead grab bar (y=2.15)
    { frame: 404, x: 0.86, y: 0, z: -0.22, yaw: -1.4, pelvisY: -0.06, spinePitch: 0.22, spineRoll: -0.14, headPitch: -0.08, lShoulderX: -2.45, lElbowX: -0.35, rShoulderX: 0.32, rElbowX: -0.55 },
    { frame: 495, x: 0.86, y: 0, z: 0.05, yaw: -1.48, pelvisY: -0.02, spinePitch: 0.1, spineRoll: -0.04, lShoulderX: -2.1, lElbowX: -0.55 },
    // S2B..S3B: Steps to starboard side of forward console watching Savitsky & Maslennikov
    { frame: 555, x: 0.84, y: 0, z: 0.35, yaw: -1.55, pelvisY: 0, spinePitch: 0.04, spineRoll: 0, headPitch: 0.02, headYaw: -0.08, lShoulderX: 0.12, lElbowX: -0.3, rShoulderX: 0.12, rElbowX: -0.25 },
    { frame: 750, x: 0.82, y: 0, z: 0.42, yaw: -1.57, spinePitch: 0.03, headPitch: 0.0, headYaw: 0.0 },
    // S4A..S4B: Faces Savitsky holding Key 3; takes Depth Charge 2 firmly
    { frame: 838, x: 0.78, y: 0, z: 0.44, yaw: -1.57, spinePitch: 0.0, headPitch: 0.0, headYaw: 0.02 },
    { frame: 892, x: 0.78, y: 0, z: 0.44, yaw: -1.57, pelvisY: -0.04, spinePitch: 0.09, spineRoll: -0.06, headPitch: -0.03, lShoulderX: 0.2, rShoulderX: 0.2 },
    { frame: 970, x: 0.78, y: 0, z: 0.44, yaw: -1.57, pelvisY: 0, spinePitch: 0.0, spineRoll: 0, headPitch: -0.02, headYaw: 0.0, lShoulderX: 0.12, lElbowX: -0.25 },
    // S5A: Pre-climax stillness -> slowly raises left hand to push Key 3 downward + calm headshake
    { frame: 1002, x: 0.74, y: 0, z: 0.44, yaw: -1.57, lShoulderX: -0.85, lElbowX: -0.65, headYaw: 0.0 },
    { frame: 1028, x: 0.68, y: 0, z: 0.44, yaw: -1.57, spinePitch: 0.05, lShoulderX: -1.28, lElbowX: -0.32, headYaw: -0.22 },
    { frame: 1054, x: 0.68, y: 0, z: 0.44, yaw: -1.57, spinePitch: 0.03, lShoulderX: -0.78, lElbowX: -0.45, headYaw: 0.22 },
    { frame: 1070, x: 0.72, y: 0, z: 0.40, yaw: -0.5, headYaw: 0.0, lShoulderX: 0.1, lElbowX: -0.25 },
    // S5B: Turns to starboard Ballast-Blow Wheel (x=1.42, z=0.23) & cranks it!
    { frame: 1094, x: 0.94, y: 0, z: 0.23, yaw: Math.PI * 0.5, spinePitch: 0.12, lShoulderX: -1.35, lElbowX: -0.38, rShoulderX: -1.35, rElbowX: -0.38 },
    { frame: 1126, x: 0.94, y: 0, z: 0.23, yaw: Math.PI * 0.5, spinePitch: 0.18, spineYaw: 0.18, lShoulderX: -1.62, lElbowX: -0.25, rShoulderX: -1.12, rElbowX: -0.52 },
    { frame: 1145, x: 0.94, y: 0, z: 0.23, yaw: Math.PI * 0.5, spinePitch: 0.05, headPitch: -0.22 },
    // S6A..S6C: Standing inside armored B-59 conning bridge cockpit looking out over Sargasso night ocean
    { frame: 1146, x: 0, y: 7.42 + subRiseY, z: 0.25, yaw: 0.16, spinePitch: 0.02, headPitch: -0.04, headYaw: -0.08, lShoulderX: -0.62, lElbowX: -0.65, rShoulderX: -0.55, rElbowX: -0.72 },
    { frame: 1295, x: 0, y: 7.42 + subRiseY, z: 0.25, yaw: 0.08, spinePitch: 0.0, headPitch: -0.05, headYaw: -0.22, lShoulderX: -0.58, lElbowX: -0.62, rShoulderX: 0.08, rElbowX: -0.28 },
    { frame: 1440, x: 0, y: 7.42 + subRiseY, z: 0.25, yaw: 0.02, spinePitch: -0.02, headPitch: -0.06, headYaw: -0.15, lShoulderX: -0.52, lElbowX: -0.58, rShoulderX: 0.08, rElbowX: -0.22 },
  ];
}

export function getSavitskyKeys(): PoseKeyframe[] {
  return [
    { frame: 0, x: -0.78, y: 0, z: -1.15, yaw: 0.85, spinePitch: 0.05, lShoulderX: -0.65, lElbowX: -0.75, rShoulderX: -0.65, rElbowX: -0.75 },
    { frame: 392, x: -0.78, y: 0, z: -1.15, yaw: 0.85, spinePitch: 0.05 },
    // Slams chart table / periscope on Depth Charge 1
    { frame: 406, x: -0.72, y: 0, z: -0.95, yaw: 1.15, pelvisY: -0.08, spinePitch: 0.34, headPitch: -0.1, lShoulderX: -1.15, lElbowX: -0.4, rShoulderX: -1.25, rElbowX: -0.35 },
    { frame: 500, x: -0.72, y: 0, z: -0.85, yaw: 1.48, pelvisY: 0, spinePitch: 0.14, headPitch: -0.08, headYaw: 0.1 },
    // S2B: Shouts toward Arkhipov
    { frame: 555, x: -0.72, y: 0, z: -0.65, yaw: 1.55, spinePitch: 0.1, headPitch: -0.05, rShoulderX: -1.25, rElbowX: -0.55, lShoulderX: -0.55, lElbowX: -0.8 },
    // S3A: Moves to T-5 console & flips red shield upward
    { frame: 658, x: -0.92, y: 0, z: 0.38, yaw: -1.42, spinePitch: 0.08, rShoulderX: -1.65, rElbowX: -0.35 },
    { frame: 682, x: -0.92, y: 0, z: 0.25, yaw: -1.52, spinePitch: 0.04, rShoulderX: -1.95, rElbowX: -0.2 },
    // S3B..S4B: Steps forward across aisle holding Key 3 out to Arkhipov until Arkhipov lowers it
    { frame: 755, x: -0.32, y: 0, z: 0.45, yaw: 1.57, spinePitch: 0.08, rShoulderX: -1.32, rElbowX: -0.25, lShoulderX: 0.15 },
    { frame: 838, x: -0.18, y: 0, z: 0.46, yaw: 1.57, spinePitch: 0.09, headPitch: -0.04, rShoulderX: -1.38, rElbowX: -0.2 },
    { frame: 1016, x: -0.18, y: 0, z: 0.46, yaw: 1.57, spinePitch: 0.08, rShoulderX: -1.38, rElbowX: -0.2 },
    // S5A: Arkhipov gently pushes Savitsky's extended key-hand down!
    { frame: 1044, x: -0.22, y: 0, z: 0.46, yaw: 1.57, spinePitch: 0.05, headPitch: 0.08, rShoulderX: -0.42, rElbowX: -0.4 },
    { frame: 1146, x: -0.32, y: 0, z: 0.42, yaw: 1.35, spinePitch: 0.02, headPitch: -0.08, rShoulderX: 0.1, rElbowX: -0.28 },
  ];
}

export function getMaslennikovKeys(): PoseKeyframe[] {
  return [
    { frame: 0, x: -0.95, y: 0, z: 0.15, yaw: 1.4, spinePitch: 0.04 },
    { frame: 408, x: -0.95, y: 0, z: 0.15, yaw: 1.4, pelvisY: -0.05, spinePitch: 0.2, lShoulderX: -0.95 },
    // S2C..S3A: Steps to T-5 console, inserts & turns Key 2
    { frame: 604, x: -0.95, y: 0, z: 0.45, yaw: -1.48, pelvisY: 0, spinePitch: 0.06 },
    { frame: 695, x: -0.96, y: 0, z: 0.65, yaw: -1.55, spinePitch: 0.09, rShoulderX: -1.35, rElbowX: -0.35 },
    { frame: 725, x: -0.96, y: 0, z: 0.65, yaw: -1.55, spinePitch: 0.08, rShoulderX: -1.35, rElbowX: -0.2, headYaw: 0.25 },
    // S3B..S5B: Turns toward Arkhipov waiting for 3rd vote
    { frame: 775, x: -0.88, y: 0, z: 0.72, yaw: 1.72, spinePitch: 0.04, headYaw: 0.0, rShoulderX: 0.12, rElbowX: -0.25 },
    { frame: 1146, x: -0.88, y: 0, z: 0.72, yaw: 1.55, spinePitch: 0.0, headPitch: -0.05 },
  ];
}

export interface CameraState {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
}

type CamAnchor = { pos: [number, number, number]; target: [number, number, number] };

const SHOT_CAM_CURVES: Record<string, { a: CamAnchor; b: CamAnchor }> = {
  S1A: {
    a: { pos: [-0.95, 1.32, -0.42], target: [0.45, 1.38, -3.95] },
    b: { pos: [-0.62, 1.44, -0.05], target: [0.78, 1.48, -0.45] },
  },
  S1B: {
    a: { pos: [-0.88, 1.48, 0.88], target: [0.68, 1.42, -0.35] },
    b: { pos: [-0.82, 1.44, 0.48], target: [0.78, 1.44, -0.35] },
  },
  S1C: {
    a: { pos: [-0.22, 1.62, 0.72], target: [0.88, 1.58, -0.35] },
    b: { pos: [-0.12, 1.64, 0.54], target: [0.88, 1.6, -0.35] },
  },
  S2A: {
    a: { pos: [0.88, 1.38, 1.32], target: [-0.35, 1.34, -0.75] },
    b: { pos: [0.8, 1.34, 1.12], target: [-0.45, 1.32, -0.78] },
  },
  S2B: {
    a: { pos: [0.38, 1.48, -0.18], target: [-0.72, 1.46, -0.72] },
    b: { pos: [0.28, 1.5, -0.32], target: [-0.72, 1.48, -0.68] },
  },
  S2C: {
    a: { pos: [0.22, 1.36, 0.12], target: [-1.05, 1.3, 0.55] },
    b: { pos: [0.16, 1.38, 0.46], target: [-1.18, 1.32, 0.62] },
  },
  S3A: {
    a: { pos: [1.14, 1.56, 0.08], target: [-1.05, 1.32, 0.56] },
    b: { pos: [1.08, 1.54, 0.22], target: [-1.12, 1.32, 0.58] },
  },
  S3B: {
    a: { pos: [-0.62, 1.38, 1.42], target: [-0.55, 1.34, 0.52] },
    b: { pos: [-0.4, 1.42, 1.24], target: [-0.25, 1.38, 0.46] },
  },
  S4A: {
    a: { pos: [-0.36, 1.56, 0.72], target: [0.74, 1.56, 0.44] },
    b: { pos: [-0.2, 1.58, 0.66], target: [0.74, 1.57, 0.44] },
  },
  S4B: {
    a: { pos: [-0.16, 1.58, 0.66], target: [0.74, 1.58, 0.44] },
    b: { pos: [-0.02, 1.6, 0.58], target: [0.74, 1.59, 0.44] },
  },
  S5A: {
    a: { pos: [0.22, 1.5, 1.68], target: [0.26, 1.44, 0.44] },
    b: { pos: [0.24, 1.52, 1.48], target: [0.3, 1.44, 0.44] },
  },
  S5B: {
    a: { pos: [0.12, 1.54, 1.52], target: [1.02, 1.45, 0.23] },
    b: { pos: [0.34, 1.48, 1.3], target: [1.08, 1.42, 0.23] },
  },
  S6A: {
    a: { pos: [2.45, 7.65, 6.2], target: [0, 8.45, 0.25] },
    b: { pos: [2.05, 8.25, 4.1], target: [0, 8.7, 0.25] },
  },
  S6B: {
    a: { pos: [1.45, 8.85, 2.25], target: [0, 8.86, 0.25] },
    b: { pos: [1.12, 8.92, 1.92], target: [0, 8.9, 0.25] },
  },
  S6C: {
    a: { pos: [1.65, 9.25, 4.1], target: [-0.2, 7.6, -0.5] },
    b: { pos: [6.2, 12.8, 13.8], target: [-1.0, 6.8, -2.5] },
  },
};

export function getCameraState(frame: number, world: WorldActionState): CameraState {
  const shot = getActiveShot(frame);
  const curve = SHOT_CAM_CURVES[shot.id];
  const progress = interpolate(frame, [shot.start, Math.max(shot.start + 1, shot.end - 1)], [0, 1], {
    easing: EASE_SMOOTH,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const lerp3 = (u: [number, number, number], v: [number, number, number]): [number, number, number] => [
    u[0] + (v[0] - u[0]) * progress,
    u[1] + (v[1] - u[1]) * progress,
    u[2] + (v[2] - u[2]) * progress,
  ];

  const pos = lerp3(curve.a.pos, curve.b.pos);
  const target = lerp3(curve.a.target, curve.b.target);

  pos[0] += world.cameraShakeX;
  pos[1] += world.cameraShakeY;
  if (shot.zone === "surface") {
    target[1] += world.subRiseY * 0.4;
  }

  return { pos, target, fov: shot.fov };
}
