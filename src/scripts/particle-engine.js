/**
 * Procedural Canvas 2D Particle Engine for Barad-dûr & The Eye of Sauron
 *
 * Implements a bounded-pool, zero-garbage-collection particle simulation
 * generating swirling embers, rising ash, and flame sparks inspired by CodePen references.
 */

export class ParticleEngine {
  constructor(options = {}) {
    this.maxParticles = options.maxParticles || 160;
    this.particles = new Array(this.maxParticles);
    this.activeCount = 0;
    this.canvas = null;
    this.ctx = null;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.isRunning = false;
    this.animId = null;
    this.lastTime = 0;

    // Emitter origins in normalized viewport coordinates (0..1)
    this.emitter = {
      x: 0.5,
      y: 0.28, // Default normalized position of the Eye
      active: true,
      spawnRate: 2.2, // particles per frame
      spawnAccumulator: 0,
    };

    // Pre-allocate all particle objects in the pool
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 0,
        maxSize: 0,
        life: 0,
        maxLife: 0,
        colorType: 0, // 0: fire-gold, 1: ember-red, 2: white-hot, 3: ash-flake
        turbPhase: 0,
        turbSpeed: 0,
        alpha: 0,
      };
    }

    this.reducedMotion = false;
  }

  init(canvas) {
    if (!canvas) return;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.checkReducedMotion();
    this.resize();

    window.addEventListener('resize', () => this.resize(), { passive: true });

    // Seed initial active particles for immediate atmosphere
    const initialSeed = this.reducedMotion ? 0 : Math.floor(this.maxParticles * 0.4);
    for (let i = 0; i < initialSeed; i++) {
      this.spawnParticle(true);
    }
  }

  checkReducedMotion() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = mediaQuery.matches;
      mediaQuery.addEventListener?.('change', (e) => {
        this.reducedMotion = e.matches;
        if (this.reducedMotion) {
          this.clear();
        }
      });
    }
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2); // Cap at 2 for mobile GPU perf
    this.width = rect.width;
    this.height = rect.height;

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    if (this.ctx) {
      this.ctx.scale(this.dpr, this.dpr);
    }
  }

  setEyeEmitter(screenX, screenY) {
    if (this.width > 0 && this.height > 0) {
      this.emitter.x = screenX / this.width;
      this.emitter.y = screenY / this.height;
    }
  }

  setSpawnRate(rate) {
    this.emitter.spawnRate = rate;
  }

  start() {
    if (this.isRunning || this.reducedMotion) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.loop = this.loop.bind(this);
    this.animId = requestAnimationFrame(this.loop);
  }

  stop() {
    this.isRunning = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  clear() {
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles[i].active = false;
    }
    this.activeCount = 0;
    if (this.ctx && this.width > 0 && this.height > 0) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  spawnParticle(randomizeAge = false) {
    if (this.activeCount >= this.maxParticles) return null;

    // Find the first inactive particle slot
    let p = null;
    for (let i = 0; i < this.maxParticles; i++) {
      if (!this.particles[i].active) {
        p = this.particles[i];
        break;
      }
    }
    if (!p) return null;

    p.active = true;
    this.activeCount++;

    // Origin: 75% spawn near the Eye, 25% spawn along tower crevices
    const spawnFromEye = Math.random() < 0.75;
    const originX = this.emitter.x * this.width;
    const originY = this.emitter.y * this.height;

    if (spawnFromEye) {
      // Clustered ellipse around Eye
      const angle = Math.random() * Math.PI * 2;
      const radiusX = (Math.random() * 45 + 5);
      const radiusY = (Math.random() * 22 + 4);
      p.x = originX + Math.cos(angle) * radiusX;
      p.y = originY + Math.sin(angle) * radiusY;

      // Velocities: strong upward buoyancy + outward drift
      p.vx = (Math.random() - 0.5) * 1.4 + Math.cos(angle) * 0.4;
      p.vy = -(Math.random() * 2.2 + 1.2);
    } else {
      // Lower tower fissures
      p.x = originX + (Math.random() - 0.5) * (this.width * 0.22);
      p.y = originY + (Math.random() * (this.height * 0.4) + 60);
      p.vx = (Math.random() - 0.5) * 0.8;
      p.vy = -(Math.random() * 1.4 + 0.8);
    }

    p.maxSize = Math.random() * 2.8 + 1.1;
    p.size = p.maxSize;
    p.maxLife = Math.random() * 120 + 80; // frames
    p.life = randomizeAge ? Math.random() * p.maxLife : 0;
    p.turbPhase = Math.random() * Math.PI * 2;
    p.turbSpeed = Math.random() * 0.04 + 0.02;

    const roll = Math.random();
    if (roll < 0.25) p.colorType = 2; // white-hot
    else if (roll < 0.65) p.colorType = 0; // fiery gold
    else if (roll < 0.90) p.colorType = 1; // crimson-orange
    else p.colorType = 3; // dark ash

    return p;
  }

  burst(count = 35) {
    if (this.reducedMotion) return;
    const targetCount = Math.min(count, this.maxParticles - this.activeCount);
    const originX = this.emitter.x * this.width;
    const originY = this.emitter.y * this.height;

    for (let i = 0; i < targetCount; i++) {
      const p = this.spawnParticle(false);
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4.5 + 2.0;
      p.x = originX + Math.cos(angle) * 15;
      p.y = originY + Math.sin(angle) * 8;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 1.5;
      p.colorType = Math.random() < 0.6 ? 2 : 0; // high heat
      p.maxLife = Math.random() * 80 + 40;
    }
  }

  loop(currentTime) {
    if (!this.isRunning) return;

    const dt = Math.min((currentTime - this.lastTime) / 16.667, 3); // normalize to 60fps frame count
    this.lastTime = currentTime;

    this.update(dt);
    this.render();

    this.animId = requestAnimationFrame(this.loop);
  }

  update(dt) {
    if (this.reducedMotion) return;

    // Spawn new particles based on rate
    this.emitter.spawnAccumulator += this.emitter.spawnRate * dt;
    while (this.emitter.spawnAccumulator >= 1.0) {
      this.spawnParticle(false);
      this.emitter.spawnAccumulator -= 1.0;
    }

    const w = this.width;
    const h = this.height;

    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife || p.y < -50 || p.x < -50 || p.x > w + 50) {
        p.active = false;
        this.activeCount--;
        continue;
      }

      // Age fraction (0.0 to 1.0)
      const ageFrac = p.life / p.maxLife;

      // Turbulence: wind shear and rising thermal drafts
      p.turbPhase += p.turbSpeed * dt;
      const windSway = Math.sin(p.turbPhase) * 0.45;

      p.x += (p.vx + windSway) * dt;
      p.y += p.vy * dt;

      // Slight drag on horizontal velocity
      p.vx *= 0.985;

      // Size decay
      p.size = p.maxSize * (1 - ageFrac * 0.7);

      // Alpha envelope: quick fade-in, prolonged glow, smooth fade-out
      if (ageFrac < 0.15) {
        p.alpha = ageFrac / 0.15;
      } else if (ageFrac > 0.65) {
        p.alpha = (1 - ageFrac) / 0.35;
      } else {
        p.alpha = 1.0;
      }
    }
  }

  render() {
    if (!this.ctx || this.width <= 0 || this.height <= 0) return;

    this.ctx.clearRect(0, 0, this.width, this.height);

    // Use additive blending for glowing volcanic embers
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active || p.alpha <= 0.01) continue;

      const alpha = Math.max(0, Math.min(1, p.alpha));
      let fillStyle = '';

      switch (p.colorType) {
        case 2: // White-hot core spark
          fillStyle = `rgba(255, 252, 230, ${alpha * 0.95})`;
          break;
        case 0: // Fiery molten gold
          fillStyle = `rgba(255, 175, 30, ${alpha * 0.85})`;
          break;
        case 1: // Crimson embers
          fillStyle = `rgba(235, 55, 15, ${alpha * 0.75})`;
          break;
        case 3: // Ash fleck
        default:
          fillStyle = `rgba(160, 110, 80, ${alpha * 0.45})`;
          break;
      }

      this.ctx.fillStyle = fillStyle;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, Math.max(0.6, p.size), 0, Math.PI * 2);
      this.ctx.fill();

      // For larger, hot particles, draw a soft secondary halo
      if (p.size > 1.8 && p.colorType !== 3) {
        this.ctx.fillStyle = `rgba(255, 110, 20, ${alpha * 0.25})`;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    this.ctx.restore();
  }
}
