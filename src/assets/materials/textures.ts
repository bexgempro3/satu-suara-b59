import * as THREE from "three";
import { mulberry32 } from "../../utils/prng";
import { PALETTE } from "../../data/design-tokens";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

export interface SubmarineMaterials {
  hullSteel: THREE.MeshStandardMaterial;
  hullRib: THREE.MeshStandardMaterial;
  floorGrate: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  uniformNavy: THREE.MeshStandardMaterial;
  uniformOfficerLight: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  bootLeather: THREE.MeshStandardMaterial;
  mapChart: THREE.MeshStandardMaterial;
  gaugeDial: THREE.MeshStandardMaterial;
  oceanHull: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createSubmarineMaterials(): SubmarineMaterials {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Submarine Painted Pressure Hull (patina darker near bottom, weld seams & condensation streaks)
  const [hullAlbedoC, hullCtx] = makeCanvas(512, 512);
  const [hullRoughC, hullRCtx] = makeCanvas(512, 512);
  const rng1 = mulberry32(19621027);

  const grad = hullCtx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#1d2a2f");
  grad.addColorStop(0.65, "#152024");
  grad.addColorStop(1, "#0b1113"); // ground patina darker at floor line
  hullCtx.fillStyle = grad;
  hullCtx.fillRect(0, 0, 512, 512);

  hullRCtx.fillStyle = "#9a9a9a";
  hullRCtx.fillRect(0, 0, 512, 512);

  // Panel weld seams + rivets
  hullCtx.strokeStyle = "#0a1012";
  hullCtx.lineWidth = 3;
  hullRCtx.strokeStyle = "#d8d8d8";
  hullRCtx.lineWidth = 3;
  for (let x = 64; x < 512; x += 128) {
    hullCtx.beginPath();
    hullCtx.moveTo(x, 0);
    hullCtx.lineTo(x, 512);
    hullCtx.stroke();
    hullRCtx.beginPath();
    hullRCtx.moveTo(x, 0);
    hullRCtx.lineTo(x, 512);
    hullRCtx.stroke();
  }
  for (let y = 96; y < 512; y += 128) {
    hullCtx.beginPath();
    hullCtx.moveTo(0, y);
    hullCtx.lineTo(512, y);
    hullCtx.stroke();
  }

  // Condensation streaks & rust patina
  for (let i = 0; i < 220; i++) {
    const x = rng1() * 512;
    const y = rng1() * 512;
    const h = 16 + rng1() * 72;
    const wet = rng1() > 0.45;
    hullCtx.fillStyle = wet ? "rgba(8, 13, 15, 0.25)" : "rgba(74, 42, 24, 0.16)";
    hullCtx.fillRect(x, y, 2 + rng1() * 4, h);
    hullRCtx.fillStyle = wet ? "rgba(55, 55, 55, 0.45)" : "rgba(215, 215, 215, 0.35)";
    hullRCtx.fillRect(x, y, 2 + rng1() * 4, h);
  }

  const hullMap = track(new THREE.CanvasTexture(hullAlbedoC));
  hullMap.colorSpace = THREE.SRGBColorSpace;
  hullMap.wrapS = hullMap.wrapT = THREE.RepeatWrapping;
  hullMap.repeat.set(3, 1.5);

  const hullRoughMap = track(new THREE.CanvasTexture(hullRoughC));
  hullRoughMap.wrapS = hullRoughMap.wrapT = THREE.RepeatWrapping;
  hullRoughMap.repeat.set(3, 1.5);

  const hullSteel = track(
    new THREE.MeshStandardMaterial({
      map: hullMap,
      roughnessMap: hullRoughMap,
      bumpMap: hullRoughMap,
      bumpScale: 0.015,
      metalness: 0.42,
      roughness: 0.68,
    })
  );

  const hullRib = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.hullSteelRib,
      metalness: 0.58,
      roughness: 0.52,
    })
  );

  // 2. Industrial Grate Floor (diamond steel + wet puddles/oil patina)
  const [floorC, fCtx] = makeCanvas(512, 512);
  const [floorRC, fRCtx] = makeCanvas(512, 512);
  const rng2 = mulberry32(5959);

  fCtx.fillStyle = "#141a1e";
  fCtx.fillRect(0, 0, 512, 512);
  fRCtx.fillStyle = "#b5b5b5";
  fRCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 512; x += 32) {
      fCtx.fillStyle = "#090d0f";
      fCtx.fillRect(x + 4, y + 4, 24, 24);
      fCtx.strokeStyle = "#253137";
      fCtx.lineWidth = 2;
      fCtx.strokeRect(x + 1, y + 1, 30, 30);
      // Diamond raised tread
      fCtx.fillStyle = "#2c3940";
      fCtx.fillRect(x + 12, y + 12, 8, 8);
      fRCtx.fillStyle = "#686868";
      fRCtx.fillRect(x + 12, y + 12, 8, 8);
    }
  }
  // Wet oil / condensation patches
  for (let i = 0; i < 18; i++) {
    const cx = rng2() * 512;
    const cy = rng2() * 512;
    const r = 24 + rng2() * 55;
    const pGrad = fRCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
    pGrad.addColorStop(0, "rgba(25,25,25,0.85)");
    pGrad.addColorStop(1, "rgba(180,180,180,0)");
    fRCtx.fillStyle = pGrad;
    fRCtx.beginPath();
    fRCtx.arc(cx, cy, r, 0, Math.PI * 2);
    fRCtx.fill();
  }

  const floorMap = track(new THREE.CanvasTexture(floorC));
  floorMap.colorSpace = THREE.SRGBColorSpace;
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;
  floorMap.repeat.set(4, 8);

  const floorRough = track(new THREE.CanvasTexture(floorRC));
  floorRough.wrapS = floorRough.wrapT = THREE.RepeatWrapping;
  floorRough.repeat.set(4, 8);

  const floorGrate = track(
    new THREE.MeshStandardMaterial({
      map: floorMap,
      roughnessMap: floorRough,
      bumpMap: floorRough,
      bumpScale: 0.025,
      metalness: 0.72,
      roughness: 0.45,
    })
  );

  // 3. Metals & Uniforms
  const brass = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.brassAged,
      metalness: 0.86,
      roughness: 0.34,
    })
  );

  const copper = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.copperPipe,
      metalness: 0.78,
      roughness: 0.42,
    })
  );

  const uniformNavy = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.uniformNavy,
      metalness: 0.08,
      roughness: 0.78,
    })
  );

  const uniformOfficerLight = track(
    new THREE.MeshStandardMaterial({
      color: "#222b38",
      metalness: 0.1,
      roughness: 0.74,
    })
  );

  const skin = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.skinWarm,
      metalness: 0.04,
      roughness: 0.48,
    })
  );

  const bootLeather = track(
    new THREE.MeshStandardMaterial({
      color: "#0b0d10",
      metalness: 0.18,
      roughness: 0.38,
    })
  );

  // 4. Sea Chart Texture
  const [chartC, cCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = "#cfc3a4";
  cCtx.fillRect(0, 0, 512, 512);
  cCtx.strokeStyle = "rgba(42, 54, 62, 0.45)";
  cCtx.lineWidth = 1.5;
  for (let i = 32; i < 512; i += 48) {
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i, 512);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, i);
    cCtx.lineTo(512, i);
    cCtx.stroke();
  }
  cCtx.strokeStyle = "#8a231c";
  cCtx.lineWidth = 3;
  cCtx.beginPath();
  cCtx.moveTo(80, 410);
  cCtx.quadraticCurveTo(220, 290, 390, 140);
  cCtx.stroke();
  cCtx.beginPath();
  cCtx.arc(390, 140, 28, 0, Math.PI * 2);
  cCtx.stroke();

  const chartTex = track(new THREE.CanvasTexture(chartC));
  chartTex.colorSpace = THREE.SRGBColorSpace;
  const mapChart = track(
    new THREE.MeshStandardMaterial({
      map: chartTex,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  // 5. Pressure Gauge Dial Texture
  const [dialC, dCtx] = makeCanvas(256, 256);
  dCtx.fillStyle = "#e5dec9";
  dCtx.beginPath();
  dCtx.arc(128, 128, 120, 0, Math.PI * 2);
  dCtx.fill();
  dCtx.strokeStyle = "#181d20";
  dCtx.lineWidth = 8;
  dCtx.stroke();

  // Red danger arc
  dCtx.strokeStyle = "#b51d14";
  dCtx.lineWidth = 14;
  dCtx.beginPath();
  dCtx.arc(128, 128, 92, -0.35, 0.85);
  dCtx.stroke();

  // Ticks
  dCtx.strokeStyle = "#181d20";
  for (let i = 0; i <= 20; i++) {
    const ang = -Math.PI * 1.2 + (i / 20) * Math.PI * 1.4;
    const r0 = i % 5 === 0 ? 74 : 86;
    dCtx.lineWidth = i % 5 === 0 ? 4 : 2;
    dCtx.beginPath();
    dCtx.moveTo(128 + Math.cos(ang) * r0, 128 + Math.sin(ang) * r0);
    dCtx.lineTo(128 + Math.cos(ang) * 102, 128 + Math.sin(ang) * 102);
    dCtx.stroke();
  }
  const dialTex = track(new THREE.CanvasTexture(dialC));
  dialTex.colorSpace = THREE.SRGBColorSpace;
  const gaugeDial = track(
    new THREE.MeshStandardMaterial({
      map: dialTex,
      roughness: 0.45,
      metalness: 0.05,
    })
  );

  // 6. Wet Exterior B-59 Hull Material
  const oceanHull = track(
    new THREE.MeshPhysicalMaterial({
      color: "#1a222a",
      metalness: 0.55,
      roughness: 0.34,
      clearcoat: 0.72,
      clearcoatRoughness: 0.22,
    })
  );

  return {
    hullSteel,
    hullRib,
    floorGrate,
    brass,
    copper,
    uniformNavy,
    uniformOfficerLight,
    skin,
    bootLeather,
    mapChart,
    gaugeDial,
    oceanHull,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
