import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { HEIGHT, WIDTH } from "./data/design-tokens";
import { createSubmarineMaterials } from "./assets/materials/textures";
import { OfficerRig } from "./assets/characters/OfficerRig";
import { LightingRig } from "./components/three/LightingRig";
import { CameraDirector } from "./components/three/CameraDirector";
import { DIFilmGrade } from "./components/three/DIFilmGrade";

/**
 * Look-Dev Turntable composition for verifying Arkhipov silhouette,
 * materials, cap visor specular, and anti-flat lighting.
 */
export const LookDev: React.FC = () => {
  const frame = useCurrentFrame();
  const materials = useMemo(() => createSubmarineMaterials(), []);
  useEffect(() => () => materials.dispose(), [materials]);

  const angle = (frame / 72) * Math.PI * 2;
  const keys = useMemo(
    () => [
      {
        frame: 0,
        x: 0,
        y: 0,
        z: 0,
        yaw: angle,
        rShoulderX: -1.15,
        rElbowX: -0.35,
      },
    ],
    [angle]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0e12" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        dpr={1}
        shadows
        gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}
        camera={{ fov: 38, near: 0.1, far: 40 }}
      >
        <CameraDirector
          cameraState={{ pos: [0.4, 1.38, 2.55], target: [0, 1.15, 0], fov: 38 }}
        />
        <LightingRig
          frame={0}
          zone="interior"
          emergencyIntensity={0.95}
          armedCount={1}
        />
        <mesh position={[0, -0.02, 0]} material={materials.floorGrate} receiveShadow>
          <cylinderGeometry args={[1.6, 1.6, 0.04, 32]} />
        </mesh>
        <OfficerRig
          frame={frame}
          keys={keys}
          materials={materials}
          seed={1926}
          hasCap={true}
          holdingKey={true}
        />
        <EffectComposer multisampling={0}>
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <DIFilmGrade frame={frame} warmth={0.7} vignette={0.32} />
        </EffectComposer>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
