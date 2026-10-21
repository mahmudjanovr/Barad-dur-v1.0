

import * as THREE from 'three';

export class CinematicCameraController {
  constructor(camera, options = {}) {
    this.camera = camera;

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

    this.setupPointerListeners();
  }

  setupPointerListeners() {
    window.addEventListener('mousemove', (e) => {
      if (e.clientX === 0 && e.clientY === 0) return;
      this.targetPointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.targetPointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      this.targetPointer.x = 0;
      this.targetPointer.y = 0;
    });
  }

  update(time, reducedMotion = false) {
    if (reducedMotion) {
      this.camera.position.copy(this.basePosition);
      this.camera.lookAt(this.baseTarget);
      return;
    }

    this.pointerNormalized.x += (this.targetPointer.x - this.pointerNormalized.x) * 0.04;
    this.pointerNormalized.y += (this.targetPointer.y - this.pointerNormalized.y) * 0.04;

    const driftX = Math.sin(time * 0.12) * 1.5;
    const driftY = Math.cos(time * 0.09) * 0.8;

    const parallaxX = this.pointerNormalized.x * 2.2;
    const parallaxY = this.pointerNormalized.y * 1.2;

    const desiredPos = new THREE.Vector3(
      this.basePosition.x + driftX + parallaxX,
      this.basePosition.y + driftY + parallaxY,
      this.basePosition.z
    );

    const desiredTarget = new THREE.Vector3(
      this.baseTarget.x + parallaxX * 0.12,
      this.baseTarget.y + parallaxY * 0.12,
      this.baseTarget.z
    );

    this.currentPosition.lerp(desiredPos, 0.06);
    this.currentTarget.lerp(desiredTarget, 0.06);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentTarget);
  }
}
