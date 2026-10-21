/**
 * Subtle Cinematic Searchlight Beam & Atmospheric Rays
 *
 * Implements a faint, restrained directional searchlight projecting from the Eye of Sauron
 * that sweeps across Mordor in unison with its autonomous gaze:
 * - Multi-planar cross-quad fan geometry (6 planes at 30° intervals) with zero geometric bubble outlines
 * - Feathered cosine cross-sectional falloff that guarantees seamless edge dissipation
 * - Muted amber-orange core with faint smoldering crimson edges
 * - Restrained opacity (0.025 - 0.065) tuned for ACES filmic tone mapping
 * - Particulate smoke streamers and drifting dust motes
 * - Dynamic state-driven intensity and narrow focus response
 * - Integrated GPU friendly with zero runtime memory allocations
 */

import * as THREE from 'three';

const SearchlightVertexShader = `
varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const SearchlightFragmentShader = `
precision highp float;

varying vec2 vUv;
varying vec3 vWorldPos;

uniform float uTime;
uniform float uEyeIntensity;
uniform float uFlareBurst;
uniform float uAlertPulse;
uniform float uBeamOpacity;
uniform float uStateMultiplier;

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
  // 1. Cross-sectional feathering: cosine curve strictly 0.0 at lateral edges
  float xRel = abs(vUv.x - 0.5) * 2.0; // 0.0 at center, 1.0 at outer edge
  float horizFade = pow(max(0.0, cos(xRel * 1.5707963)), 2.2);

  // 2. Lengthwise distance attenuation (soft apex opening, smooth far decay)
  float zProgress = vUv.y; // 0.0 at Eye summit -> 1.0 at distance
  float apexFade = smoothstep(0.015, 0.09, zProgress);
  float lengthFade = pow(clamp(1.0 - zProgress * 0.92, 0.0, 1.0), 1.6);
  float distWeight = apexFade * lengthFade;

  // 3. Fine drifting particulate streamers & dust motes in the smoke
  float shaft1 = pow(max(0.0, sin(vUv.x * 14.0 + snoise(vec2(vUv.x * 2.4, uTime * 0.22)) * 1.4)), 3.5);
  float shaft2 = pow(max(0.0, cos(vUv.x * 22.0 - snoise(vec2(vUv.x * 3.4, uTime * 0.34)) * 1.2)), 4.0);
  float shafts = shaft1 * 0.65 + shaft2 * 0.35;

  float motes = snoise(vec2(vUv.x * 8.0, vUv.y * 14.0 - uTime * 0.45));
  float particulate = 0.80 + 0.20 * shafts + 0.10 * motes;

  // 4. Muted Cinematic Palette: Amber-orange core with faint smoldering crimson edges
  vec3 colCore    = vec3(0.96, 0.56, 0.16); // Luminous warm amber-orange
  vec3 colMid     = vec3(0.88, 0.38, 0.05); // Rich volcanic amber
  vec3 colEdge    = vec3(0.52, 0.08, 0.015); // Faint smoldering crimson

  vec3 beamCol = mix(colCore, colMid, smoothstep(0.08, 0.50, zProgress));
  // Shift toward faint crimson near the outer lateral edges
  beamCol = mix(beamCol, colEdge, pow(xRel, 1.6) * 0.65);

  // 5. Restrained, Subdued Alpha (Tuned for ~20% modest increase)
  float effectiveIntensity = uEyeIntensity * uStateMultiplier;
  float flareFactor = 1.0 + uFlareBurst * 0.75 + uAlertPulse * 0.40;
  float alpha = horizFade * distWeight * particulate * uBeamOpacity * effectiveIntensity * flareFactor;

  // Clamped to subtle bounds (never an overpowering laser or opaque cone)
  alpha = clamp(alpha, 0.0, 0.078);

  gl_FragColor = vec4(beamCol * alpha * (1.0 + uFlareBurst * 0.35), alpha);
}
`;

export class AtmosphericRays {
  constructor(options = {}) {
    this.group = new THREE.Group();
    this.group.name = 'AtmosphericSearchlight';
    this.group.position.set(0, 177, 7.2);

    this.mesh = null;
    this.material = null;
    this.geometry = null;

    // Smoothing state
    this.currentYaw = 0;
    this.currentPitch = 0.30;
    this.currentWidthScale = 1.0;

    // Configurable base opacity (~20.8% increase from 0.048 baseline, strictly <= 0.065 target)
    this.baseOpacity = options.baseOpacity || 0.058;

    this.init();
  }

  init() {
    // Multi-planar cross-quad fan: 6 intersecting quads rotated at 30° intervals
    // Creates a smooth, rounded volumetric beam from all camera vantage points
    const planeCount = 6;
    const length = 195.0;
    const topWidth = 3.8;
    const bottomWidth = 44.0;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let p = 0; p < planeCount; p++) {
      const angle = (p * Math.PI) / planeCount;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const baseIdx = p * 4;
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
      vertexShader: SearchlightVertexShader,
      fragmentShader: SearchlightFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uEyeIntensity: { value: 1.0 },
        uFlareBurst: { value: 0.0 },
        uAlertPulse: { value: 0.0 },
        uBeamOpacity: { value: this.baseOpacity },
        uStateMultiplier: { value: 1.0 },
      },
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    // Initial tilt slightly downward toward fortress keep & valley
    this.mesh.rotation.x = this.currentPitch;
    this.group.add(this.mesh);
  }

  update(
    time,
    eyeIntensity,
    flareBurst = 0,
    alertPulse = 0,
    gazeOffset = null,
    stateMultiplier = 1.0,
    beamWidthScale = 1.0,
    reducedMotion = false
  ) {
    if (this.material) {
      this.material.uniforms.uTime.value = time;
      this.material.uniforms.uEyeIntensity.value = eyeIntensity;
      this.material.uniforms.uFlareBurst.value = flareBurst;
      this.material.uniforms.uAlertPulse.value = alertPulse;
      this.material.uniforms.uStateMultiplier.value = stateMultiplier;
    }

    if (!this.mesh) return;

    if (reducedMotion) {
      this.mesh.rotation.y = 0;
      this.mesh.rotation.x = 0.30;
      this.mesh.scale.set(1.0, 1.0, 1.0);
      return;
    }

    // Directional beam swivel tracking the Eye's gaze:
    // Yaw follows lateral scan (X: -0.92 .. +0.92)
    // Pitch tilts slightly up when looking at sky, down when scanning terrain
    const targetYaw = (gazeOffset ? gazeOffset.x : 0) * 0.42;
    const targetPitch = 0.30 - (gazeOffset ? gazeOffset.y : 0) * 0.22;

    this.currentYaw = THREE.MathUtils.lerp(this.currentYaw, targetYaw, 0.08);
    this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, targetPitch, 0.08);

    this.mesh.rotation.y = this.currentYaw;
    this.mesh.rotation.x = this.currentPitch;

    // Subtly narrow the beam when in FOCUSED state
    this.currentWidthScale = THREE.MathUtils.lerp(this.currentWidthScale, beamWidthScale, 0.08);
    this.mesh.scale.set(this.currentWidthScale, this.currentWidthScale, 1.0);
  }

  destroy() {
    this.geometry?.dispose();
    this.material?.dispose();
    if (this.mesh?.parent) {
      this.mesh.parent.remove(this.mesh);
    }
  }
}

// Export alias for semantic clarity
export const CinematicSearchlight = AtmosphericRays;
