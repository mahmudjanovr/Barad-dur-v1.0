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

    if (!this.isWebGLAvailable()) {
      this.showWebGLFallback(container);
      return;
    }

    this.sceneManager = new SceneManager(container);
    this.audioSynth = new AtmosphericAudio();

    this.setupControls();
    this.setupVisibilitySafeguards();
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

    window.addEventListener('keydown', (e) => {
      if (e.target && ['input', 'select', 'textarea'].includes(e.target.tagName?.toLowerCase())) return;

      if (e.key === 'm' || e.key === 'M') {
        audioBtn?.click();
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

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
    window.__baradDurApp = app;
  });
}
