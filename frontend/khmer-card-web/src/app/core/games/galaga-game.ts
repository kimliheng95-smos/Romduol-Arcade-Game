import { BaseGame, rectsOverlap } from './base-game';

interface Bug {
  x: number;
  y: number;
  baseX: number;
  row: number;
  dive: number;
  dead: boolean;
}

interface Laser {
  x: number;
  y: number;
  vy: number;
  fromPlayer: boolean;
}

/** Galaga-style space shooter: dodge diving alien bugs and clear 3 waves. */
export class GalagaGame extends BaseGame {
  private px = 310;
  private cd = 0;
  private invuln = 0;
  private wave = 1;
  private bugs: Bug[] = [];
  private lasers: Laser[] = [];

  protected reset(): void {
    this.px = 310;
    this.cd = 0;
    this.invuln = 1.5;
    this.wave = 1;
    this.lasers = [];
    this.spawnWave();
  }

  private spawnWave(): void {
    this.bugs = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        const x = 120 + c * 54;
        const y = 48 + r * 36;
        this.bugs.push({ x, y, baseX: x, row: r, dive: 0, dead: false });
      }
    }
  }

  protected update(dt: number): void {
    this.invuln = Math.max(0, this.invuln - dt);
    const dir = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    this.px = Math.max(20, Math.min(this.W - 44, this.px + dir * 240 * dt));

    this.cd -= dt;
    if ((this.held.has('a') || this.held.has('b') || this.held.has('up')) && this.cd <= 0) {
      this.cd = 0.2;
      this.lasers.push({ x: this.px + 11, y: this.H - 42, vy: -440, fromPlayer: true });
      this.sfx('laser');
    }

    const sway = Math.sin(this.time * 2.1) * 42;
    for (const b of this.bugs) {
      if (b.dead) continue;
      if (b.dive > 0) {
        b.y += (150 + this.wave * 20) * dt;
        b.x += Math.sin(this.time * 5 + b.row) * 90 * dt;
        if (b.y > this.H + 20) {
          b.y = 48 + b.row * 36;
          b.dive = 0;
        }
      } else {
        b.x = b.baseX + sway;
        if (Math.random() < dt * (0.04 + this.wave * 0.02)) {
          b.dive = 1;
        }
      }
      if (Math.random() < dt * 0.14) {
        this.lasers.push({ x: b.x + 10, y: b.y + 18, vy: 210, fromPlayer: false });
      }
    }

    for (const l of this.lasers) l.y += l.vy * dt;
    this.lasers = this.lasers.filter((l) => l.y > -20 && l.y < this.H + 20);

    // Collisions
    for (const l of this.lasers) {
      if (l.fromPlayer) {
        const hit = this.bugs.find((b) => !b.dead && rectsOverlap(l.x - 2, l.y, 4, 12, b.x, b.y, 24, 18));
        if (hit) {
          hit.dead = true;
          l.y = -100;
          this.addScore(hit.row === 0 ? 150 : 100);
          this.sfx('boom');
        }
      } else if (this.invuln <= 0 && rectsOverlap(l.x - 2, l.y, 4, 10, this.px, this.H - 36, 24, 20)) {
        l.y = this.H + 100;
        this.hurt();
      }
    }

    if (
      this.invuln <= 0 &&
      this.bugs.some((b) => !b.dead && rectsOverlap(b.x, b.y, 24, 18, this.px, this.H - 36, 24, 20))
    ) {
      this.hurt();
    }

    this.bugs = this.bugs.filter((b) => !b.dead);
    if (this.bugs.length === 0) {
      if (this.wave >= 8) {
        this.addScore(1500);
        this.finish(true);
      } else {
        this.wave++;
        this.sfx('clear');
        this.spawnWave();
      }
    }
  }

  private hurt(): void {
    this.setLives(this.lives - 1);
    this.sfx('hit');
    if (this.lives <= 0) this.finish(false);
    else this.invuln = 2;
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#040610';
    ctx.fillRect(0, 0, this.W, this.H);

    // Scrolling starfield
    for (let i = 0; i < 45; i++) {
      const sx = (i * 139) % this.W;
      const sy = ((i * 83 + Math.floor(this.time * 45)) % this.H + this.H) % this.H;
      ctx.fillStyle = i % 4 === 0 ? '#6ea8ff' : '#ffffff';
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Alien bugs
    const bugColors = ['#ff5252', '#ffca28', '#4fc3f7'];
    for (const b of this.bugs) {
      ctx.fillStyle = bugColors[b.row % 3];
      ctx.fillRect(b.x + 4, b.y, 16, 12);
      ctx.fillRect(b.x, b.y + 4, 24, 8);
      ctx.fillStyle = '#040610';
      ctx.fillRect(b.x + 6, b.y + 4, 4, 4);
      ctx.fillRect(b.x + 14, b.y + 4, 4, 4);
    }

    // Player fighter
    if (this.invuln <= 0 || Math.floor(this.time * 12) % 2 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(this.px + 10, this.H - 40, 4, 18);
      ctx.fillRect(this.px + 4, this.H - 30, 16, 10);
      ctx.fillStyle = '#ef5350';
      ctx.fillRect(this.px, this.H - 26, 4, 8);
      ctx.fillRect(this.px + 20, this.H - 26, 4, 8);
    }

    // Lasers
    for (const l of this.lasers) {
      ctx.fillStyle = l.fromPlayer ? '#4fc3f7' : '#ff5252';
      ctx.fillRect(l.x - 1.5, l.y, 3, 10);
    }

    this.text(ctx, `WAVE ${this.wave}/8`, 12, 22, 13, '#ffe082');
  }
}
