/** Lightweight additive particle system for pickup sparkles and death bursts. */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  drag: number;
}

export interface BurstOptions {
  count: number;
  colors: string[];
  /** Speed range in px/s. */
  speed: [number, number];
  /** Lifetime range in seconds. */
  life: [number, number];
  /** Particle size range in px. */
  size: [number, number];
  drag?: number;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export class ParticleSystem {
  private particles: Particle[] = [];

  burst(x: number, y: number, opts: BurstOptions) {
    for (let i = 0; i < opts.count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = rand(opts.speed[0], opts.speed[1]);
      const life = rand(opts.life[0], opts.life[1]);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: rand(opts.size[0], opts.size[1]),
        color: opts.colors[(Math.random() * opts.colors.length) | 0],
        drag: opts.drag ?? 1.6,
      });
    }
  }

  update(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      // Exponential drag so particles ease to a stop, frame-rate independent.
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /** Draw with additive blending for a neon glow. Caller manages save/restore. */
  render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  get count() {
    return this.particles.length;
  }

  clear() {
    this.particles.length = 0;
  }
}
