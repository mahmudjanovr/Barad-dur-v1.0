import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { BaradDurFortress } from '../../src/models/barad-dur-mesh.js';
import { MordorTerrain } from '../../src/models/mordor-terrain.js';
import { CinematicCameraController } from '../../src/scene/camera-controller.js';
import { CinematicLighting } from '../../src/scene/lighting.js';
import { AtmosphericRays } from '../../src/models/atmospheric-rays.js';
import { EyeVertexShader, EyeFragmentShader } from '../../src/shaders/eye-shader.js';
import { ParticleVertexShader, ParticleFragmentShader } from '../../src/shaders/particles-shader.js';
import { SmokeVertexShader, SmokeFragmentShader } from '../../src/shaders/smoke-shader.js';
import { CinematicPostShader } from '../../src/shaders/postprocessing-shader.js';

describe('3D Barad-dûr Fortress Architecture', () => {
  it('constructs multi-tiered architectural hierarchy with children meshes', () => {
    const fortress = new BaradDurFortress();
    expect(fortress.group).toBeInstanceOf(THREE.Group);
    expect(fortress.group.children.length).toBeGreaterThan(15);
  });

  it('contains basalt, iron, horn, lava fissure, and embrasure materials', () => {
    const fortress = new BaradDurFortress();
    expect(fortress.materials.basalt).toBeDefined();
    expect(fortress.materials.ironBasalt).toBeDefined();
    expect(fortress.materials.summitHorn).toBeDefined();
    expect(fortress.materials.lavaFissure).toBeDefined();
    expect(fortress.materials.embrasure).toBeDefined();
  });

  it('updates lava fissure and embrasure emissive intensity with time and eye intensity', () => {
    const fortress = new BaradDurFortress();
    fortress.update(1.5, 1.0);
    expect(fortress.materials.lavaFissure.emissiveIntensity).toBeGreaterThan(1.0);
    expect(fortress.materials.embrasure.emissiveIntensity).toBeGreaterThan(1.5);
  });
});

describe('3D Mordor Terrain & Mountains', () => {
  it('constructs volcanic ground, lava channels, and distant mountain ridges', () => {
    const terrain = new MordorTerrain();
    expect(terrain.group).toBeInstanceOf(THREE.Group);
    expect(terrain.group.children.length).toBeGreaterThan(3);
  });
});

describe('Cinematic Camera Controller', () => {
  let camera, controller;

  beforeEach(() => {
    camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.5, 800);
    controller = new CinematicCameraController(camera);
  });

  it('initializes with balanced cinematic framing of the Dark Tower', () => {
    expect(controller.basePosition.x).toBe(-24);
    expect(controller.basePosition.y).toBe(114);
    expect(controller.basePosition.z).toBe(318);
    expect(controller.baseTarget.y).toBe(102);
  });

  it('applies pointer parallax and cinematic drift in normal motion mode', () => {
    controller.targetPointer = { x: 0.5, y: -0.3 };
    controller.update(2.0, false);

    expect(camera.position.x).not.toBe(0);
    expect(camera.position.z).toBeGreaterThan(200);
  });

  it('resets cleanly to neutral framing in reduced-motion mode', () => {
    controller.update(2.0, true);
    expect(camera.position.x).toBe(-24);
    expect(camera.position.y).toBe(114);
    expect(camera.position.z).toBe(318);
  });
});

describe('Custom Shaders Validation', () => {
  it('eye shader contains domain-warped fire noise and pupil uniforms', () => {
    expect(EyeFragmentShader).toContain('uniform vec2 uPupilOffset;');
    expect(EyeFragmentShader).toContain('uniform float uPupilDilation;');
    expect(EyeFragmentShader).toContain('uniform float uIntensity;');
    expect(EyeFragmentShader).toContain('uniform float uAlertPulse;');
    expect(EyeFragmentShader).toContain('fireNoise');
    expect(EyeFragmentShader).toContain('fbm');
  });

  it('particle shader defines velocity, life, and 3D convective turbulence', () => {
    expect(ParticleVertexShader).toContain('attribute vec3 aVelocity;');
    expect(ParticleVertexShader).toContain('attribute float aType;');
    expect(ParticleVertexShader).toContain('gl_PointSize');
    expect(ParticleFragmentShader).toContain('gl_PointCoord');
  });

  it('postprocessing shader implements ACES filmic tone mapping and vignette', () => {
    expect(CinematicPostShader.fragmentShader).toContain('ACESFilm');
    expect(CinematicPostShader.fragmentShader).toContain('uVignetteIntensity');
    expect(CinematicPostShader.fragmentShader).toContain('uGrainIntensity');
  });

  it('smoke shader defines eye gaze direction and forward scatter uniforms', () => {
    expect(SmokeFragmentShader).toContain('uniform vec3 uEyeGazeDir;');
    expect(SmokeFragmentShader).toContain('uniform float uAlertPulse;');
    expect(SmokeFragmentShader).toContain('gazeScatter');
  });
});

describe('Cinematic Lighting Rig & Dynamic Gaze Illumination', () => {
  it('initializes core eye light, crimson mantle light, and directional gaze spot light', () => {
    const scene = new THREE.Scene();
    const lighting = new CinematicLighting(scene);

    expect(lighting.eyeLight).toBeInstanceOf(THREE.PointLight);
    expect(lighting.eyeMantleLight).toBeInstanceOf(THREE.PointLight);
    expect(lighting.eyeGazeSpot).toBeInstanceOf(THREE.SpotLight);
    expect(lighting.eyeGazeTarget).toBeInstanceOf(THREE.Object3D);
  });

  it('modulates eye light intensity and tracks gaze direction target during update', () => {
    const scene = new THREE.Scene();
    const lighting = new CinematicLighting(scene);

    lighting.update(2.0, 1.2, 0.5, { x: 0.6, y: -0.3 }, 1.35);

    expect(lighting.eyeLight.intensity).toBeGreaterThan(400);
    expect(lighting.eyeMantleLight.intensity).toBeGreaterThan(200);
    expect(lighting.eyeGazeTarget.position.x).toBeGreaterThan(50);
    expect(lighting.eyeGazeSpot.intensity).toBeGreaterThan(300);
  });
});

describe('Atmospheric Rays & Volumetric Searchlight', () => {
  it('constructs multi-planar cross-quad fan geometry projecting from summit', () => {
    const rays = new AtmosphericRays();
    expect(rays.group).toBeInstanceOf(THREE.Group);
    expect(rays.mesh).toBeInstanceOf(THREE.Mesh);
    expect(rays.material).toBeInstanceOf(THREE.ShaderMaterial);
    // 6 planes * 4 vertices = 24 vertices
    expect(rays.geometry.attributes.position.count).toBe(24);
  });

  it('updates uniforms and swivels beam with gaze offset without throwing', () => {
    const rays = new AtmosphericRays();
    rays.update(3.0, 1.1, 0.2, 0.4, { x: 0.5, y: 0.2 }, 1.25, 0.82, false);

    expect(rays.material.uniforms.uTime.value).toBe(3.0);
    expect(rays.material.uniforms.uEyeIntensity.value).toBe(1.1);
    expect(rays.material.uniforms.uStateMultiplier.value).toBe(1.25);
    expect(rays.mesh.rotation.y).not.toBe(0);
    expect(rays.mesh.scale.x).toBeLessThan(1.0);
  });

  it('centers beam and resets scale in reduced motion mode', () => {
    const rays = new AtmosphericRays();
    rays.update(3.0, 1.0, 0, 0, { x: 0.8, y: -0.5 }, 1.0, 0.82, true);

    expect(rays.mesh.rotation.y).toBe(0);
    expect(rays.mesh.rotation.x).toBeCloseTo(0.30, 2);
    expect(rays.mesh.scale.x).toBe(1.0);
  });
});

