/**
 * Main application coordinator for Barad-dûr & The Eye of Sauron
 */

import { ParticleEngine } from './particle-engine.js';
import { EyeController } from './eye-controller.js';
import { AtmosphereController } from './atmosphere-controller.js';
import { AtmosphericAudio } from './sound-effects.js';

export class BaradDurApp {
  constructor() {
    this.particleEngine = null;
    this.eyeController = null;
    this.atmosphereController = null;
    this.audioSynth = null;
    this.isPaused = false;
  }

  init() {
    // 1. Initialize Canvas 2D Particle Engine
    const canvas = document.getElementById('ember-canvas');
    if (canvas) {
      this.particleEngine = new ParticleEngine({ maxParticles: 160 });
      this.particleEngine.init(canvas);
      this.particleEngine.start();
    }

    // 2. Initialize Eye Controller with DOM elements
    const eyeAssembly = document.getElementById('eye-assembly');
    if (eyeAssembly) {
      this.eyeController = new EyeController({ container: eyeAssembly });
      this.eyeController.init({
        pupil: document.getElementById('eye-pupil-container'),
        iris: document.getElementById('eye-iris-boundary'),
        innerGlow: document.getElementById('eye-core-incandescent'),
        outerGlow: document.getElementById('eye-ambient-glow'),
        geomRings: document.getElementById('eye-geometric-rings'),
        radialRays: document.getElementById('eye-radial-rays'),
        flameCoreEl: document.getElementById('eye-flame-envelope'),
      });
    }

    // 3. Initialize Atmosphere & Awakening Sequence
    this.atmosphereController = new AtmosphereController({
      particleEngine: this.particleEngine,
      eyeController: this.eyeController,
    });
    this.atmosphereController.init();

    // 4. Initialize Procedural Audio Synth
    this.audioSynth = new AtmosphericAudio();

    // 5. Connect UI Interactions
    this.setupInteractions();

    // 6. Connect Tab Visibility Safeties
    this.setupVisibilitySafeguards();
  }

  setupInteractions() {
    // Click on Eye triggers fiery flare burst
    const eyeAssembly = document.getElementById('eye-assembly');
    if (eyeAssembly) {
      eyeAssembly.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.eyeController) this.eyeController.triggerFlare();
        if (this.particleEngine) this.particleEngine.burst(45);
      });
    }

    // Fullscreen toggle button
    const fsBtn = document.getElementById('btn-fullscreen');
    if (fsBtn) {
      fsBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
    }

    // Audio toggle button
    const audioBtn = document.getElementById('btn-audio');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        const isPlaying = this.audioSynth.toggle();
        audioBtn.setAttribute('aria-pressed', String(isPlaying));
        const label = audioBtn.querySelector('.btn-label');
        if (label) {
          label.textContent = isPlaying ? 'Ovoz: Yoqiq' : 'Ovoz: Oʻchiq';
        }
      });
    }

    // Replay awakening button
    const replayBtn = document.getElementById('btn-replay');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        if (this.atmosphereController) {
          this.atmosphereController.replayAwakening();
        }
      });
    }

    // Keyboard shortcuts: 'F' = Fullscreen, 'M' = Mute/Unmute, 'R' = Replay Awakening
    window.addEventListener('keydown', (e) => {
      if (e.target && ['input', 'textarea'].includes(e.target.tagName?.toLowerCase())) return;

      if (e.key === 'f' || e.key === 'F') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      } else if (e.key === 'm' || e.key === 'M') {
        audioBtn?.click();
      } else if (e.key === 'r' || e.key === 'R') {
        replayBtn?.click();
      }
    });
  }

  setupVisibilitySafeguards() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.isPaused = true;
        this.particleEngine?.stop();
        this.eyeController?.stopLoop();
      } else {
        this.isPaused = false;
        this.particleEngine?.start();
        this.eyeController?.startLoop();
      }
    });
  }

  destroy() {
    this.particleEngine?.stop();
    this.eyeController?.stopLoop();
    this.atmosphereController?.destroy();
  }
}

// Auto-boot on DOMContentLoaded
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    const app = new BaradDurApp();
    app.init();
    window.__baradDurApp = app;
  });
}
