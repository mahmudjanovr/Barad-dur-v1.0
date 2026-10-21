/**
 * Cinematic Perspective Camera Controller
 *
 * Implements a deliberate low-angle dark-fantasy composition:
 * - Camera positioned at (0, 52, 245) looking up at (0, 108, 0)
 * - Grounds the colossal volcanic base of Barad-dûr in the Gorgoroth plain
 * - Places the Great Eye (Y = 172) and Summit Crown at the upper third
 * - Preserves ample negative space above the twin horns (Y = 205) for fire & clouds
 */

import * as THREE from 'three';

export class CinematicCameraController {
  constructor(camera) {
    this.camera = camera;

    // Deliberate low-angle monumental framing
    this.basePosition = new THREE.Vector3(0, 52, 245);
    this.baseTarget = new THREE.Vector3(0, 108, 0);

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
    const driftX = Math.sin(time * 0.14) * 2.2;
    const driftY = Math.cos(time * 0.11) * 1.2;

    // 3. Restrained pointer parallax
    const parallaxX = this.pointerNormalized.x * 5.0;
    const parallaxY = this.pointerNormalized.y * 2.8;

    // 4. Awakening camera push-in
    let awakeningYOffset = 0;
    let awakeningZOffset = 0;
    if (this.isAwakening) {
      const t = this.awakeningProgress; // 0..1
      awakeningYOffset = (1.0 - t) * -14.0;
      awakeningZOffset = (1.0 - t) * 28.0;
    }

    // Desired camera position
    const desiredPos = new THREE.Vector3(
      this.basePosition.x + driftX + parallaxX,
      this.basePosition.y + driftY + parallaxY + awakeningYOffset,
      this.basePosition.z + awakeningZOffset
    );

    // Desired lookAt target
    const desiredTarget = new THREE.Vector3(
      this.baseTarget.x + parallaxX * 0.3,
      this.baseTarget.y + parallaxY * 0.3 + (1.0 - this.awakeningProgress) * -8.0,
      this.baseTarget.z
    );

    // Smooth interpolation
    this.currentPosition.lerp(desiredPos, 0.06);
    this.currentTarget.lerp(desiredTarget, 0.06);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentTarget);
  }
}
