/**
 * Eye of Sauron — Cinematic Autonomous Gaze & Pupil Dynamics Controller
 *
 * Implements an intelligent, suspicious procedural behavioral director:
 * - Multi-Sector Surveillance State Machine:
 *     SCANNING: Heavy, deliberate searching sweeps across Mordor with natural intermediate pauses.
 *     INVESTIGATING: Anticipates, accelerates, and decelerates toward a suspicious sector.
 *     ALERT: Rapid snap with elastic settling overshoot and intense dilation.
 *     FOCUSED: Motionless tense stare with tiny analytical micro-fixations.
 *     RELAXING: Dignified release of focus returning to broad surveillance.
 * - Dynamic pupil dilation:
 *     Subtle expansion during suspicion/alert, razor slit contraction during focused lock.
 * - 3D Spherical Gaze & Direction Vector:
 *     Calculates world-space gaze vector to direct dynamic scene lighting and atmospheric rays.
 * - Pointer Interaction Blending:
 *     Blends user mouse movement gracefully without overpowering autonomous life.
 * - Zero allocations in frame loop & tab suspension safeguards.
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
    this.stateDuration = 3.8;

    // Sub-stage for multi-stage scanning
    this.scanSubStage = 0;
    this.scanWaypoints = [];
    this.waypointIndex = 0;

    // Gaze coordinates (normalized: X in [-1, 1], Y in [-1, 1])
    this.currentGaze = new THREE.Vector2(0, 0);
    this.targetGaze = new THREE.Vector2(0, 0);
    this.outputGaze = new THREE.Vector2(0, 0);
    this.gazeDirection3D = new THREE.Vector3(0, 0, 1);

    // Elastic settling overshoot for alert snaps
    this.overshootOffset = new THREE.Vector2(0, 0);
    this.isSettling = false;

    // Dynamic pupil dilation (normalized: 1.0 = baseline feline slit)
    this.currentDilation = 1.0;
    this.targetDilation = 1.0;

    // Micro-fixation timer for FOCUSED state
    this.focusMicroTimer = 0;
    this.focusMicroInterval = 0.9;
    this.focusAnchor = new THREE.Vector2(0, 0);

    // Alert pulse & secondary energy
    this.alertPulse = 0.0;
    this.gazeIntensity = 1.0;

    // User pointer blending
    this.pointerTarget = new THREE.Vector2(0, 0);
    this.pointerInfluence = 0.0;
    this.lastPointerMoveTime = 0;
    this.pointerActiveDuration = options.pointerTimeout || 2200; // ms
    this.maxPointerWeight = options.maxPointerWeight || 0.35;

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
    this.gazeDirection3D.set(0, -0.1, 1).normalize();
    this.overshootOffset.set(0, 0);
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
    this.lastPointerMoveTime = 0;
  }

  update(delta, elapsedTime) {
    if (!this.enabled) return;

    if (this.reducedMotion) {
      this.outputGaze.set(0, 0);
      this.gazeDirection3D.set(0, -0.1, 1).normalize();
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

    // 2. State-specific behavior refinements
    if (this.state === GazeState.FOCUSED) {
      // Periodic analytical micro-fixation: tiny intentional shift analyzing target
      this.focusMicroTimer += safeDelta;
      if (this.focusMicroTimer >= this.focusMicroInterval) {
        this.focusMicroTimer = 0;
        this.focusMicroInterval = 0.7 + Math.random() * 0.7;
        const microJitterX = (Math.random() - 0.5) * 0.028;
        const microJitterY = (Math.random() - 0.5) * 0.020;
        this.targetGaze.set(
          this.focusAnchor.x + microJitterX,
          this.focusAnchor.y + microJitterY
        );
      }
    } else if (this.state === GazeState.SCANNING && this.scanWaypoints.length > 0) {
      // Progress through intermediate waypoints during deliberate heavy scan
      const distToWp = this.currentGaze.distanceTo(this.targetGaze);
      if (distToWp < 0.06 && this.waypointIndex < this.scanWaypoints.length - 1) {
        this.waypointIndex++;
        this.targetGaze.copy(this.scanWaypoints[this.waypointIndex]);
      }
    }

    // 3. Elastic overshoot decay (for sudden alert snaps)
    if (this.isSettling) {
      this.overshootOffset.multiplyScalar(Math.exp(-12.0 * safeDelta));
      if (this.overshootOffset.lengthSq() < 0.00005) {
        this.overshootOffset.set(0, 0);
        this.isSettling = false;
      }
    }

    // 4. Interpolate gaze toward target with state-specific damping
    const gazeSpeed = this.getGazeSpeedForState();
    const gazeFactor = 1.0 - Math.exp(-gazeSpeed * safeDelta);
    this.currentGaze.x += (this.targetGaze.x - this.currentGaze.x) * gazeFactor;
    this.currentGaze.y += (this.targetGaze.y - this.currentGaze.y) * gazeFactor;

    // 5. Interpolate pupil dilation
    const dilationSpeed = this.getDilationSpeedForState();
    const dilationFactor = 1.0 - Math.exp(-dilationSpeed * safeDelta);
    this.currentDilation += (this.targetDilation - this.currentDilation) * dilationFactor;

    // 6. Decay alert pulse
    if (this.alertPulse > 0.005) {
      this.alertPulse *= Math.exp(-3.8 * safeDelta);
    } else {
      this.alertPulse = 0.0;
    }

    // 7. Update user pointer influence weight (smooth fade in / out)
    const now = performance.now();
    const timeSincePointer = now - this.lastPointerMoveTime;
    const pointerIsActive = timeSincePointer < this.pointerActiveDuration && this.lastPointerMoveTime > 0;
    const targetWeight = pointerIsActive ? this.maxPointerWeight : 0.0;
    const weightFactor = 1.0 - Math.exp(-2.2 * safeDelta);
    this.pointerInfluence += (targetWeight - this.pointerInfluence) * weightFactor;

    // 8. Blend autonomous gaze with pointer offset and elastic overshoot
    let blendedX = (this.currentGaze.x + this.overshootOffset.x) * (1.0 - this.pointerInfluence) + this.pointerTarget.x * this.pointerInfluence;
    let blendedY = (this.currentGaze.y + this.overshootOffset.y) * (1.0 - this.pointerInfluence) + this.pointerTarget.y * this.pointerInfluence;

    // 9. Organic micro-tremor / living saccades (subtle physiological vibrations)
    const tremorScale = this.state === GazeState.FOCUSED ? 0.0035 : (this.state === GazeState.ALERT ? 0.010 : 0.006);
    const tremorX = Math.sin(elapsedTime * 4.7) * tremorScale;
    const tremorY = Math.cos(elapsedTime * 5.3) * tremorScale * 0.7;

    // 10. Clamp final output within safe visible eyeball bounds
    this.outputGaze.x = THREE.MathUtils.clamp(blendedX + tremorX, -0.92, 0.92);
    this.outputGaze.y = THREE.MathUtils.clamp(blendedY + tremorY, -0.65, 0.65);

    // 11. Compute 3D world-space gaze vector (originating from Eye at Y=177, Z=6)
    // Points forward (+Z) with lateral X and vertical Y deflection
    this.gazeDirection3D.set(
      this.outputGaze.x * 0.52,
      this.outputGaze.y * 0.32 - 0.10,
      1.0
    ).normalize();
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
        if (rand < 0.50) {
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
        } else if (rand < 0.88) {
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
    this.scanWaypoints = [];
    this.waypointIndex = 0;

    switch (state) {
      case GazeState.SCANNING: {
        // Deliberate heavy scanning with natural intermediate waypoint pauses
        this.stateDuration = 3.2 + Math.random() * 2.6; // 3.2 - 5.8s
        const sector = Math.random();

        if (sector < 0.35) {
          // Arc sweep across left plains: starts mid-left, pauses, then far left
          const midX = -0.35 - Math.random() * 0.15;
          const farX = -0.65 - Math.random() * 0.25;
          const yElev = -0.12 - Math.random() * 0.20;
          this.scanWaypoints = [
            new THREE.Vector2(midX, yElev),
            new THREE.Vector2(farX, yElev - 0.05)
          ];
          this.targetGaze.copy(this.scanWaypoints[0]);
        } else if (sector < 0.70) {
          // Arc sweep across right plains: mid-right to far right
          const midX = 0.35 + Math.random() * 0.15;
          const farX = 0.65 + Math.random() * 0.25;
          const yElev = -0.12 - Math.random() * 0.20;
          this.scanWaypoints = [
            new THREE.Vector2(midX, yElev),
            new THREE.Vector2(farX, yElev - 0.05)
          ];
          this.targetGaze.copy(this.scanWaypoints[0]);
        } else if (sector < 0.85) {
          // Looking up toward brooding storm sky / mountain summits
          this.targetGaze.set((Math.random() - 0.5) * 0.55, 0.22 + Math.random() * 0.25);
        } else {
          // Lowering gaze toward base citadels & Gorgoroth road
          this.targetGaze.set((Math.random() - 0.5) * 0.40, -0.28 - Math.random() * 0.22);
        }

        // Baseline dilation with subtle organic variation
        this.targetDilation = 0.96 + Math.random() * 0.08;
        this.gazeIntensity = 1.0;
        break;
      }

      case GazeState.INVESTIGATING: {
        // Smoothly accelerates and decelerates toward a suspicious sector
        this.stateDuration = 1.8 + Math.random() * 1.8; // 1.8 - 3.6s
        const side = Math.random() < 0.5 ? -1 : 1;
        this.targetGaze.set(
          side * (0.35 + Math.random() * 0.48),
          (Math.random() - 0.5) * 0.38
        );
        // Slight dilation on suspicion
        this.targetDilation = 1.10 + Math.random() * 0.08;
        this.gazeIntensity = 1.16;
        break;
      }

      case GazeState.ALERT: {
        // Sharp, sudden shift toward unexpected disturbance with elastic settling
        this.stateDuration = 0.9 + Math.random() * 0.9; // 0.9 - 1.8s
        const side = Math.random() < 0.5 ? -1 : 1;
        const targetX = side * (0.62 + Math.random() * 0.28);
        const targetY = (Math.random() - 0.5) * 0.48;

        this.targetGaze.set(targetX, targetY);

        // Elastic overshoot in the direction of the rapid movement
        const dirX = targetX - this.currentGaze.x;
        const dirY = targetY - this.currentGaze.y;
        this.overshootOffset.set(dirX * 0.12, dirY * 0.12);
        this.isSettling = true;

        // Pupil expands rapidly with sudden alert
        this.targetDilation = 1.24 + Math.random() * 0.08;
        this.alertPulse = 1.0;
        this.gazeIntensity = 1.35;
        break;
      }

      case GazeState.FOCUSED: {
        // Tense, motionless stare locked on suspected target with micro-fixations
        this.stateDuration = 1.5 + Math.random() * 1.5; // 1.5 - 3.0s
        this.focusAnchor.copy(this.currentGaze);
        this.targetGaze.copy(this.currentGaze);
        this.focusMicroTimer = 0;

        // Pupil constricts into tight, razor-sharp slit
        this.targetDilation = 0.74 + Math.random() * 0.07;
        this.gazeIntensity = 1.22;
        break;
      }

      case GazeState.RELAXING: {
        // Gradually returns toward center and relaxed surveillance
        this.stateDuration = 1.6 + Math.random() * 1.4; // 1.6 - 3.0s
        this.targetGaze.set(
          this.currentGaze.x * 0.35 + (Math.random() - 0.5) * 0.15,
          this.currentGaze.y * 0.35 + (Math.random() - 0.5) * 0.10
        );
        this.targetDilation = 1.0;
        this.gazeIntensity = 1.02;
        break;
      }
    }
  }

  getGazeSpeedForState() {
    switch (this.state) {
      case GazeState.ALERT:
        return 11.5; // Rapid, sharp snap
      case GazeState.INVESTIGATING:
        return 3.8; // Deliberate, smooth turn
      case GazeState.FOCUSED:
        return 1.4; // Almost motionless
      case GazeState.RELAXING:
        return 2.0; // Gentle ease out
      case GazeState.SCANNING:
      default:
        return 2.4; // Measured, heavy scanning speed
    }
  }

  getDilationSpeedForState() {
    switch (this.state) {
      case GazeState.ALERT:
        return 8.5; // Fast pupil widening
      case GazeState.FOCUSED:
        return 4.8; // Firm pupil constriction
      case GazeState.INVESTIGATING:
        return 3.4;
      case GazeState.RELAXING:
      case GazeState.SCANNING:
      default:
        return 2.4; // Organic smooth transition
    }
  }

  getGazeOffset() {
    return this.outputGaze;
  }

  getGazeDirection3D() {
    return this.gazeDirection3D;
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

  getLightIntensityMultiplier() {
    // Dynamic multiplier connecting scene lighting to behavioral state
    switch (this.state) {
      case GazeState.ALERT:
        return 1.35 + this.alertPulse * 0.45;
      case GazeState.INVESTIGATING:
        return 1.18;
      case GazeState.FOCUSED:
        return 1.25;
      case GazeState.RELAXING:
        return 1.05;
      case GazeState.SCANNING:
      default:
        return 1.0;
    }
  }

  getSearchlightMultiplier() {
    // Dynamic multiplier connecting subtle searchlight beam to behavioral state
    switch (this.state) {
      case GazeState.ALERT:
        return 1.55 + this.alertPulse * 0.45;
      case GazeState.INVESTIGATING:
        return 1.25;
      case GazeState.FOCUSED:
        return 1.35;
      case GazeState.RELAXING:
        return 1.08;
      case GazeState.SCANNING:
      default:
        return 1.0;
    }
  }

  getSearchlightBeamWidthScale() {
    // Subtly narrow the beam cone during focused stare
    return this.state === GazeState.FOCUSED ? 0.82 : 1.0;
  }

  getState() {
    return this.state;
  }
}
