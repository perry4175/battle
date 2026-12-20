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
  | 'muzzleCone'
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
  length?: number;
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
  public windX = 16;
  public windY = -5;

  public decalCanvas: HTMLCanvasElement;
  private decalCtx: CanvasRenderingContext2D;
  private maxParticles = 1650;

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
      // Authentic documentary gore & blood splatters: organic dried maroon pools,
      // wet deep-crimson edges, directional spray streaks, and fine trampled speckling.
      const baseAngle = d.angle ?? rand() * Math.PI * 2;
      const a = Math.min(1, d.alpha);

      // 1. Wide soaked mud/dried-blood ground stain underpool
      const stainR = d.radius * (0.95 + rand() * 0.45);
      const stainG = ctx.createRadialGradient(0, 0, stainR * 0.08, 0, 0, stainR);
      stainG.addColorStop(0, `rgba(48, 6, 7, ${0.52 * a})`);
      stainG.addColorStop(0.55, `rgba(74, 10, 11, ${0.34 * a})`);
      stainG.addColorStop(1, 'rgba(46, 8, 8, 0)');
      ctx.fillStyle = stainG;
      ctx.beginPath();
      ctx.ellipse(0, 0, stainR, stainR * (0.58 + rand() * 0.32), baseAngle, 0, Math.PI * 2);
      ctx.fill();

      // 2. Irregular multi-lobe organic crimson pools (clustered slightly asymmetrically)
      const pools = 3 + Math.floor(rand() * 4);
      for (let p = 0; p < pools; p++) {
        const pAng = baseAngle + (rand() - 0.5) * 1.9;
        const pDist = rand() * d.radius * 0.48;
        const px = Math.cos(pAng) * pDist;
        const py = Math.sin(pAng) * pDist;
        const baseR = d.radius * (0.22 + rand() * 0.36);

        const lobes = 7 + Math.floor(rand() * 4);
        ctx.beginPath();
        for (let i = 0; i <= lobes; i++) {
          const theta = (i / lobes) * Math.PI * 2;
          const jitter = 0.62 + rand() * 0.68;
          const rx = Math.cos(theta) * baseR * jitter;
          const ry = Math.sin(theta) * baseR * jitter * (0.58 + rand() * 0.48);
          const rotX = rx * Math.cos(baseAngle) - ry * Math.sin(baseAngle);
          const rotY = rx * Math.sin(baseAngle) + ry * Math.cos(baseAngle);
          if (i === 0) ctx.moveTo(px + rotX, py + rotY);
          else {
            const prevTheta = ((i - 0.5) / lobes) * Math.PI * 2;
            const cJit = 0.68 + rand() * 0.62;
            const cx = Math.cos(prevTheta) * baseR * cJit;
            const cy = Math.sin(prevTheta) * baseR * cJit * 0.78;
            const crx = cx * Math.cos(baseAngle) - cy * Math.sin(baseAngle);
            const cry = cx * Math.sin(baseAngle) + cy * Math.cos(baseAngle);
            ctx.quadraticCurveTo(px + crx, py + cry, px + rotX, py + rotY);
          }
        }
        ctx.closePath();

        // Dark dried maroon core transitioning into richer crimson rim
        const g = ctx.createRadialGradient(px, py, baseR * 0.05, px, py, baseR * 1.25);
        g.addColorStop(0, `rgba(42, 4, 5, ${0.86 * a})`);
        g.addColorStop(0.45, `rgba(98, 9, 11, ${0.78 * a})`);
        g.addColorStop(0.84, `rgba(128, 13, 15, ${0.56 * a})`);
        g.addColorStop(1, 'rgba(84, 9, 11, 0)');
        ctx.fillStyle = g;
        ctx.fill();
      }

      // 3. Directional splatter streaks (tapered teardrop arcs spraying away from impact)
      const streaks = 5 + Math.floor(rand() * 7);
      for (let i = 0; i < streaks; i++) {
        const fan = (rand() - 0.5) * 1.65;
        const sa = baseAngle + fan;
        const startDist = d.radius * (0.1 + rand() * 0.35);
        const len = d.radius * (0.45 + rand() * 1.18);
        const width = 1.1 + rand() * Math.min(4.2, d.radius * 0.14);

        const sx = Math.cos(sa) * startDist;
        const sy = Math.sin(sa) * startDist;
        const ex = Math.cos(sa) * (startDist + len);
        const ey = Math.sin(sa) * (startDist + len);
        const nx = -Math.sin(sa);
        const ny = Math.cos(sa);

        ctx.fillStyle =
          rand() > 0.32
            ? `rgba(116, 11, 13, ${(0.62 + rand() * 0.28) * a})`
            : `rgba(58, 6, 8, ${(0.72 + rand() * 0.22) * a})`;
        ctx.beginPath();
        ctx.moveTo(sx + nx * width * 0.85, sy + ny * width * 0.85);
        ctx.quadraticCurveTo(
          (sx + ex) * 0.5 + nx * width * 0.35,
          (sy + ey) * 0.5 + ny * width * 0.35,
          ex,
          ey
        );
        ctx.quadraticCurveTo(
          (sx + ex) * 0.5 - nx * width * 0.35,
          (sy + ey) * 0.5 - ny * width * 0.35,
          sx - nx * width * 0.85,
          sy - ny * width * 0.85
        );
        ctx.closePath();
        ctx.fill();

        // Trailing droplet off streak tip
        if (rand() > 0.3) {
          const td = startDist + len + 2 + rand() * 8;
          ctx.beginPath();
          ctx.ellipse(
            Math.cos(sa) * td,
            Math.sin(sa) * td,
            1.4 + rand() * 2.2,
            0.9 + rand() * 1.2,
            sa,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      // 4. Fine scattered spray & trampled gore micro-droplets
      const drops = 18 + Math.floor(rand() * 24);
      for (let i = 0; i < drops; i++) {
        const forwardBias = rand() > 0.35;
        const ang = forwardBias
          ? baseAngle + (rand() - 0.5) * 1.8
          : rand() * Math.PI * 2;
        const dist = d.radius * (0.2 + rand() * 1.48);
        const dr = 0.65 + rand() * Math.min(2.6, d.radius * 0.085);
        const shade = rand();
        ctx.fillStyle =
          shade > 0.62
            ? `rgba(142, 16, 18, ${(0.58 + rand() * 0.3) * a})`
            : shade > 0.25
              ? `rgba(92, 9, 11, ${(0.64 + rand() * 0.28) * a})`
              : `rgba(42, 5, 6, ${(0.72 + rand() * 0.22) * a})`;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(ang) * dist,
          Math.sin(ang) * dist,
          dr * (1 + rand() * 0.8),
          dr * (0.6 + rand() * 0.4),
          ang,
          0,
          Math.PI * 2
        );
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
      this.particles.splice(0, 16);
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
    const mx = x + cos * 11;
    const my = y + sin * 11;

    // 1. Directional black-powder muzzle blast flame tongue (narrow forward jet)
    this.push({
      kind: 'muzzleCone',
      x: mx,
      y: my,
      vx: cos * 22,
      vy: sin * 22,
      size: 6.5 * intensity,
      endSize: 10 * intensity,
      length: (26 + Math.random() * 10) * intensity,
      age: 0,
      life: 0.115,
      alpha: 0.96,
      color: '#ff9c32',
      rotation: angle + (Math.random() - 0.5) * 0.08,
      vRot: 0,
    });

    // 2. Incandescent muzzle bloom & white-hot breech core
    this.push({
      kind: 'flash',
      x: mx + cos * 6,
      y: my + sin * 6,
      vx: cos * 16,
      vy: sin * 16,
      size: 11 * intensity,
      endSize: 22 * intensity,
      age: 0,
      life: 0.1,
      alpha: 0.92,
      color: '#ffcb62',
      rotation: 0,
      vRot: 0,
    });
    this.push({
      kind: 'flash',
      x: mx + cos * 2,
      y: my + sin * 2,
      vx: 0,
      vy: 0,
      size: 5.5 * intensity,
      endSize: 10 * intensity,
      age: 0,
      life: 0.065,
      alpha: 1,
      color: '#fff9e6',
      rotation: 0,
      vRot: 0,
    });

    // Touch-hole / breech vent flash at rear of barrel
    this.push({
      kind: 'flash',
      x: x - cos * 3,
      y: y - sin * 3,
      vx: 0,
      vy: -6,
      size: 3.5 * intensity,
      endSize: 6 * intensity,
      age: 0,
      life: 0.06,
      alpha: 0.78,
      color: '#ffd278',
      rotation: 0,
      vRot: 0,
    });

    // 3. Concussive blast shockwave ring ahead of muzzle
    this.push({
      kind: 'ring',
      x: mx + cos * 10,
      y: my + sin * 10,
      vx: cos * 18,
      vy: sin * 18,
      size: 3,
      endSize: 28 * intensity,
      age: 0,
      life: 0.24,
      alpha: 0.36,
      color: '#ede2cb',
      rotation: 0,
      vRot: 0,
    });

    // 4. Burning black-powder sparks spraying in a tight forward cone
    for (let i = 0; i < Math.round(9 * intensity); i++) {
      const spread = (Math.random() - 0.5) * 0.42;
      const spd = (95 + Math.random() * 175) * intensity;
      this.push({
        kind: 'spark',
        x: mx + cos * 3,
        y: my + sin * 3,
        vx: Math.cos(angle + spread) * spd,
        vy: Math.sin(angle + spread) * spd,
        size: 1.4 + Math.random() * 1.4,
        endSize: 0.3,
        age: 0,
        life: 0.14 + Math.random() * 0.18,
        alpha: 0.95,
        color: Math.random() > 0.38 ? '#ff9d2e' : '#ffe594',
        rotation: 0,
        vRot: 0,
      });
    }

    // 5. Ground blast dust kicked up beneath & forward of the muzzle
    for (let i = 0; i < Math.round(4 * intensity); i++) {
      const spread = (Math.random() - 0.5) * 1.35;
      const spd = (18 + Math.random() * 44) * intensity;
      this.push({
        kind: 'dust',
        x: mx + cos * (6 + Math.random() * 14),
        y: my + sin * (6 + Math.random() * 14),
        vx: Math.cos(angle + spread) * spd,
        vy: Math.sin(angle + spread) * spd,
        size: (5 + Math.random() * 4) * intensity,
        endSize: (22 + Math.random() * 12) * intensity,
        age: 0,
        life: 1.1 + Math.random() * 0.8,
        alpha: 0.34,
        color: '#9b8a68',
        rotation: 0,
        vRot: 0,
      });
    }

    // 6. Layered directional black-powder smoke jet (dense bright core + cooler expanding outer cloud)
    const puffs = Math.round(10 * intensity);
    for (let i = 0; i < puffs; i++) {
      const t = i / Math.max(1, puffs - 1);
      const spread = (Math.random() - 0.5) * (0.28 + t * 0.55);
      const spd = (42 + (1 - t) * 92 + Math.random() * 32) * intensity;
      const forwardOffset = 4 + t * 24;
      const shadeRoll = Math.random();
      const smokeColor =
        shadeRoll > 0.55 ? '#f2efe7' : shadeRoll > 0.22 ? '#dad7ce' : '#bab7ae';
      this.push({
        kind: 'smoke',
        x: mx + cos * forwardOffset + (Math.random() - 0.5) * 5,
        y: my + sin * forwardOffset + (Math.random() - 0.5) * 5,
        vx: Math.cos(angle + spread) * spd,
        vy: Math.sin(angle + spread) * spd,
        size: (5.5 + t * 5 + Math.random() * 4) * intensity,
        endSize: (26 + t * 22 + Math.random() * 20) * intensity,
        age: -t * 0.04,
        life: 3.1 + Math.random() * 2.8,
        alpha: 0.42 + Math.random() * 0.2,
        color: smokeColor,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.35,
      });
    }

    // 7. Arcing solid iron roundshot if target specified
    if (targetX !== undefined && targetY !== undefined) {
      const dist = Math.hypot(targetX - mx, targetY - my);
      if (dist > 35) {
        const duration = Math.min(1.65, Math.max(0.28, dist / 430));
        this.projectiles.push({
          x0: mx,
          y0: my,
          x1: targetX + (Math.random() - 0.5) * 20,
          y1: targetY + (Math.random() - 0.5) * 20,
          age: 0,
          duration,
          arcHeight: Math.min(82, dist * 0.13),
          onImpact,
        });
      }
    }
  }

  /**
   * Close-range canister shot (case shot): wide devastating fan of brass-white sparks,
   * lead/iron pellets, heavier billowing white-grey smoke cone, and brutal visual punch.
   */
  public spawnCanisterShot(
    x: number,
    y: number,
    angle: number,
    intensity = 1,
    targetX?: number,
    targetY?: number,
    onImpact?: (ix: number, iy: number) => void
  ): void {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const mx = x + cos * 11;
    const my = y + sin * 11;

    // 1. Wide bright orange-white muzzle blast cone
    this.push({
      kind: 'muzzleCone',
      x: mx,
      y: my,
      vx: cos * 28,
      vy: sin * 28,
      size: 13 * intensity,
      endSize: 22 * intensity,
      length: (40 + Math.random() * 14) * intensity,
      age: 0,
      life: 0.14,
      alpha: 0.98,
      color: '#ffb648',
      rotation: angle + (Math.random() - 0.5) * 0.12,
      vRot: 0,
    });
    this.push({
      kind: 'flash',
      x: mx + cos * 8,
      y: my + sin * 8,
      vx: cos * 24,
      vy: sin * 24,
      size: 16 * intensity,
      endSize: 32 * intensity,
      age: 0,
      life: 0.12,
      alpha: 0.96,
      color: '#fff3c4',
      rotation: 0,
      vRot: 0,
    });

    // 2. Concussive wide shockwave ring
    this.push({
      kind: 'ring',
      x: mx + cos * 12,
      y: my + sin * 12,
      vx: cos * 24,
      vy: sin * 24,
      size: 4,
      endSize: 42 * intensity,
      age: 0,
      life: 0.24,
      alpha: 0.44,
      color: '#f2e8d4',
      rotation: 0,
      vRot: 0,
    });

    // 3. Broad deadly cone of canister iron balls & sparks fanning out ~44 degrees
    const pelletCount = Math.round(28 * intensity);
    for (let i = 0; i < pelletCount; i++) {
      const spread = (Math.random() - 0.5) * 0.78;
      const spd = (195 + Math.random() * 290) * intensity;
      this.push({
        kind: 'spark',
        x: mx + cos * 4,
        y: my + sin * 4,
        vx: Math.cos(angle + spread) * spd,
        vy: Math.sin(angle + spread) * spd,
        size: 1.6 + Math.random() * 1.8,
        endSize: 0.4,
        age: 0,
        life: 0.18 + Math.random() * 0.24,
        alpha: 0.98,
        color: i % 3 === 0 ? '#fff6d1' : i % 2 === 0 ? '#ffad38' : '#d6b68c',
        rotation: 0,
        vRot: 0,
      });
    }

    // 4. Light wispy canister smoke (much less opaque than roundshot barrage so field stays clear)
    const puffs = Math.max(2, Math.round(3 * intensity));
    for (let i = 0; i < puffs; i++) {
      const t = i / Math.max(1, puffs - 1);
      const spread = (Math.random() - 0.5) * (0.35 + t * 0.4);
      const spd = (32 + (1 - t) * 58 + Math.random() * 20) * intensity;
      const fwd = 6 + t * 18;
      this.push({
        kind: 'smoke',
        x: mx + cos * fwd + (Math.random() - 0.5) * 4,
        y: my + sin * fwd + (Math.random() - 0.5) * 4,
        vx: Math.cos(angle + spread) * spd,
        vy: Math.sin(angle + spread) * spd,
        size: (3.5 + t * 2 + Math.random() * 2) * intensity,
        endSize: (11 + t * 6 + Math.random() * 5) * intensity,
        age: -t * 0.02,
        life: 0.75 + Math.random() * 0.55,
        alpha: 0.16 + Math.random() * 0.08,
        color: Math.random() > 0.4 ? '#f2efe6' : '#d8d4c9',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.3,
      });
    }

    if (onImpact && targetX !== undefined && targetY !== undefined) {
      onImpact(targetX, targetY);
    }
  }

  public spawnImpact(x: number, y: number, intensity = 1): void {
    this.push({
      kind: 'flash',
      x,
      y,
      vx: 0,
      vy: 0,
      size: 6 * intensity,
      endSize: 14 * intensity,
      age: 0,
      life: 0.08,
      alpha: 0.55,
      color: '#ffbe62',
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
      endSize: 24 * intensity,
      age: 0,
      life: 0.32,
      alpha: 0.44,
      color: '#c2ae88',
      rotation: 0,
      vRot: 0,
    });

    // Mud & turf clods flung outward
    for (let i = 0; i < Math.round(12 * intensity); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (24 + Math.random() * 92) * intensity;
      this.push({
        kind: 'dirt',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 18,
        size: 1.8 + Math.random() * 2.6,
        endSize: 0.8,
        age: 0,
        life: 0.42 + Math.random() * 0.34,
        alpha: 0.88,
        color: Math.random() > 0.38 ? '#4c3b26' : '#2f2418',
        rotation: 0,
        vRot: 0,
      });
    }

    // Impact earth & smoke plume
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 8 + Math.random() * 26;
      this.push({
        kind: 'dust',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 7 * intensity,
        endSize: (26 + Math.random() * 10) * intensity,
        age: 0,
        life: 1.5 + Math.random() * 1.1,
        alpha: 0.52,
        color: i === 0 ? '#6f624c' : '#948469',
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

      // Compact musket smoke puff so formations remain crisp
      const spread = (Math.random() - 0.5) * 0.42;
      const spd = 14 + Math.random() * 22;
      this.push({
        kind: 'smoke',
        x: px + cos * 7,
        y: py + sin * 7,
        vx: Math.cos(fireAngle + spread) * spd,
        vy: Math.sin(fireAngle + spread) * spd,
        size: 3.6 + Math.random() * 2.5,
        endSize: 12 + Math.random() * 8,
        age: stagger,
        life: 1.35 + Math.random() * 1.1,
        alpha: 0.24 + Math.random() * 0.1,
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

  public spawnBloodBurst(
    x: number,
    y: number,
    intensity = 1,
    dirAngle?: number
  ): void {
    const count = Math.round(16 * intensity);
    for (let i = 0; i < count; i++) {
      const directional = dirAngle !== undefined && Math.random() < 0.72;
      const a = directional
        ? dirAngle + (Math.random() - 0.5) * 1.35
        : Math.random() * Math.PI * 2;
      const spd = (22 + Math.random() * 88) * intensity;
      const shade = Math.random();
      this.push({
        kind: 'dirt',
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.9 + Math.random() * 3.0,
        endSize: 0.75,
        age: 0,
        life: 0.34 + Math.random() * 0.3,
        alpha: 0.92,
        color:
          shade > 0.52 ? '#9e1215' : shade > 0.2 ? '#6e0b0d' : '#3d0607',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  public step(dt: number, burnSites: BurnSite[], showSmoke: boolean): void {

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
