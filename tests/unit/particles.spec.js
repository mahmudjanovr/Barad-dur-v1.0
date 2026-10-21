import { describe, it, expect, beforeEach } from 'vitest';
import { ParticleEngine } from '../../src/scripts/particle-engine.js';

describe('ParticleEngine (Canvas 2D)', () => {
  let engine;

  beforeEach(() => {
    engine = new ParticleEngine({ maxParticles: 50 });
  });

  it('initializes a fixed-size bounded particle pool with zero initial active particles', () => {
    expect(engine.particles.length).toBe(50);
    expect(engine.activeCount).toBe(0);
    expect(engine.isRunning).toBe(false);
  });

  it('spawns particles up to the maximum pool capacity without expanding the array', () => {
    engine.width = 800;
    engine.height = 600;

    for (let i = 0; i < 60; i++) {
      engine.spawnParticle(false);
    }

    // Pool must be capped strictly at maxParticles (50)
    expect(engine.activeCount).toBe(50);
    expect(engine.particles.length).toBe(50);
  });

  it('updates particle life and recycles expired particles back into the pool', () => {
    engine.width = 800;
    engine.height = 600;
    engine.setSpawnRate(0);

    const p = engine.spawnParticle(false);
    expect(p).not.toBeNull();
    expect(engine.activeCount).toBe(1);

    // Simulate aging past maxLife
    p.life = p.maxLife + 1;
    engine.update(1.0);

    expect(p.active).toBe(false);
    expect(engine.activeCount).toBe(0);
  });

  it('resets all particles when clear() is called', () => {
    engine.width = 800;
    engine.height = 600;

    for (let i = 0; i < 20; i++) {
      engine.spawnParticle(false);
    }
    expect(engine.activeCount).toBe(20);

    engine.clear();
    expect(engine.activeCount).toBe(0);
    expect(engine.particles.every((p) => !p.active)).toBe(true);
  });

  it('burst creates an active batch of sparks within pool constraints', () => {
    engine.width = 800;
    engine.height = 600;

    engine.burst(15);
    expect(engine.activeCount).toBe(15);
  });
});
