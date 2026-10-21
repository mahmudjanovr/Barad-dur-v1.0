/**
 * Cinematic Lighting Rig for Barad-dûr & The Eye of Sauron
 *
 * Implements restrained, physically motivated dark-fantasy lighting:
 * - Strong, localized golden-orange illumination from the Great Eye at Y = 172
 * - Localized red-orange magma underlight from Gorgoroth lava fissures at Y = 10
 * - Subtle cold ash-sky directional key light to chisel left-side basalt ridges
 * - Warm volcanic horizon bounce light on right-side buttresses
 * - Deep shadows preserving architectural crevices
 */

import * as THREE from 'three';

export class CinematicLighting {
  constructor(scene) {
    this.scene = scene;

    this.eyeLight = null;
    this.lavaLight = null;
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
    // 1. Concentrated warm light emitted from the Great Eye (Y = 177, Z = 18)
    // Illuminates the inner faces of the twin horns, crown talons, and upper ledges
    this.eyeLight = new THREE.PointLight('#ff6e0c', 310, 175, 1.45);
    this.eyeLight.position.set(0, 177, 18);
    this.eyeLight.castShadow = true;
    this.eyeLight.shadow.mapSize.width = 1024;
    this.eyeLight.shadow.mapSize.height = 1024;
    this.eyeLight.shadow.bias = -0.0015;
    this.scene.add(this.eyeLight);

    // 2. Localized Molten Underlight from Gorgoroth Lava Channels (Y = 8, Z = 62)
    this.lavaLight = new THREE.PointLight('#ff2e00', 180, 150, 1.4);
    this.lavaLight.position.set(0, 8, 62);
    this.scene.add(this.lavaLight);

    // 3. Grazing Cold Ash-Sky Rim Light (Backlight chiseling left-side basalt ridges)
    this.skyRimLight = new THREE.DirectionalLight('#5c708a', 1.8);
    this.skyRimLight.position.set(-165, 140, -45);
    this.scene.add(this.skyRimLight);

    // 4. Grazing Volcanic Horizon Rim Light (Backlight chiseling right-side buttress blades)
    this.crimsonRimLight = new THREE.DirectionalLight('#a82e0e', 1.6);
    this.crimsonRimLight.position.set(165, 95, -55);
    this.scene.add(this.crimsonRimLight);

    // 5. Minimal Dark Charcoal Ambient Light (Retains deep shadows in crevices)
    this.ambientLight = new THREE.AmbientLight('#16111a', 0.72);
    this.scene.add(this.ambientLight);

    // 6. Volcanic Heat Lightning Flash
    this.lightningLight = new THREE.DirectionalLight('#ff2a04', 0);
    this.lightningLight.position.set(-120, 180, -80);
    this.scene.add(this.lightningLight);
  }

  update(time, eyeIntensity, flareBurst) {
    // Modulate Eye light with organic turbulent flicker
    const flicker = 1.0 + Math.sin(time * 3.8) * 0.05 + Math.cos(time * 7.1) * 0.03;
    const totalEyeIntensity = 310 * eyeIntensity * flicker + flareBurst * 380;
    this.eyeLight.intensity = Math.max(0, totalEyeIntensity);

    // Modulate lava underlight
    const lavaPulse = 180 * (0.86 + Math.sin(time * 1.9) * 0.14);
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
