import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { HEIGHT, WIDTH } from "./data/design-tokens";
import { createSubmarineMaterials } from "./assets/materials/textures";
import { SubmarineWorld } from "./assets/worlds/SubmarineWorld";
import { OfficerRig } from "./assets/characters/OfficerRig";
import { LightingRig } from "./components/three/LightingRig";
import { CameraDirector } from "./components/three/CameraDirector";
import { DIFilmGrade } from "./components/three/DIFilmGrade";
import { AudioMix } from "./audio/AudioMix";
import { SubtitlesOverlay } from "./components/overlay/SubtitlesOverlay";
import { TitleOverlay } from "./components/overlay/TitleOverlay";
import {
  getArkhipovKeys,
  getCameraState,
  getMaslennikovKeys,
  getSavitskyKeys,
  getWorldActionState,
} from "./shots/choreography";
import { CUES } from "./data/timeline";

export const Film: React.FC = () => {
  const frame = useCurrentFrame();

  const materials = useMemo(() => createSubmarineMaterials(), []);
  useEffect(() => () => materials.dispose(), [materials]);

  const world = getWorldActionState(frame);
  const cameraState = getCameraState(frame, world);
  const arkhipovKeys = useMemo(() => getArkhipovKeys(world.subRiseY), [world.subRiseY]);
  const savitskyKeys = useMemo(() => getSavitskyKeys(), []);
  const maslennikovKeys = useMemo(() => getMaslennikovKeys(), []);

  const savitskyHoldsKey = frame >= CUES.t5KeyTwoTurned && frame < CUES.ballastWheelGrab;

  return (
    <AbsoluteFill style={{ backgroundColor: "#04070a" }}>
      <AudioMix />

      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        dpr={1}
        shadows
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
        camera={{ fov: 36, near: 0.1, far: 180 }}
      >
        <CameraDirector cameraState={cameraState} roll={world.cameraShakeRoll} />

        <LightingRig
          frame={frame}
          zone={world.zone}
          emergencyIntensity={world.emergencyIntensity}
          armedCount={world.armedCount}
        />

        <SubmarineWorld
          frame={frame}
          zone={world.zone}
          materials={materials}
          hullShakeX={world.hullShakeX}
          hullShakeY={world.hullShakeY}
          hullRoll={world.hullRoll}
          lampSwing={world.lampSwing}
          shieldOpenAngle={world.shieldOpenAngle}
          armedCount={world.armedCount}
          ballastWheelSpin={world.ballastWheelSpin}
          airBlastStrength={world.airBlastStrength}
          subRiseY={world.subRiseY}
        />

        {/* Hero: Vasili Arkhipov (present in BOTH interior & surface bridge) */}
        <OfficerRig
          frame={frame}
          keys={arkhipovKeys}
          materials={materials}
          seed={1926}
          hasCap={true}
          coatColor="navy"
        />

        {/* Secondary Officers inside B-59 Control Compartment */}
        <OfficerRig
          frame={frame}
          keys={savitskyKeys}
          materials={materials}
          seed={2042}
          hasCap={true}
          holdingKey={savitskyHoldsKey}
          coatColor="light"
          visible={world.zone === "interior"}
        />
        <OfficerRig
          frame={frame}
          keys={maslennikovKeys}
          materials={materials}
          seed={3088}
          hasCap={false}
          coatColor="navy"
          visible={world.zone === "interior"}
        />

        {/* Single-Pass Cinema DI Post-Processing (multisampling=0 for fast CPU/SwiftShader) */}
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.06} intensity={0.45} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <DIFilmGrade frame={frame} warmth={world.warmth} vignette={0.42} />
        </EffectComposer>
      </ThreeCanvas>

      <TitleOverlay />
      <SubtitlesOverlay />
    </AbsoluteFill>
  );
};
