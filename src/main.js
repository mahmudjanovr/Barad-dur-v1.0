/**
 * Master Application Entry Point — Barad-dûr & The Eye of Sauron 3D
 */

import { SceneManager } from './scene/scene-manager.js';
import { AtmosphericAudio } from './audio/atmospheric-audio.js';

export class App {
  constructor() {
    this.sceneManager = null;
    this.audioSynth = null;
    this.isPaused = false;
  }

  init() {
    const container = document.getElementById('webgl-container');
    if (!container) return;

    // Check WebGL support
    if (!this.isWebGLAvailable()) {
      this.showWebGLFallback(container);
      return;
    }

    // 1. Initialize Scene Manager
    this.sceneManager = new SceneManager(container, {
      quality: 'balanced',
    });

    // 2. Initialize Audio Synthesizer
    this.audioSynth = new AtmosphericAudio();

    // 3. Connect UI Controls
    this.setupControls();

    // 4. Tab Visibility Safeguards
    this.setupVisibilitySafeguards();

    // 5. Trigger Cinematic Awakening
    this.sceneManager.startAwakeningSequence(() => {
      const sceneWrapper = document.getElementById('scene-wrapper');
      sceneWrapper?.classList.remove('is-awakening');
      sceneWrapper?.classList.add('is-awakened');
    });
  }

  isWebGLAvailable() {
    try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch {
      return false;
    }
  }

  showWebGLFallback(container) {
    container.innerHTML = `
      <div class="webgl-fallback-card">
        <h2>Grafik Dvigatelini Yuklab Boʻlmadi</h2>
        <p>Ushbu kinematik 3D tajriba uchun WebGL apparat tezlashuvi zarur. Iltimos, brauzeringizda WebGL yoqilganligini tekshiring.</p>
      </div>
    `;
  }

  setupControls() {
    const sceneWrapper = document.getElementById('scene-wrapper');

    // Replay Awakening
    const replayBtn = document.getElementById('btn-replay');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        sceneWrapper?.classList.remove('is-awakened');
        sceneWrapper?.classList.add('is-awakening');
        this.sceneManager?.startAwakeningSequence(() => {
          sceneWrapper?.classList.remove('is-awakening');
          sceneWrapper?.classList.add('is-awakened');
        });
      });
    }

    // Audio Toggle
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

    // Fullscreen Toggle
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

    // Quality Selector Dropdown
    const qualitySelect = document.getElementById('select-quality');
    if (qualitySelect) {
      qualitySelect.addEventListener('change', (e) => {
        const tier = e.target.value;
        this.sceneManager?.setQuality(tier);
      });
    }

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target && ['input', 'select', 'textarea'].includes(e.target.tagName?.toLowerCase())) return;

      if (e.key === 'f' || e.key === 'F') {
        fsBtn?.click();
      } else if (e.key === 'm' || e.key === 'M') {
        audioBtn?.click();
      } else if (e.key === 'r' || e.key === 'R') {
        replayBtn?.click();
      } else if (e.key === '1') {
        if (qualitySelect) qualitySelect.value = 'low';
        this.sceneManager?.setQuality('low');
      } else if (e.key === '2') {
        if (qualitySelect) qualitySelect.value = 'balanced';
        this.sceneManager?.setQuality('balanced');
      } else if (e.key === '3') {
        if (qualitySelect) qualitySelect.value = 'high';
        this.sceneManager?.setQuality('high');
      }
    });
  }

  setupVisibilitySafeguards() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.isPaused = true;
        this.sceneManager?.stop();
      } else {
        this.isPaused = false;
        this.sceneManager?.start();
      }
    });
  }

  destroy() {
    this.sceneManager?.destroy();
  }
}

// Bootstrap on DOM ready
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
    window.__baradDurApp = app;
  });
}
