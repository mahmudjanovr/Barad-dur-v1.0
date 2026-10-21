/**
 * Cinematic Lighting Rig for Barad-dûr & The Eye of Sauron
 *
 * Implements restrained, physically motivated dark-fantasy lighting:
 * - High-intensity incandescent point illumination from the Great Eye at Y = 177
 * - Localized red-orange magma underlight from Gorgoroth lava channels at Y = 10
 * - Subtle high-angle cold ash-sky key light from the left-front, revealing architectural facets & buttress relief
 * - Warm volcanic bounce fill light from the right-front, catching recessed walls and battlements
 * - Dual rear rim backlights chiseling the colossal silhouette against the stormy Mordor sky
 * - Atmospheric dark ambient floor preserving deep shadows in crevices without losing form
 */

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
    // 1. Concentrated Incandescent Core Light from the Great Eye (Y = 177, Z = 12)
    // Illuminates the inner faces of the twin horns, crown shelf, and upper spire facets
    this.eyeLight = new THREE.PointLight('#ffa032', 380, 165, 1.5);
    this.eyeLight.position.set(0, 177, 12);
    this.eyeLight.castShadow = true;
    this.eyeLight.shadow.mapSize.width = 1024;
    this.eyeLight.shadow.mapSize.height = 1024;
    this.eyeLight.shadow.bias = -0.0015;
    this.scene.add(this.eyeLight);

    // 2. Deep Blood-Crimson Flame Mantle Glow (Y = 177, Z = 8)
    // Bathes the upper keep and surrounding cloud atmosphere in rich volcanic red-orange heat
    this.eyeMantleLight = new THREE.PointLight('#e82e05', 240, 260, 1.3);
    this.eyeMantleLight.position.set(0, 177, 8);
    this.scene.add(this.eyeMantleLight);

    // 3. Directional Gaze Spotlight — Sweeps softly in the direction of the Eye's gaze
    this.eyeGazeTarget = new THREE.Object3D();
    this.eyeGazeTarget.position.set(0, 105, 190);
    this.scene.add(this.eyeGazeTarget);

    this.eyeGazeSpot = new THREE.SpotLight('#ff6808', 340, 340, 0.72, 0.85, 1.2);
    this.eyeGazeSpot.position.set(0, 177, 14);
    this.eyeGazeSpot.target = this.eyeGazeTarget;
    this.scene.add(this.eyeGazeSpot);

    // 4. Localized Molten Underlight from Gorgoroth Lava Channels (Y = 10, Z = 62)
    this.lavaLight = new THREE.PointLight('#ff3400', 200, 155, 1.4);
    this.lavaLight.position.set(0, 10, 62);
    this.scene.add(this.lavaLight);

    // 5. Subtle Cool Ash-Sky Key Light (Angled from upper left-front to chisel buttress facets)
    this.keyLight = new THREE.DirectionalLight('#5e7288', 0.65);
    this.keyLight.position.set(-110, 130, 85);
    this.keyLight.target.position.set(0, 80, 0);
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // 6. Subtle Warm Volcanic Fill Light (Angled from right-front to illuminate recessed walls)
    this.fillLight = new THREE.DirectionalLight('#8a280c', 0.45);
    this.fillLight.position.set(115, 80, 90);
    this.fillLight.target.position.set(0, 70, 0);
    this.scene.add(this.fillLight);
    this.scene.add(this.fillLight.target);

    // 7. Grazing Cold Ash-Sky Back Rim Light (Backlight chiseling left-side outer silhouette)
    this.skyRimLight = new THREE.DirectionalLight('#5c708a', 1.8);
    this.skyRimLight.position.set(-175, 150, -50);
    this.scene.add(this.skyRimLight);

    // 8. Grazing Volcanic Horizon Back Rim Light (Backlight chiseling right-side outer silhouette)
    this.crimsonRimLight = new THREE.DirectionalLight('#ad2e0e', 1.6);
    this.crimsonRimLight.position.set(175, 105, -60);
    this.scene.add(this.crimsonRimLight);

    // 9. Dark Charcoal Ambient Light (Retains deep shadows in crevices while keeping form readable)
    this.ambientLight = new THREE.AmbientLight('#18121d', 0.72);
    this.scene.add(this.ambientLight);

    // 10. Volcanic Heat Lightning Flash
    this.lightningLight = new THREE.DirectionalLight('#ff2a04', 0);
    this.lightningLight.position.set(-120, 180, -80);
    this.scene.add(this.lightningLight);
  }

  update(time, eyeIntensity, flareBurst, gazeOffset = null, gazeMultiplier = 1.0) {
    // Modulate Eye light with organic turbulent flicker
    const flicker = 1.0 + Math.sin(time * 3.8) * 0.05 + Math.cos(time * 7.1) * 0.03;

    // 1. Core incandescent point light
    const totalCore = 380 * eyeIntensity * flicker * gazeMultiplier + flareBurst * 420;
    this.eyeLight.intensity = Math.max(0, totalCore);

    // 2. Crimson mantle glow
    if (this.eyeMantleLight) {
      const totalMantle = 240 * eyeIntensity * (0.95 + 0.05 * flicker) * gazeMultiplier + flareBurst * 220;
      this.eyeMantleLight.intensity = Math.max(0, totalMantle);
    }

    // 3. Directional gaze spotlight tracking the eye's attention
    if (this.eyeGazeSpot && this.eyeGazeTarget) {
      const gx = gazeOffset ? gazeOffset.x : 0;
      const gy = gazeOffset ? gazeOffset.y : 0;
      this.eyeGazeTarget.position.x = gx * 110;
      this.eyeGazeTarget.position.y = 110 + gy * 55;
      this.eyeGazeTarget.position.z = 195;

      const totalSpot = 340 * eyeIntensity * flicker * gazeMultiplier + flareBurst * 360;
      this.eyeGazeSpot.intensity = Math.max(0, totalSpot);
    }

    // 4. Modulate lava underlight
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
