import React, { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CameraState } from "../../shots/choreography";

export const CameraDirector: React.FC<{
  cameraState: CameraState;
  roll?: number;
}> = ({ cameraState, roll = 0 }) => {
  const { camera } = useThree();
  const targetVec = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(cameraState.pos[0], cameraState.pos[1], cameraState.pos[2]);
    if (Math.abs(cam.fov - cameraState.fov) > 0.05) {
      cam.fov = cameraState.fov;
      cam.updateProjectionMatrix();
    }
    targetVec.current.set(
      cameraState.target[0],
      cameraState.target[1],
      cameraState.target[2]
    );
    cam.lookAt(targetVec.current);
    if (Math.abs(roll) > 0.0001) {
      cam.rotateZ(roll);
    }
  }, [camera, cameraState, roll]);

  return null;
};
