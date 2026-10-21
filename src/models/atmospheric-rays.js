/**
 * Restrained Volumetric Atmospheric Light Rays & Radiant Scattering
 *
 * Simulates subtle, living rays of supernatural light projecting from the Eye
 * through the smoky ash of Mordor:
 * - Multi-planar cross-quad fan geometry with seamless edge falloff (no geometric bubble rims)
 * - Procedural drifting ray streamers and atmospheric dust motes
 * - Hot golden-orange core fading into smoldering crimson
 * - Swivels smoothly with the Eye's gaze direction
 * - High-efficiency GLSL implementation suitable for integrated GPUs (no raymarching)
 */

import * as THREE from 'three';

const RaysVertexShader = `
varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const RaysFragmentShader = `
precision highp float;

varying vec2 vUv;
varying vec3 vWorldPos;

uniform float uTime;
uniform float uEyeIntensity;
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
  // 1. Horizontal cross-sectional softness: strictly 0.0 at lateral edges (no hard boundary)
  float horizFade = sin(vUv.x * 3.14159265);
  horizFade = pow(max(0.0, horizFade), 2.2);

  // 2. Lengthwise distance attenuation: fades smoothly at apex and dissolves at distance
  float lengthFade = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.6) * smoothstep(0.01, 0.12, vUv.y);

  // 3. Fine drifting ray streamers & shaft modulation
  float shaft1 = pow(max(0.0, sin(vUv.x * 16.0 + snoise(vec2(vUv.x * 2.8, uTime * 0.30)) * 1.6)), 3.8);
  float shaft2 = pow(max(0.0, cos(vUv.x * 26.0 - snoise(vec2(vUv.x * 3.8, uTime * 0.45)) * 1.4)), 4.5);
  float shafts = shaft1 * 0.65 + shaft2 * 0.35;

  // 4. Particulate dust motes drifting through beam
  float motes = snoise(vec2(vUv.x * 8.0, vUv.y * 12.0 - uTime * 0.5));
  float moteFactor = 0.85 + 0.25 * motes;

  // 5. Thermal Color Palette: Solar Gold -> Amber Fire -> Deep Blood Crimson
  vec3 colGold    = vec3(1.00, 0.78, 0.22);
  vec3 colAmber   = vec3(0.96, 0.38, 0.03);
  vec3 colCrimson = vec3(0.58, 0.07, 0.01);

  vec3 rayCol = mix(colGold, colAmber, smoothstep(0.04, 0.42, vUv.y));
  rayCol = mix(rayCol, colCrimson, smoothstep(0.42, 0.95, vUv.y));

  // 6. Restrained Alpha (Ethereal glow that never obscures the architecture)
  float baseAlpha = horizFade * lengthFade * (shafts * 0.65 + 0.35) * moteFactor;
  float intensityBoost = uEyeIntensity * (1.0 + uFlareBurst * 1.4 + uAlertPulse * 0.60);
  float alpha = clamp(baseAlpha * 0.11 * intensityBoost, 0.0, 1.0);

  gl_FragColor = vec4(rayCol * (1.0 + uFlareBurst * 0.45), alpha);
}
`;

export class AtmosphericRays {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'AtmosphericRays';
    this.group.position.set(0, 177, 6.2);

    this.mesh = null;
    this.material = null;
    this.geometry = null;

    this.init();
  }

  init() {
    // Multi-planar cross-quad fan (4 intersecting quads rotated at 0, 45, 90, 135 deg)
    // Avoids circular shell outlines and creates soft, natural volumetric shafts
    const planeCount = 4;
    const length = 145.0;
    const topWidth = 6.0;
    const bottomWidth = 58.0;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let p = 0; p < planeCount; p++) {
      const angle = (p * Math.PI) / planeCount;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const baseIdx = p * 4;

      // 4 vertices per tapered quad:
      // v0: top-left, v1: top-right, v2: bottom-left, v3: bottom-right
      const halfTop = topWidth * 0.5;
      const halfBottom = bottomWidth * 0.5;

      // Top vertices (Z = 0)
      positions.push(-halfTop * cosA, -halfTop * sinA, 0);
      uvs.push(0.0, 0.0);

      positions.push(halfTop * cosA, halfTop * sinA, 0);
      uvs.push(1.0, 0.0);

      // Bottom vertices (Z = length)
      positions.push(-halfBottom * cosA, -halfBottom * sinA, length);
      uvs.push(0.0, 1.0);

      positions.push(halfBottom * cosA, halfBottom * sinA, length);
      uvs.push(1.0, 1.0);

      // Two triangles (double-sided)
      indices.push(baseIdx + 0, baseIdx + 1, baseIdx + 2);
      indices.push(baseIdx + 1, baseIdx + 3, baseIdx + 2);
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    this.geometry.setIndex(indices);
    this.geometry.computeVertexNormals();

    this.material = new THREE.ShaderMaterial({
      vertexShader: RaysVertexShader,
      fragmentShader: RaysFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uEyeIntensity: { value: 1.0 },
        uFlareBurst: { value: 0.0 },
        uAlertPulse: { value: 0.0 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    // Tilt slightly downward toward fortress keep & plains
    this.mesh.rotation.x = 0.10;
    this.group.add(this.mesh);
  }

  update(time, eyeIntensity, flareBurst = 0, alertPulse = 0, gazeOffset = null) {
    if (this.material) {
      this.material.uniforms.uTime.value = time;
      this.material.uniforms.uEyeIntensity.value = eyeIntensity;
      this.material.uniforms.uFlareBurst.value = flareBurst;
      this.material.uniforms.uAlertPulse.value = alertPulse;
    }

    // Subtle swivel tracking the gaze (max ±8 degrees lateral, ±6 degrees pitch)
    if (this.mesh && gazeOffset) {
      this.mesh.rotation.y = THREE.MathUtils.lerp(this.mesh.rotation.y, gazeOffset.x * 0.16, 0.08);
      this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0.10 - gazeOffset.y * 0.12, 0.08);
    }
  }

  destroy() {
    this.geometry?.dispose();
    this.material?.dispose();
    if (this.mesh?.parent) {
      this.mesh.parent.remove(this.mesh);
    }
  }
}
