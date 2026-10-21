import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { BaradDurFortress } from '../../src/models/barad-dur-mesh.js';
import { MordorTerrain } from '../../src/models/mordor-terrain.js';
import { CinematicCameraController } from '../../src/scene/camera-controller.js';
import { EyeVertexShader, EyeFragmentShader } from '../../src/shaders/eye-shader.js';
import { ParticleVertexShader, ParticleFragmentShader } from '../../src/shaders/particles-shader.js';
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
});
