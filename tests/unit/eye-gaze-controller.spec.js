import { describe, it, expect, beforeEach } from 'vitest';
import { EyeGazeController, GazeState } from '../../src/scene/eye-gaze-controller.js';

describe('EyeGazeController — Procedural Searching & Pupil Dynamics', () => {
  let controller;

  beforeEach(() => {
    controller = new EyeGazeController();
  });

  it('initializes in SCANNING state with neutral dilation and centered output', () => {
    expect(controller.getState()).toBe(GazeState.SCANNING);
    expect(controller.getPupilDilation()).toBeCloseTo(1.0, 1);
    expect(controller.getAlertPulse()).toBe(0);
    const offset = controller.getGazeOffset();
    expect(offset.x).toBeDefined();
    expect(offset.y).toBeDefined();
  });

  it('progresses through state transitions over time', () => {
    // Advance time by 15 seconds in small intervals
    const statesVisited = new Set();
    statesVisited.add(controller.getState());

    for (let i = 0; i < 300; i++) {
      controller.update(0.05, i * 0.05);
      statesVisited.add(controller.getState());
    }

    // Should have transitioned into at least 2 distinct states during search
    expect(statesVisited.size).toBeGreaterThanOrEqual(2);
  });

  it('contracts pupil into tight slit during FOCUSED state', () => {
    controller.state = GazeState.FOCUSED;
    controller.pickNewTargetForState(GazeState.FOCUSED);
    controller.stateDuration = 4.0;

    // Update for 2 seconds
    for (let i = 0; i < 40; i++) {
      controller.update(0.05, 10.0 + i * 0.05);
    }

    // FOCUSED state target dilation is ~0.74 - 0.82
    expect(controller.getPupilDilation()).toBeLessThan(0.90);
  });

  it('dilates pupil and triggers alert pulse during ALERT state', () => {
    controller.state = GazeState.ALERT;
    controller.pickNewTargetForState(GazeState.ALERT);

    expect(controller.getAlertPulse()).toBe(1.0);

    // Update for 0.5s
    for (let i = 0; i < 10; i++) {
      controller.update(0.05, 20.0 + i * 0.05);
    }

    // ALERT pupil dilation expands to > 1.15
    expect(controller.getPupilDilation()).toBeGreaterThan(1.10);
  });

  it('smoothly blends user pointer interaction without overpowering autonomous gaze', () => {
    const initialGazeX = controller.getGazeOffset().x;

    // Simulate user moving mouse to far right (+1.0)
    controller.onPointerMove(1.0, 0.0);

    for (let i = 0; i < 20; i++) {
      controller.update(0.05, i * 0.05);
    }

    // Pointer influence should smoothly ramp up (capped at maxPointerWeight 0.35)
    expect(controller.pointerInfluence).toBeGreaterThan(0.1);
    expect(controller.pointerInfluence).toBeLessThanOrEqual(0.35);

    // When pointer goes idle, influence decays back to 0
    controller.onPointerLeave();
    for (let i = 0; i < 60; i++) {
      controller.update(0.05, 5.0 + i * 0.05);
    }
    expect(controller.pointerInfluence).toBeLessThan(0.05);
  });

  it('safely clamps large delta time spikes (background tab pause)', () => {
    const prevGazeX = controller.currentGaze.x;

    // Simulate 10-second tab suspension
    controller.update(10.0, 100.0);

    // Should not NaN or explode to infinity
    expect(Number.isFinite(controller.getGazeOffset().x)).toBe(true);
    expect(Number.isFinite(controller.getGazeOffset().y)).toBe(true);
    expect(Number.isFinite(controller.getPupilDilation())).toBe(true);
  });

  it('strictly respects reduced motion preference', () => {
    controller.setReducedMotion(true);
    controller.update(1.0, 50.0);

    const offset = controller.getGazeOffset();
    expect(offset.x).toBe(0);
    expect(offset.y).toBe(0);
    expect(controller.getPupilDilation()).toBe(1.0);
    expect(controller.getAlertPulse()).toBe(0);
  });

  it('keeps gaze output strictly contained within safe visible bounds', () => {
    // Extreme target
    controller.targetGaze.set(10.0, -10.0);
    controller.update(0.1, 1.0);

    const offset = controller.getGazeOffset();
    expect(Math.abs(offset.x)).toBeLessThanOrEqual(0.92);
    expect(Math.abs(offset.y)).toBeLessThanOrEqual(0.65);
  });

  it('calculates valid 3D gaze direction and state-driven light multipliers', () => {
    controller.update(0.1, 2.0);
    const dir = controller.getGazeDirection3D();
    expect(dir.z).toBeGreaterThan(0.5);
    expect(dir.length()).toBeCloseTo(1.0, 2);

    expect(controller.getLightIntensityMultiplier()).toBeGreaterThanOrEqual(1.0);
  });

  it('provides state-based searchlight multipliers and beam narrowing', () => {
    controller.state = GazeState.SCANNING;
    expect(controller.getSearchlightMultiplier()).toBe(1.0);
    expect(controller.getSearchlightBeamWidthScale()).toBe(1.0);

    controller.state = GazeState.INVESTIGATING;
    expect(controller.getSearchlightMultiplier()).toBe(1.25);
    expect(controller.getSearchlightBeamWidthScale()).toBe(1.0);

    controller.state = GazeState.ALERT;
    controller.alertPulse = 1.0;
    expect(controller.getSearchlightMultiplier()).toBeCloseTo(2.0, 1);
    expect(controller.getSearchlightBeamWidthScale()).toBe(1.0);

    controller.state = GazeState.FOCUSED;
    expect(controller.getSearchlightMultiplier()).toBe(1.35);
    expect(controller.getSearchlightBeamWidthScale()).toBe(0.82);
  });
});
