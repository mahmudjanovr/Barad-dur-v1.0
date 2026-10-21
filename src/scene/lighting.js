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
    // 1. Concentrated warm light emitted from the Great Eye (Y = 177, Z = 14)
    // Illuminates the inner faces of the twin horns, crown platform, and upper ledges
    this.eyeLight = new THREE.PointLight('#ff720e', 360, 185, 1.4);
    this.eyeLight.position.set(0, 177, 14);
    this.eyeLight.castShadow = true;
    this.eyeLight.shadow.mapSize.width = 1024;
    this.eyeLight.shadow.mapSize.height = 1024;
    this.eyeLight.shadow.bias = -0.0015;
    this.scene.add(this.eyeLight);

    // 2. Localized Molten Underlight from Gorgoroth Lava Channels (Y = 10, Z = 62)
    this.lavaLight = new THREE.PointLight('#ff3400', 200, 155, 1.4);
    this.lavaLight.position.set(0, 10, 62);
    this.scene.add(this.lavaLight);

    // 3. Subtle Cool Ash-Sky Key Light (Angled from upper left-front to chisel buttress facets)
    this.keyLight = new THREE.DirectionalLight('#5e7288', 0.65);
    this.keyLight.position.set(-110, 130, 85);
    this.keyLight.target.position.set(0, 80, 0);
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // 4. Subtle Warm Volcanic Fill Light (Angled from right-front to illuminate recessed walls)
    this.fillLight = new THREE.DirectionalLight('#8a280c', 0.45);
    this.fillLight.position.set(115, 80, 90);
    this.fillLight.target.position.set(0, 70, 0);
    this.scene.add(this.fillLight);
    this.scene.add(this.fillLight.target);

    // 5. Grazing Cold Ash-Sky Back Rim Light (Backlight chiseling left-side outer silhouette)
    this.skyRimLight = new THREE.DirectionalLight('#5c708a', 1.8);
    this.skyRimLight.position.set(-175, 150, -50);
    this.scene.add(this.skyRimLight);

    // 6. Grazing Volcanic Horizon Back Rim Light (Backlight chiseling right-side outer silhouette)
    this.crimsonRimLight = new THREE.DirectionalLight('#ad2e0e', 1.6);
    this.crimsonRimLight.position.set(175, 105, -60);
    this.scene.add(this.crimsonRimLight);

    // 7. Dark Charcoal Ambient Light (Retains deep shadows in crevices while keeping form readable)
    this.ambientLight = new THREE.AmbientLight('#18121d', 0.72);
    this.scene.add(this.ambientLight);

    // 8. Volcanic Heat Lightning Flash
    this.lightningLight = new THREE.DirectionalLight('#ff2a04', 0);
    this.lightningLight.position.set(-120, 180, -80);
    this.scene.add(this.lightningLight);
  }

  update(time, eyeIntensity, flareBurst) {
    // Modulate Eye light with organic turbulent flicker
    const flicker = 1.0 + Math.sin(time * 3.8) * 0.05 + Math.cos(time * 7.1) * 0.03;
    const totalEyeIntensity = 360 * eyeIntensity * flicker + flareBurst * 420;
    this.eyeLight.intensity = Math.max(0, totalEyeIntensity);

    // Modulate lava underlight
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
