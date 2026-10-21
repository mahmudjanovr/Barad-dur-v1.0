/**
 * The Great Eye of Sauron — Multi-Layered Anatomical Fire & Iris Shader
 *
 * Implements all 7 required anatomical & fiery structures:
 * 1. Continuous, horizontally elongated outer mass of deep crimson and blood-red flame
 * 2. Sweeping orange and amber flame tongues (strictly positive envelope so lateral wings never pinch)
 * 3. Anatomical golden iris with dark-crimson limbal ring and etched radial plasma filaments
 * 4. Commanding, pitch-black vertical slit pupil with sharp tapered ends
 * 5. Controlled, fibrous near-white hot rim immediately hugging the pupil (never a white blob)
 * 6. Fine branching fire veins and subtle glowing embers embedded in the flame
 * 7. Sparse radial rays and restrained orbiting arcane energy traces blended into the fire
 */

export const EyeVertexShader = `
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vUv = uv;
  vPosition = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const EyeFragmentShader = `
precision highp float;

varying vec2 vUv;
varying vec3 vPosition;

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

// Smooth 2-octave FBM for cohesive macro flame tongues
float macroFlameFbm(vec2 p) {
  float f = 0.65 * snoise(p);
  p = p * 1.92 + vec2(2.3, 5.1);
  f += 0.35 * snoise(p);
  return f;
}

// 5-Octave Fractal Brownian Motion for internal detail
float fbm(vec2 p) {
  float total = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    total += amp * snoise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return total;
}

// Ridged / Branching Fire Vein FBM
float ridgedFbm(vec2 p) {
  float total = 0.0;
  float amp = 0.5;
  float weight = 1.0;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(snoise(p));
    n = n * n * weight;
    weight = clamp(n * 1.9, 0.0, 1.0);
    total += n * amp;
    p = p * 2.1 + vec2(4.1, 2.7);
    amp *= 0.5;
  }
  return total;
}

// Multi-directional domain-warped turbulent fire
float fireNoise(vec2 p, float time) {
  vec2 flowUp = vec2(0.0, -time * 1.35);
  vec2 q = vec2(macroFlameFbm(p + flowUp), macroFlameFbm(p + flowUp + vec2(5.2, 1.3)));
  vec2 r = vec2(macroFlameFbm(p + 2.2 * q + vec2(1.7, 9.2) + flowUp * 0.5),
                macroFlameFbm(p + 2.2 * q + vec2(8.3, 2.8) + flowUp * 0.5));
  return fbm(p + 2.0 * r + flowUp * 0.75);
}

void main() {
  // 1. Aspect-corrected coordinates
  vec2 p = (vUv - 0.5) * 2.0;
  p.x *= 1.68;

  // Interactive gaze offset
  vec2 gaze = uPupilOffset * vec2(0.16, 0.09);
  vec2 pEye = p - gaze;

  // Smooth organic coordinate warp
  vec2 macroWarp = vec2(
    macroFlameFbm(p * 1.05 + vec2(0.0, -uTime * 0.42)),
    macroFlameFbm(p * 1.15 + vec2(3.4, -uTime * 0.55))
  ) * 0.055;
  vec2 pw = p + macroWarp;

  // 2. Cohesive Multi-Directional Flame Tongues & Internal Turbulence
  float tongueUp = macroFlameFbm(vec2(pw.x * 1.5, pw.y * 1.7 - uTime * 0.90));
  float tongueOut = macroFlameFbm(vec2(pw.x * 1.1 - sign(pw.x) * uTime * 0.70, pw.y * 1.9));
  float fnDetail = fireNoise(vec2(pw.x * 1.6, pw.y * 2.1), uTime * 0.40);

  // 3. Bold, Horizontally Elongated Feline Almond Silhouette (never pinches into islands!)
  float xNorm = abs(pw.x) / 1.52;
  // Smooth cat-eye almond arch extending to sharp lateral tips at x = +-1.52
  float baseAlmond = 0.52 * pow(max(0.0, 1.0 - xNorm * xNorm), 0.95);
  // Strictly non-negative licking flame tongues extending above and outward from the almond lid
  float asymVertical = (pw.y > 0.0) ? 1.28 : 0.88;
  float positiveTongues = (0.52 + 0.48 * tongueUp) * 0.18 + (0.50 + 0.50 * tongueOut) * 0.14;
  float effectiveLid = baseAlmond + positiveTongues * asymVertical * (1.0 - 0.55 * pow(min(xNorm, 1.0), 2.0));

  float eyeBodyMask = 1.0 - smoothstep(effectiveLid - 0.18, effectiveLid + 0.08, abs(pw.y));
  eyeBodyMask *= (1.0 - smoothstep(1.32, 1.56, abs(pw.x) - (0.5 + 0.5 * tongueOut) * 0.12));
  eyeBodyMask = clamp(eyeBodyMask, 0.0, 1.0);

  // 4. Anatomical Golden Iris with Dark Limbal Ring & Etched Radial Plasma Filaments
  vec2 irisVec = vec2(pEye.x * 1.08, pEye.y * 1.58);
  float rIris = length(irisVec);
  float thetaIris = atan(pEye.y * 1.32, pEye.x);

  // Polar domain-warped radial striations pulling inward toward the slit pupil
  float radialCurl = macroFlameFbm(vec2(thetaIris * 3.0, rIris * 2.5 - uTime * 0.45)) * 0.30;
  float striation1 = 0.5 + 0.5 * sin((thetaIris + radialCurl) * 26.0 + snoise(irisVec * 3.8 - uTime * 0.75) * 2.2);
  float striation2 = 0.5 + 0.5 * snoise(vec2((thetaIris - radialCurl * 0.5) * 13.0, rIris * 5.0 - uTime * 1.0));
  float irisFilaments = clamp(striation1 * 0.58 + striation2 * 0.42, 0.0, 1.0);

  // Branching fire veins coursing outward through the sclera flames
  float fireVeins = ridgedFbm(vec2(pEye.x * 2.3 + tongueUp * 0.35, pEye.y * 2.9 - uTime * 0.40));
  fireVeins = pow(clamp(fireVeins, 0.0, 1.0), 2.1);

  // Subtle embedded glowing embers
  float emberSpecks = pow(max(0.0, snoise(vec2(p.x * 10.5, p.y * 10.5 - uTime * 2.4))), 6.0)
                    * smoothstep(0.25, 0.75, eyeBodyMask);

  // 5. Commanding, Pitch-Black Vertical Slit Pupil with Sharp Tapered Ends
  float pupilHalfH = 0.52;
  float yNormPupil = pEye.y / pupilHalfH;
  float inPupilY = step(abs(yNormPupil), 1.0);

  // Parabolic needle-sharp taper at top and bottom tips
  float taperProfile = pow(max(0.0, 1.0 - yNormPupil * yNormPupil), 0.80);
  float slitHalfW = (0.056 * uPupilDilation + 0.010) * taperProfile;

  // Subtle living undulation along the pupil edge
  float slitEdgeWave = snoise(vec2(pEye.y * 9.0, uTime * 0.85)) * 0.004 * taperProfile;
  float pupilSignedDist = abs(pEye.x + slitEdgeWave) - slitHalfW;

  // Razor-sharp pupil mask: 0.0 inside pupil (guaranteed pitch black), 1.0 outside
  float pupilMask = mix(1.0, smoothstep(-0.004, 0.008, pupilSignedDist), inPupilY);

  // 6. Controlled, Fibrous Near-White Hot Core Immediately Surrounding the Pupil
  float rimProx = smoothstep(-0.001, 0.004, pupilSignedDist) * (1.0 - smoothstep(0.006, 0.024, pupilSignedDist));
  float hotCoreRim = rimProx * inPupilY * (0.35 + 0.65 * irisFilaments);

  // 7. Sparse Radial Rays & Restrained Orbiting Arcane Energy Traces (MenSeb secondary detail)
  float rEllip = length(vec2(pEye.x * 0.78, pEye.y * 1.56));
  float angEllip = atan(pEye.y * 1.56, pEye.x * 0.78);

  float traceMod = clamp(tongueUp + 0.55, 0.0, 1.0);
  float arcOuter = smoothstep(0.010, 0.002, abs(rEllip - 0.74))
                 * smoothstep(0.2, 0.6, sin(angEllip * 18.0 + uTime * 0.35)) * traceMod * 0.22;
  float arcInner = smoothstep(0.009, 0.002, abs(rEllip - 0.45))
                 * smoothstep(0.1, 0.5, cos(angEllip * 12.0 - uTime * 0.48)) * traceMod * 0.26;

  float sparseRays = pow(max(0.0, cos(angEllip * 16.0 + sin(uTime * 0.22))), 10.0)
                   * smoothstep(0.20, 0.50, rEllip) * (1.0 - smoothstep(0.55, 0.92, rEllip)) * 0.20;

  float arcaneTraces = (arcOuter + arcInner + sparseRays) * eyeBodyMask;

  // 8. Layered Color Composition
  vec3 colVoidCharcoal = vec3(0.02, 0.003, 0.005);
  vec3 colDeepCrimson  = vec3(0.46, 0.018, 0.004);
  vec3 colScarletFlame = vec3(0.88, 0.11, 0.008);
  vec3 colDeepAmber    = vec3(0.95, 0.28, 0.010);
  vec3 colGoldenIris   = vec3(1.00, 0.76, 0.09);
  vec3 colHotFilament  = vec3(1.00, 0.95, 0.78);

  float irisZone = 1.0 - smoothstep(0.12, 0.78, rIris - tongueUp * 0.10);
  float thermalField = clamp(
    eyeBodyMask * (0.28 + 0.48 * irisZone + 0.18 * (0.5 + 0.5 * tongueUp) + 0.14 * (0.5 + 0.5 * tongueOut) + 0.12 * fnDetail),
    0.0, 1.0
  );

  // Outer crimson & scarlet flame wings
  vec3 col = mix(colVoidCharcoal, colDeepCrimson, smoothstep(0.04, 0.26, thermalField));
  col = mix(col, colScarletFlame, smoothstep(0.24, 0.50, thermalField));
  col = mix(col, colDeepAmber, smoothstep(0.46, 0.72, thermalField));

  // Anatomical dark-crimson limbal ring framing the outer boundary of the golden iris
  float limbalRing = smoothstep(0.45, 0.65, rIris) * (1.0 - smoothstep(0.65, 0.85, rIris));
  col = mix(col, colDeepCrimson * 0.75, limbalRing * 0.55 * eyeBodyMask);

  // High-contrast Golden Iris with etched radial filaments
  vec3 striatedIrisColor = mix(colDeepAmber * 0.78, colGoldenIris * 1.10, pow(irisFilaments, 1.45));
  float irisWeight = smoothstep(0.32, 0.72, irisZone) * eyeBodyMask;
  col = mix(col, striatedIrisColor, irisWeight);

  // Branching fire veins & embers
  col += colDeepAmber * fireVeins * 0.38 * eyeBodyMask;
  col += colHotFilament * emberSpecks * 0.55;
  col += colGoldenIris * arcaneTraces;

  // Controlled fibrous white-gold rim right on the pupil boundary
  col = mix(col, colHotFilament, clamp(hotCoreRim * 0.85, 0.0, 1.0));

  // 9. CRITICAL: Pitch-black vertical pupil occlusion
  col *= pupilMask;

  // 10. Output emissive radiance & smooth organic alpha
  float flareBoost = 1.0 + uFlareBurst * 1.15;
  vec3 finalColor = col * uIntensity * flareBoost;

  float flameAlpha = smoothstep(0.04, 0.28, eyeBodyMask) * smoothstep(0.04, 0.22, thermalField);
  float pupilOpaque = (1.0 - pupilMask) * inPupilY;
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
  p.x *= 1.5;

  float n1 = snoise(vec2(p.x * 1.8, p.y * 2.2 - uTime * 1.1));
  float n2 = snoise(vec2(p.x * 3.4 + n1 * 0.4, p.y * 3.8 - uTime * 1.8)) * 0.45;
  float turb = n1 + n2;

  float d = length(vec2(p.x * 0.70, (p.y - 0.06) * 1.15)) - turb * 0.16;
  float plume = clamp(1.0 - smoothstep(0.18, 0.92, d), 0.0, 1.0);

  // Darken center where the slit pupil sits so corona never adds light over the pupil
  float centerHole = smoothstep(0.10, 0.30, length(vec2(p.x * 1.9, p.y * 0.95)));

  vec3 colCrimson = vec3(0.50, 0.025, 0.004);
  vec3 colOrange  = vec3(0.92, 0.24, 0.015);
  vec3 col = mix(colCrimson, colOrange, clamp(plume * 0.75 + turb * 0.25, 0.0, 1.0));

  float alpha = plume * centerHole * 0.38 * uIntensity * (1.0 + uFlareBurst * 0.5);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;
