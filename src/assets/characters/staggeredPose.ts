import { Easing, interpolate } from "remotion";

export type PoseKeyframe = {
  frame: number;
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  pelvisY?: number;
  pelvisYaw?: number;
  spinePitch?: number;
  spineYaw?: number;
  spineRoll?: number;
  headPitch?: number;
  headYaw?: number;
  headRoll?: number;
  lShoulderX?: number;
  lShoulderZ?: number;
  lElbowX?: number;
  rShoulderX?: number;
  rShoulderZ?: number;
  rElbowX?: number;
  coatSwing?: number;
};

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

function sample(frame: number, keys: PoseKeyframe[], k: keyof PoseKeyframe, fb = 0): number {
  if (!keys.length) return fb;
  if (frame <= keys[0].frame) return (keys[0][k] as number) ?? fb;
  for (let i = 0; i < keys.length - 1; i++) {
    if (frame <= keys[i + 1].frame) {
      const a = (keys[i][k] as number) ?? fb;
      const b = (keys[i + 1][k] as number) ?? fb;
      if (keys[i].frame === keys[i + 1].frame) return b;
      return interpolate(frame, [keys[i].frame, keys[i + 1].frame], [a, b], {
        easing: EASE_OUT,
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }
  }
  return (keys[keys.length - 1][k] as number) ?? fb;
}

export interface StaggeredPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  gazeLead: number;
  pelvisY: number;
  pelvisYaw: number;
  spinePitch: number;
  spineYaw: number;
  spineRoll: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  lShoulderX: number;
  lShoulderZ: number;
  lElbowX: number;
  rShoulderX: number;
  rShoulderZ: number;
  rElbowX: number;
  coatSwing: number;
  distTraveled: number;
}

export function evalStaggeredPose(frame: number, keys: PoseKeyframe[]): StaggeredPose {
  // Compute cumulative horizontal distance along path up to current frame for stride-locked legs
  let distTraveled = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (frame <= k0.frame) break;
    const dx = (k1.x ?? 0) - (k0.x ?? 0);
    const dz = (k1.z ?? 0) - (k0.z ?? 0);
    const segLen = Math.hypot(dx, dz);
    if (frame >= k1.frame) {
      distTraveled += segLen;
    } else if (k1.frame > k0.frame) {
      const t = interpolate(frame, [k0.frame, k1.frame], [0, 1], {
        easing: EASE_OUT,
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      distTraveled += segLen * t;
    }
  }

  return {
    x: sample(frame, keys, "x", 0),
    y: sample(frame, keys, "y", 0),
    z: sample(frame, keys, "z", 0),
    yaw: sample(frame, keys, "yaw", 0),
    gazeLead: sample(frame + 2, keys, "headYaw", 0),
    pelvisY: sample(frame, keys, "pelvisY", 0),
    pelvisYaw: sample(frame, keys, "pelvisYaw", 0),
    spinePitch: sample(frame - 2, keys, "spinePitch", 0),
    spineYaw: sample(frame - 2, keys, "spineYaw", 0),
    spineRoll: sample(frame - 2, keys, "spineRoll", 0),
    headPitch: sample(frame - 3, keys, "headPitch", 0),
    headYaw: sample(frame - 3, keys, "headYaw", 0),
    headRoll: sample(frame - 3, keys, "headRoll", 0),
    lShoulderX: sample(frame - 4, keys, "lShoulderX", 0.08),
    lShoulderZ: sample(frame - 4, keys, "lShoulderZ", 0.08),
    lElbowX: sample(frame - 6, keys, "lElbowX", -0.24),
    rShoulderX: sample(frame - 4, keys, "rShoulderX", 0.08),
    rShoulderZ: sample(frame - 4, keys, "rShoulderZ", -0.08),
    rElbowX: sample(frame - 6, keys, "rElbowX", -0.24),
    coatSwing: sample(frame - 7, keys, "coatSwing", 0),
    distTraveled,
  };
}
