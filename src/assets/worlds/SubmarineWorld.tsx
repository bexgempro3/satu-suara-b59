import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { interpolate } from "remotion";
import { FPS, PALETTE, SCALE } from "../../data/design-tokens";
import { CUES } from "../../data/timeline";
import { SubmarineMaterials } from "../materials/textures";
import { mulberry32 } from "../../utils/prng";
import {
  createCrtSonarMaterial,
  createNightSkyMaterial,
  createOceanMaterial,
  createSearchlightMaterial,
  createSteamMaterial,
} from "../../components/three/Shaders";

export interface SubmarineWorldProps {
  frame: number;
  zone: "interior" | "surface";
  materials: SubmarineMaterials;
  hullShakeX: number;
  hullShakeY: number;
  hullRoll: number;
  lampSwing: number;
  shieldOpenAngle: number;
  armedCount: number;
  ballastWheelSpin: number;
  airBlastStrength: number;
  subRiseY: number;
}

export const SubmarineWorld: React.FC<SubmarineWorldProps> = ({
  frame,
  zone,
  materials,
  hullShakeX,
  hullShakeY,
  hullRoll,
  lampSwing,
  shieldOpenAngle,
  armedCount,
  ballastWheelSpin,
  airBlastStrength,
  subRiseY,
}) => {
  const t = frame / FPS;

  const rivetRef = useRef<THREE.InstancedMesh>(null);
  const deckBoltRef = useRef<THREE.InstancedMesh>(null);
  const steamRef = useRef<THREE.InstancedMesh>(null);
  const foamRef = useRef<THREE.InstancedMesh>(null);

  const shaders = useMemo(() => {
    const ocean = createOceanMaterial();
    const sky = createNightSkyMaterial();
    const crt = createCrtSonarMaterial();
    const searchlight = createSearchlightMaterial();
    const steam = createSteamMaterial();
    return { ocean, sky, crt, searchlight, steam };
  }, []);

  const staticData = useMemo(() => {
    const rng = mulberry32(1962);

    // 1. 288 Hull structural rivets along 9 curved ribs
    const rivetMatrices: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(1, 1, 1);
    const p = new THREE.Vector3();

    const ribZs = [-4.2, -3.15, -2.1, -1.05, 0, 1.05, 2.1, 3.15, 4.2];
    for (const z of ribZs) {
      for (let i = 0; i < 32; i++) {
        const ang = -Math.PI * 0.15 + (i / 31) * Math.PI * 1.3;
        const r = SCALE.hullRadius - 0.085;
        p.set(Math.cos(ang) * r, Math.sin(ang) * r + 1.05, z);
        m.compose(p, q, s);
        rivetMatrices.push(m.clone());
      }
    }

    // 2. 180 Deck bolts & micro grate hardware along floor (y = 0.008)
    const boltMatrices: THREE.Matrix4[] = [];
    for (let z = -4.6; z <= 3.6; z += 0.55) {
      for (let x = -1.3; x <= 1.3; x += 0.26) {
        p.set(x + (rng() - 0.5) * 0.02, 0.008, z + (rng() - 0.5) * 0.02);
        m.compose(p, q, s);
        boltMatrices.push(m.clone());
      }
    }

    // 3. 44 Humid steam & compressed air particle seeds (kept clean & volumetric)
    const steamSeeds = Array.from({ length: 44 }, (_, idx) => ({
      x: (rng() - 0.5) * 2.4,
      y: 0.4 + rng() * 2.1,
      z: -3.2 + rng() * 5.6,
      speed: 0.22 + rng() * 0.38,
      phase: rng() * Math.PI * 2,
      scale: 0.14 + rng() * 0.24,
      isJet: idx >= 24, // upper 20 particles form the ballast/pipe jet blast
    }));

    // 4. 300 Ocean foam & bow wake spray seeds
    const foamSeeds = Array.from({ length: 300 }, (_, idx) => {
      const along = -18 + rng() * 34;
      const sideSign = idx % 2 === 0 ? 1 : -1;
      const lat = sideSign * (1.2 + Math.pow(rng(), 1.4) * 5.8);
      return {
        x: lat,
        z: along,
        phase: rng() * Math.PI * 2,
        speed: 1.4 + rng() * 2.6,
        scale: 0.09 + rng() * 0.24,
        splashFactor: Math.max(0, 1 - Math.abs(lat) / 5.2),
      };
    });

    // 5. Gauge cluster specs (8 brass dials on port bulkhead)
    const gauges = [
      { z: -1.55, y: 1.62, r: 0.11, baseAngle: -0.7, speed: 3.2 },
      { z: -1.25, y: 1.62, r: 0.095, baseAngle: 0.4, speed: 4.5 },
      { z: -0.95, y: 1.62, r: 0.12, baseAngle: -1.1, speed: 2.8 }, // main depth gauge
      { z: -1.55, y: 1.32, r: 0.09, baseAngle: 0.9, speed: 5.1 },
      { z: -1.25, y: 1.32, r: 0.09, baseAngle: -0.2, speed: 3.9 },
      { z: -0.95, y: 1.32, r: 0.1, baseAngle: 0.6, speed: 2.3 },
      { z: 0.05, y: 1.56, r: 0.115, baseAngle: -0.8, speed: 3.5 },
      { z: 0.35, y: 1.56, r: 0.105, baseAngle: 0.2, speed: 4.1 },
    ];

    // 6. Sculpted B-59 Exterior Conning Tower (Lathe/Extrude hull fairing)
    const sailShape = new THREE.Shape();
    sailShape.moveTo(-0.78, -2.5);
    sailShape.quadraticCurveTo(-0.85, 0.2, -0.52, 2.35);
    sailShape.quadraticCurveTo(0, 2.85, 0.52, 2.35);
    sailShape.quadraticCurveTo(0.85, 0.2, 0.78, -2.5);
    sailShape.closePath();

    const sailGeo = new THREE.ExtrudeGeometry(sailShape, {
      depth: 2.15,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.1,
      bevelSegments: 3,
      curveSegments: 16,
    });
    sailGeo.rotateX(Math.PI / 2);

    const hullBodyGeo = new THREE.CapsuleGeometry(2.2, 28, 12, 24);
    hullBodyGeo.rotateX(Math.PI / 2);

    const redLampMat = new THREE.MeshStandardMaterial({
      color: "#ff3322",
      emissive: "#ff2614",
      emissiveIntensity: 2.2,
      roughness: 0.25,
    });
    const redShieldMat = new THREE.MeshPhysicalMaterial({
      color: "#ff2d1f",
      emissive: "#991108",
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.52,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    });
    const foamMat = new THREE.MeshStandardMaterial({
      color: PALETTE.oceanFoam,
      roughness: 0.72,
      metalness: 0.05,
    });
    const destroyerMat = new THREE.MeshStandardMaterial({
      color: PALETTE.destroyerSilhouette,
      roughness: 0.85,
      metalness: 0.25,
    });
    const bulbArmedMat = new THREE.MeshStandardMaterial({
      color: "#ff3522",
      emissive: "#ff2a18",
      emissiveIntensity: 2.4,
    });
    const bulbSafeMat = new THREE.MeshStandardMaterial({
      color: "#45f2a2",
      emissive: "#2ee890",
      emissiveIntensity: 1.9,
    });
    const bulbOffMat = new THREE.MeshStandardMaterial({
      color: "#321818",
      emissive: "#000000",
      roughness: 0.4,
    });

    return {
      ribZs,
      rivetMatrices,
      boltMatrices,
      steamSeeds,
      foamSeeds,
      gauges,
      sailGeo,
      hullBodyGeo,
      redLampMat,
      redShieldMat,
      foamMat,
      destroyerMat,
      bulbArmedMat,
      bulbSafeMat,
      bulbOffMat,
    };
  }, []);

  // Populate static instanced rivets & deck bolts once
  useLayoutEffect(() => {
    if (rivetRef.current) {
      staticData.rivetMatrices.forEach((mat, i) => rivetRef.current!.setMatrixAt(i, mat));
      rivetRef.current.instanceMatrix.needsUpdate = true;
    }
    if (deckBoltRef.current) {
      staticData.boltMatrices.forEach((mat, i) => deckBoltRef.current!.setMatrixAt(i, mat));
      deckBoltRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [staticData]);

  // Update deterministic shader uniforms + animated steam & sea-foam InstancedMeshes
  useLayoutEffect(() => {
    const urgency = interpolate(frame, [300, CUES.climaxStillnessStart], [0.15, 1.0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    shaders.crt.uniforms.uTime.value = t;
    shaders.crt.uniforms.uUrgency.value = urgency;
    shaders.ocean.uniforms.uTime.value = t;
    shaders.sky.uniforms.uTime.value = t;
    shaders.steam.uniforms.uOpacity.value = airBlastStrength > 0.1 ? 0.34 : 0.16;
    shaders.steam.uniforms.uColor.value.set(airBlastStrength > 0.1 ? "#d9edf5" : "#96aeb8");

    const searchSweep = interpolate(
      frame,
      [CUES.surfaceBreachStart, CUES.searchlightSweepHit, 1440],
      [-0.85, 0.0, 0.42],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    shaders.ocean.uniforms.uSearchDir.value
      .set(Math.sin(searchSweep) * 0.7 - 0.35, 0.28, -Math.cos(searchSweep) * 0.75)
      .normalize();
    shaders.ocean.uniforms.uSearchIntensity.value = zone === "surface" ? 0.95 : 0.0;

    // Update interior steam & compressed air jet particles
    if (steamRef.current && zone === "interior") {
      const mat = new THREE.Matrix4();
      const quat = new THREE.Quaternion();
      const pos = new THREE.Vector3();
      const scl = new THREE.Vector3();
      for (let i = 0; i < staticData.steamSeeds.length; i++) {
        const sd = staticData.steamSeeds[i];
        if (!sd.isJet) {
          const driftY = ((sd.y + t * sd.speed) % 2.55) + 0.15;
          const driftX = sd.x + Math.sin(t * 0.9 + sd.phase) * 0.16;
          pos.set(driftX, driftY, sd.z);
          const sc = sd.scale * (0.85 + 0.25 * Math.sin(t * 1.3 + sd.phase));
          scl.set(sc, sc * 0.65, sc);
        } else if (airBlastStrength > 0.02) {
          // Powerful white pressurized air plume bursting downward/aft from starboard valve (x=1.45, y=1.35, z=0.05)
          const cycle = ((t * 2.8 + sd.phase * 0.3) % 1.0);
          pos.set(
            1.45 - cycle * (0.95 + sd.phase * 0.08),
            1.35 - cycle * 0.65 + Math.sin(cycle * 5 + sd.phase) * 0.18,
            0.02 - cycle * 0.85 + sd.x * 0.15
          );
          const sc = (0.12 + cycle * 0.34) * airBlastStrength;
          scl.set(sc, sc * 0.85, sc);
        } else {
          // Subtle continuous starboard pipe leak before blast
          const cycle = (t * 0.95 + sd.phase) % 1.0;
          pos.set(1.52 - cycle * 0.52, 2.08 + cycle * 0.35, -0.35 + (sd.x * 0.08));
          const sc = 0.06 + cycle * 0.13;
          scl.set(sc, sc * 0.7, sc);
        }
        mat.compose(pos, quat, scl);
        steamRef.current.setMatrixAt(i, mat);
      }
      steamRef.current.instanceMatrix.needsUpdate = true;
    }

    // Update exterior sea-foam & bow wake particles
    if (foamRef.current && zone === "surface") {
      const mat = new THREE.Matrix4();
      const quat = new THREE.Quaternion();
      const pos = new THREE.Vector3();
      const scl = new THREE.Vector3();
      const breachEnergy = interpolate(
        frame,
        [CUES.surfaceBreachStart, CUES.surfaceBreachStart + 65, 1440],
        [1.45, 0.85, 0.55],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
      for (let i = 0; i < staticData.foamSeeds.length; i++) {
        const fs = staticData.foamSeeds[i];
        const waveY =
          SCALE.surfaceWaterY +
          0.32 * Math.sin(fs.x * 0.2 + fs.z * 0.18 + t * 1.45) +
          0.16 * Math.sin(-fs.x * 0.38 + fs.z * 0.32 + t * 1.95);
        const sprayUp =
          fs.splashFactor * breachEnergy * Math.abs(Math.sin(t * fs.speed + fs.phase)) * 0.85;
        const zShift = ((fs.z - t * 2.4 + 24) % 36) - 18;
        pos.set(fs.x, waveY + sprayUp, zShift);
        const sc = fs.scale * (0.75 + fs.splashFactor * breachEnergy * 0.65);
        scl.set(sc * 1.35, sc * 0.55, sc * 1.45);
        mat.compose(pos, quat, scl);
        foamRef.current.setMatrixAt(i, mat);
      }
      foamRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [frame, t, zone, airBlastStrength, shaders, staticData]);

  // Gauge needle angle logic (depth drops dangerously, then climbs fast on ballast blow)
  const calmMix = interpolate(frame, [CUES.ballastAirBlast, CUES.ballastAirBlast + 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const depthClimb = interpolate(frame, [CUES.ballastAirBlast, 1146], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Searchlight destroyer pan angle
  const searchPan = interpolate(
    frame,
    [CUES.surfaceBreachStart, CUES.searchlightSweepHit, 1440],
    [-0.55, 0.04, 0.38],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <group>
      {/* ===================== ZONE A: B-59 INTERIOR COMPARTMENT ===================== */}
      <group
        visible={zone === "interior"}
        position={[hullShakeX, hullShakeY, 0]}
        rotation={[0, 0, hullRoll]}
      >
        {/* Cylindrical Pressure Hull Shell (open cylinder rotated along Z) */}
        <mesh
          position={[0, 1.05, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.hullSteel}
          receiveShadow
        >
          <cylinderGeometry args={[SCALE.hullRadius, SCALE.hullRadius, 12.2, 32, 1, true]} />
        </mesh>

        {/* Curved Structural I-Beam Hull Ribs (9 rings) */}
        {staticData.ribZs.map((rz, idx) => (
          <mesh
            key={`rib-${idx}`}
            position={[0, 1.05, rz]}
            material={materials.hullRib}
            castShadow
            receiveShadow
          >
            <torusGeometry args={[SCALE.hullRadius - 0.07, 0.065, 8, 32]} />
          </mesh>
        ))}

        {/* Instanced Structural Rivets along Hull Ribs */}
        <instancedMesh
          ref={rivetRef}
          args={[undefined, undefined, staticData.rivetMatrices.length]}
          material={materials.hullRib}
        >
          <sphereGeometry args={[0.016, 6, 6]} />
        </instancedMesh>

        {/* Broken-Up Diamond Steel Grate Deck Floor (y = 0) */}
        <mesh position={[0, -0.02, 0]} material={materials.floorGrate} receiveShadow>
          <boxGeometry args={[3.4, 0.04, 12.0]} />
        </mesh>
        {/* Recessed Central Bilge Trim + Floor Deck Rails */}
        {[-1.35, 1.35].map((rx, idx) => (
          <mesh
            key={`rail-${idx}`}
            position={[rx, 0.025, 0]}
            material={materials.hullRib}
            receiveShadow
          >
            <boxGeometry args={[0.12, 0.05, 11.6]} />
          </mesh>
        ))}
        {/* Instanced Deck Bolts */}
        <instancedMesh
          ref={deckBoltRef}
          args={[undefined, undefined, staticData.boltMatrices.length]}
          material={materials.brass}
        >
          <cylinderGeometry args={[0.014, 0.014, 0.016, 6]} />
        </instancedMesh>

        {/* Aft Bulkhead Wall + Open Oval Watertight Hatch (z = -4.2) */}
        <group position={[0, 0, -4.2]}>
          {[-1.25, 1.25].map((wx, idx) => (
            <mesh
              key={`bw-${idx}`}
              position={[wx, 1.35, 0]}
              material={materials.hullSteel}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[1.6, 2.8, 0.14]} />
            </mesh>
          ))}
          <mesh position={[0, 2.35, 0]} material={materials.hullSteel} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.85, 0.14]} />
          </mesh>
          {/* Oval Hatch Frame */}
          <mesh position={[0, 1.05, 0.05]} material={materials.hullRib} castShadow>
            <torusGeometry args={[0.72, 0.065, 10, 24]} />
          </mesh>
          {/* Swung-Open Watertight Door Leaf */}
          <group position={[-0.65, 1.05, 0.1]} rotation={[0, 1.15, 0]}>
            <mesh position={[0.45, 0, 0]} material={materials.hullRib} castShadow>
              <boxGeometry args={[0.92, 1.55, 0.07]} />
            </mesh>
            <mesh position={[0.55, 0.05, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={materials.brass}>
              <torusGeometry args={[0.18, 0.022, 8, 16]} />
            </mesh>
          </group>
        </group>

        {/* Forward Control Bulkhead Closure (z = 4.6) */}
        <mesh position={[0, 1.2, 4.6]} material={materials.hullSteel} receiveShadow>
          <boxGeometry args={[4.4, 3.2, 0.18]} />
        </mesh>

        {/* Overhead Copper Piping Runs & Foreground Framing Grab-Bars */}
        {[-0.85, -0.52, 0.55, 0.88].map((px, idx) => (
          <mesh
            key={`pipe-${idx}`}
            position={[px, 2.68 - Math.abs(px) * 0.28, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            material={idx % 2 === 0 ? materials.copper : materials.brass}
            castShadow
          >
            <cylinderGeometry args={[0.042, 0.042, 11.0, 12]} />
          </mesh>
        ))}
        {/* Vertical Foreground Pipes (left/right edges for cinematic parallax) */}
        {[
          { x: -1.45, z: -2.2 },
          { x: 1.48, z: -1.85 },
          { x: -1.5, z: 2.05 },
          { x: 1.5, z: 2.2 },
        ].map((vp, idx) => (
          <mesh key={`vpipe-${idx}`} position={[vp.x, 1.3, vp.z]} material={materials.copper} castShadow>
            <cylinderGeometry args={[0.048, 0.048, 2.6, 12]} />
          </mesh>
        ))}
        {/* Overhead Horizontal Grab Bar (Arkhipov braces here during Depth Charge 1!) */}
        <mesh position={[0.25, 2.15, 0.1]} rotation={[0, 0, Math.PI / 2]} material={materials.brass} castShadow>
          <cylinderGeometry args={[0.026, 0.026, 2.4, 12]} />
        </mesh>

        {/* Swinging Red Cage Emergency Lamps (2 overhead pendulums) */}
        {[
          { z: -1.35, mult: 1.0 },
          { z: 0.75, mult: -0.85 },
        ].map((lp, idx) => (
          <group
            key={`lamp-${idx}`}
            position={[0.12, 2.85, lp.z]}
            rotation={[lampSwing * 0.45 * lp.mult, 0, lampSwing * lp.mult]}
          >
            <mesh position={[0, -0.18, 0]} material={materials.hullRib}>
              <cylinderGeometry args={[0.012, 0.012, 0.36, 8]} />
            </mesh>
            <mesh position={[0, -0.38, 0]} material={materials.brass} castShadow>
              <cylinderGeometry args={[0.09, 0.11, 0.07, 12]} />
            </mesh>
            <mesh position={[0, -0.46, 0]} material={staticData.redLampMat}>
              <sphereGeometry args={[0.068, 12, 12]} />
            </mesh>
          </group>
        ))}

        {/* Cluster 1: Central Chart Plotting Table & Vertical Periscope Column */}
        <group position={[0.05, 0, -0.35]}>
          {/* Table Legs & Cabinet */}
          <mesh position={[0, 0.45, 0]} material={materials.hullRib} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.9, 1.32]} />
          </mesh>
          {/* Oak Table Top */}
          <mesh position={[0, 0.92, 0]} material={materials.brass} castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.06, 1.44]} />
          </mesh>
          {/* Sea Chart Paper */}
          <mesh position={[0, 0.954, 0]} rotation={[-Math.PI / 2, 0, 0.06]} material={materials.mapChart} receiveShadow>
            <planeGeometry args={[0.88, 1.24]} />
          </mesh>
          {/* Brass Compass Divider & Rolled Dispatch Tube */}
          <mesh position={[0.24, 0.975, 0.28]} rotation={[0, 0.4, Math.PI / 2]} material={materials.brass} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 0.34, 10]} />
          </mesh>
          <mesh position={[-0.22, 0.985, -0.32]} rotation={[Math.PI / 2, 0, -0.3]} material={materials.mapChart} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.45, 10]} />
          </mesh>
        </group>

        {/* Hero Vertical Stainless Periscope Well (x = -0.38, z = -1.45) */}
        <group position={[-0.38, 0, -1.45]}>
          <mesh position={[0, 1.5, 0]} material={materials.hullRib} castShadow receiveShadow>
            <cylinderGeometry args={[0.13, 0.145, 3.0, 20]} />
          </mesh>
          <mesh position={[0, 1.28, 0]} material={materials.brass} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.22, 20]} />
          </mesh>
          {/* Folding Sighting Handles (Savitsky grips these!) */}
          {[-0.24, 0.24].map((hx, idx) => (
            <mesh key={`ph-${idx}`} position={[hx, 1.45, 0.12]} rotation={[0, 0, idx === 0 ? 0.3 : -0.3]} material={materials.brass} castShadow>
              <boxGeometry args={[0.2, 0.035, 0.04]} />
            </mesh>
          ))}
        </group>

        {/* Cluster 2: Port Telemetry Wall + CRT Sonar Scope + Hero T-5 Launch Console */}
        <group position={[-1.58, 0, -0.35]}>
          {/* Steel Telemetry Cabinets */}
          <mesh position={[0, 1.05, 0]} material={materials.hullRib} castShadow receiveShadow>
            <boxGeometry args={[0.42, 2.1, 3.3]} />
          </mesh>
          {/* 8 Brass Pressure/Depth Gauges */}
          {staticData.gauges.map((g, idx) => {
            const needleRot =
              g.baseAngle +
              Math.sin(t * g.speed + idx) * 0.12 +
              (idx === 2 ? depthClimb * 1.85 : 0);
            return (
              <group key={`gauge-${idx}`} position={[0.22, g.y, g.z]} rotation={[0, Math.PI / 2, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.brass} castShadow>
                  <cylinderGeometry args={[g.r, g.r, 0.045, 16]} />
                </mesh>
                <mesh position={[0, 0, 0.025]} material={materials.gaugeDial}>
                  <circleGeometry args={[g.r * 0.86, 16]} />
                </mesh>
                {/* Animated Needle */}
                <mesh position={[0, 0, 0.032]} rotation={[0, 0, needleRot]}>
                  <boxGeometry args={[0.009, g.r * 0.72, 0.006]} />
                  <meshBasicMaterial color="#181818" />
                </mesh>
              </group>
            );
          })}

          {/* Green Phosphor CRT Sonar Radar Scope (z = -0.45) */}
          <group position={[0.23, 1.38, -0.42]} rotation={[0, Math.PI / 2, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.hullRib} castShadow>
              <cylinderGeometry args={[0.22, 0.24, 0.08, 20]} />
            </mesh>
            <mesh position={[0, 0, 0.045]} material={shaders.crt}>
              <circleGeometry args={[0.185, 24]} />
            </mesh>
          </group>

          {/* HERO PROP: T-5 Nuclear Torpedo Launch Console (z = +0.92 in local = world z +0.57) */}
          <group position={[0.26, 1.24, 0.92]}>
            {/* Sloped Console Box */}
            <mesh rotation={[0, 0, -0.18]} material={materials.hullSteel} castShadow receiveShadow>
              <boxGeometry args={[0.28, 0.42, 0.56]} />
            </mesh>
            {/* 3 Status Lamps (ARMED 1, ARMED 2, LAUNCH READY) */}
            {[-0.14, 0.0, 0.14].map((lz, idx) => {
              const isLit = idx < armedCount && calmMix < 0.4;
              const isSafe = calmMix >= 0.4 && idx === 0;
              const mat = isSafe
                ? staticData.bulbSafeMat
                : isLit
                ? staticData.bulbArmedMat
                : staticData.bulbOffMat;
              return (
                <mesh key={`t5lamp-${idx}`} position={[0.13, 0.14, lz]} material={mat}>
                  <sphereGeometry args={[0.026, 10, 10]} />
                </mesh>
              );
            })}
            {/* Two Brass Key Slots */}
            {[-0.1, 0.1].map((kz, idx) => (
              <mesh
                key={`keyslot-${idx}`}
                position={[0.15, -0.02, kz]}
                rotation={[0, 0, Math.PI / 2]}
                material={materials.brass}
              >
                <cylinderGeometry args={[0.022, 0.022, 0.04, 12]} />
              </mesh>
            ))}
            {/* Hinged Red Acrylic Safety Shield (flips upward at CUES.t5ShieldOpen) */}
            <group position={[0.14, 0.19, 0]} rotation={[0, 0, shieldOpenAngle]}>
              <mesh position={[0.02, -0.17, 0]} material={staticData.redShieldMat}>
                <boxGeometry args={[0.02, 0.34, 0.48]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Cluster 3: Starboard High-Pressure Ballast Manifold & Hero Brass Wheel */}
        <group position={[1.55, 0, 0.15]}>
          {/* Twin Vertical Air Cylinders */}
          {[-0.45, 0.58].map((tz, idx) => (
            <mesh key={`tank-${idx}`} position={[0.06, 1.05, tz]} material={materials.hullRib} castShadow receiveShadow>
              <cylinderGeometry args={[0.19, 0.19, 2.05, 16]} />
            </mesh>
          ))}
          {/* Manifold Backing */}
          <mesh position={[0.12, 1.25, 0.08]} material={materials.copper} castShadow>
            <boxGeometry args={[0.18, 0.85, 0.72]} />
          </mesh>
          {/* HERO PROP: Rotating Brass Ballast-Blow Wheel (x=1.42, y=1.28, z=0.23) */}
          <group position={[-0.13, 1.28, 0.08]} rotation={[ballastWheelSpin, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={materials.brass} castShadow>
              <cylinderGeometry args={[0.045, 0.045, 0.12, 12]} />
            </mesh>
            <mesh position={[-0.05, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.brass} castShadow>
              <torusGeometry args={[0.24, 0.024, 10, 24]} />
            </mesh>
            {[0, Math.PI / 3, (Math.PI * 2) / 3].map((ang, idx) => (
              <mesh
                key={`spoke-${idx}`}
                position={[-0.05, 0, 0]}
                rotation={[ang, 0, 0]}
                material={materials.brass}
                castShadow
              >
                <cylinderGeometry args={[0.014, 0.014, 0.46, 8]} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Instanced Soft Volumetric Humid Steam + Ballast Pressurized Air Jet */}
        <instancedMesh
          ref={steamRef}
          args={[undefined, undefined, staticData.steamSeeds.length]}
          material={shaders.steam}
        >
          <sphereGeometry args={[0.45, 14, 12]} />
        </instancedMesh>
      </group>

      {/* ===================== ZONE B: B-59 EXTERIOR & SARGASSO SEA SURFACE ===================== */}
      <group visible={zone === "surface"}>
        {/* Custom GLSL Night Sky Dome */}
        <mesh position={[0, 5.2, 0]} material={shaders.sky}>
          <sphereGeometry args={[120, 32, 20]} />
        </mesh>

        {/* Custom GLSL Gerstner-Swell Ocean Surface */}
        <mesh
          position={[0, SCALE.surfaceWaterY, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={shaders.ocean}
          receiveShadow
        >
          <planeGeometry args={[180, 180, 96, 96]} />
        </mesh>

        {/* B-59 Submarine Exterior Hull & Conning Tower emerging cleanly from sea */}
        <group position={[0, subRiseY, 0]} rotation={[0.02 * Math.sin(t * 0.7), 0, 0.025 * Math.cos(t * 0.9)]}>
          {/* Main Pressure Hull + Flat Walking Casing Deck */}
          <mesh position={[0, 4.35, 0.5]} geometry={staticData.hullBodyGeo} material={materials.oceanHull} castShadow receiveShadow />
          <mesh position={[0, 5.55, 0.5]} material={materials.oceanHull} castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.85, 25.0]} />
          </mesh>

          {/* Sculpted Conning Tower ("Sail") + Fairwater Diving Planes */}
          <mesh
            position={[0, 7.65, 0.2]}
            geometry={staticData.sailGeo}
            material={materials.oceanHull}
            castShadow
            receiveShadow
          />
          {[-1.25, 1.25].map((px, idx) => (
            <mesh
              key={`plane-${idx}`}
              position={[px, 6.85, 0.75]}
              rotation={[0.04, 0, 0]}
              material={materials.oceanHull}
              castShadow
            >
              <boxGeometry args={[1.35, 0.12, 0.72]} />
            </mesh>
          ))}

          {/* Armored Bridge Cockpit Wall & Handrail Collar (Arkhipov stands INSIDE) */}
          <mesh position={[0, 8.08, 0.25]} material={materials.oceanHull} castShadow receiveShadow>
            <cylinderGeometry args={[0.66, 0.7, 0.92, 24, 1, true]} />
          </mesh>
          <mesh position={[0, 8.56, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={materials.brass} castShadow>
            <torusGeometry args={[0.66, 0.028, 10, 28]} />
          </mesh>
          {/* Port/Starboard Navigation Lights on Sail Wings */}
          <mesh position={[-0.78, 7.82, 0.85]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshBasicMaterial color="#ff3a28" />
          </mesh>
          <mesh position={[0.78, 7.82, 0.85]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshBasicMaterial color="#3ff588" />
          </mesh>
          <mesh position={[-0.24, 8.55, -0.68]} material={materials.hullRib} castShadow>
            <cylinderGeometry args={[0.06, 0.07, 2.3, 12]} />
          </mesh>
          <mesh position={[0.2, 8.32, -1.05]} material={materials.brass} castShadow>
            <cylinderGeometry args={[0.045, 0.055, 1.7, 12]} />
          </mesh>

          {/* Deck Railing Stanchions along bow */}
          {[-0.85, 0.85].map((sx, sIdx) =>
            [-6.5, -4.5, -2.5, 4.2, 6.2, 8.2].map((sz, zIdx) => (
              <mesh
                key={`stanchion-${sIdx}-${zIdx}`}
                position={[sx, 6.25, sz]}
                material={materials.hullRib}
                castShadow
              >
                <cylinderGeometry args={[0.022, 0.022, 0.68, 6]} />
              </mesh>
            ))
          )}
        </group>

        {/* Instanced Ocean Foam & Bow Wake Spray */}
        <instancedMesh
          ref={foamRef}
          args={[undefined, undefined, staticData.foamSeeds.length]}
          material={staticData.foamMat}
        >
          <icosahedronGeometry args={[0.32, 0]} />
        </instancedMesh>

        {/* Distant 3-Layer Horizon: Two US Navy Destroyer Silhouettes + Sweeping Volumetric Searchlight */}
        {[
          { x: -16, z: -46, rotY: 0.28, hasSearchlight: true },
          { x: 22, z: -58, rotY: -0.36, hasSearchlight: false },
        ].map((ship, idx) => (
          <group key={`ship-${idx}`} position={[ship.x, SCALE.surfaceWaterY + 0.1, ship.z]} rotation={[0, ship.rotY, 0]}>
            {/* Hull */}
            <mesh position={[0, 0.65, 0]} material={staticData.destroyerMat}>
              <boxGeometry args={[18, 1.6, 2.6]} />
            </mesh>
            {/* Superstructure & Mast */}
            <mesh position={[-1.5, 2.1, 0]} material={staticData.destroyerMat}>
              <boxGeometry args={[5.5, 1.8, 1.8]} />
            </mesh>
            <mesh position={[-0.5, 4.0, 0]} material={staticData.destroyerMat}>
              <cylinderGeometry args={[0.12, 0.28, 2.8, 8]} />
            </mesh>
            {/* Navigation & Deck Mast Lights */}
            <mesh position={[-0.5, 5.4, 0]}>
              <sphereGeometry args={[0.18, 8, 8]} />
              <meshBasicMaterial color="#ffe2a8" />
            </mesh>

            {/* Sweeping Volumetric Searchlight Beam targeting B-59 Bridge */}
            {ship.hasSearchlight && (
              <group position={[1.2, 2.8, 0.4]} rotation={[-0.015, searchPan + 0.055, 0]}>
                <mesh position={[0, 0, 26]} rotation={[Math.PI / 2, 0, 0]} material={shaders.searchlight}>
                  <cylinderGeometry args={[3.9, 0.22, 52, 20, 1, true]} />
                </mesh>
              </group>
            )}
          </group>
        ))}
      </group>
    </group>
  );
};
