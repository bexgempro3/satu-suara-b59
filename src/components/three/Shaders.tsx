import * as THREE from "three";

/**
 * Custom GLSL Ocean Surface ShaderMaterial (Sargasso Sea night swells + searchlight/moon specular).
 */
export function createOceanMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSearchDir: { value: new THREE.Vector3(-0.6, 0.25, -0.75).normalize() },
      uSearchIntensity: { value: 0.45 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vWaveHeight;

      float wave(vec2 p, vec2 dir, float freq, float speed, float amp) {
        return sin(dot(p, dir) * freq + uTime * speed) * amp;
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec2 xz = wp.xz;
        float h = 0.0;
        h += wave(xz, normalize(vec2(0.8, 0.4)), 0.24, 1.45, 0.34);
        h += wave(xz, normalize(vec2(-0.45, 0.88)), 0.42, 1.95, 0.18);
        h += wave(xz, normalize(vec2(0.25, -0.95)), 0.88, 2.6, 0.08);

        // Approximate analytic gradient for crisp normal
        float eps = 0.25;
        float hx = 0.0;
        hx += wave(xz + vec2(eps, 0.0), normalize(vec2(0.8, 0.4)), 0.24, 1.45, 0.34);
        hx += wave(xz + vec2(eps, 0.0), normalize(vec2(-0.45, 0.88)), 0.42, 1.95, 0.18);
        hx += wave(xz + vec2(eps, 0.0), normalize(vec2(0.25, -0.95)), 0.88, 2.6, 0.08);

        float hz = 0.0;
        hz += wave(xz + vec2(0.0, eps), normalize(vec2(0.8, 0.4)), 0.24, 1.45, 0.34);
        hz += wave(xz + vec2(0.0, eps), normalize(vec2(-0.45, 0.88)), 0.42, 1.95, 0.18);
        hz += wave(xz + vec2(0.0, eps), normalize(vec2(0.25, -0.95)), 0.88, 2.6, 0.08);

        wp.y += h;
        vWaveHeight = h;
        vWorldPos = wp.xyz;
        vNormal = normalize(vec3(-(hx - h) / eps, 1.0, -(hz - h) / eps));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSearchDir;
      uniform float uSearchIntensity;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vWaveHeight;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);

        vec3 deepCol = vec3(0.018, 0.045, 0.085);
        vec3 crestCol = vec3(0.065, 0.145, 0.22);
        vec3 skyRefl = vec3(0.11, 0.19, 0.31);

        float crestMask = smoothstep(0.18, 0.52, vWaveHeight);
        vec3 base = mix(deepCol, crestCol, crestMask);
        base = mix(base, skyRefl, fresnel * 0.65);

        // Moonlight specular
        vec3 Lmoon = normalize(vec3(0.45, 0.72, -0.52));
        vec3 Hmoon = normalize(Lmoon + V);
        float specMoon = pow(max(dot(N, Hmoon), 0.0), 72.0);
        base += vec3(0.45, 0.62, 0.86) * specMoon * 0.55;

        // Sweeping US Destroyer searchlight reflection across water
        vec3 Hsearch = normalize(uSearchDir + V);
        float specSearch = pow(max(dot(N, Hsearch), 0.0), 96.0);
        base += vec3(1.1, 1.02, 0.88) * specSearch * uSearchIntensity * 1.35;

        // Subtle foam crest shimmer + bow ring highlight
        float ring = exp(-length(vWorldPos.xz - vec2(0.0, 0.5)) * 0.09);
        float foam = smoothstep(0.38, 0.56, vWaveHeight + 0.08 * sin(vWorldPos.x * 2.1 + uTime * 3.0)) + ring * 0.28;
        base = mix(base, vec3(0.62, 0.74, 0.84), clamp(foam * 0.42, 0.0, 0.65));

        // Distance horizon fog blend
        float dist = length(vWorldPos.xz);
        float fog = smoothstep(26.0, 95.0, dist);
        base = mix(base, vec3(0.032, 0.065, 0.11), fog);

        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });
}

/**
 * Soft radial volumetric steam/air shader (zero hard polygon silhouettes).
 */
export function createSteamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color("#b4c9d1") },
      uOpacity: { value: 0.22 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        #ifdef USE_INSTANCING
          vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        #else
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
        #endif
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float soft = pow(max(dot(N, V), 0.0), 2.6);
        gl_FragColor = vec4(uColor, soft * uOpacity);
      }
    `,
  });
}

/**
 * Custom GLSL Night Sargasso Sky Dome with horizon mist & faint stars.
 */
export function createNightSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 zenith = vec3(0.010, 0.018, 0.040);
        vec3 horizon = vec3(0.042, 0.078, 0.132);
        vec3 col = mix(horizon, zenith, pow(h, 0.55));

        // Drifting high cloud bands
        vec2 uv = vDir.xz / (h + 0.16);
        float clouds = noise(uv * 1.4 + vec2(uTime * 0.018, uTime * 0.008)) * 0.65
                     + noise(uv * 3.1 - vec2(uTime * 0.012, 0.0)) * 0.35;
        float cloudMask = smoothstep(0.48, 0.82, clouds) * smoothstep(0.02, 0.35, h);
        col = mix(col, vec3(0.085, 0.125, 0.185), cloudMask * 0.45);

        // Crisp subtle stars above cloud haze
        vec2 starCell = floor(vDir.xz * 260.0 + vDir.xy * 110.0);
        float starVal = hash(starCell);
        if (starVal > 0.9965 && h > 0.12) {
          float twinkle = 0.65 + 0.35 * sin(uTime * 1.7 + starVal * 90.0);
          col += vec3(0.65, 0.78, 0.95) * twinkle * (1.0 - cloudMask) * 0.85;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Custom GLSL Phosphor CRT Sonar Radar Scope with sweeping beam & destroyer contacts.
 */
export function createCrtSonarMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uUrgency: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uUrgency;
      varying vec2 vUv;

      void main() {
        float r = length(vUv);
        if (r > 1.0) discard;

        float angle = atan(vUv.y, vUv.x);
        float sweepSpeed = mix(1.8, 3.6, uUrgency);
        float sweepAngle = mod(-uTime * sweepSpeed, 6.28318) - 3.14159;
        float diff = mod(sweepAngle - angle + 6.28318, 6.28318);
        float sweepTrail = exp(-diff * 2.4) * step(diff, 2.2);

        // Concentric range rings & crosshairs
        float rings = smoothstep(0.022, 0.0, abs(fract(r * 3.0) - 0.5) - 0.46) * 0.35;
        float crossH = smoothstep(0.02, 0.0, abs(vUv.x)) + smoothstep(0.02, 0.0, abs(vUv.y));

        // 2 US Navy destroyer radar blips closing in
        vec2 blip1 = vec2(0.42 - uUrgency * 0.14, 0.36);
        vec2 blip2 = vec2(-0.35, 0.52 - uUrgency * 0.16);
        float b1 = smoothstep(0.09, 0.015, length(vUv - blip1));
        float b2 = smoothstep(0.08, 0.015, length(vUv - blip2));

        vec3 bg = vec3(0.015, 0.055, 0.032);
        vec3 phosphor = vec3(0.22, 1.45, 0.58); // >1.0 for subtle bloom
        vec3 col = bg;
        col += phosphor * (sweepTrail * 0.72 + rings * 0.45 + crossH * 0.12);
        col += phosphor * (b1 + b2) * (0.45 + 0.9 * sweepTrail);

        // CRT vignette rim
        col *= smoothstep(1.02, 0.82, r);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Volumetric additive searchlight cone material (for US Destroyer beam at surface).
 */
export function createSearchlightMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0.24 },
      uColor: { value: new THREE.Color("#d9ecff") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        float edgeFade = pow(abs(dot(N, V)), 1.6);
        float lenFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float alpha = edgeFade * lenFade * uOpacity;
        gl_FragColor = vec4(uColor * 1.25, alpha);
      }
    `,
  });
}
