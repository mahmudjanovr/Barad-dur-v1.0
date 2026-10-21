/**
 * Atmosphere & Awakening Sequence Controller
 *
 * Drives ambient volcanic lighting, distant atmospheric heat lightning,
 * and the cinematic awakening introduction of Barad-dûr and the Eye of Sauron.
 */

export class AtmosphereController {
  constructor(options = {}) {
    this.skyBgEl = options.skyBg || null;
    this.towerEl = options.tower || null;
    this.eyeEl = options.eye || null;
    this.vignetteEl = options.vignette || null;
    this.fissuresEl = options.fissures || null;
    this.particleEngine = options.particleEngine || null;
    this.eyeController = options.eyeController || null;

    this.isAwakening = true;
    this.awakeningTimeout = null;
    this.lightningTimeout = null;
    this.reducedMotion = false;

    this.checkReducedMotion();
  }

  checkReducedMotion() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = mq.matches;
      mq.addEventListener?.('change', (e) => {
        this.reducedMotion = e.matches;
      });
    }
  }

  init() {
    if (this.reducedMotion) {
      this.skipAwakening();
      return;
    }

    this.startAwakeningSequence();
    this.scheduleDistantLightning();
  }

  startAwakeningSequence() {
    if (this.reducedMotion) {
      this.skipAwakening();
      return;
    }

    const scene = document.getElementById('scene-wrapper');
    if (scene) {
      scene.classList.add('is-awakening');
      scene.classList.remove('is-awakened');
    }

    // Set particle engine to low ember drift initially
    if (this.particleEngine) {
      this.particleEngine.setSpawnRate(0.6);
    }
    if (this.eyeController) {
      this.eyeController.setAwakeningState(true, 0);
    }

    // Phase 1: Tower emergence from shadow (0.6s)
    setTimeout(() => {
      if (scene) scene.classList.add('awake-stage-1');
    }, 600);

    // Phase 2: Lava fissures ignite along the basalt keep (1.8s)
    setTimeout(() => {
      if (scene) scene.classList.add('awake-stage-2');
      if (this.particleEngine) {
        this.particleEngine.setSpawnRate(1.6);
      }
    }, 1800);

    // Phase 3: Summit spark and explosive Eye ignition (3.2s)
    setTimeout(() => {
      if (scene) scene.classList.add('awake-stage-3');
      if (this.particleEngine) {
        this.particleEngine.burst(50);
        this.particleEngine.setSpawnRate(2.8);
      }
      if (this.eyeController) {
        this.eyeController.triggerFlare();
      }
    }, 3200);

    // Phase 4: Final transition to continuous living ambient state (4.6s)
    this.awakeningTimeout = setTimeout(() => {
      if (scene) {
        scene.classList.remove('is-awakening');
        scene.classList.add('is-awakened');
      }
      this.isAwakening = false;
      if (this.eyeController) {
        this.eyeController.setAwakeningState(false, 1);
      }
      if (this.particleEngine) {
        this.particleEngine.setSpawnRate(2.2);
      }
    }, 4600);
  }

  skipAwakening() {
    if (this.awakeningTimeout) clearTimeout(this.awakeningTimeout);
    this.isAwakening = false;

    const scene = document.getElementById('scene-wrapper');
    if (scene) {
      scene.classList.remove('is-awakening', 'awake-stage-1', 'awake-stage-2', 'awake-stage-3');
      scene.classList.add('is-awakened');
    }
    if (this.eyeController) {
      this.eyeController.setAwakeningState(false, 1);
    }
    if (this.particleEngine) {
      this.particleEngine.setSpawnRate(2.0);
    }
  }

  replayAwakening() {
    if (this.awakeningTimeout) clearTimeout(this.awakeningTimeout);
    const scene = document.getElementById('scene-wrapper');
    if (scene) {
      scene.classList.remove('is-awakened', 'awake-stage-1', 'awake-stage-2', 'awake-stage-3');
    }
    this.isAwakening = true;
    this.startAwakeningSequence();
  }

  scheduleDistantLightning() {
    if (this.reducedMotion) return;

    // Distant volcanic flare in the Gorgoroth sky every 14 to 28 seconds
    const delay = Math.random() * 14000 + 14000;
    this.lightningTimeout = setTimeout(() => {
      this.triggerVolcanicFlare();
      this.scheduleDistantLightning();
    }, delay);
  }

  triggerVolcanicFlare() {
    if (this.isAwakening || this.reducedMotion) return;

    const sky = document.getElementById('sky-lightning-layer');
    if (!sky) return;

    sky.classList.add('flash-active');
    setTimeout(() => {
      sky.classList.remove('flash-active');
    }, 450);
  }

  destroy() {
    if (this.awakeningTimeout) clearTimeout(this.awakeningTimeout);
    if (this.lightningTimeout) clearTimeout(this.lightningTimeout);
  }
}
