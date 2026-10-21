/**
 * Eye of Sauron Controller
 *
 * Coordinates pointer tracking, pupil parallax, breathing luminescence,
 * rotating concentric geometry, and interactive focus states.
 */

export class EyeController {
  constructor(options = {}) {
    this.container = options.container || null;
    this.pupilEl = null;
    this.irisEl = null;
    this.innerGlowEl = null;
    this.outerGlowEl = null;
    this.geomRingsEl = null;
    this.radialRaysEl = null;
    this.flameCoreEl = null;

    // Eye center in screen pixels
    this.eyeCenter = { x: 0, y: 0 };

    // Pointer target and smoothed positions
    this.targetOffset = { x: 0, y: 0 };
    this.currentOffset = { x: 0, y: 0 };

    // Range limits for pupil movement (SVG units)
    this.maxDisplacement = { x: 18, y: 11 };

    // State
    this.isHovered = false;
    this.isAwakening = true;
    this.awakeningProgress = 0; // 0..1
    this.reducedMotion = false;
    this.isActive = true;

    // Animation timing
    this.animId = null;
    this.baseTime = 0;
    this.ringRotation1 = 0;
    this.ringRotation2 = 0;
    this.ringRotation3 = 0;

    this.checkReducedMotion();
  }

  init(domElements) {
    this.pupilEl = domElements.pupil;
    this.irisEl = domElements.iris;
    this.innerGlowEl = domElements.innerGlow;
    this.outerGlowEl = domElements.outerGlow;
    this.geomRingsEl = domElements.geomRings;
    this.radialRaysEl = domElements.radialRays;
    this.flameCoreEl = domElements.flameCore;

    this.updateEyeCenter();
    window.addEventListener('resize', () => this.updateEyeCenter(), { passive: true });

    this.setupPointerListeners();
    this.startLoop();
  }

  checkReducedMotion() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = mq.matches;
      mq.addEventListener?.('change', (e) => {
        this.reducedMotion = e.matches;
        if (this.reducedMotion) {
          this.resetToNeutral();
        }
      });
    }
  }

  updateEyeCenter() {
    if (this.irisEl) {
      const rect = this.irisEl.getBoundingClientRect();
      this.eyeCenter.x = rect.left + rect.width / 2;
      this.eyeCenter.y = rect.top + rect.height / 2;
    } else {
      this.eyeCenter.x = window.innerWidth / 2;
      this.eyeCenter.y = window.innerHeight * 0.28;
    }
  }

  setupPointerListeners() {
    const handleMove = (clientX, clientY) => {
      if (this.reducedMotion || this.isAwakening) return;

      const dx = clientX - this.eyeCenter.x;
      const dy = clientY - this.eyeCenter.y;
      const dist = Math.hypot(dx, dy);

      // Normalized direction vector
      const nx = dist > 0 ? dx / dist : 0;
      const ny = dist > 0 ? dy / dist : 0;

      // Soft non-linear falloff (reaches max displacement smoothly)
      const maxDist = Math.max(window.innerWidth, window.innerHeight) * 0.55;
      const factor = Math.min(1.0, Math.pow(dist / maxDist, 0.75));

      this.targetOffset.x = nx * this.maxDisplacement.x * factor;
      this.targetOffset.y = ny * this.maxDisplacement.y * factor;
    };

    window.addEventListener('mousemove', (e) => {
      handleMove(e.clientX, e.clientY);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    // When mouse leaves window, gaze gently re-centers
    document.addEventListener('mouseleave', () => {
      this.targetOffset.x = 0;
      this.targetOffset.y = 0;
    });
  }

  setAwakeningState(isAwakening, progress = 1) {
    this.isAwakening = isAwakening;
    this.awakeningProgress = progress;
  }

  resetToNeutral() {
    this.targetOffset.x = 0;
    this.targetOffset.y = 0;
    this.currentOffset.x = 0;
    this.currentOffset.y = 0;

    if (this.pupilEl) {
      this.pupilEl.setAttribute('transform', 'translate(0, 0)');
    }
  }

  startLoop() {
    this.isActive = true;
    const animate = (time) => {
      if (!this.isActive) return;
      this.update(time);
      this.animId = requestAnimationFrame(animate);
    };
    this.animId = requestAnimationFrame(animate);
  }

  stopLoop() {
    this.isActive = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  update(time) {
    if (this.reducedMotion) return;

    // 1. Smooth interpolation (lerp) towards target pointer offset
    const lerpSpeed = 0.085;
    this.currentOffset.x += (this.targetOffset.x - this.currentOffset.x) * lerpSpeed;
    this.currentOffset.y += (this.targetOffset.y - this.currentOffset.y) * lerpSpeed;

    // 2. Breathing and organic micro-flicker calculation
    const breathPeriod = time * 0.0016; // ~3.9s breathing cycle
    const breathPulse = Math.sin(breathPeriod) * 0.08;
    const microFlicker = (Math.sin(time * 0.023) + Math.cos(time * 0.041)) * 0.025;
    const intensity = Math.max(0.75, 1.0 + breathPulse + microFlicker);

    // 3. Apply pupil displacement and parallax rotation
    if (this.pupilEl) {
      const px = this.currentOffset.x;
      const py = this.currentOffset.y;
      const tilt = px * 0.6; // Slight cat-slit angle adjustment
      this.pupilEl.setAttribute(
        'transform',
        `translate(${px.toFixed(2)}, ${py.toFixed(2)}) rotate(${tilt.toFixed(1)}, 500, 220)`
      );
    }

    // 4. Parallax on inner flame core (moves slightly with pupil for depth)
    if (this.flameCoreEl) {
      const cx = this.currentOffset.x * 0.35;
      const cy = this.currentOffset.y * 0.35;
      this.flameCoreEl.setAttribute('transform', `translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`);
    }

    // 5. Rotate geometric rings (CodePen 1 MenSeb inspiration)
    if (this.geomRingsEl) {
      this.ringRotation1 = (time * 0.008) % 360;
      this.ringRotation2 = -(time * 0.012) % 360;
      this.ringRotation3 = (time * 0.018) % 360;

      const r1 = this.geomRingsEl.querySelector('.ring-outer');
      const r2 = this.geomRingsEl.querySelector('.ring-mid');
      const r3 = this.geomRingsEl.querySelector('.ring-inner');

      if (r1) r1.setAttribute('transform', `rotate(${this.ringRotation1.toFixed(2)}, 500, 220)`);
      if (r2) r2.setAttribute('transform', `rotate(${this.ringRotation2.toFixed(2)}, 500, 220)`);
      if (r3) r3.setAttribute('transform', `rotate(${this.ringRotation3.toFixed(2)}, 500, 220)`);
    }

    // 6. Rotate and modulate radial rays
    if (this.radialRaysEl) {
      const rayRot = (time * 0.005) % 360;
      this.radialRaysEl.setAttribute('transform', `rotate(${rayRot.toFixed(2)}, 500, 220)`);
      this.radialRaysEl.style.opacity = (0.75 + breathPulse * 1.5).toFixed(2);
    }

    // 7. Modulate inner & outer glow intensity
    if (this.innerGlowEl) {
      this.innerGlowEl.style.opacity = intensity.toFixed(2);
    }
    if (this.outerGlowEl) {
      this.outerGlowEl.style.transform = `scale(${(1.0 + breathPulse * 0.8).toFixed(3)})`;
    }
  }

  triggerFlare() {
    if (this.reducedMotion) return;
    if (this.outerGlowEl) {
      this.outerGlowEl.classList.remove('eye-flare-burst');
      // Trigger reflow
      void this.outerGlowEl.offsetWidth;
      this.outerGlowEl.classList.add('eye-flare-burst');
    }
  }
}
