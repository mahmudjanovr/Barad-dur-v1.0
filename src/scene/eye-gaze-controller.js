/**
 * Eye of Sauron — Cinematic Autonomous Gaze & Pupil Dynamics Controller
 *
 * Implements a procedural behavioral director for the Great Eye:
 * - Autonomous searching state machine:
 *     SCANNING: Slow, deliberate sweeps across the plains and skies of Mordor.
 *     INVESTIGATING: Smoothly turns toward a suspicious direction and holds gaze.
 *     ALERT: Infrequent, sharp shift toward an unexpected disturbance.
 *     FOCUSED: Intense, motionless stare locked onto a suspected target.
 *     RELAXING: Gradual release of focus returning to broad surveillance.
 * - Dynamic pupil dilation:
 *     Subtle expansion when suspicious/alert, tight slit contraction when locked/focused.
 * - 3D spherical gaze coordinates with micro-tremor and organic variation.
 * - Seamless blending with user pointer interactions (never overpowering autonomous life).
 * - Zero-allocation frame loop and delta-time clamping for background tab safety.
 */

import * as THREE from 'three';

export const GazeState = {
  SCANNING: 'SCANNING',
  INVESTIGATING: 'INVESTIGATING',
  ALERT: 'ALERT',
  FOCUSED: 'FOCUSED',
  RELAXING: 'RELAXING',
};

export class EyeGazeController {
  constructor(options = {}) {
    this.options = options;

    // State machine
    this.state = GazeState.SCANNING;
    this.stateTimer = 0;
    this.stateDuration = 3.5;

    // Gaze coordinates (normalized: X in [-1, 1], Y in [-1, 1])
    this.currentGaze = new THREE.Vector2(0, 0);
    this.targetGaze = new THREE.Vector2(0, 0);
    this.outputGaze = new THREE.Vector2(0, 0);

    // Dynamic pupil dilation (normalized: 1.0 = baseline feline slit)
    this.currentDilation = 1.0;
    this.targetDilation = 1.0;

    // Alert pulse & secondary energy
    this.alertPulse = 0.0;
    this.targetAlertPulse = 0.0;
    this.gazeIntensity = 1.0;

    // User pointer blending
    this.pointerTarget = new THREE.Vector2(0, 0);
    this.pointerInfluence = 0.0;
    this.lastPointerMoveTime = 0;
    this.pointerActiveDuration = options.pointerTimeout || 2200; // ms
    this.maxPointerWeight = options.maxPointerWeight || 0.35; // Pointer never takes over > 35%

    // Motion settings
    this.reducedMotion = options.reducedMotion || false;
    this.enabled = true;

    // Seed initial gaze target
    this.pickNewTargetForState(this.state);
  }

  setReducedMotion(reduced) {
    this.reducedMotion = reduced;
    if (reduced) {
      this.resetToNeutral();
    }
  }

  resetToNeutral() {
    this.state = GazeState.SCANNING;
    this.stateTimer = 0;
    this.stateDuration = 4.0;
    this.currentGaze.set(0, 0);
    this.targetGaze.set(0, 0);
    this.outputGaze.set(0, 0);
    this.currentDilation = 1.0;
    this.targetDilation = 1.0;
    this.alertPulse = 0.0;
    this.pointerInfluence = 0.0;
  }

  onPointerMove(normalizedX, normalizedY) {
    if (this.reducedMotion) return;
    this.pointerTarget.set(
      THREE.MathUtils.clamp(normalizedX, -1.0, 1.0),
      THREE.MathUtils.clamp(normalizedY, -1.0, 1.0)
    );
    this.lastPointerMoveTime = performance.now();
  }

  onPointerLeave() {
    // Allows influence to decay naturally
    this.lastPointerMoveTime = 0;
  }

  update(delta, elapsedTime) {
    if (!this.enabled) return;

    if (this.reducedMotion) {
      this.outputGaze.set(0, 0);
      this.currentDilation = 1.0;
      this.alertPulse = 0.0;
      return;
    }

    // Tab suspension protection: clamp delta to 100ms
    const safeDelta = Math.min(Math.max(0.0001, delta), 0.1);

    // 1. Advance state timer & handle transitions
    this.stateTimer += safeDelta;
    if (this.stateTimer >= this.stateDuration) {
      this.transitionToNextState();
    }

    // 2. Interpolate gaze toward target with state-specific damping
    const gazeSpeed = this.getGazeSpeedForState();
    const gazeFactor = 1.0 - Math.exp(-gazeSpeed * safeDelta);
    this.currentGaze.x += (this.targetGaze.x - this.currentGaze.x) * gazeFactor;
    this.currentGaze.y += (this.targetGaze.y - this.currentGaze.y) * gazeFactor;

    // 3. Interpolate pupil dilation
    const dilationSpeed = this.getDilationSpeedForState();
    const dilationFactor = 1.0 - Math.exp(-dilationSpeed * safeDelta);
    this.currentDilation += (this.targetDilation - this.currentDilation) * dilationFactor;

    // 4. Decay alert pulse
    if (this.alertPulse > 0.005) {
      this.alertPulse *= Math.exp(-3.5 * safeDelta);
    } else {
      this.alertPulse = 0.0;
    }

    // 5. Update user pointer influence weight (smooth fade in / out)
    const now = performance.now();
    const timeSincePointer = now - this.lastPointerMoveTime;
    const pointerIsActive = timeSincePointer < this.pointerActiveDuration && this.lastPointerMoveTime > 0;
    const targetWeight = pointerIsActive ? this.maxPointerWeight : 0.0;
    const weightFactor = 1.0 - Math.exp(-2.2 * safeDelta);
    this.pointerInfluence += (targetWeight - this.pointerInfluence) * weightFactor;

    // 6. Blend autonomous gaze with pointer offset
    let blendedX = this.currentGaze.x * (1.0 - this.pointerInfluence) + this.pointerTarget.x * this.pointerInfluence;
    let blendedY = this.currentGaze.y * (1.0 - this.pointerInfluence) + this.pointerTarget.y * this.pointerInfluence;

    // 7. Organic micro-tremor / living saccades (subtle physiological vibrations)
    const tremorScale = this.state === GazeState.FOCUSED ? 0.004 : (this.state === GazeState.ALERT ? 0.012 : 0.007);
    const tremorX = Math.sin(elapsedTime * 4.7) * tremorScale;
    const tremorY = Math.cos(elapsedTime * 5.3) * tremorScale * 0.7;

    // 8. Clamp final output within safe visible eyeball bounds
    this.outputGaze.x = THREE.MathUtils.clamp(blendedX + tremorX, -0.92, 0.92);
    this.outputGaze.y = THREE.MathUtils.clamp(blendedY + tremorY, -0.65, 0.65);
  }

  transitionToNextState() {
    this.stateTimer = 0;
    const rand = Math.random();

    let nextState = GazeState.SCANNING;

    switch (this.state) {
      case GazeState.SCANNING:
        if (rand < 0.45) {
          nextState = GazeState.INVESTIGATING;
        } else if (rand < 0.75) {
          nextState = GazeState.SCANNING; // Continue scanning another sector
        } else if (rand < 0.90) {
          nextState = GazeState.ALERT; // Sudden alert twitch
        } else {
          nextState = GazeState.FOCUSED;
        }
        break;

      case GazeState.INVESTIGATING:
        if (rand < 0.45) {
          nextState = GazeState.FOCUSED; // Locks on target
        } else if (rand < 0.75) {
          nextState = GazeState.RELAXING;
        } else if (rand < 0.90) {
          nextState = GazeState.ALERT;
        } else {
          nextState = GazeState.SCANNING;
        }
        break;

      case GazeState.ALERT:
        if (rand < 0.65) {
          nextState = GazeState.FOCUSED; // Settles into focused stare
        } else {
          nextState = GazeState.INVESTIGATING;
        }
        break;

      case GazeState.FOCUSED:
        if (rand < 0.70) {
          nextState = GazeState.RELAXING;
        } else if (rand < 0.90) {
          nextState = GazeState.INVESTIGATING;
        } else {
          nextState = GazeState.ALERT;
        }
        break;

      case GazeState.RELAXING:
      default:
        if (rand < 0.75) {
          nextState = GazeState.SCANNING;
        } else {
          nextState = GazeState.INVESTIGATING;
        }
        break;
    }

    this.state = nextState;
    this.pickNewTargetForState(nextState);
  }

  pickNewTargetForState(state) {
    switch (state) {
      case GazeState.SCANNING: {
        // Slow sweeping search: far left, far right, sky ridge, or landscape
        this.stateDuration = 2.8 + Math.random() * 2.2; // 2.8 - 5.0s
        const sector = Math.random();
        if (sector < 0.35) {
          // Far left landscape
          this.targetGaze.set(-0.50 - Math.random() * 0.35, -0.15 - Math.random() * 0.25);
        } else if (sector < 0.70) {
          // Far right landscape
          this.targetGaze.set(0.50 + Math.random() * 0.35, -0.15 - Math.random() * 0.25);
        } else if (sector < 0.85) {
          // Looking up toward dark sky / mountain silhouettes
          this.targetGaze.set((Math.random() - 0.5) * 0.6, 0.20 + Math.random() * 0.25);
        } else {
          // Central Mordor plain
          this.targetGaze.set((Math.random() - 0.5) * 0.4, -0.10 - Math.random() * 0.20);
        }
        // Baseline dilation with subtle organic variation
        this.targetDilation = 0.96 + Math.random() * 0.08;
        this.gazeIntensity = 1.0;
        break;
      }

      case GazeState.INVESTIGATING: {
        // Smoothly turns toward a suspicious direction and holds gaze
        this.stateDuration = 1.6 + Math.random() * 1.6; // 1.6 - 3.2s
        const side = Math.random() < 0.5 ? -1 : 1;
        this.targetGaze.set(
          side * (0.35 + Math.random() * 0.45),
          (Math.random() - 0.5) * 0.35
        );
        // Slight dilation on suspicion
        this.targetDilation = 1.08 + Math.random() * 0.08;
        this.gazeIntensity = 1.12;
        break;
      }

      case GazeState.ALERT: {
        // Sharp, sudden shift toward unexpected disturbance
        this.stateDuration = 0.9 + Math.random() * 0.9; // 0.9 - 1.8s
        const side = Math.random() < 0.5 ? -1 : 1;
        this.targetGaze.set(
          side * (0.60 + Math.random() * 0.30),
          (Math.random() - 0.5) * 0.50
        );
        // Pupil expands with sudden suspicion
        this.targetDilation = 1.20 + Math.random() * 0.10;
        this.alertPulse = 1.0;
        this.gazeIntensity = 1.25;
        break;
      }

      case GazeState.FOCUSED: {
        // Holds intense, locked stare — pupil contracts to razor slit
        this.stateDuration = 1.4 + Math.random() * 1.4; // 1.4 - 2.8s
        // Tiny offset relative to current target (locks in place)
        this.targetGaze.set(
          this.currentGaze.x + (Math.random() - 0.5) * 0.05,
          this.currentGaze.y + (Math.random() - 0.5) * 0.05
        );
        // Constricts into tight needle slit
        this.targetDilation = 0.74 + Math.random() * 0.08;
        this.gazeIntensity = 1.18;
        break;
      }

      case GazeState.RELAXING: {
        // Gradually returns toward center and relaxed scanning
        this.stateDuration = 1.5 + Math.random() * 1.3; // 1.5 - 2.8s
        this.targetGaze.set(
          this.currentGaze.x * 0.4 + (Math.random() - 0.5) * 0.15,
          this.currentGaze.y * 0.4 + (Math.random() - 0.5) * 0.10
        );
        this.targetDilation = 1.0;
        this.gazeIntensity = 1.0;
        break;
      }
    }
  }

  getGazeSpeedForState() {
    switch (this.state) {
      case GazeState.ALERT:
        return 9.5; // Rapid, sharp snap
      case GazeState.INVESTIGATING:
        return 3.6; // Deliberate, smooth turn
      case GazeState.FOCUSED:
        return 1.4; // Almost motionless
      case GazeState.RELAXING:
        return 2.0; // Gentle ease out
      case GazeState.SCANNING:
      default:
        return 2.2; // Measured scanning speed
    }
  }

  getDilationSpeedForState() {
    switch (this.state) {
      case GazeState.ALERT:
        return 8.0; // Fast pupil widening
      case GazeState.FOCUSED:
        return 4.5; // Firm pupil constriction
      case GazeState.INVESTIGATING:
        return 3.2;
      case GazeState.RELAXING:
      case GazeState.SCANNING:
      default:
        return 2.4; // Organic smooth transition
    }
  }

  getGazeOffset() {
    return this.outputGaze;
  }

  getPupilDilation() {
    return THREE.MathUtils.clamp(this.currentDilation, 0.65, 1.40);
  }

  getAlertPulse() {
    return this.alertPulse;
  }

  getGazeIntensity() {
    return this.gazeIntensity;
  }

  getState() {
    return this.state;
  }
}
