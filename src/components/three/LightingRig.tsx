import React from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { LIGHT_PRESETS } from "../../data/design-tokens";
import { CUES } from "../../data/timeline";
import { interpolate } from "remotion";

export interface LightingRigProps {
  frame: number;
  zone: "interior" | "surface";
  emergencyIntensity: number;
  armedCount: number;
}

/**
 * Motivated cinema lighting rig:
 * - ambientLight strictly <= 0.11 to preserve deep shadows & contrast
 * - <Environment frames={1}> cached offline IBL
 * - Tightly cropped shadow frustum key lights + dedicated silhouette rim light
 */
export const LightingRig: React.FC<LightingRigProps> = ({
  frame,
  zone,
  emergencyIntensity,
  armedCount,
}) => {
  // Dramatic searchlight sweep across B-59 conning bridge in Act 3
  const searchAngle = interpolate(
    frame,
    [CUES.surfaceBreachStart, CUES.searchlightSweepHit, 1440],
    [-0.95, 0.02, 0.48],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const searchX = Math.sin(searchAngle) * 14 - 8;
  const searchZ = -Math.cos(searchAngle) * 18 - 4;

  // Color shift from hot crimson submarine panic -> cool safe cyan/brass at ballast release
  const calmMix = interpolate(frame, [CUES.ballastAirBlast, CUES.ballastAirBlast + 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (zone === "surface") {
    return (
      <>
        <color attach="background" args={["#040912"]} />
        <fog attach="fog" args={["#07111e", 16, 85]} />
        <ambientLight intensity={LIGHT_PRESETS.surfaceAmbient} color="#28466e" />

        <Environment key="surface" resolution={256} frames={1} environmentIntensity={0.38}>
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#4b75a8"
            position={[0, 12, -10]}
            scale={[24, 6, 1]}
            target={[0, 6, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#19304d"
            position={[0, -5, 0]}
            scale={[20, 20, 1]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        {/* Cold moonlight overhead key */}
        <directionalLight
          position={[8, 18, 9]}
          intensity={2.4}
          color="#8ab2e6"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.025}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-camera-near={2}
          shadow-camera-far={42}
        />

        {/* Motivated US Destroyer sweeping searchlight rim carving Arkhipov on bridge */}
        <directionalLight
          position={[searchX, 11.5, searchZ]}
          intensity={3.6}
          color="#eef5ff"
        />

        {/* Subtle warm hatch interior uplight from open conning tower */}
        <pointLight
          position={[0, 6.9, 0.25]}
          intensity={1.8}
          distance={6.5}
          decay={2}
          color="#ffaa5c"
        />
      </>
    );
  }

  // Interior B-59 Control Compartment Lighting
  const redKeyIntensity = (3.4 - calmMix * 2.1) * emergencyIntensity;
  const safeGreenIntensity = 0.6 + calmMix * 2.2;

  return (
    <>
      <color attach="background" args={["#090d0f"]} />
      <fog attach="fog" args={["#141112", 4.5, 16.5]} />
      <ambientLight intensity={LIGHT_PRESETS.interiorAmbient} color="#263338" />

      <Environment key="interior" resolution={256} frames={1} environmentIntensity={0.42}>
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#a83b28"
          position={[0, 2.8, 0]}
          scale={[3, 8, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#4f7c8a"
          position={[2.5, 1.4, 0]}
          scale={[6, 2, 1]}
          target={[0, 1.2, 0]}
        />
      </Environment>

      {/* Primary Overhead Emergency Key Light (casts crisp shadows from pipes & ribs) */}
      <pointLight
        position={[0.15, 2.55, 0.15]}
        intensity={redKeyIntensity}
        distance={11}
        decay={1.8}
        color={calmMix > 0.5 ? "#ffd7aa" : "#ff4d38"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />

      {/* Dedicated Hero Warm-Amber Rim Light from Aft Bulkhead / Console Bounce */}
      <spotLight
        position={[-1.4, 2.35, 1.9]}
        angle={0.75}
        penumbra={0.65}
        intensity={3.2}
        distance={10}
        decay={1.8}
        color="#ffba75"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />

      {/* Cool CRT Phosphor + Ballast Gauge Bounce Fill on Arkhipov's face */}
      <pointLight
        position={[-1.05, 1.45, -0.55]}
        intensity={1.35 + safeGreenIntensity * 0.4}
        distance={5.5}
        decay={2}
        color="#4cf09a"
      />

      {/* T-5 Armed Red Glow practical light on Port Launch Panel */}
      <pointLight
        position={[-1.2, 1.45, 0.55]}
        intensity={armedCount > 0 ? 1.1 + armedCount * 0.85 * (1 - calmMix) : 0.35}
        distance={4.2}
        decay={2}
        color={calmMix > 0.5 ? "#57f2a8" : "#ff2a18"}
      />

      {/* Aft Corridor Cool-Steel Backlight separating Arkhipov in Shot 1 */}
      <pointLight
        position={[0, 2.1, -4.4]}
        intensity={3.1}
        distance={8.5}
        decay={1.8}
        color="#87b6cf"
      />

      {/* Starboard Ballast Valve Warm Work Lamp (separates brass wheel & Arkhipov profile in S5B) */}
      <pointLight
        position={[0.85, 2.05, 0.35]}
        intensity={1.65}
        distance={4.8}
        decay={2}
        color="#ffcf8a"
      />
    </>
  );
};
