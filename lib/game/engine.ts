import { GAME_CONFIG } from "./config";
import { ParticleSystem } from "./particles";
import { defaultSkin } from "./skins";
import type { GameCallbacks, GamePhase, Skin, Vec2 } from "./types";
import type { AudioEngine } from "./audio";

interface Hazard {
  pos: Vec2;
  vel: Vec2;
  size: number;
  color: string;
  /** Polygon sides (3=triangle, 4=square, etc.). */
  sides: number;
  rotation: number;
  rotationSpeed: number;
}

interface Orb {
  pos: Vec2;
  radius: number;
  /** Phase for the pulsing animation. */
  pulse: number;
}

export interface GameEngineOptions {
  skin?: Skin;
  audio?: AudioEngine;
  callbacks?: GameCallbacks;
}

/**
 * Framework-agnostic Orbit game. Owns its own requestAnimationFrame loop and
 * input listeners. Public surface: start(), destroy(), setMuted(); everything
 * else is driven through the callbacks passed in.
 */
export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private skin: Skin;
  private audio?: AudioEngine;
  private callbacks: GameCallbacks;

  // Logical (CSS-pixel) dimensions; rendering scales by dpr.
  private width = 0;
  private height = 0;
  private dpr = 1;

  private phase: GamePhase = "idle";
  private rafId = 0;
  private lastTs = 0;
  private running = false;

  // World state
  private player: Vec2 = { x: 0, y: 0 };
  private target: Vec2 = { x: 0, y: 0 };
  private trail: Vec2[] = [];
  private hazards: Hazard[] = [];
  private orbs: Orb[] = [];
  private particles = new ParticleSystem();

  private elapsed = 0;
  private score = 0;
  private shakeTime = 0;
  private alive = true;

  private resizeObserver?: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, options: GameEngineOptions = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;
    this.skin = options.skin ?? defaultSkin;
    this.audio = options.audio;
    this.callbacks = options.callbacks ?? {};

    this.resize();
    this.player = { x: this.width / 2, y: this.height / 2 };
    this.target = { ...this.player };

    this.bindInput();
    this.running = true;
    this.lastTs = 0;
    this.rafId = requestAnimationFrame(this.loop);
  }

  // ---- Public API ----------------------------------------------------------

  /** Begin a fresh run. */
  start() {
    this.audio?.resume();
    this.phase = "playing";
    this.alive = true;
    this.elapsed = 0;
    this.setScore(0);
    this.hazards = [];
    this.orbs = [];
    this.trail = [];
    this.particles.clear();
    this.shakeTime = 0;
    // Seed initial entities.
    for (let i = 0; i < GAME_CONFIG.hazards.baseCount; i++) this.spawnHazard(1);
    for (let i = 0; i < GAME_CONFIG.orbs.target; i++) this.spawnOrb();
    this.audio?.startAmbient();
    this.emitPhase();
  }

  setSkin(skin: Skin) {
    this.skin = skin;
  }

  setMuted(muted: boolean) {
    this.audio?.setMuted(muted);
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.unbindInput();
    this.resizeObserver?.disconnect();
    this.audio?.stopAmbient();
  }

  // ---- Input ---------------------------------------------------------------

  private bindInput() {
    this.canvas.addEventListener("pointermove", this.onPointer);
    this.canvas.addEventListener("pointerdown", this.onPointer);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
  }

  private unbindInput() {
    this.canvas.removeEventListener("pointermove", this.onPointer);
    this.canvas.removeEventListener("pointerdown", this.onPointer);
  }

  private onPointer = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.target.x = e.clientX - rect.left;
    this.target.y = e.clientY - rect.top;
  };

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  // ---- Loop ----------------------------------------------------------------

  private loop = (ts: number) => {
    if (!this.running) return;
    if (!this.lastTs) this.lastTs = ts;
    let dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (dt > GAME_CONFIG.maxDt) dt = GAME_CONFIG.maxDt;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  // ---- Simulation ----------------------------------------------------------

  private update(dt: number) {
    this.updatePlayer(dt);

    if (this.phase === "playing") {
      this.elapsed += dt;
      this.updateHazards(dt);
      this.updateOrbs(dt);
      this.maintainEntities();
      this.checkCollisions();
    }

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.particles.update(dt);
  }

  private updatePlayer(dt: number) {
    // Exponential smoothing → identical feel at any frame rate.
    const k = 1 - Math.exp(-GAME_CONFIG.player.smoothing * dt);
    this.player.x += (this.target.x - this.player.x) * k;
    this.player.y += (this.target.y - this.player.y) * k;

    if (this.alive) {
      this.trail.unshift({ x: this.player.x, y: this.player.y });
      if (this.trail.length > this.skin.trail.maxPoints) this.trail.pop();
    } else if (this.trail.length) {
      this.trail.pop();
    }
  }

  private speedMultiplier() {
    return 1 + this.elapsed * GAME_CONFIG.hazards.speedRampPerSec;
  }

  private targetHazardCount() {
    const h = GAME_CONFIG.hazards;
    return Math.min(
      h.maxCount,
      h.baseCount + Math.floor(this.elapsed / h.addEverySec)
    );
  }

  private updateHazards(dt: number) {
    const margin = 80;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      hz.pos.x += hz.vel.x * dt;
      hz.pos.y += hz.vel.y * dt;
      hz.rotation += hz.rotationSpeed * dt;
      // Remove once it has fully drifted off-screen.
      if (
        hz.pos.x < -margin ||
        hz.pos.x > this.width + margin ||
        hz.pos.y < -margin ||
        hz.pos.y > this.height + margin
      ) {
        this.hazards.splice(i, 1);
      }
    }
  }

  private updateOrbs(dt: number) {
    for (const orb of this.orbs) orb.pulse += dt * 4;
  }

  private maintainEntities() {
    const wanted = this.targetHazardCount();
    while (this.hazards.length < wanted) this.spawnHazard(this.speedMultiplier());
    while (this.orbs.length < GAME_CONFIG.orbs.target) this.spawnOrb();
  }

  private checkCollisions() {
    if (!this.alive) return;
    const pr = this.skin.player.radius * GAME_CONFIG.player.hitForgiveness;

    // Orbs
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      if (dist2(this.player, orb.pos) <= (pr + orb.radius) ** 2) {
        this.orbs.splice(i, 1);
        this.setScore(this.score + GAME_CONFIG.orbs.points);
        this.audio?.pickup();
        this.particles.burst(orb.pos.x, orb.pos.y, {
          count: 16,
          colors: this.skin.particleColors,
          speed: [40, 200],
          life: [0.3, 0.7],
          size: [1.5, 4],
        });
      }
    }

    // Hazards
    for (const hz of this.hazards) {
      const hr = hz.size * GAME_CONFIG.hazards.hitScale;
      if (dist2(this.player, hz.pos) <= (pr + hr) ** 2) {
        this.die();
        break;
      }
    }
  }

  private die() {
    this.alive = false;
    this.phase = "gameover";
    this.shakeTime = GAME_CONFIG.shake.hitDuration;
    this.audio?.death();
    this.audio?.stopAmbient();
    this.particles.burst(this.player.x, this.player.y, {
      count: 60,
      colors: [this.skin.player.color, "#ffffff", ...this.skin.hazard.colors],
      speed: [80, 420],
      life: [0.4, 1.1],
      size: [2, 5],
      drag: 1.1,
    });
    this.callbacks.onGameOver?.(this.score);
    this.emitPhase();
  }

  // ---- Spawning ------------------------------------------------------------

  private spawnHazard(speedMul: number) {
    const h = GAME_CONFIG.hazards;
    const size = rand(h.minSize, h.maxSize);
    const speed = rand(h.minSpeed, h.maxSpeed) * speedMul;
    const edge = (Math.random() * 4) | 0;
    const pos: Vec2 = { x: 0, y: 0 };
    const off = size + 30;
    if (edge === 0) {
      pos.x = rand(0, this.width);
      pos.y = -off;
    } else if (edge === 1) {
      pos.x = this.width + off;
      pos.y = rand(0, this.height);
    } else if (edge === 2) {
      pos.x = rand(0, this.width);
      pos.y = this.height + off;
    } else {
      pos.x = -off;
      pos.y = rand(0, this.height);
    }
    // Aim toward a jittered point in the central area so it crosses the field.
    const tx = rand(this.width * 0.25, this.width * 0.75);
    const ty = rand(this.height * 0.25, this.height * 0.75);
    const dx = tx - pos.x;
    const dy = ty - pos.y;
    const len = Math.hypot(dx, dy) || 1;
    const colors = this.skin.hazard.colors;
    this.hazards.push({
      pos,
      vel: { x: (dx / len) * speed, y: (dy / len) * speed },
      size,
      color: colors[(Math.random() * colors.length) | 0],
      sides: 3 + ((Math.random() * 3) | 0), // 3..5
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: rand(-2, 2),
    });
  }

  private spawnOrb() {
    const margin = 40;
    let pos: Vec2 = { x: 0, y: 0 };
    // A few tries to avoid spawning right on top of the player.
    for (let attempt = 0; attempt < 8; attempt++) {
      pos = {
        x: rand(margin, this.width - margin),
        y: rand(margin, this.height - margin),
      };
      if (
        dist2(pos, this.player) >=
        GAME_CONFIG.orbs.minPlayerDistance ** 2
      )
        break;
    }
    this.orbs.push({ pos, radius: this.skin.orb.radius, pulse: Math.random() * Math.PI * 2 });
  }

  // ---- Score / phase emit --------------------------------------------------

  private setScore(value: number) {
    if (value === this.score) return;
    this.score = value;
    this.callbacks.onScoreChange?.(value);
  }

  private emitPhase() {
    this.callbacks.onPhaseChange?.(this.phase);
  }

  // ---- Rendering -----------------------------------------------------------

  private render() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Background fills the whole canvas (before shake) so shake never exposes edges.
    ctx.fillStyle = this.skin.background;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    if (this.shakeTime > 0) {
      const amt =
        (this.shakeTime / GAME_CONFIG.shake.hitDuration) *
        GAME_CONFIG.shake.hitMagnitude;
      ctx.translate(rand(-amt, amt), rand(-amt, amt));
    }

    this.drawGrid(ctx);
    this.drawOrbs(ctx);
    this.drawHazards(ctx);
    this.drawTrail(ctx);
    if (this.alive) this.drawPlayer(ctx);
    this.particles.render(ctx);

    ctx.restore();
  }

  private drawGrid(ctx: CanvasRenderingContext2D) {
    const { spacing, parallax } = GAME_CONFIG.grid;
    const ox = (-(this.player.x - this.width / 2) * parallax) % spacing;
    const oy = (-(this.player.y - this.height / 2) * parallax) % spacing;

    ctx.save();
    ctx.strokeStyle = this.skin.gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = ox - spacing; x <= this.width + spacing; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = oy - spacing; y <= this.height + spacing; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawOrbs(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = this.skin.orb.color;
    ctx.shadowColor = this.skin.orb.glow;
    for (const orb of this.orbs) {
      const r = orb.radius + Math.sin(orb.pulse) * 1.5;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(orb.pos.x, orb.pos.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawHazards(ctx: CanvasRenderingContext2D) {
    for (const hz of this.hazards) {
      ctx.save();
      ctx.translate(hz.pos.x, hz.pos.y);
      ctx.rotate(hz.rotation);
      ctx.strokeStyle = hz.color;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.shadowColor = this.skin.hazard.glow;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < hz.sides; i++) {
        const a = (i / hz.sides) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * hz.size;
        const py = Math.sin(a) * hz.size;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawTrail(ctx: CanvasRenderingContext2D) {
    if (this.trail.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const { color, colors } = this.skin.trail;
    const n = this.trail.length;
    if (!colors) ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const t = 1 - i / n;
      // Gradient trails blend their stops from head (i=0) to tail.
      if (colors) ctx.fillStyle = sampleGradient(colors, i / (n - 1));
      ctx.globalAlpha = t * 0.5;
      const r = this.skin.trail.width * t * 0.5;
      ctx.beginPath();
      ctx.arc(this.trail[i].x, this.trail[i].y, Math.max(0.5, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = this.skin.player.color;
    ctx.shadowColor = this.skin.player.glow;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.skin.player.radius, 0, Math.PI * 2);
    ctx.fill();
    // Bright core.
    ctx.fillStyle = "#ffffff";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(
      this.player.x,
      this.player.y,
      this.skin.player.radius * 0.4,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }
}

// ---- helpers ---------------------------------------------------------------

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function dist2(a: Vec2, b: Vec2) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

/** Sample a multi-stop gradient at fraction f in [0,1], returning an rgb() string. */
function sampleGradient(colors: string[], f: number): string {
  if (colors.length === 1) return colors[0];
  const clamped = f < 0 ? 0 : f > 1 ? 1 : f;
  const x = clamped * (colors.length - 1);
  const i = Math.floor(x);
  if (i >= colors.length - 1) return colors[colors.length - 1];
  const frac = x - i;
  const a = hexToRgb(colors[i]);
  const b = hexToRgb(colors[i + 1]);
  const r = Math.round(a[0] + (b[0] - a[0]) * frac);
  const g = Math.round(a[1] + (b[1] - a[1]) * frac);
  const bl = Math.round(a[2] + (b[2] - a[2]) * frac);
  return `rgb(${r}, ${g}, ${bl})`;
}
