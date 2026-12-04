import React, { useMemo } from "react";
import * as THREE from "three";
import { FPS, PALETTE, SCALE } from "../../data/design-tokens";
import { SubmarineMaterials } from "../materials/textures";
import { evalStaggeredPose, PoseKeyframe } from "./staggeredPose";
import { mulberry32 } from "../../utils/prng";

export interface OfficerRigProps {
  frame: number;
  keys: PoseKeyframe[];
  materials: SubmarineMaterials;
  seed?: number;
  scale?: number;
  hasCap?: boolean;
  holdingKey?: boolean;
  coatColor?: "navy" | "light";
  walkSpeedHint?: number;
  visible?: boolean;
}

/**
 * Art-directed stylized Soviet Naval Officer character rig.
 * Hierarchical joints: Root -> Pelvis (y=legLength) -> Torso/Head/Arms + Legs.
 * Zero per-frame allocations; 100% deterministic from frame + seed.
 */
export const OfficerRig: React.FC<OfficerRigProps> = ({
  frame,
  keys,
  materials,
  seed = 101,
  scale = 1,
  hasCap = true,
  holdingKey = false,
  coatColor = "navy",
  walkSpeedHint = 0,
  visible = true,
}) => {
  const geo = useMemo(() => {
    // Sculpted greatcoat skirt (LatheGeometry around waist-to-knee for rich silhouette)
    const skirtPts = [
      new THREE.Vector2(0.145, 0.24),
      new THREE.Vector2(0.165, 0.14),
      new THREE.Vector2(0.195, -0.02),
      new THREE.Vector2(0.225, -0.24),
      new THREE.Vector2(0.24, -0.34),
      new THREE.Vector2(0.205, -0.34),
      new THREE.Vector2(0.15, -0.04),
      new THREE.Vector2(0.12, 0.22),
    ];
    const coatSkirt = new THREE.LatheGeometry(skirtPts, 24);

    // Sculpted peaked Soviet Naval Officer cap crown
    const capPts = [
      new THREE.Vector2(0.0, 0.115),
      new THREE.Vector2(0.09, 0.112),
      new THREE.Vector2(0.142, 0.095),
      new THREE.Vector2(0.135, 0.062),
      new THREE.Vector2(0.114, 0.032),
      new THREE.Vector2(0.112, 0.0),
    ];
    const capCrown = new THREE.LatheGeometry(capPts, 24);

    // Cap visor (half-crescent extruded brim pointing forward along +Z)
    const visorShape = new THREE.Shape();
    visorShape.absarc(0, 0, 0.142, -Math.PI * 0.42, Math.PI * 0.42, false);
    visorShape.absarc(0, 0, 0.092, Math.PI * 0.42, -Math.PI * 0.42, true);
    const visor = new THREE.ExtrudeGeometry(visorShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 16,
    });
    visor.rotateX(-Math.PI / 2);
    visor.rotateY(-Math.PI / 2);
    visor.rotateX(0.18);

    // Sculpted torso jacket shell + waist cinch
    const torsoPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.152, 0.02),
      new THREE.Vector2(0.145, 0.15),
      new THREE.Vector2(0.188, 0.36),
      new THREE.Vector2(0.208, 0.48),
      new THREE.Vector2(0.165, 0.545),
      new THREE.Vector2(0.09, 0.57),
      new THREE.Vector2(0.0, 0.57),
    ];
    const torso = new THREE.LatheGeometry(torsoPts, 24);

    // Tailored upturned naval coat collar framing the neck
    const collarPts = [
      new THREE.Vector2(0.088, 0.0),
      new THREE.Vector2(0.095, 0.04),
      new THREE.Vector2(0.086, 0.085),
      new THREE.Vector2(0.072, 0.085),
      new THREE.Vector2(0.074, 0.0),
    ];
    const collar = new THREE.LatheGeometry(collarPts, 20);

    // Stylized head (tapered chin & sculpted brow profile)
    const headPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.048, 0.012),
      new THREE.Vector2(0.084, 0.065),
      new THREE.Vector2(0.098, 0.138),
      new THREE.Vector2(0.09, 0.202),
      new THREE.Vector2(0.052, 0.232),
      new THREE.Vector2(0.0, 0.24),
    ];
    const head = new THREE.LatheGeometry(headPts, 24);

    // Sculpted hair crown for capless officers
    const hairPts = [
      new THREE.Vector2(0.0, 0.246),
      new THREE.Vector2(0.065, 0.242),
      new THREE.Vector2(0.098, 0.208),
      new THREE.Vector2(0.104, 0.145),
      new THREE.Vector2(0.092, 0.115),
    ];
    const hairCrown = new THREE.LatheGeometry(hairPts, 20);

    const upperArm = new THREE.CapsuleGeometry(0.056, 0.24, 8, 16);
    upperArm.translate(0, -0.14, 0);
    const forearm = new THREE.CapsuleGeometry(0.046, 0.22, 8, 16);
    forearm.translate(0, -0.13, 0);
    const hand = new THREE.CapsuleGeometry(0.036, 0.055, 6, 12);
    hand.translate(0, -0.04, 0);

    const thigh = new THREE.CapsuleGeometry(0.078, 0.34, 8, 16);
    thigh.translate(0, -0.21, 0);
    const shin = new THREE.CapsuleGeometry(0.062, 0.34, 8, 16);
    shin.translate(0, -0.21, 0);

    const boot = new THREE.BoxGeometry(0.105, 0.085, 0.24);
    boot.translate(0, -0.03, 0.05);

    const eyeGeo = new THREE.SphereGeometry(0.015, 12, 12);
    const noseGeo = new THREE.ConeGeometry(0.014, 0.038, 8);
    noseGeo.rotateX(Math.PI * 0.45);
    const browGeo = new THREE.BoxGeometry(0.04, 0.014, 0.022);
    const hairMat = new THREE.MeshStandardMaterial({
      color: "#1b1714",
      roughness: 0.85,
      metalness: 0.05,
    });

    const eyeMat = new THREE.MeshPhysicalMaterial({
      color: "#0e1217",
      roughness: 0.05,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    });
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: PALETTE.capVisor,
      roughness: 0.14,
      metalness: 0.25,
      clearcoat: 0.85,
    });
    const capTopMat = new THREE.MeshStandardMaterial({
      color: "#e2e6ea",
      roughness: 0.65,
      metalness: 0.05,
    });
    const keyMat = new THREE.MeshStandardMaterial({
      color: "#ffd05b",
      emissive: "#8a5200",
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.22,
    });

    return {
      coatSkirt,
      capCrown,
      visor,
      torso,
      collar,
      head,
      hairCrown,
      upperArm,
      forearm,
      hand,
      thigh,
      shin,
      boot,
      eyeGeo,
      noseGeo,
      browGeo,
      eyeMat,
      visorMat,
      capTopMat,
      keyMat,
      hairMat,
    };
  }, []);

  const blinkSchedule = useMemo(() => {
    const rng = mulberry32(seed + 777);
    const frames: number[] = [];
    let f = 22 + Math.floor(rng() * 35);
    while (f < 2200) {
      frames.push(f);
      f += 58 + Math.floor(rng() * 75);
    }
    return frames;
  }, [seed]);

  if (!visible) return null;

  const t = frame / FPS;
  const pose = evalStaggeredPose(frame, keys);

  // Continuous living idle motion
  const breath = Math.sin(t * 1.45 + seed * 0.1) * 0.014;
  const idleSway = Math.sin(t * 0.65 + seed * 0.2) * 0.022;

  // Deterministic blink: 3f close, 1f hold, 4f open
  let eyeScaleY = 1;
  for (const bf of blinkSchedule) {
    const df = frame - bf;
    if (df >= 0 && df <= 7) {
      if (df < 3) eyeScaleY = 1 - (df + 1) / 3;
      else if (df === 3) eyeScaleY = 0.06;
      else eyeScaleY = Math.min(1, (df - 3) / 4);
      break;
    }
  }

  // Stride-locked leg swing (phase strictly driven by distTraveled -> zero foot sliding!)
  const strideLen = 0.68;
  const prevDist = evalStaggeredPose(Math.max(0, frame - 1), keys).distTraveled;
  const deltaDist = pose.distTraveled - prevDist;
  const stepVel = deltaDist > 0.2 ? 0 : Math.max(walkSpeedHint, deltaDist * FPS);
  const walkAmp = Math.min(1, stepVel / 0.85);
  const walkPhase = (pose.distTraveled / strideLen) * Math.PI * 2;

  const lThighX = -Math.sin(walkPhase) * 0.44 * walkAmp;
  const rThighX = Math.sin(walkPhase) * 0.44 * walkAmp;
  const lKneeX = Math.max(0, Math.sin(walkPhase + 0.5)) * 0.52 * walkAmp + 0.05;
  const rKneeX = Math.max(0, -Math.sin(walkPhase + 0.5)) * 0.52 * walkAmp + 0.05;
  const walkBob = Math.abs(Math.sin(walkPhase)) * 0.026 * walkAmp;

  const coatMat = coatColor === "navy" ? materials.uniformNavy : materials.uniformOfficerLight;

  return (
    <group
      position={[pose.x, pose.y, pose.z]}
      rotation={[0, pose.yaw, 0]}
      scale={scale}
    >
      {/* Pelvis pivot at legLength */}
      <group
        position={[0, SCALE.legLength + pose.pelvisY + walkBob, 0]}
        rotation={[0, pose.pelvisYaw + idleSway * 0.6, 0]}
      >
        {/* Greatcoat lower skirt */}
        <mesh
          geometry={geo.coatSkirt}
          material={coatMat}
          rotation={[pose.coatSwing + walkAmp * 0.08, 0, 0]}
          castShadow
          receiveShadow
        />

        {/* Torso -> Spine -> Chest / Shoulders / Head */}
        <group
          position={[0, 0.04, 0]}
          rotation={[pose.spinePitch + breath, pose.spineYaw, pose.spineRoll + idleSway]}
        >
          <mesh geometry={geo.torso} material={coatMat} castShadow receiveShadow />

          {/* Brass double-breasted buttons + belt buckle */}
          {[-0.06, 0.06].map((bx, bi) =>
            [0.14, 0.26, 0.38].map((by, ri) => (
              <mesh
                key={`btn-${bi}-${ri}`}
                position={[bx, by, 0.165]}
                material={materials.brass}
                castShadow
              >
                <sphereGeometry args={[0.011, 8, 8]} />
              </mesh>
            ))
          )}
          {/* Shoulder epaulettes */}
          {[-0.145, 0.145].map((ex, idx) => (
            <mesh
              key={`ep-${idx}`}
              position={[ex, 0.495, 0.0]}
              rotation={[0, 0, idx === 0 ? 0.24 : -0.24]}
              material={materials.brass}
              castShadow
            >
              <boxGeometry args={[0.095, 0.018, 0.048]} />
            </mesh>
          ))}

          {/* Neck + Tailored Collar + Head */}
          <mesh position={[0, 0.54, 0.005]} geometry={geo.collar} material={coatMat} castShadow />
          <group
            position={[0, 0.56, 0.01]}
            rotation={[
              pose.headPitch + breath * 0.4,
              pose.headYaw + (pose.gazeLead - pose.headYaw) * 0.35,
              pose.headRoll,
            ]}
          >
            <mesh position={[0, 0.02, 0]} material={materials.skin} castShadow>
              <cylinderGeometry args={[0.05, 0.06, 0.08, 14]} />
            </mesh>
            <group position={[0, 0.048, 0]}>
              <mesh geometry={geo.head} material={materials.skin} castShadow receiveShadow />
              {/* Left & Right Brows, Nose, Glossy Eyes */}
              {[-0.036, 0.036].map((bx, idx) => (
                <mesh
                  key={`brow-${idx}`}
                  position={[bx, 0.148, 0.088]}
                  rotation={[0, 0, idx === 0 ? 0.08 : -0.08]}
                  geometry={geo.browGeo}
                  material={geo.hairMat}
                />
              ))}
              <mesh position={[0, 0.112, 0.102]} geometry={geo.noseGeo} material={materials.skin} />
              {[-0.035, 0.035].map((ex, idx) => (
                <mesh
                  key={`eye-${idx}`}
                  position={[ex, 0.128, 0.09]}
                  scale={[1, eyeScaleY, 0.7]}
                  geometry={geo.eyeGeo}
                  material={geo.eyeMat}
                />
              ))}

              {/* Hair Crown (for capless officers) or Peaked Soviet Naval Cap */}
              {!hasCap && (
                <mesh position={[0, 0, -0.01]} geometry={geo.hairCrown} material={geo.hairMat} castShadow />
              )}
              {hasCap && (
                <group position={[0, 0.17, -0.008]} rotation={[-0.08, 0, 0]}>
                  <mesh geometry={geo.capCrown} material={geo.capTopMat} castShadow />
                  <mesh position={[0, 0.025, 0]} material={coatMat}>
                    <cylinderGeometry args={[0.118, 0.115, 0.05, 24]} />
                  </mesh>
                  <mesh position={[0, 0.008, 0.018]} geometry={geo.visor} material={geo.visorMat} castShadow />
                  {/* Brass cockade emblem */}
                  <mesh position={[0, 0.068, 0.118]} material={materials.brass}>
                    <cylinderGeometry args={[0.016, 0.016, 0.01, 12]} />
                  </mesh>
                </group>
              )}
            </group>
          </group>

          {/* Left Arm */}
          <group
            position={[0.215, 0.455, 0]}
            rotation={[pose.lShoulderX + walkAmp * Math.sin(walkPhase) * 0.28, 0, pose.lShoulderZ]}
          >
            <mesh geometry={geo.upperArm} material={coatMat} castShadow />
            <group position={[0, -0.29, 0]} rotation={[pose.lElbowX, 0, 0]}>
              <mesh geometry={geo.forearm} material={coatMat} castShadow />
              <mesh position={[0, -0.26, 0]} geometry={geo.hand} material={materials.skin} castShadow />
            </group>
          </group>

          {/* Right Arm */}
          <group
            position={[-0.215, 0.455, 0]}
            rotation={[pose.rShoulderX - walkAmp * Math.sin(walkPhase) * 0.28, 0, pose.rShoulderZ]}
          >
            <mesh geometry={geo.upperArm} material={coatMat} castShadow />
            <group position={[0, -0.29, 0]} rotation={[pose.rElbowX, 0, 0]}>
              <mesh geometry={geo.forearm} material={coatMat} castShadow />
              <mesh position={[0, -0.26, 0]} geometry={geo.hand} material={materials.skin} castShadow />
              {holdingKey && (
                <group position={[0, -0.31, 0.045]} rotation={[Math.PI * 0.45, 0, 0]}>
                  <mesh material={geo.keyMat} castShadow>
                    <cylinderGeometry args={[0.008, 0.008, 0.09, 10]} />
                  </mesh>
                  <mesh position={[0, 0.05, 0]} material={geo.keyMat}>
                    <torusGeometry args={[0.022, 0.006, 8, 16]} />
                  </mesh>
                </group>
              )}
            </group>
          </group>
        </group>

        {/* Left Leg */}
        <group position={[0.105, -0.02, 0]} rotation={[lThighX, 0, 0]}>
          <mesh geometry={geo.thigh} material={coatMat} castShadow />
          <group position={[0, -0.43, 0]} rotation={[lKneeX, 0, 0]}>
            <mesh geometry={geo.shin} material={coatMat} castShadow />
            <mesh position={[0, -0.43, 0]} geometry={geo.boot} material={materials.bootLeather} castShadow />
          </group>
        </group>

        {/* Right Leg */}
        <group position={[-0.105, -0.02, 0]} rotation={[rThighX, 0, 0]}>
          <mesh geometry={geo.thigh} material={coatMat} castShadow />
          <group position={[0, -0.43, 0]} rotation={[rKneeX, 0, 0]}>
            <mesh geometry={geo.shin} material={coatMat} castShadow />
            <mesh position={[0, -0.43, 0]} geometry={geo.boot} material={materials.bootLeather} castShadow />
          </group>
        </group>
      </group>
    </group>
  );
};
