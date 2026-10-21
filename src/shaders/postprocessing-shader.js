/**
 * Cinematic Post-Processing Shader
 *
 * Implements ACES Filmic Tone Mapping on strictly non-negative HDR inputs,
 * balanced contrast preserving shadow architecture, radial vignette, and
 * luminance-weighted micro film grain (no noisy static in dark regions).
 */

export const CinematicPostShader = {
  name: 'CinematicPostShader',

  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignetteIntensity: { value: 0.52 },
    uGrainIntensity: { value: 0.006 },
    uExposure: { value: 1.08 },
  },

  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignetteIntensity;
    uniform float uGrainIntensity;
    uniform float uExposure;

    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    // ACES Filmic Tone Mapping Curve (Narkowicz 2015)
    vec3 ACESFilm(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      vec4 color = texture2D(tDiffuse, vUv);

      // Clamp to non-negative to prevent ACES division-by-zero / magenta artifacts
      vec3 col = max(vec3(0.0), color.rgb * uExposure);

      // 1. ACES Filmic Tone Mapping
      col = ACESFilm(col);

      // 2. Subtle S-curve contrast that preserves dark basalt architectural relief
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.24);

      // 3. Cinematic Vignette (gentle corner framing)
      vec2 center = vUv - 0.5;
      float dist = length(center);
      float vignette = 1.0 - smoothstep(0.42, 0.95, dist) * uVignetteIntensity;
      col *= vignette;

      // 4. Micro-subtle film grain (weighted by mid-tone luminance so shadows stay clean)
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      float grainWeight = smoothstep(0.02, 0.25, luma) * (1.0 - smoothstep(0.75, 1.0, luma));
      float grain = (rand(vUv + fract(uTime * 0.037)) - 0.5) * uGrainIntensity * grainWeight;
      col += grain;

      col = clamp(col, 0.0, 1.0);

      gl_FragColor = vec4(col, color.a);
    }
  `,
};
