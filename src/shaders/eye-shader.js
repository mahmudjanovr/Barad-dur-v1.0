/**
 * The Great Eye of Sauron — Cinematic Multi-Layered Anatomical Fire & Iris Shader
 *
 * Implements an incandescent, organic vortex of living fire inspired by
 * Peter Jackson's Lord of the Rings:
 * 1. Asymmetric, dynamic licking tongues of deep crimson, burnt orange, and scarlet fire
 * 2. Transitional blazing amber mantle with turbulent convective curl
 * 3. Radiant golden-yellow iris with high-frequency radial plasma striations & solar prominence loops
 * 4. Branching dendritic fire veins coursing through the flame envelope
 * 5. Pitch-black vertical feline slit pupil with razor-sharp tapered tips (guaranteed black void)
 * 6. Controlled incandescent white-gold filament rim tightly hugging the pupil boundary
 * 7. Multi-scale noise with independent motion vectors for convective flow and iris breathing
 */

export const EyeVertexShader = `
varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;

void main() {
  vUv = uv;
  vPosition = position;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const EyeFragmentShader = `
precision highp float;

varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;

uniform float uTime;
uniform vec2 uPupilOffset;
uniform float uPupilDilation;
uniform float uIntensity;
uniform float uFlareBurst;

#define PI 3.14159265359

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                     -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

// 5-Octave Fractal Brownian Motion for multi-scale fire texture
float fbm(vec2 p) {
  float total = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    total += amp * snoise(p);
    p = rot * p * 2.05 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return total;
}

// Smooth 2-octave convective tongue noise
float macroFlameFbm(vec2 p) {
  float f = 0.65 * snoise(p);
  p = p * 1.95 + vec2(2.3, 5.1);
  f += 0.35 * snoise(p);
  return f;
}

// Ridged fire veins coursing through the iris and outer fire mantle
float ridgedFbm(vec2 p) {
  float total = 0.0;
  float amp = 0.5;
  float weight = 1.0;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(snoise(p));
    n = n * n * weight;
    weight = clamp(n * 1.85, 0.0, 1.0);
    total += n * amp;
    p = p * 2.15 + vec2(3.7, 1.9);
    amp *= 0.5;
  }
  return total;
}

// Multi-directional domain-warped turbulent convective fire noise
float fireNoise(vec2 p, float time) {
  vec2 flowUp = vec2(0.0, -time * 1.45);
  vec2 q = vec2(macroFlameFbm(p + flowUp), macroFlameFbm(p + flowUp + vec2(5.2, 1.3)));
  vec2 r = vec2(macroFlameFbm(p + 2.2 * q + vec2(1.7, 9.2) + flowUp * 0.5),
                macroFlameFbm(p + 2.2 * q + vec2(8.3, 2.8) + flowUp * 0.5));
  return fbm(p + 2.0 * r + flowUp * 0.75);
}

void main() {
  // 1. Coordinates normalized and aspect-corrected
  vec2 p = (vUv - 0.5) * 2.0;
  p.x *= 1.68;

  // Interactive gaze tracking offset
  vec2 gaze = uPupilOffset * vec2(0.18, 0.10);
  vec2 pEye = p - gaze;

  // 2. Multi-Directional Convective Domain Warping
  float tSlow = uTime * 0.45;
  float tFast = uTime * 1.15;

  vec2 curlWarp = vec2(
    snoise(vec2(p.x * 1.3 + 1.5, p.y * 1.6 - tFast * 0.65)),
    snoise(vec2(p.x * 1.5 - 2.8, p.y * 1.4 - tFast * 0.75))
  ) * 0.10;

  vec2 pw = p + curlWarp;

  // 3. Asymmetric, Organic Flame Silhouette with Leaping Fire Tongues
  float flameTongue1 = macroFlameFbm(vec2(pw.x * 1.6 - uTime * 0.25, pw.y * 1.8 - uTime * 1.35));
  float flameTongue2 = macroFlameFbm(vec2(pw.x * 2.6 + 1.8, pw.y * 2.2 - uTime * 1.85)) * 0.5;
  float leapingFlames = (flameTongue1 + flameTongue2);

  float lateralLeft  = macroFlameFbm(vec2(pw.x * 1.6 - uTime * 0.85, pw.y * 1.9));
  float lateralRight = macroFlameFbm(vec2(pw.x * 1.5 + uTime * 0.75, pw.y * 1.8));
  float lateralReach = (pw.x < 0.0) ? lateralLeft : lateralRight;

  // Cat-eye almond base contour extending to tapered lateral wings
  float xNorm = abs(pw.x) / 1.54;
  float baseAlmond = 0.54 * pow(max(0.0, 1.0 - pow(xNorm, 1.85)), 0.90);

  // Leaping tongues along the upper crest and outer edges
  float upperTongues = (pw.y > 0.0) ? (0.24 * (0.5 + 0.5 * leapingFlames) * (1.0 - 0.30 * xNorm)) : (0.08 * (0.5 + 0.5 * leapingFlames));
  float sideTongues  = 0.16 * (0.5 + 0.5 * lateralReach) * pow(min(xNorm, 1.0), 1.3);
  float dynamicEnvelope = baseAlmond + upperTongues + sideTongues;

  float flameMask = 1.0 - smoothstep(dynamicEnvelope - 0.18, dynamicEnvelope + 0.10, abs(pw.y));
  flameMask *= (1.0 - smoothstep(1.26, 1.56, abs(pw.x) - sideTongues * 0.5));
  flameMask = clamp(flameMask, 0.0, 1.0);

  // 4. Anatomical Golden Iris with Etched Radial Plasma Filaments
  vec2 irisCoord = vec2(pEye.x * 1.10, pEye.y * 1.62);
  float rIris = length(irisCoord);
  float thetaIris = atan(pEye.y * 1.45, pEye.x);

  // Polar vortex curl twisting plasma filaments into the slit pupil
  float polarCurl = snoise(vec2(thetaIris * 3.5, rIris * 3.0 - tSlow * 1.2)) * 0.25;
  float filament1 = 0.5 + 0.5 * sin((thetaIris + polarCurl) * 32.0 + snoise(irisCoord * 4.5 - tFast * 0.8) * 2.4);
  float filament2 = 0.5 + 0.5 * snoise(vec2((thetaIris - polarCurl * 0.6) * 16.0, rIris * 6.0 - tFast * 1.1));
  float irisFilaments = clamp(filament1 * 0.62 + filament2 * 0.38, 0.0, 1.0);

  // Branching fire veins
  float fireVeins = ridgedFbm(vec2(pEye.x * 2.6 + flameTongue1 * 0.3, pEye.y * 3.2 - tSlow * 1.4));
  fireVeins = pow(clamp(fireVeins, 0.0, 1.0), 2.2);

  // 5. Commanding, Pitch-Black Vertical Feline Slit Pupil with Needle Tips
  float pupilHalfH = 0.58;
  float yNormPupil = pEye.y / pupilHalfH;
  float inPupilRange = step(abs(yNormPupil), 1.0);

  // Tapered parabolic needle tips
  float taper = pow(max(0.0, 1.0 - yNormPupil * yNormPupil), 0.76);
  float slitHalfWidth = (0.056 * uPupilDilation + 0.009) * taper;

  // Living subtle edge vibration
  float edgeJitter = snoise(vec2(pEye.y * 11.0, uTime * 1.1)) * 0.0035 * taper;
  float pupilSignedDist = abs(pEye.x + edgeJitter) - slitHalfWidth;

  // Razor-sharp pupil mask: strictly 0.0 inside pupil (void black), 1.0 outside
  float pupilMask = mix(1.0, smoothstep(-0.003, 0.006, pupilSignedDist), inPupilRange);

  // 6. Controlled Fibrous Incandescent Filament Rim Hugging the Pupil Boundary
  float rimProximity = smoothstep(-0.001, 0.003, pupilSignedDist)
                     * (1.0 - smoothstep(0.005, 0.018, pupilSignedDist));
  float incandescentRim = rimProximity * inPupilRange * (0.35 + 0.65 * irisFilaments);

  // 7. Layered Color Palette
  vec3 colVoidCharcoal = vec3(0.015, 0.002, 0.004);
  vec3 colDeepCrimson  = vec3(0.44, 0.016, 0.003);
  vec3 colScarletFlame = vec3(0.86, 0.10, 0.006);
  vec3 colBurntOrange  = vec3(0.96, 0.28, 0.012);
  vec3 colGoldenIris   = vec3(1.00, 0.76, 0.08);
  vec3 colHotGold      = vec3(1.00, 0.94, 0.48);
  vec3 colIncandescent = vec3(1.00, 0.98, 0.88);

  // Thermal energy distribution
  float irisZone = 1.0 - smoothstep(0.12, 0.78, rIris - flameTongue1 * 0.10);
  float thermalField = clamp(
    flameMask * (0.24 + 0.52 * irisZone + 0.16 * (0.5 + 0.5 * leapingFlames) + 0.14 * (0.5 + 0.5 * lateralReach)),
    0.0, 1.0
  );

  // A. Outer deep crimson & blood-red flame mantle
  vec3 color = mix(colVoidCharcoal, colDeepCrimson, smoothstep(0.03, 0.22, thermalField));
  // B. Transitional scarlet & burnt orange fire
  color = mix(color, colScarletFlame, smoothstep(0.20, 0.46, thermalField));
  color = mix(color, colBurntOrange, smoothstep(0.42, 0.68, thermalField));

  // C. Limbal darkening ring at outer boundary of the iris
  float limbalRing = smoothstep(0.45, 0.65, rIris) * (1.0 - smoothstep(0.65, 0.84, rIris));
  color = mix(color, colDeepCrimson * 0.80, limbalRing * 0.60 * flameMask);

  // D. High-contrast Golden Iris with etched radial plasma filaments
  vec3 irisColor = mix(colBurntOrange * 0.82, colGoldenIris * 1.15, pow(irisFilaments, 1.40));
  float irisWeight = smoothstep(0.28, 0.70, irisZone) * flameMask;
  color = mix(color, irisColor, irisWeight);

  // E. Branching fire veins & solar prominence loops
  color += colBurntOrange * fireVeins * 0.42 * flameMask;

  // F. Fine golden highlights on iris filaments near the pupil
  float nearPupilIris = smoothstep(0.02, 0.18, pupilSignedDist) * (1.0 - smoothstep(0.18, 0.45, rIris));
  color += colHotGold * nearPupilIris * irisFilaments * 0.45;

  // G. Tightly controlled incandescent rim immediately hugging the pupil
  color = mix(color, colIncandescent, clamp(incandescentRim * 0.90, 0.0, 1.0));

  // 8. ABSOLUTE CRITICAL: Pitch-Black Pupil Occlusion (multiplies by 0.0 inside pupil)
  color *= pupilMask;

  // 9. Emissive Radiance & Organic Alpha
  float flareBoost = 1.0 + uFlareBurst * 1.25;
  vec3 finalColor = color * uIntensity * flareBoost;

  float flameAlpha = smoothstep(0.03, 0.25, flameMask) * smoothstep(0.03, 0.20, thermalField);
  float pupilOpaque = (1.0 - pupilMask) * inPupilRange;
  float alpha = clamp(max(flameAlpha, pupilOpaque), 0.0, 1.0);

  gl_FragColor = vec4(finalColor, alpha);
}
`;

export const EyeCoronaFragmentShader = `
precision highp float;

varying vec2 vUv;
uniform float uTime;
uniform float uIntensity;
uniform float uFlareBurst;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                     -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  p.x *= 1.65;

  float n1 = snoise(vec2(p.x * 1.9, p.y * 2.3 - uTime * 1.2));
  float n2 = snoise(vec2(p.x * 3.6 + n1 * 0.45, p.y * 4.0 - uTime * 2.0)) * 0.45;
  float turb = n1 + n2;

  // Upward-flaring heat plume
  float d = length(vec2(p.x * 0.72, (p.y - 0.08) * 1.18)) - turb * 0.18;
  float plume = clamp(1.0 - smoothstep(0.16, 0.94, d), 0.0, 1.0);

  // Darken center where the pupil and iris reside so corona never adds light over the pupil
  float centerHole = smoothstep(0.12, 0.32, length(vec2(p.x * 1.85, p.y * 1.0)));

  vec3 colCrimson = vec3(0.48, 0.020, 0.003);
  vec3 colOrange  = vec3(0.90, 0.22, 0.012);
  vec3 col = mix(colCrimson, colOrange, clamp(plume * 0.75 + turb * 0.25, 0.0, 1.0));

  float alpha = plume * centerHole * 0.36 * uIntensity * (1.0 + uFlareBurst * 0.5);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;
