import * as THREE from 'three';

export class CinematicLighting {
  constructor(scene) {
    this.scene = scene;

    this.eyeLight = null;
    this.eyeMantleLight = null;
    this.eyeGazeSpot = null;
    this.eyeGazeTarget = null;
    this.lavaLight = null;
    this.keyLight = null;
    this.fillLight = null;
    this.skyRimLight = null;
    this.crimsonRimLight = null;
    this.ambientLight = null;
    this.lightningLight = null;

    this.isLightning = false;
    this.lightningTimeout = null;

    this.initLights();
    this.scheduleLightning();
  }

  initLights() {
    this.eyeLight = new THREE.PointLight('#ffa032', 380, 165, 1.5);
    this.eyeLight.position.set(0, 177, 12);
    this.eyeLight.castShadow = true;
    this.eyeLight.shadow.mapSize.width = 1024;
    this.eyeLight.shadow.mapSize.height = 1024;
    this.eyeLight.shadow.bias = -0.0015;
    this.scene.add(this.eyeLight);

    this.eyeMantleLight = new THREE.PointLight('#e82e05', 240, 260, 1.3);
    this.eyeMantleLight.position.set(0, 177, 8);
    this.scene.add(this.eyeMantleLight);

    this.eyeGazeTarget = new THREE.Object3D();
    this.eyeGazeTarget.position.set(0, 105, 190);
    this.scene.add(this.eyeGazeTarget);

    this.eyeGazeSpot = new THREE.SpotLight('#ff6808', 405, 340, 0.74, 0.86, 1.2);
    this.eyeGazeSpot.position.set(0, 177, 14);
    this.eyeGazeSpot.target = this.eyeGazeTarget;
    this.scene.add(this.eyeGazeSpot);

    this.lavaLight = new THREE.PointLight('#ff3400', 200, 155, 1.4);
    this.lavaLight.position.set(0, 10, 62);
    this.scene.add(this.lavaLight);

    this.keyLight = new THREE.DirectionalLight('#5e7288', 0.65);
    this.keyLight.position.set(-110, 130, 85);
    this.keyLight.target.position.set(0, 80, 0);
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight('#8a280c', 0.45);
    this.fillLight.position.set(115, 80, 90);
    this.fillLight.target.position.set(0, 70, 0);
    this.scene.add(this.fillLight);
    this.scene.add(this.fillLight.target);

    this.skyRimLight = new THREE.DirectionalLight('#5c708a', 1.8);
    this.skyRimLight.position.set(-175, 150, -50);
    this.scene.add(this.skyRimLight);

    this.crimsonRimLight = new THREE.DirectionalLight('#ad2e0e', 1.6);
    this.crimsonRimLight.position.set(175, 105, -60);
    this.scene.add(this.crimsonRimLight);

    this.ambientLight = new THREE.AmbientLight('#18121d', 0.72);
    this.scene.add(this.ambientLight);

    this.lightningLight = new THREE.DirectionalLight('#ff2a04', 0);
    this.lightningLight.position.set(-120, 180, -80);
    this.scene.add(this.lightningLight);
  }

  update(time, eyeIntensity, flareBurst, gazeOffset = null, gazeMultiplier = 1.0) {
    const flicker = 1.0 + Math.sin(time * 3.8) * 0.05 + Math.cos(time * 7.1) * 0.03;

    const totalCore = 380 * eyeIntensity * flicker * gazeMultiplier + flareBurst * 420;
    this.eyeLight.intensity = Math.max(0, totalCore);

    if (this.eyeMantleLight) {
      const totalMantle = 240 * eyeIntensity * (0.95 + 0.05 * flicker) * gazeMultiplier + flareBurst * 220;
      this.eyeMantleLight.intensity = Math.max(0, totalMantle);
    }

    if (this.eyeGazeSpot && this.eyeGazeTarget) {
      const gx = gazeOffset ? gazeOffset.x : 0;
      const gy = gazeOffset ? gazeOffset.y : 0;
      this.eyeGazeTarget.position.x = gx * 110;
      this.eyeGazeTarget.position.y = 110 + gy * 55;
      this.eyeGazeTarget.position.z = 195;

      const totalSpot = 405 * eyeIntensity * flicker * gazeMultiplier + flareBurst * 428;
      this.eyeGazeSpot.intensity = Math.max(0, totalSpot);
    }

    const lavaPulse = 200 * (0.86 + Math.sin(time * 1.9) * 0.14);
    this.lavaLight.intensity = lavaPulse;
  }

  scheduleLightning() {
    const delay = Math.random() * 16000 + 12000;
    this.lightningTimeout = setTimeout(() => {
      this.triggerLightningFlash();
      this.scheduleLightning();
    }, delay);
  }

  triggerLightningFlash() {
    if (this.isLightning) return;
    this.isLightning = true;

    this.lightningLight.intensity = 1.8;
    this.lightningLight.color.set('#ff3308');

    setTimeout(() => {
      this.lightningLight.intensity = 0.35;
      setTimeout(() => {
        this.lightningLight.intensity = 2.1;
        setTimeout(() => {
          this.lightningLight.intensity = 0;
          this.isLightning = false;
        }, 120);
      }, 55);
    }, 75);
  }

  destroy() {
    if (this.lightningTimeout) clearTimeout(this.lightningTimeout);
  }
}
