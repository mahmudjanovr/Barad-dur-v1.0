/**
 * 3D Scene Manager — Barad-dûr & The Great Eye of Sauron
 *
 * Orchestrates the Three.js WebGL pipeline, custom GLSL shaders,
 * multi-layered Eye assembly, Mordor volcanic sky & terrain,
 * GPU particle simulation, and restrained post-processing.
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { BaradDurFortress } from '../models/barad-dur-mesh.js';
import { MordorTerrain } from '../models/mordor-terrain.js';
import { CinematicLighting } from './lighting.js';
import { CinematicCameraController } from './camera-controller.js';
import {
  EyeVertexShader,
  EyeFragmentShader,
  EyeCoronaFragmentShader,
} from '../shaders/eye-shader.js';
import { EyeGazeController } from './eye-gaze-controller.js';
import { ParticleVertexShader, ParticleFragmentShader } from '../shaders/particles-shader.js';
import { SmokeVertexShader, SmokeFragmentShader } from '../shaders/smoke-shader.js';
import { CinematicPostShader } from '../shaders/postprocessing-shader.js';
import { AtmosphericRays } from '../models/atmospheric-rays.js';

export class SceneManager {
  constructor(container, options = {}) {
    this.container = container;
    this.options = options;

    this.qualityTier = options.quality || 'balanced'; // 'high' | 'balanced' | 'low'
    this.isRunning = false;
    this.isAwakening = true;
    this.awakeningProgress = 0;
    this.reducedMotion = false;

    // Core Three.js components
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.composer = null;
    this.bloomPass = null;
    this.postPass = null;

    // Subsystems
    this.fortress = null;
    this.terrain = null;
    this.lighting = null;
    this.cameraController = null;
    this.gazeController = null;
    this.atmosphericRays = null;

    // Meshes with custom shaders
    this.eyeMesh = null;
    this.eyeMaterial = null;
    this.eyeCoronaMesh = null;
    this.eyeCoronaMaterial = null;
    this.particleMesh = null;
    this.particleMaterial = null;
    this.smokeMesh = null;
    this.smokeMaterial = null;

    // Performance & Animation metrics
    this.clock = new THREE.Clock();
    this.animId = null;
    this.eyeIntensity = 1.0;
    this.flareBurst = 0.0;
    this.pupilTarget = new THREE.Vector2(0, 0);
    this.pupilCurrent = new THREE.Vector2(0, 0);

    // Frame-rate health monitor for adaptive quality
    this.fpsDropCount = 0;
    this.lastFrameTime = performance.now();

    this.checkReducedMotion();
    this.init();
  }

  checkReducedMotion() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = mq.matches;
      mq.addEventListener?.('change', (e) => {
        this.reducedMotion = e.matches;
        this.gazeController?.setReducedMotion(this.reducedMotion);
      });
    }
  }

  init() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    // 1. Scene & Restrained Atmospheric Depth Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070306');
    this.scene.fog = new THREE.FogExp2('#0b0408', 0.00085);

    // 2. Perspective Camera (FOV 40 for balanced cinematic framing)
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 900);
    this.cameraController = new CinematicCameraController(this.camera);
    this.gazeController = new EyeGazeController({ reducedMotion: this.reducedMotion });

    // 3. WebGLRenderer with linear pipeline (post-processing handles ACES tone mapping)
    this.renderer = new THREE.WebGLRenderer({
      powerPreference: 'high-performance',
      antialias: this.qualityTier !== 'low',
      alpha: false,
      stencil: false,
      depth: true,
    });
    this.renderer.setSize(width, height);
    this.updatePixelRatio();
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = this.qualityTier === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    // 4. Lighting Rig
    this.lighting = new CinematicLighting(this.scene);

    // 5. Build 3D Fortress & Mordor Environment
    this.fortress = new BaradDurFortress();
    this.scene.add(this.fortress.group);

    this.terrain = new MordorTerrain();
    this.scene.add(this.terrain.group);

    // 6. Build the Layered Great Eye of Sauron (Housed inside the Summit Crown at Y = 172)
    this.buildEyeOfSauron();

    // 6b. Build Volumetric Atmospheric Light Rays projecting from the Eye
    this.atmosphericRays = new AtmosphericRays();
    this.scene.add(this.atmosphericRays.group);

    // 7. Build 3D GPU Particle Simulation
    this.buildParticles();

    // 8. Build Volumetric Atmospheric Smoke (Framing behind the tower)
    this.buildAtmosphericSmoke();

    // 9. Build Post-Processing Pipeline
    this.initPostProcessing(width, height);

    // 10. Event Listeners
    this.setupListeners();

    // 11. Start Rendering Loop
    this.start();
  }

  updatePixelRatio() {
    let maxPr = 1.0;
    if (this.qualityTier === 'high') maxPr = 2.0;
    else if (this.qualityTier === 'balanced') maxPr = 1.5;
    const pr = Math.min(window.devicePixelRatio || 1, maxPr);
    this.renderer.setPixelRatio(pr);
  }

  buildEyeOfSauron() {
    // Layer A: Volumetric Flame Corona & Heat-Plume Shroud behind the Eye (Y = 178, Z = 2.8)
    const coronaGeom = new THREE.PlaneGeometry(86, 54, 24, 16);
    const cPos = coronaGeom.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const x = cPos.getX(i);
      const r2 = Math.pow(x / 43, 2.0);
      cPos.setZ(i, -Math.pow(Math.max(0.0, 1.0 - r2), 1.5) * 3.5);
    }
    coronaGeom.computeVertexNormals();

    this.eyeCoronaMaterial = new THREE.ShaderMaterial({
      vertexShader: EyeVertexShader,
      fragmentShader: EyeCoronaFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1.0 },
        uFlareBurst: { value: 0.0 },
        uAlertPulse: { value: 0.0 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.eyeCoronaMesh = new THREE.Mesh(coronaGeom, this.eyeCoronaMaterial);
    this.eyeCoronaMesh.name = 'EyeCoronaMesh';
    this.eyeCoronaMesh.position.set(0, 178, 2.8);
    this.scene.add(this.eyeCoronaMesh);

    // Layer B: 3D Curved Lenticular Anatomical Eye & Leaping Fire Tongues (Y = 177, Z = 5.4)
    const eyeGeom = new THREE.PlaneGeometry(64, 38, 32, 20);
    const pos = eyeGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r2 = Math.pow(x / 32, 2.0) + Math.pow(y / 19, 2.0);
      const bulge = Math.max(0.0, 1.0 - r2);
      pos.setZ(i, Math.pow(bulge, 1.35) * 3.2);
    }
    eyeGeom.computeVertexNormals();

    this.eyeMaterial = new THREE.ShaderMaterial({
      vertexShader: EyeVertexShader,
      fragmentShader: EyeFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPupilOffset: { value: new THREE.Vector2(0, 0) },
        uPupilDilation: { value: 1.0 },
        uIntensity: { value: 1.0 },
        uFlareBurst: { value: 0.0 },
        uAlertPulse: { value: 0.0 },
      },
      transparent: true,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.eyeMesh = new THREE.Mesh(eyeGeom, this.eyeMaterial);
    this.eyeMesh.name = 'EyeOfSauronMesh';
    this.eyeMesh.position.set(0, 177, 5.4);
    this.scene.add(this.eyeMesh);
  }

  buildParticles() {
    const count = this.qualityTier === 'high' ? 850 : (this.qualityTier === 'balanced' ? 450 : 220);

    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const lives = new Float32Array(count);
    const maxLives = new Float32Array(count);
    const types = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // 60% spawn near the Eye summit (Y ~ 162 - 190), 40% drift across the volcanic plain & tower
      const isEyeSpawn = Math.random() < 0.6;

      if (isEyeSpawn) {
        positions[i * 3 + 0] = (Math.random() - 0.5) * 34.0;
        positions[i * 3 + 1] = 162.0 + Math.random() * 24.0;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 20.0 + 3.0;

        velocities[i * 3 + 0] = (Math.random() - 0.5) * 1.4;
        velocities[i * 3 + 1] = 0.7 + Math.random() * 1.4;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 1.4;

        types[i] = Math.random() < 0.35 ? 2.0 : 0.0;
      } else {
        positions[i * 3 + 0] = (Math.random() - 0.5) * 140.0;
        positions[i * 3 + 1] = 2.0 + Math.random() * 115.0;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 90.0 + 20.0;

        velocities[i * 3 + 0] = (Math.random() - 0.5) * 0.9;
        velocities[i * 3 + 1] = 0.4 + Math.random() * 1.0;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.8;

        types[i] = Math.random() < 0.45 ? 0.0 : 1.0;
      }

      sizes[i] = Math.random() * 2.6 + 1.0;
      lives[i] = 0.0;
      maxLives[i] = Math.random() * 4.0 + 3.0;
      seeds[i] = Math.random();
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute('aLife', new THREE.BufferAttribute(lives, 1));
    geom.setAttribute('aMaxLife', new THREE.BufferAttribute(maxLives, 1));
    geom.setAttribute('aType', new THREE.BufferAttribute(types, 1));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.particleMaterial = new THREE.ShaderMaterial({
      vertexShader: ParticleVertexShader,
      fragmentShader: ParticleFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.particleMesh = new THREE.Points(geom, this.particleMaterial);
    this.particleMesh.name = 'EmberParticleMesh';
    this.scene.add(this.particleMesh);
  }

  buildAtmosphericSmoke() {
    // Layered volcanic smoke plumes drifting BEHIND the fortress (Z: -35 to -110)
    const smokeGroup = new THREE.Group();

    this.smokeMaterial = new THREE.ShaderMaterial({
      vertexShader: SmokeVertexShader,
      fragmentShader: SmokeFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uEyePosition: { value: new THREE.Vector3(0, 177, 5.4) },
        uEyeGazeDir: { value: new THREE.Vector3(0, -0.1, 1) },
        uEyeIntensity: { value: 1.0 },
        uAlertPulse: { value: 0.0 },
        uLavaIntensity: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const smokePlanes = [
      { x: 0,   y: 155, z: -35,  w: 240, h: 150 },
      { x: -35, y: 75,  z: -65,  w: 320, h: 160 },
      { x: 35,  y: 175, z: -105, w: 360, h: 190 },
    ];

    smokePlanes.forEach((cfg) => {
      const geom = new THREE.PlaneGeometry(cfg.w, cfg.h);
      const mesh = new THREE.Mesh(geom, this.smokeMaterial);
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      smokeGroup.add(mesh);
    });

    this.scene.add(smokeGroup);
  }

  initPostProcessing(width, height) {
    this.composer = new EffectComposer(this.renderer);

    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Restrained UnrealBloomPass: preserves 100% of iris filament & black pupil definition
    const bloomThreshold = 0.84;
    const bloomStrength = this.qualityTier === 'high' ? 0.34 : (this.qualityTier === 'balanced' ? 0.26 : 0.16);
    const bloomRadius = 0.25;

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      bloomStrength,
      bloomRadius,
      bloomThreshold
    );
    this.composer.addPass(this.bloomPass);

    // Cinematic Post-Processing: ACES Tonemapping, subtle contrast, vignette, clean shadows
    this.postPass = new ShaderPass(CinematicPostShader);
    this.composer.addPass(this.postPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  setupListeners() {
    window.addEventListener('resize', () => this.resize(), { passive: true });

    window.addEventListener('mousemove', (e) => {
      if (e.clientX === 0 && e.clientY === 0) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      this.pupilTarget.set(nx, ny);
      this.gazeController?.onPointerMove(nx, ny);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      this.gazeController?.onPointerLeave();
    });

    window.addEventListener('click', () => {
      this.triggerFlareBurst();
    });

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.stop();
    });

    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.init();
    });
  }

  resize() {
    if (!this.container || !this.renderer) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
    this.updatePixelRatio();

    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.particleMaterial) {
      this.particleMaterial.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    }
  }

  setQuality(tier) {
    if (tier === this.qualityTier) return;
    this.qualityTier = tier;
    this.updatePixelRatio();

    if (this.bloomPass) {
      this.bloomPass.strength = tier === 'high' ? 0.34 : (tier === 'balanced' ? 0.26 : 0.16);
    }
    if (this.renderer) {
      this.renderer.shadowMap.enabled = tier === 'high';
    }
  }

  triggerFlareBurst() {
    this.flareBurst = 1.0;
  }

  startAwakeningSequence(onComplete) {
    if (this.reducedMotion) {
      this.isAwakening = false;
      this.eyeIntensity = 1.0;
      onComplete?.();
      return;
    }

    this.isAwakening = true;
    this.awakeningProgress = 0.0;
    const startTime = performance.now();
    const duration = 6000;

    const updateAwakening = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(1.0, elapsed / duration);
      this.awakeningProgress = t;

      this.cameraController.setAwakeningState(true, t);

      if (t < 0.55) {
        this.eyeIntensity = t * 0.22;
      } else if (t < 0.75) {
        this.eyeIntensity = (t - 0.55) * 2.4 + 0.15;
      } else {
        if (t > 0.75 && t < 0.82 && this.flareBurst < 0.1) {
          this.triggerFlareBurst();
        }
        this.eyeIntensity = 1.0;
      }

      if (t < 1.0 && this.isAwakening) {
        requestAnimationFrame(updateAwakening);
      } else {
        this.isAwakening = false;
        this.cameraController.setAwakeningState(false, 1.0);
        onComplete?.();
      }
    };

    requestAnimationFrame(updateAwakening);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clock.start();
    this.lastFrameTime = performance.now();

    const loop = () => {
      if (!this.isRunning) return;
      this.render();
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  }

  stop() {
    this.isRunning = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  render() {
    const delta = this.clock.getDelta();
    const elapsedTime = this.clock.getElapsedTime();

    const now = performance.now();
    const frameDuration = now - this.lastFrameTime;
    this.lastFrameTime = now;
    if (frameDuration > 45 && this.qualityTier === 'high') {
      this.fpsDropCount++;
      if (this.fpsDropCount > 30) {
        this.setQuality('balanced');
      }
    }

    // 1. Update Autonomous Gaze & Pupil Dynamics
    if (this.gazeController) {
      this.gazeController.update(delta, elapsedTime);
      this.pupilCurrent.copy(this.gazeController.getGazeOffset());
    } else {
      this.pupilCurrent.lerp(this.pupilTarget, 0.08);
    }

    // 2. Flare burst decay
    if (this.flareBurst > 0.001) {
      this.flareBurst *= 0.92;
    } else {
      this.flareBurst = 0.0;
    }

    // 3. Eye breathing modulation and secondary gaze intensity
    const breathPulse = Math.sin(elapsedTime * 1.8) * 0.06;
    const gazeIntensity = this.gazeController ? this.gazeController.getGazeIntensity() : 1.0;
    const currentIntensity = this.isAwakening ? this.eyeIntensity : (1.0 + breathPulse) * gazeIntensity;

    // 4. Update Eye & Corona Shader Uniforms
    const alertPulse = this.gazeController ? this.gazeController.getAlertPulse() : 0.0;
    const dilation = this.gazeController ? this.gazeController.getPupilDilation() : 1.0;

    if (this.eyeMaterial) {
      this.eyeMaterial.uniforms.uTime.value = elapsedTime;
      this.eyeMaterial.uniforms.uPupilOffset.value.copy(this.pupilCurrent);
      this.eyeMaterial.uniforms.uPupilDilation.value = dilation;
      this.eyeMaterial.uniforms.uIntensity.value = currentIntensity;
      this.eyeMaterial.uniforms.uFlareBurst.value = this.flareBurst;
      this.eyeMaterial.uniforms.uAlertPulse.value = alertPulse;
    }
    if (this.eyeCoronaMaterial) {
      this.eyeCoronaMaterial.uniforms.uTime.value = elapsedTime;
      this.eyeCoronaMaterial.uniforms.uIntensity.value = currentIntensity;
      this.eyeCoronaMaterial.uniforms.uFlareBurst.value = this.flareBurst;
      this.eyeCoronaMaterial.uniforms.uAlertPulse.value = alertPulse;
    }

    // 5. Update GPU Particles
    if (this.particleMaterial) {
      this.particleMaterial.uniforms.uTime.value = elapsedTime;
    }

    // 6. Update Smoke Material & Mordor Sky Backdrop
    if (this.smokeMaterial) {
      this.smokeMaterial.uniforms.uTime.value = elapsedTime;
      this.smokeMaterial.uniforms.uEyeIntensity.value = currentIntensity;
      this.smokeMaterial.uniforms.uAlertPulse.value = alertPulse;
      if (this.gazeController) {
        this.smokeMaterial.uniforms.uEyeGazeDir.value.copy(this.gazeController.getGazeDirection3D());
      }
    }
    if (this.terrain) {
      this.terrain.update(elapsedTime, currentIntensity);
    }

    // 7. Update Volumetric Atmospheric Light Rays & Searchlight Beam
    if (this.atmosphericRays) {
      const searchlightMultiplier = this.gazeController ? this.gazeController.getSearchlightMultiplier() : 1.0;
      const beamWidthScale = this.gazeController ? this.gazeController.getSearchlightBeamWidthScale() : 1.0;

      this.atmosphericRays.update(
        elapsedTime,
        currentIntensity,
        this.flareBurst,
        alertPulse,
        this.pupilCurrent,
        searchlightMultiplier,
        beamWidthScale,
        this.reducedMotion
      );
    }

    // 8. Update Post-Processing Uniforms
    if (this.postPass) {
      this.postPass.uniforms.uTime.value = elapsedTime;
    }

    // 9. Update Lighting & Fortress Volcanic Stone Radiance
    const gazeMultiplier = this.gazeController ? this.gazeController.getLightIntensityMultiplier() : 1.0;
    const searchlightMultiplier = this.gazeController ? this.gazeController.getSearchlightMultiplier() : 1.0;
    const gazeDir = this.gazeController ? this.gazeController.getGazeDirection3D() : null;

    if (this.lighting) {
      this.lighting.update(elapsedTime, currentIntensity, this.flareBurst, this.pupilCurrent, gazeMultiplier);
    }
    if (this.fortress) {
      this.fortress.update(elapsedTime, currentIntensity, this.flareBurst, gazeDir, searchlightMultiplier);
    }

    // 10. Update Camera Controller
    if (this.cameraController) {
      this.cameraController.update(elapsedTime, this.reducedMotion);
    }

    // 11. Render through Post-Processing Composer
    if (this.composer && this.qualityTier !== 'low') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  destroy() {
    this.stop();
    this.gazeController?.resetToNeutral();
    this.atmosphericRays?.destroy();
    this.lighting?.destroy();
    this.renderer?.dispose();
    if (this.renderer?.domElement?.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
