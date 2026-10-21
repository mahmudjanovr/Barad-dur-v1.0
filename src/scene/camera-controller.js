/**
 * Cinematic Perspective Camera Controller
 *
 * Implements a balanced, elevated dark-fantasy composition:
 * - Camera positioned at (0, 98, 272) looking at mid-tower (0, 122, 0) with FOV 42°
 * - Elevated vantage point reveals the full architectural mass, stepped battlements,
 *   and flying buttresses without extreme vertical foreshortening or cone distortion
 * - Places the Great Eye (Y = 177) and Summit Horns (Y = 209) in the upper third
 * - Restrained pointer parallax (2.2 horizontal, 1.2 vertical) prevents disorienting tilting
 * - Configurable options allow easy tuning of base coordinates
 */

import * as THREE from 'three';

export class CinematicCameraController {
  constructor(camera, options = {}) {
    this.camera = camera;

    // Balanced cinematic framing: elevated viewpoint showing full architectural body
    this.basePosition = new THREE.Vector3(
      options.x ?? -24,
      options.y ?? 114,
      options.z ?? 318
    );
    this.baseTarget = new THREE.Vector3(
      options.targetX ?? 0,
      options.targetY ?? 102,
      options.targetZ ?? 0
    );

    this.currentPosition = this.basePosition.clone();
    this.currentTarget = this.baseTarget.clone();

    this.pointerNormalized = { x: 0, y: 0 };
    this.targetPointer = { x: 0, y: 0 };

    this.isAwakening = true;
    this.awakeningProgress = 0; // 0..1

    this.setupPointerListeners();
  }

  setupPointerListeners() {
    window.addEventListener('mousemove', (e) => {
      // Guard against synthetic initial (0, 0) events on headless / page load
      if (e.clientX === 0 && e.clientY === 0) return;
      this.targetPointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.targetPointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      this.targetPointer.x = 0;
      this.targetPointer.y = 0;
    });
  }

  setAwakeningState(isAwakening, progress = 1) {
    this.isAwakening = isAwakening;
    this.awakeningProgress = progress;
  }

  update(time, reducedMotion = false) {
    if (reducedMotion) {
      this.camera.position.copy(this.basePosition);
      this.camera.lookAt(this.baseTarget);
      return;
    }

    // 1. Smooth pointer damping (lerp)
    this.pointerNormalized.x += (this.targetPointer.x - this.pointerNormalized.x) * 0.04;
    this.pointerNormalized.y += (this.targetPointer.y - this.pointerNormalized.y) * 0.04;

    // 2. Slow, dignified ambient cinematic drift
    const driftX = Math.sin(time * 0.12) * 1.5;
    const driftY = Math.cos(time * 0.09) * 0.8;

    // 3. Restrained pointer parallax (stable, subtle depth cues without distortion)
    const parallaxX = this.pointerNormalized.x * 2.2;
    const parallaxY = this.pointerNormalized.y * 1.2;

    // 4. Awakening camera push-in
    let awakeningYOffset = 0;
    let awakeningZOffset = 0;
    if (this.isAwakening) {
      const t = this.awakeningProgress; // 0..1
      awakeningYOffset = (1.0 - t) * -8.0;
      awakeningZOffset = (1.0 - t) * 18.0;
    }

    // Desired camera position
    const desiredPos = new THREE.Vector3(
      this.basePosition.x + driftX + parallaxX,
      this.basePosition.y + driftY + parallaxY + awakeningYOffset,
      this.basePosition.z + awakeningZOffset
    );

    // Desired lookAt target
    const desiredTarget = new THREE.Vector3(
      this.baseTarget.x + parallaxX * 0.12,
      this.baseTarget.y + parallaxY * 0.12 + (1.0 - this.awakeningProgress) * -5.0,
      this.baseTarget.z
    );

    // Smooth interpolation
    this.currentPosition.lerp(desiredPos, 0.06);
    this.currentTarget.lerp(desiredTarget, 0.06);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentTarget);
  }
}
