import { describe, it, expect, beforeEach } from 'vitest';
import { EyeController } from '../../src/scripts/eye-controller.js';

describe('EyeController Logic & Tracking Math', () => {
  let controller;

  beforeEach(() => {
    controller = new EyeController();
    controller.eyeCenter = { x: 500, y: 300 };
  });

  it('initializes with zero initial displacement and neutral gaze', () => {
    expect(controller.targetOffset.x).toBe(0);
    expect(controller.targetOffset.y).toBe(0);
    expect(controller.currentOffset.x).toBe(0);
    expect(controller.currentOffset.y).toBe(0);
    expect(controller.maxDisplacement.x).toBe(18);
    expect(controller.maxDisplacement.y).toBe(11);
  });

  it('resets offsets to neutral when resetToNeutral is invoked', () => {
    controller.targetOffset = { x: 10, y: 8 };
    controller.currentOffset = { x: 9.5, y: 7.8 };

    controller.resetToNeutral();

    expect(controller.targetOffset.x).toBe(0);
    expect(controller.targetOffset.y).toBe(0);
    expect(controller.currentOffset.x).toBe(0);
    expect(controller.currentOffset.y).toBe(0);
  });

  it('smoothly interpolates currentOffset towards targetOffset via lerp', () => {
    controller.reducedMotion = false;
    controller.targetOffset = { x: 10, y: 5 };
    controller.currentOffset = { x: 0, y: 0 };

    // Update with dummy time
    controller.update(100);

    // currentOffset should move towards targetOffset
    expect(controller.currentOffset.x).toBeGreaterThan(0);
    expect(controller.currentOffset.x).toBeLessThan(10);
    expect(controller.currentOffset.y).toBeGreaterThan(0);
    expect(controller.currentOffset.y).toBeLessThan(5);
  });

  it('updates awakening state correctly', () => {
    controller.setAwakeningState(true, 0);
    expect(controller.isAwakening).toBe(true);
    expect(controller.awakeningProgress).toBe(0);

    controller.setAwakeningState(false, 1);
    expect(controller.isAwakening).toBe(false);
    expect(controller.awakeningProgress).toBe(1);
  });
});
