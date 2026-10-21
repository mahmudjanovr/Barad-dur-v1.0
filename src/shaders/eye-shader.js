/**
 * The Great Eye of Sauron — Advanced 3D Organic Fire Vortex & Iris Shader
 *
 * Implements an incandescent, organic vortex of living fire inspired by
 * Peter Jackson's Lord of the Rings:
 * 1. Irregular, asymmetrical outer flame tongues leaping with convective turbulence
 * 2. Multi-layered color hierarchy: void soot, deep blood crimson, blazing scarlet,
 *    burnt amber, radiant golden iris, and incandescent filament rim.
 * 3. 3D magnetic vortex iris with polar plasma striations, solar prominence loops,
 *    and internal convective currents with independent velocities.
 * 4. Razor-sharp commanding feline vertical slit pupil with tapered needle tips (guaranteed black void).
 * 5. Tightly controlled incandescent rim hugging the pupil boundary without blooming blobbing.
 * 6. Sinuous coronal plumes that enrich outer flames while preserving internal anatomy.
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
uniform float uAlertPulse;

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

  // 3D Spherical Gaze Tracking & Tangent Surface Projection
  // uPupilOffset range is normalized [-1.0, 1.0] across Mordor surveillance sectors
  vec2 gaze = uPupilOffset * vec2(0.34, 0.15);
  vec2 pEye = p - gaze;

  // 3D Spherical Curvature (Meridian Arching):
  // As the eye turns horizontally on the convex surface, the vertical feline slit curves into an arc
  float sphereCurve = (pEye.y * pEye.y) * (gaze.x * 0.26);
  vec2 pCurved = vec2(pEye.x + sphereCurve, pEye.y);

  // Perspective Foreshortening:
  // When looking sideways, the pupil slit and iris narrow in apparent width according to view angle
  float gazeYaw = clamp(gaze.x / 0.38, -1.0, 1.0);
  float horizForeshorten = sqrt(max(0.40, 1.0 - gazeYaw * gazeYaw * 0.42));

  // 2. Multi-Directional Convective Domain Warping
  float tSlow = uTime * 0.45;
  float tFast = uTime * 1.25;

  // Swirling convective curl distortion
  vec2 curlWarp = vec2(
    snoise(vec2(p.x * 1.2 + 1.5, p.y * 1.6 - tFast * 0.65)),
    snoise(vec2(p.x * 1.5 - 2.8, p.y * 1.4 - tFast * 0.75))
  ) * 0.12;

  vec2 pw = p + curlWarp;

  // 3. Asymmetric, Irregular Leaping Flame Tongues
  // A. Prominent left prominence reaching upward and outward
  float tongueLeft = macroFlameFbm(vec2(pw.x * 1.5 - 0.8, pw.y * 1.8 - uTime * 1.45));
  // B. Prominent right prominence flaring with independent rhythm
  float tongueRight = macroFlameFbm(vec2(pw.x * 1.8 + 2.2, pw.y * 1.7 - uTime * 1.30));
  // C. Central leaping fire tongues licking above the pupil
  float tongueCenter = macroFlameFbm(vec2(pw.x * 2.8 + sin(uTime * 0.8), pw.y * 2.2 - uTime * 1.95));

  float leapingFlames = mix(tongueLeft, tongueRight, smoothstep(-0.5, 0.5, pw.x)) * 0.7 + tongueCenter * 0.3;

  // Lateral outward licking reach
  float lateralLeft  = macroFlameFbm(vec2(pw.x * 1.6 - uTime * 0.90, pw.y * 1.8));
  float lateralRight = macroFlameFbm(vec2(pw.x * 1.5 + uTime * 0.80, pw.y * 1.7));
  float lateralReach = (pw.x < 0.0) ? lateralLeft : lateralRight;

  // Base feline almond profile with natural curvature
  float xNorm = abs(pw.x) / 1.54;
  float baseAlmond = 0.54 * pow(max(0.0, 1.0 - pow(xNorm, 1.85)), 0.90);

  // Irregular upper licking prominences and jagged fiery envelope
  float upperProminence = (pw.y > 0.0)
    ? (0.28 * (0.5 + 0.5 * leapingFlames) * (1.0 - 0.25 * xNorm))
    : (0.10 * (0.5 + 0.5 * leapingFlames));
  float sideTongues = 0.18 * (0.5 + 0.5 * lateralReach) * pow(min(xNorm, 1.0), 1.25);
  float dynamicEnvelope = baseAlmond + upperProminence + sideTongues;

  float flameMask = 1.0 - smoothstep(dynamicEnvelope - 0.20, dynamicEnvelope + 0.10, abs(pw.y));
  flameMask *= (1.0 - smoothstep(1.28, 1.58, abs(pw.x) - sideTongues * 0.5));
  flameMask = clamp(flameMask, 0.0, 1.0);

  // 4. 3D Magnetic Vortex Iris with Etched Radial Plasma Filaments
  vec2 irisCoord = vec2(pCurved.x / horizForeshorten * 1.10, pCurved.y * 1.62);
  float rIris = length(irisCoord);
  float thetaIris = atan(pCurved.y * 1.45, pCurved.x);

  // Inward vortex spiral: plasma filaments twist into the slit pupil like magnetic field lines
  float vortexTwist = (0.65 / max(0.25, rIris)) * 0.14 + sin(rIris * 5.0 - tSlow * 1.1) * 0.22;
  float polarVortexAngle = thetaIris + vortexTwist;

  float filament1 = 0.5 + 0.5 * sin(polarVortexAngle * 34.0 + snoise(irisCoord * 4.2 - tFast * 0.8) * 2.2);
  float filament2 = 0.5 + 0.5 * snoise(vec2(polarVortexAngle * 18.0, rIris * 6.5 - tFast * 1.1));
  float filament3 = 0.5 + 0.5 * sin(polarVortexAngle * 52.0 - snoise(irisCoord * 7.0) * 1.8);
  float irisFilaments = clamp(filament1 * 0.52 + filament2 * 0.32 + filament3 * 0.16, 0.0, 1.0);

  // Solar prominence loops & branching dendritic fire veins
  float fireVeins = ridgedFbm(vec2(pCurved.x * 2.8 + tongueLeft * 0.25, pCurved.y * 3.4 - tSlow * 1.4));
  fireVeins = pow(clamp(fireVeins, 0.0, 1.0), 2.2);

  // 5. Commanding, Pitch-Black Vertical Feline Slit Pupil with Needle Tips
  float pupilHalfH = 0.58;
  float yNormPupil = pCurved.y / pupilHalfH;
  float inPupilRange = step(abs(yNormPupil), 1.0);

  // Tapered parabolic needle tips with 3D perspective foreshortening
  float taper = pow(max(0.0, 1.0 - yNormPupil * yNormPupil), 0.76);
  float slitHalfWidth = (0.054 * uPupilDilation + 0.008) * taper * horizForeshorten;

  // Living subtle edge vibration
  float edgeJitter = snoise(vec2(pCurved.y * 12.0, uTime * 1.1)) * 0.0035 * taper;
  float pupilSignedDist = abs(pCurved.x + edgeJitter) - slitHalfWidth;

  // Razor-sharp pupil mask: strictly 0.0 inside pupil (void black), 1.0 outside
  float pupilMask = mix(1.0, smoothstep(-0.003, 0.006, pupilSignedDist), inPupilRange);

  // 6. Controlled Fibrous Incandescent Filament Rim Hugging the Pupil Boundary
  float rimProximity = smoothstep(-0.001, 0.003, pupilSignedDist)
                     * (1.0 - smoothstep(0.005, 0.018, pupilSignedDist));
  float incandescentRim = rimProximity * inPupilRange * (0.35 + 0.65 * irisFilaments)
                        * (1.0 + uAlertPulse * 0.55);

  // 7. Layered Color Palette
  vec3 colVoidCharcoal = vec3(0.012, 0.001, 0.002);
  vec3 colDeepCrimson  = vec3(0.40, 0.014, 0.002);
  vec3 colScarletFlame = vec3(0.84, 0.09, 0.005);
  vec3 colBurntOrange  = vec3(0.96, 0.28, 0.010);
  vec3 colWarmAmber    = vec3(0.98, 0.52, 0.03);
  vec3 colGoldenIris   = vec3(1.00, 0.78, 0.08);
  vec3 colHotGold      = vec3(1.00, 0.94, 0.48);
  vec3 colIncandescent = vec3(1.00, 0.98, 0.88);

  // Thermal energy distribution
  float irisZone = 1.0 - smoothstep(0.12, 0.76, rIris - tongueLeft * 0.10);
  float thermalField = clamp(
    flameMask * (0.24 + 0.52 * irisZone + 0.16 * (0.5 + 0.5 * leapingFlames) + 0.14 * (0.5 + 0.5 * lateralReach)),
    0.0, 1.0
  );

  // A. Outer deep crimson & blood-red flame mantle
  vec3 color = mix(colVoidCharcoal, colDeepCrimson, smoothstep(0.03, 0.22, thermalField));
  // B. Transitional scarlet & burnt orange fire
  color = mix(color, colScarletFlame, smoothstep(0.18, 0.44, thermalField));
  color = mix(color, colBurntOrange, smoothstep(0.38, 0.65, thermalField));
  color = mix(color, colWarmAmber, smoothstep(0.55, 0.80, thermalField));

  // C. Limbal darkening ring at outer boundary of the iris
  float limbalRing = smoothstep(0.45, 0.65, rIris) * (1.0 - smoothstep(0.65, 0.84, rIris));
  color = mix(color, colDeepCrimson * 0.80, limbalRing * 0.60 * flameMask);

  // D. High-contrast Golden Iris with etched radial plasma filaments
  vec3 irisColor = mix(colWarmAmber * 0.82, colGoldenIris * 1.18, pow(irisFilaments, 1.35));
  float irisWeight = smoothstep(0.26, 0.70, irisZone) * flameMask;
  color = mix(color, irisColor, irisWeight);

  // E. Branching fire veins & solar prominence loops
  color += colWarmAmber * fireVeins * 0.45 * flameMask;

  // F. Fine golden highlights on iris filaments near the pupil
  float nearPupilIris = smoothstep(0.015, 0.18, pupilSignedDist) * (1.0 - smoothstep(0.18, 0.48, rIris));
  color += colHotGold * nearPupilIris * irisFilaments * 0.48;

  // G. Tightly controlled incandescent rim immediately hugging the pupil
  color = mix(color, colIncandescent, clamp(incandescentRim * 0.90, 0.0, 1.0));

  // 8. ABSOLUTE CRITICAL: Pitch-Black Pupil Occlusion (multiplies by 0.0 inside pupil)
  // Ensure pupil blackness is framed by the fiery mantle and never clips into empty space
  float eyeMantleBound = smoothstep(0.02, 0.16, flameMask);
  color *= mix(1.0, pupilMask, eyeMantleBound);

  // 9. Emissive Radiance & Organic Alpha
  float flareBoost = 1.0 + (uFlareBurst + uAlertPulse * 0.35) * 1.25;
  vec3 finalColor = color * uIntensity * flareBoost;

  float flameAlpha = smoothstep(0.03, 0.25, flameMask) * smoothstep(0.03, 0.20, thermalField);
  float pupilOpaque = (1.0 - pupilMask) * inPupilRange * eyeMantleBound;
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
uniform float uAlertPulse;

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

  // Radial coronal filaments flaring into the atmosphere
  float theta = atan(p.y, p.x);
  float coronalRays = pow(abs(sin(theta * 14.0 + snoise(vec2(theta * 3.0, uTime * 0.5)) * 1.5)), 6.0)
                    * smoothstep(0.3, 0.8, d) * (1.0 - smoothstep(0.8, 1.2, d));

  // Darken center where the pupil and iris reside so corona never adds light over the pupil
  float centerHole = smoothstep(0.12, 0.32, length(vec2(p.x * 1.85, p.y * 1.0)));

  vec3 colCrimson = vec3(0.46, 0.018, 0.003);
  vec3 colOrange  = vec3(0.92, 0.24, 0.012);
  vec3 col = mix(colCrimson, colOrange, clamp(plume * 0.70 + turb * 0.30, 0.0, 1.0));
  col += vec3(0.95, 0.35, 0.02) * coronalRays * 0.55;

  float alpha = (plume * 0.35 + coronalRays * 0.20) * centerHole * uIntensity * (1.0 + (uFlareBurst + uAlertPulse * 0.25) * 0.5);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;
