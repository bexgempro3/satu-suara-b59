import React, { useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  BlendFunction,
  BloomEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";

const DI_FRAGMENT_SHADER = /* glsl */ `
uniform float uFrame;
uniform float uWarmth;
uniform float uVignette;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 col = max(inputColor.rgb, vec3(0.0));

  // Lifted film shadow toe (~0.022) so submarine shadows hold rich detail
  col = col * 0.97 + vec3(0.022, 0.024, 0.028);

  // Split-tone grade: cool teal/indigo shadows vs warm brass/amber highlights
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 shadowTint = mix(vec3(0.92, 0.99, 1.03), vec3(0.95, 0.98, 1.05), 1.0 - uWarmth);
  vec3 hiTint = mix(vec3(0.98, 1.0, 1.05), vec3(1.06, 0.99, 0.92), uWarmth);
  col *= mix(shadowTint, hiTint, smoothstep(0.15, 0.75, luma));

  // Subtle warm halation around crimson/amber highlights
  float hiMask = smoothstep(0.68, 1.05, max(col.r, max(col.g, col.b)));
  col += vec3(0.08, 0.025, 0.01) * hiMask * uWarmth;

  // Gentle cinema vignette
  vec2 centered = uv - 0.5;
  float r2 = dot(centered, centered);
  col *= 1.0 - smoothstep(0.18, 0.78, r2) * uVignette;

  // Deterministic midtone-weighted 35mm film grain
  float midWeight = 1.0 - abs(luma - 0.45) * 1.4;
  float grain = (hash12(uv * vec2(1920.0, 1080.0) + vec2(uFrame * 17.3, uFrame * 31.7)) - 0.5) * 0.024 * max(0.25, midWeight);
  col += vec3(grain);

  outputColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

class DIFilmGradeEffect extends Effect {
  constructor(frame: number, warmth: number, vignette: number) {
    super("DIFilmGradeEffect", DI_FRAGMENT_SHADER, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map<string, THREE.Uniform<number>>([
        ["uFrame", new THREE.Uniform(frame)],
        ["uWarmth", new THREE.Uniform(warmth)],
        ["uVignette", new THREE.Uniform(vignette)],
      ]),
    });
  }
}

export interface PostFXProps {
  frame: number;
  warmth?: number;
  vignette?: number;
  enableBloom?: boolean;
}

/**
 * Synchronous deterministic post-processing pipeline built directly on `postprocessing`.
 * Initializes in useLayoutEffect (never deferred useEffect) so Remotion frame 0 always renders.
 */
export const PostFX: React.FC<PostFXProps> = ({
  frame,
  warmth = 0.75,
  vignette = 0.4,
  enableBloom = true,
}) => {
  const { gl, scene, camera, size } = useThree();
  const composerRef = useRef<EffectComposer | null>(null);
  const gradeRef = useRef<DIFilmGradeEffect | null>(null);

  useLayoutEffect(() => {
    const composer = new EffectComposer(gl, {
      multisampling: 0,
      frameBufferType: THREE.HalfFloatType,
    });
    const renderPass = new RenderPass(scene, camera);
    const diGrade = new DIFilmGradeEffect(frame, warmth, vignette);
    const toneMapping = new ToneMappingEffect({
      mode: ToneMappingMode.ACES_FILMIC,
    });

    const effects: Effect[] = enableBloom
      ? [
          new BloomEffect({
            mipmapBlur: true,
            luminanceThreshold: 1.06,
            luminanceSmoothing: 0.12,
            intensity: 0.45,
          }),
          toneMapping,
          diGrade,
        ]
      : [toneMapping, diGrade];

    const effectPass = new EffectPass(camera, ...effects);
    composer.addPass(renderPass);
    composer.addPass(effectPass);
    composer.setSize(size.width, size.height);

    composerRef.current = composer;
    gradeRef.current = diGrade;

    return () => {
      composer.dispose();
      composerRef.current = null;
      gradeRef.current = null;
    };
  }, [gl, scene, camera, enableBloom]);

  useLayoutEffect(() => {
    composerRef.current?.setSize(size.width, size.height);
  }, [size.width, size.height]);

  useLayoutEffect(() => {
    const g = gradeRef.current;
    if (!g) return;
    g.uniforms.get("uFrame")!.value = frame;
    g.uniforms.get("uWarmth")!.value = warmth;
    g.uniforms.get("uVignette")!.value = vignette;
  }, [frame, warmth, vignette]);

  useFrame(() => {
    if (composerRef.current) {
      gl.autoClear = true;
      composerRef.current.render();
    }
  }, 1);

  return null;
};
