import React, { useLayoutEffect, useMemo } from "react";
import { BlendFunction, Effect } from "postprocessing";
import { Uniform } from "three";

const FRAGMENT_SHADER = /* glsl */ `
uniform float uFrame;
uniform float uWarmth;
uniform float uVignette;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 col = inputColor.rgb;

  // Lifted film shadow toe (~0.025) so submarine shadows hold rich detail
  col = max(col, vec3(0.0));
  col = col * 0.97 + vec3(0.022, 0.024, 0.028);

  // Split-tone grade: cool teal/indigo shadows vs warm brass/halation highlights
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 shadowTint = mix(vec3(0.92, 0.99, 1.03), vec3(0.95, 0.98, 1.05), 1.0 - uWarmth);
  vec3 hiTint = mix(vec3(0.98, 1.0, 1.05), vec3(1.06, 0.99, 0.92), uWarmth);
  col *= mix(shadowTint, hiTint, smoothstep(0.15, 0.75, luma));

  // Subtle warm halation around bright crimson/amber highlights
  float hiMask = smoothstep(0.68, 1.05, max(col.r, max(col.g, col.b)));
  col += vec3(0.08, 0.025, 0.01) * hiMask * uWarmth;

  // Gentle cinema vignette
  vec2 centered = uv - 0.5;
  float r2 = dot(centered, centered);
  col *= 1.0 - smoothstep(0.18, 0.78, r2) * uVignette;

  // Deterministic midtone-weighted 35mm film grain
  float midWeight = 1.0 - abs(luma - 0.45) * 1.4;
  float grain = (hash12(uv * vec2(1920.0, 1080.0) + vec2(uFrame * 17.3, uFrame * 31.7)) - 0.5) * 0.026 * max(0.25, midWeight);
  col += vec3(grain);

  outputColor = vec4(clamp(col, 0.0, 1.0), inputColor.a);
}
`;

class DIFilmGradeEffectImpl extends Effect {
  constructor(frame: number, warmth: number, vignette: number) {
    super("DIFilmGradeEffect", FRAGMENT_SHADER, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform<number>>([
        ["uFrame", new Uniform(frame)],
        ["uWarmth", new Uniform(warmth)],
        ["uVignette", new Uniform(vignette)],
      ]),
    });
  }
}

export const DIFilmGrade: React.FC<{
  frame: number;
  warmth?: number;
  vignette?: number;
}> = ({ frame, warmth = 0.75, vignette = 0.38 }) => {
  const effect = useMemo(() => new DIFilmGradeEffectImpl(0, 0.75, 0.38), []);

  useLayoutEffect(() => {
    const u = effect.uniforms;
    u.get("uFrame")!.value = frame;
    u.get("uWarmth")!.value = warmth;
    u.get("uVignette")!.value = vignette;
  }, [effect, frame, warmth, vignette]);

  return <primitive object={effect} dispose={null} />;
};
