import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type BurnSite,
  type GroundDecal,
} from '../types/battle';
import { mulberry32 } from './terrain';

export type ParticleKind =
  | 'smoke'
  | 'darkSmoke'
  | 'flash'
  | 'spark'
  | 'flame'
  | 'dust'
  | 'dirt'
  | 'ring';

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  age: number;
  life: number;
  alpha: number;
  color: string;
  rotation: number;
  vRot: number;
}

export interface Projectile {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  age: number;
  duration: number;
  arcHeight: number;
  onImpact?: (x: number, y: number) => void;
}

export interface RainDrop {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  speed: number;
  len: number;
  alpha: number;
}

export class EffectsEngine {
  public particles: Particle[] = [];
  public projectiles: Projectile[] = [];
  public rain: RainDrop[] = [];
  public shakeIntensity = 0;
  public windX = 14;
  public windY = -5;

  public decalCanvas: HTMLCanvasElement;
  private decalCtx: CanvasRenderingContext2D;
  private maxParticles = 1400;

  constructor() {
    this.decalCanvas = document.createElement('canvas');
    this.decalCanvas.width = WORLD_WIDTH;
    this.decalCanvas.height = WORLD_HEIGHT;
    this.decalCtx = this.decalCanvas.getContext('2d')!;

    for (let i = 0; i < 160; i++) {
      this.rain.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.7 + Math.random() * 0.65,
        len: 14 + Math.random() * 18,
        alpha: 0.08 + Math.random() * 0.14,
      });
    }
  }

  public clearTransient(): void {
    this.particles = [];
    this.projectiles = [];
    this.shakeIntensity = 0;
  }

  public rebuildDecals(decals: GroundDecal[]): void {
    this.decalCtx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    for (let i = 0; i < decals.length; i++) {
      this.stampDecalToCanvas(decals[i]);
    }
  }

  public stampDecalToCanvas(d: GroundDecal): void {
    const ctx = this.decalCtx;
    const rand = mulberry32(d.seed);
    ctx.save();
    ctx.translate(d.x, d.y);

    if (d.kind === 'blood') {
      // Desaturated authentic dark-crimson documentary blood splatter & stains
      const blobs = 4 + Math.floor(rand() * 5);
      for (let i = 0; i < blobs; i++) {
        const ang = rand() * Math.PI * 2;
        const dist = rand() * d.radius * 0.55;
        const r = d.radius * (0.24 + rand() * 0.42);
        const bx = Math.cos(ang) * dist;
        const by = Math.sin(ang) * dist;
        const g = ctx.createRadialGradient(bx, by, r * 0.1, bx, by, r);
        g.addColorStop(0, `rgba(92, 12, 14, ${0.58 * d.alpha})`);
        g.addColorStop(0.7, `rgba(68, 9, 11, ${0.42 * d.alpha})`);
        g.addColorStop(1, 'rgba(54, 7, 9, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(
          bx,
          by,
          r,
          r * (0.62 + rand() * 0.5),
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      // Fine splatter droplets
      const drops = 6 + Math.floor(rand() * 9);
      ctx.fillStyle = `rgba(104, 14, 16, ${0.65 * d.alpha})`;
      for (let i = 0; i < drops; i++) {
        const ang = rand() * Math.PI * 2;
        const dist = d.radius * (0.35 + rand() * 0.95);
        const dr = 1 + rand() * 2.4;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, dr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.kind === 'crater') {
      // Muddy artillery shell crater
      const g = ctx.createRadialGradient(0, 0, d.radius * 0.12, 0, 0, d.radius);
      g.addColorStop(0, `rgba(28, 22, 16, ${0.72 * d.alpha})`);
      g.addColorStop(0.55, `rgba(54, 42, 28, ${0.48 * d.alpha})`);
      g.addColorStop(0.82, `rgba(92, 74, 48, ${0.28 * d.alpha})`);
      g.addColorStop(1, 'rgba(54, 42, 28, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
      ctx.fill();
      // Subtle scorch rays
      ctx.strokeStyle = `rgba(24, 20, 15, ${0.35 * d.alpha})`;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const a = rand() * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * d.radius * 0.3, Math.sin(a) * d.radius * 0.3);
        ctx.lineTo(Math.cos(a) * d.radius * 0.95, Math.sin(a) * d.radius * 0.95);
        ctx.stroke();
      }
    } else {
      // Scorch mark
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, d.radius);
      g.addColorStop(0, `rgba(20, 18, 16, ${0.58 * d.alpha})`);
      g.addColorStop(1, 'rgba(20, 18, 16, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private push(p: Particle): void {
    if (this.particles.length >= this.maxParticles) {
      this.particles.splice(0, 12);
    }
    this.particles.push(p);
  }

  public spawnCannonFire(
    x: number,
    y: number,
    angle: number,
    targetX?: number,
    targetY?: number,
    intensity = 1,
    onImpact?: (ix: number, iy: number) => void
  ): void {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const mx = x + cos * 12;
    const my = y + sin * 12;

    this.shakeIntensity = Math.min(8, this.shakeIntensity + 2.2 * intensity);

    // Bright incandescent muzzle flash
    this.push({
      kind: 'flash',
      x: mx + cos * 5,
      y: my + sin * 5,
      vx: cos * 18,
      vy: sin * 18,
      size: 16 * intensity,
      endSize: 34 * intensity,
      age: 0,
      life: 0.14,
      alpha: 0.95,
      color: '#ffd87a',
      rotation: Math.random() * Math.PI * 2,
      vRot: 0,
    });

    // Core white flash
    this.push({
      kind: 'flash',
      x: mx,
      y: my,
      vx: 0,
      vy: 0,
      size: 9 * intensity,
      endSize: 16 * intensity,
      age: 0,
      life: 0.08,
      alpha: 1,
      color: '#fff8e0',
      rotation: 0,
      vRot: 0,
    });

    // Shockwave ring
    this.push({
      kind: 'ring',
      x: mx + cos * 6,
      y: my + sin * 6,
      vx: cos * 12,
      vy: sin * 12,
      size: 4,
      endSize: 34 * intensity,
      age: 0,
      life: 0.28,
      alpha: 0.45,
      color: '#f4e6c8',
      rotation: 0,
      vRot: 0,
    });

    // Gunpowder embers/sparks
    for (let i = 0; i < Math.round(7 * intensity); i++) {
      const spread = (Math.random() - 0.5) * 0.65;
      const spd = (75 + Math.random() * 140) * intensity;
      this.push({
        kind: 'spark',
        x: mx,
        y: my,
        vx: Math.cos(angle + spread) * spd,
        vy: Math.sin(angle + spread) * spd,
        size: 1.8 + Math.random() * 1.8,
        endSize: 0.4,
        age: 0,
        life: 0.2 + Math.random() * 0.25,
        alpha: 0.95,
        color: Math.random() > 0.4 ? '#ffae38' : '#ffe694',
        rotation: 0,
        vRot: 0,
      });
    }

    // Rolling billow of dense white-grey cannon smoke
    const puffs = Math.round(7 * intensity);
    for (let i = 0; i < puffs; i++) {
      const spread = (Math.random() - 0.5) * 0.85;
      const spd = (24 + Math.random() * 68) * intensity;
      this.push({
        kind: 'smoke',
        x: mx + (Math.random() - 0.5) * 6,
        y: my + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle + spread) * spd,
        vy: Math.sin(angle + spread) * spd,
        size: (8 + Math.random() * 7) * intensity,
        endSize: (34 + Math.random() * 28) * intensity,
        age: 0,
        life: 2.8 + Math.random() * 2.6,
        alpha: 0.46 + Math.random() * 0.2,
        color: '#e7e4dc',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.4,
      });
    }

    // Arcing cannonball if target specified
    if (targetX !== undefined && targetY !== undefined) {
      const dist = Math.hypot(targetX - mx, targetY - my);
      if (dist > 35) {
        const duration = Math.min(1.85, Math.max(0.32, dist / 390));
        this.projectiles.push({
          x0: mx,
          y0: my,
          x1: targetX + (Math.random() - 0.5) * 18,
          y1: targetY + (Math.random() - 0.5) * 18,
          age: 0,
          duration,
          arcHeight: Math.min(95, dist * 0.16),
          onImpact,
        });
      }
    }
  }

  public spawnImpact(x: number, y: number, intensity = 1): void {
    this.shakeIntensity = Math.min(7, this.shakeIntensity + 1.5 * intensity);

    this.push({
      kind: 'flash',
      x,
      y,
      vx: 0,
      vy: 0,
      size: 10 * intensity,
      endSize: 22 * intensity,
      age: 0,
      life: 0.12,
      alpha: 0.75,
      color: '#ffba52',
      rotation: 0,
      vRot: 0,
    });

    this.push({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      size: 3,
      endSize: 28 * intensity,
      age: 0,
      life: 0.34,
      alpha: 0.42,
      color: '#c9b38c',
      rotation: 0,
      vRot: 0,
    });

    // Mud & earth clods
    for (let i = 0; i < Math.round(9 * intensity); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (25 + Math.random() * 85) * intensity;
      this.push({
        kind: 'dirt',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 15,
        size: 2.2 + Math.random() * 2.8,
        endSize: 1,
        age: 0,
        life: 0.42 + Math.random() * 0.32,
        alpha: 0.85,
        color: Math.random() > 0.4 ? '#4d3c27' : '#332719',
        rotation: 0,
        vRot: 0,
      });
    }

    // Impact smoke/dust plume
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 8 + Math.random() * 22;
      this.push({
        kind: 'dust',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 8 * intensity,
        endSize: 28 * intensity,
        age: 0,
        life: 1.5 + Math.random() * 1.1,
        alpha: 0.48,
        color: '#8e7f67',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  public spawnMusketVolley(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    fireAngle: number,
    density = 1
  ): void {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const count = Math.min(22, Math.max(5, Math.round((len / 9) * density)));
    const cos = Math.cos(fireAngle);
    const sin = Math.sin(fireAngle);

    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const px = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 3;
      const py = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 3;
      const stagger = -Math.random() * 0.14;

      // Tiny crisp orange-white muzzle spark
      this.push({
        kind: 'flash',
        x: px + cos * 6,
        y: py + sin * 6,
        vx: cos * 14,
        vy: sin * 14,
        size: 5 + Math.random() * 3,
        endSize: 10 + Math.random() * 4,
        age: stagger,
        life: 0.09,
        alpha: 0.92,
        color: '#ffdf88',
        rotation: 0,
        vRot: 0,
      });

      // Lingering musket smoke puff
      const spread = (Math.random() - 0.5) * 0.5;
      const spd = 16 + Math.random() * 28;
      this.push({
        kind: 'smoke',
        x: px + cos * 8,
        y: py + sin * 8,
        vx: Math.cos(fireAngle + spread) * spd,
        vy: Math.sin(fireAngle + spread) * spd,
        size: 5 + Math.random() * 4,
        endSize: 20 + Math.random() * 14,
        age: stagger,
        life: 2.0 + Math.random() * 1.9,
        alpha: 0.4 + Math.random() * 0.16,
        color: '#ece9e1',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  public spawnSmokePuff(x: number, y: number, radius = 28): void {
    for (let i = 0; i < 3; i++) {
      this.push({
        kind: 'smoke',
        x: x + (Math.random() - 0.5) * radius * 0.6,
        y: y + (Math.random() - 0.5) * radius * 0.6,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        size: radius * 0.55,
        endSize: radius * 1.65,
        age: 0,
        life: 5.5 + Math.random() * 4.5,
        alpha: 0.34,
        color: '#dfdcd3',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  public spawnDust(x: number, y: number, radius = 18): void {
    for (let i = 0; i < 2; i++) {
      this.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * radius,
        y: y + (Math.random() - 0.5) * radius,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 0.5) * 16,
        size: radius * 0.4,
        endSize: radius * 1.35,
        age: 0,
        life: 1.4 + Math.random() * 1.0,
        alpha: 0.34,
        color: '#9b8864',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  public step(dt: number, burnSites: BurnSite[], showSmoke: boolean): void {
    // Decay camera shake
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 16);

    // Emit fire & rising dark smoke at burn sites
    if (showSmoke && burnSites.length > 0) {
      for (const b of burnSites) {
        if (Math.random() < dt * 16 * b.intensity) {
          this.push({
            kind: 'flame',
            x: b.x + (Math.random() - 0.5) * 16 * b.intensity,
            y: b.y + (Math.random() - 0.5) * 12 * b.intensity,
            vx: this.windX * 0.35 + (Math.random() - 0.5) * 10,
            vy: -18 - Math.random() * 22,
            size: (6 + Math.random() * 5) * b.intensity,
            endSize: 1.5,
            age: 0,
            life: 0.38 + Math.random() * 0.3,
            alpha: 0.9,
            color: Math.random() > 0.45 ? '#ff7d24' : '#ffd04d',
            rotation: 0,
            vRot: 0,
          });
        }
        if (Math.random() < dt * 6.5 * b.intensity) {
          this.push({
            kind: 'darkSmoke',
            x: b.x + (Math.random() - 0.5) * 12 * b.intensity,
            y: b.y - 6 + (Math.random() - 0.5) * 8 * b.intensity,
            vx: this.windX * 1.15 + (Math.random() - 0.5) * 8,
            vy: this.windY * 1.15 - 12,
            size: 10 * b.intensity,
            endSize: 44 * b.intensity,
            age: 0,
            life: 3.4 + Math.random() * 2.4,
            alpha: 0.44,
            color: '#2d2b28',
            rotation: 0,
            vRot: 0,
          });
        }
      }
    }

    // Step projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;
      if (pr.age >= pr.duration) {
        this.spawnImpact(pr.x1, pr.y1, 0.95);
        if (pr.onImpact) pr.onImpact(pr.x1, pr.y1);
        this.projectiles.splice(i, 1);
      }
    }

    // Step particles
    const drag = Math.exp(-dt * 2.6);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.age < 0) continue;

      if (p.kind === 'smoke' || p.kind === 'darkSmoke' || p.kind === 'dust') {
        p.vx = p.vx * drag + this.windX * dt * 0.85;
        p.vy = p.vy * drag + this.windY * dt * 0.85;
      } else if (p.kind === 'spark' || p.kind === 'dirt') {
        p.vx *= drag;
        p.vy *= drag;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }

    // Step screen-space rain
    for (let i = 0; i < this.rain.length; i++) {
      const r = this.rain[i];
      r.x -= r.speed * dt * 0.24;
      r.y += r.speed * dt * 1.15;
      if (r.y > 1.05) {
        r.y = -0.05;
        r.x = Math.random();
      }
      if (r.x < -0.05) {
        r.x = 1.05;
      }
    }
  }
}
