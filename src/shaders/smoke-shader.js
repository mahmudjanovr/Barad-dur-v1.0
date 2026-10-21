/**
 * Atmospheric Smoke & Volcanic Plume Shader
 *
 * Renders non-uniform, billowing volcanic smoke plumes placed behind the fortress
 * to frame its jagged silhouette with crimson horizon underlight and Eye backlight.
 */

export const SmokeVertexShader = `
varying vec2 vUv;
varying vec3 vWorldPosition;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const SmokeFragmentShader = `
precision highp float;

varying vec2 vUv;
varying vec3 vWorldPosition;

uniform float uTime;
uniform vec3 uEyePosition;
uniform vec3 uEyeGazeDir;
uniform float uEyeIntensity;
uniform float uAlertPulse;
uniform float uLavaIntensity;

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  vec2 o = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h * vec3(dot(a, hash(i + 0.0)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));
  return dot(n, vec3(70.0));
}

float fbmSmoke(vec2 p) {
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    f += a * noise(p);
    p = p * 2.12 + vec2(1.3, 3.1);
    a *= 0.5;
  }
  return f;
}

void main() {
  vec2 uv = vUv;
  // Non-uniform rising & drifting motion
  vec2 drift1 = vec2(uTime * 0.015, -uTime * 0.032);
  vec2 drift2 = vec2(-uTime * 0.011, -uTime * 0.022);

  float n1 = fbmSmoke(uv * 3.0 + drift1);
  float n2 = fbmSmoke(uv * 5.8 + drift2 + n1 * 0.45);

  // Soft elliptical mask so plane edges are completely invisible
  float radialFade = 1.0 - smoothstep(0.12, 0.48, length(uv - 0.5));
  float rawCloud = (n1 * 0.65 + n2 * 0.35);
  float density = smoothstep(-0.05, 0.45, rawCloud) * radialFade;

  // Dynamic backlighting & forward scattering from the Great Eye (Y = 177)
  float distToEye = length(vWorldPosition - uEyePosition);
  float eyeLight = pow(clamp(1.0 - distToEye / 135.0, 0.0, 1.0), 1.8) * (uEyeIntensity + uAlertPulse * 0.45);

  // Directional forward scatter: clouds directly in the gaze axis catch a hot molten highlight
  vec3 dirFromEye = (distToEye > 0.01) ? normalize(vWorldPosition - uEyePosition) : vec3(0.0, 0.0, 1.0);
  float gazeScatter = pow(max(0.0, dot(dirFromEye, uEyeGazeDir)), 2.6) * 0.66;
  float totalEyeLight = eyeLight * (0.70 + gazeScatter);

  // Horizon lava underlight (stronger near lower Y)
  float horizonGlow = clamp(1.0 - vWorldPosition.y / 95.0, 0.0, 1.0) * uLavaIntensity;

  // Dark obsidian smoke base with glowing crimson/amber cloud rims
  vec3 smokeBase = vec3(0.015, 0.008, 0.012);
  vec3 eyeScatter = vec3(0.96, 0.38, 0.04) * totalEyeLight * (0.45 + 0.55 * n1);
  vec3 lavaScatter = vec3(0.42, 0.06, 0.01) * horizonGlow * max(0.0, n1 + 0.2);

  vec3 finalColor = smokeBase + eyeScatter + lavaScatter;

  // Restrained opacity so smoke frames the architecture without veiling it
  float alpha = density * 0.26;
  gl_FragColor = vec4(finalColor, alpha);
}
`;
