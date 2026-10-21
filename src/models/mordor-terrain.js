/**
 * 3D Mordor Volcanic Environment, Sky Backdrop & Tectonic Mountain Ranges
 *
 * Implements a seamless, multi-layered dark-fantasy environment:
 * - Full-frustum GLSL Mordor Sky Backdrop with brooding storm clouds and crimson volcanic horizon
 * - Continuous 3D ridged-FBM tectonic mountain ranges (no primitive pyramid cones)
 * - Displaced volcanic plateau of Gorgoroth with winding molten magma fissures
 * - Jagged foreground basalt crags framing the low-angle camera composition
 */

import * as THREE from 'three';

const MordorSkyVertexShader = `
varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const MordorSkyFragmentShader = `
precision highp float;

varying vec2 vUv;
varying vec3 vWorldPos;

uniform float uTime;
uniform float uEyeIntensity;

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise2D(vec2 p) {
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  vec2 o = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h * vec3(dot(a, hash2(i)), dot(b, hash2(i + o)), dot(c, hash2(i + 1.0)));
  return dot(n, vec3(70.0));
}

float fbmClouds(vec2 p) {
  float f = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    f += amp * noise2D(p);
    p = rot * p * 2.05 + vec2(1.4, 2.9);
    amp *= 0.5;
  }
  return f;
}

void main() {
  float yNorm = clamp(vUv.y, 0.0, 1.0);
  float xCentered = (vUv.x - 0.5) * 2.0;

  // 1. Base Mordor Sky Gradient: Deep obsidian zenith -> smoldering crimson horizon
  vec3 colZenith  = vec3(0.010, 0.005, 0.014);
  vec3 colMidSky  = vec3(0.042, 0.012, 0.018);
  vec3 colHorizon = vec3(0.210, 0.030, 0.007);

  float horizonFactor = pow(clamp(1.0 - yNorm * 1.45, 0.0, 1.0), 1.8);
  vec3 skyCol = mix(colZenith, colMidSky, clamp(1.0 - yNorm * 1.1, 0.0, 1.0));
  skyCol = mix(skyCol, colHorizon, horizonFactor);

  // 2. Distant Mount Doom (Orodruin) furnace glow on the left-center horizon
  float doomDist = length(vec2((xCentered + 0.34) * 1.2, (yNorm - 0.16) * 2.8));
  float doomGlow = pow(clamp(1.0 - doomDist, 0.0, 1.0), 2.4);
  skyCol += vec3(0.28, 0.048, 0.008) * doomGlow;

  // 3. Swirling Volcanic Storm Clouds & Ash Banks
  vec2 cloudUv = vec2(xCentered * 3.2 + uTime * 0.007, yNorm * 4.2 - uTime * 0.003);
  float c1 = fbmClouds(cloudUv);
  float c2 = fbmClouds(cloudUv * 2.3 + vec2(c1 * 0.65, -uTime * 0.009));
  float cloudDensity = clamp(0.5 + 0.5 * (c1 * 0.68 + c2 * 0.38), 0.0, 1.0);

  // Under-lit cloud edges catching the crimson lava glow from below
  float cloudRim = smoothstep(0.40, 0.65, cloudDensity) * (1.0 - smoothstep(0.65, 0.88, cloudDensity));
  vec3 underLight = vec3(0.32, 0.055, 0.010) * (horizonFactor * 1.4 + 0.18);

  // Darken heavy ash cloud bellies, illuminate their lower rims (fading smoothly toward zenith)
  float zenithFade = 1.0 - smoothstep(0.68, 0.94, yNorm);
  skyCol = mix(skyCol, vec3(0.008, 0.004, 0.009), cloudDensity * 0.62 * zenithFade);
  skyCol += underLight * cloudRim * 0.78 * zenithFade;

  // 4. Warm Atmospheric Back-Glow behind the Great Eye & Summit Crown
  float distToEye = length(vec2(xCentered * 2.6, (yNorm - 0.48) * 2.4));
  float eyeHalo = pow(clamp(1.0 - distToEye, 0.0, 1.0), 2.8) * uEyeIntensity;
  skyCol += vec3(0.26, 0.075, 0.012) * eyeHalo * (0.6 + 0.4 * c1);

  gl_FragColor = vec4(skyCol, 1.0);
}
`;

/**
 * Ridged multi-octave tectonic mountain height function (produces sharp knife-edge arêtes & saddles)
 */
function ridgedMountainHeight(x, z, seed = 0.0) {
  const r1 = 1.0 - Math.abs(Math.sin(x * 0.021 + z * 0.015 + seed));
  const r2 = 1.0 - Math.abs(Math.cos(x * 0.047 - z * 0.039 + seed * 1.7));
  const r3 = 1.0 - Math.abs(Math.sin(x * 0.105 + z * 0.088 - seed * 2.3));
  const r4 = 1.0 - Math.abs(Math.cos(x * 0.230 - z * 0.195 + seed * 3.1));

  const h = Math.pow(r1, 1.8) * 0.52
          + Math.pow(r2, 2.0) * 0.28 * r1
          + Math.pow(r3, 2.2) * 0.14
          + r4 * 0.06;
  return h;
}

export class MordorTerrain {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'MordorTerrain';
    this.skyMaterial = null;

    this.initVolcanicSkyBackdrop();
    this.initTerrain();
    this.initLavaStreams();
    this.initDistantMountains();
    this.initForegroundCrags();
  }

  initVolcanicSkyBackdrop() {
    // Full-frustum curved sky backdrop (1100 x 720) so top/side edges never clip in viewport
    const skyGeom = new THREE.PlaneGeometry(1100, 720, 32, 16);
    const pos = skyGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.pow(x / 550, 2.0) * 75.0);
    }
    skyGeom.computeVertexNormals();

    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: MordorSkyVertexShader,
      fragmentShader: MordorSkyFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uEyeIntensity: { value: 1.0 },
      },
      depthWrite: false,
      fog: false,
    });

    const skyMesh = new THREE.Mesh(skyGeom, this.skyMaterial);
    skyMesh.position.set(0, 210, -285);
    this.group.add(skyMesh);
  }

  initTerrain() {
    // Displaced volcanic plain of Gorgoroth
    const geom = new THREE.PlaneGeometry(520, 440, 84, 84);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);

      // Tectonic ridges and craggy volcanic valleys
      const ridge1 = Math.sin(x * 0.045 + Math.cos(z * 0.04)) * 6.5;
      const ridge2 = Math.cos(x * 0.11 - z * 0.09) * 2.8;
      const microCrag = Math.sin(x * 0.31 + z * 0.27) * 1.1;

      const valleySlope = Math.pow(Math.abs(x) / 175, 1.7) * 22.0;
      const baseElev = -5.0 + Math.min(dist * 0.035, 12.0) + valleySlope;

      pos.setY(i, baseElev + ridge1 + ridge2 + microCrag);
    }
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#130f15'),
      roughness: 0.88,
      metalness: 0.18,
      flatShading: true,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(0, 0, 10);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  initLavaStreams() {
    // Winding molten magma fissures carving through the Gorgoroth plain into the tower base
    const lavaPaths = [
      [
        new THREE.Vector3(-75, 1.5, 130),
        new THREE.Vector3(-48, -1.2, 92),
        new THREE.Vector3(-28, -2.2, 58),
        new THREE.Vector3(-15, -1.5, 36),
      ],
      [
        new THREE.Vector3(72, 1.2, 122),
        new THREE.Vector3(44, -1.4, 84),
        new THREE.Vector3(22, -2.2, 50),
        new THREE.Vector3(12, -1.5, 32),
      ],
      [
        new THREE.Vector3(-14, -2.4, 76),
        new THREE.Vector3(3, -2.6, 54),
        new THREE.Vector3(-3, -1.8, 35),
      ],
    ];

    const lavaMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#dd2800'),
      emissive: new THREE.Color('#ff3b00'),
      emissiveIntensity: 2.0,
      roughness: 0.3,
    });

    lavaPaths.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geom = new THREE.TubeGeometry(curve, 32, 1.15, 5, false);
      const mesh = new THREE.Mesh(geom, lavaMat);
      this.group.add(mesh);
    });
  }

  initDistantMountains() {
    // Continuous 3D Ridged Tectonic Mountain Ranges (Ephel Dúath & Ered Lithui)
    const mtnGroup = new THREE.Group();

    const buildRange = (zCenter, width, depth, maxElevation, colorHex, seed) => {
      const geom = new THREE.PlaneGeometry(width, depth, 140, 28);
      geom.rotateX(-Math.PI / 2);

      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);

        // Taper front & back edges of the mountain strip to ground level
        const zNorm = z / (depth * 0.5); // -1..1
        const ridgeSpine = Math.max(0.0, 1.0 - Math.pow(zNorm, 2.0));

        // Central Gorgoroth pass dip so Barad-dûr towers dramatically over the center
        const passFactor = 0.28 + 0.72 * smoothstepPass(25.0, 145.0, Math.abs(x));

        const hNorm = ridgedMountainHeight(x, z, seed);
        const y = -8.0 + hNorm * maxElevation * ridgeSpine * passFactor;

        pos.setY(i, y);
      }
      geom.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.90,
        metalness: 0.14,
        flatShading: true,
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(0, 0, zCenter);
      return mesh;
    };

    function smoothstepPass(edge0, edge1, val) {
      const t = Math.max(0.0, Math.min(1.0, (val - edge0) / (edge1 - edge0)));
      return t * t * (3.0 - 2.0 * t);
    }

    // Far Horizon Range (Ered Lithui — Ash Mountains, Z = -225)
    mtnGroup.add(buildRange(-225, 760, 95, 118, '#080408', 1.35));

    // Mid-Distance Volcanic Range (Morgai / Ephel Dúath Spurs, Z = -145)
    mtnGroup.add(buildRange(-145, 640, 80, 76, '#0f080e', 4.82));

    this.group.add(mtnGroup);
  }

  initForegroundCrags() {
    // Jagged dark volcanic rock outcrops framing the lower left & right corners
    const cragMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0c080e'),
      roughness: 0.90,
      metalness: 0.16,
      flatShading: true,
    });

    const outcrops = [
      { x: -64, y: 8,  z: 115, rTop: 2.5, rBot: 22, h: 28, tilt: -0.28 },
      { x: -88, y: 14, z: 142, rTop: 3.5, rBot: 28, h: 38, tilt: -0.20 },
      { x: 66,  y: 7,  z: 112, rTop: 2.5, rBot: 21, h: 26, tilt: 0.26 },
      { x: 90,  y: 13, z: 138, rTop: 3.5, rBot: 27, h: 36, tilt: 0.22 },
    ];

    outcrops.forEach((o, idx) => {
      const geom = new THREE.CylinderGeometry(o.rTop, o.rBot, o.h, 7, 4);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const n = Math.sin(vx * 0.35 + vy * 0.25 + idx) * 3.2;
        pos.setX(i, vx + n);
        pos.setZ(i, vz + n);
      }
      geom.computeVertexNormals();
      const mesh = new THREE.Mesh(geom, cragMat);
      mesh.position.set(o.x, o.y, o.z);
      mesh.rotation.z = o.tilt;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });
  }

  update(time, eyeIntensity = 1.0) {
    if (this.skyMaterial) {
      this.skyMaterial.uniforms.uTime.value = time;
      this.skyMaterial.uniforms.uEyeIntensity.value = eyeIntensity;
    }
  }
}
