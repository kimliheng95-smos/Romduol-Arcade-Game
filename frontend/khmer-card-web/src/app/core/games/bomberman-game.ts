import { BaseGame } from './base-game';

const COLS = 15;
const ROWS = 11;
const T = 30;
const OX = 95;
const OY = 15;

interface Bomb {
  gx: number;
  gy: number;
  fuse: number;
}

interface Blast {
  gx: number;
  gy: number;
  t: number;
}

interface Enemy {
  x: number;
  y: number;
  dx: number;
  dy: number;
  dead: boolean;
}

/** Classic Bomberman: blast bricks, defeat monsters, find the exit door. */
export class BombermanGame extends BaseGame {
  private grid: string[][] = []; // '#' solid, 'B' brick, ' ' empty
  private px = 1 * T + 4;
  private py = 1 * T + 4;
  private bombs: Bomb[] = [];
  private blasts: Blast[] = [];
  private enemies: Enemy[] = [];
  private door = { gx: 13, gy: 9 };
  private invuln = 0;
  private stage = 1;
  private readonly maxStages = 5;

  protected reset(): void {
    this.stage = 1;
    this.startStage();
  }

  private startStage(): void {
    this.grid = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => {
        if (r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0)) {
          return '#';
        }
        if (r <= 2 && c <= 2) return ' ';
        return Math.random() < 0.42 ? 'B' : ' ';
      }),
    );
    const brickCells: [number, number][] = [];
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (this.grid[r][c] === 'B') brickCells.push([c, r]);
      }
    }
    const pick = brickCells[Math.floor(Math.random() * brickCells.length)] ?? [13, 9];
    this.door = { gx: pick[0], gy: pick[1] };

    this.px = 1 * T + 4;
    this.py = 1 * T + 4;
    this.bombs = [];
    this.blasts = [];
    this.invuln = 1.5;

    this.enemies = [];
    const enemyTarget = 3 + this.stage * 2;
    for (let r = 3; r < ROWS - 1 && this.enemies.length < enemyTarget; r += 2) {
      for (let c = 3; c < COLS - 1 && this.enemies.length < enemyTarget; c += 2) {
        if (this.grid[r][c] === ' ') {
          this.enemies.push({ x: c * T + 4, y: r * T + 4, dx: 1, dy: 0, dead: false });
        }
      }
    }
  }

  private blocked(x: number, y: number, size = 22): boolean {
    const pts = [
      [x, y],
      [x + size, y],
      [x, y + size],
      [x + size, y + size],
    ];
    for (const [cx, cy] of pts) {
      const gx = Math.floor(cx / T);
      const gy = Math.floor(cy / T);
      const cell = this.grid[gy]?.[gx];
      if (!cell || cell === '#' || cell === 'B') return true;
    }
    return false;
  }

  private detonate(b: Bomb): void {
    this.sfx('boom');
    const dirs = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      const range = dx === 0 && dy === 0 ? 0 : 2;
      for (let step = dx === 0 && dy === 0 ? 0 : 1; step <= range; step++) {
        const gx = b.gx + dx * step;
        const gy = b.gy + dy * step;
        const cell = this.grid[gy]?.[gx];
        if (!cell || cell === '#') break;
        this.blasts.push({ gx, gy, t: 0.4 });
        if (cell === 'B') {
          this.grid[gy][gx] = ' ';
          this.addScore(20);
          break;
        }
      }
    }
  }

  protected update(dt: number): void {
    this.invuln = Math.max(0, this.invuln - dt);

    const speed = 115;
    let mx = ((this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0)) * speed * dt;
    let my = ((this.held.has('down') ? 1 : 0) - (this.held.has('up') ? 1 : 0)) * speed * dt;
    if (mx !== 0 && !this.blocked(this.px + mx, this.py)) this.px += mx;
    if (my !== 0 && !this.blocked(this.px, this.py + my)) this.py += my;

    if (this.pressed.has('a') || this.pressed.has('b')) {
      const gx = Math.floor((this.px + 11) / T);
      const gy = Math.floor((this.py + 11) / T);
      if (this.bombs.length < 2 && !this.bombs.some((b) => b.gx === gx && b.gy === gy)) {
        this.bombs.push({ gx, gy, fuse: 2.0 });
        this.sfx('bounce');
      }
    }

    for (const b of this.bombs) b.fuse -= dt;
    const exploded = this.bombs.filter((b) => b.fuse <= 0);
    this.bombs = this.bombs.filter((b) => b.fuse > 0);
    exploded.forEach((b) => this.detonate(b));

    this.blasts.forEach((bl) => (bl.t -= dt));
    this.blasts = this.blasts.filter((bl) => bl.t > 0);

    // Enemies
    for (const e of this.enemies) {
      if (e.dead) continue;
      const eSpeed = 55 + (this.stage - 1) * 10;
      const nx = e.x + e.dx * eSpeed * dt;
      const ny = e.y + e.dy * eSpeed * dt;
      if (!this.blocked(nx, ny)) {
        e.x = nx;
        e.y = ny;
      } else {
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        const pick = dirs[Math.floor(Math.random() * dirs.length)];
        e.dx = pick[0];
        e.dy = pick[1];
      }
      const egx = Math.floor((e.x + 11) / T);
      const egy = Math.floor((e.y + 11) / T);
      if (this.blasts.some((bl) => bl.gx === egx && bl.gy === egy)) {
        e.dead = true;
        this.addScore(150);
      }
      if (!e.dead && this.invuln <= 0 && Math.hypot(e.x - this.px, e.y - this.py) < 18) {
        this.hurt();
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);

    const pgx = Math.floor((this.px + 11) / T);
    const pgy = Math.floor((this.py + 11) / T);
    if (this.invuln <= 0 && this.blasts.some((bl) => bl.gx === pgx && bl.gy === pgy)) {
      this.hurt();
    }

    if (this.enemies.length === 0 && pgx === this.door.gx && pgy === this.door.gy && this.grid[pgy][pgx] === ' ') {
      this.addScore(500);
      if (this.stage < this.maxStages) {
        this.stage++;
        this.sfx('clear');
        this.startStage();
      } else {
        this.finish(true);
      }
    }
  }

  private hurt(): void {
    this.setLives(this.lives - 1);
    this.sfx('hit');
    if (this.lives <= 0) {
      this.finish(false);
    } else {
      this.px = 1 * T + 4;
      this.py = 1 * T + 4;
      this.invuln = 2;
    }
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#1b5e20';
    ctx.fillRect(0, 0, this.W, this.H);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = OX + c * T;
        const y = OY + r * T;
        const cell = this.grid[r][c];
        if (cell === '#') {
          ctx.fillStyle = '#78909c';
          ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
          ctx.fillStyle = '#cfd8dc';
          ctx.fillRect(x + 2, y + 2, T - 6, 4);
        } else if (cell === 'B') {
          ctx.fillStyle = '#b5532a';
          ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
          ctx.fillStyle = '#7a2f12';
          ctx.fillRect(x + 1, y + 14, T - 2, 2);
        } else {
          ctx.fillStyle = '#2e7d32';
          ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
          if (c === this.door.gx && r === this.door.gy) {
            ctx.fillStyle = this.enemies.length === 0 ? '#ffd54f' : '#8d6e63';
            ctx.fillRect(x + 5, y + 4, T - 10, T - 8);
          }
        }
      }
    }

    for (const b of this.bombs) {
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(OX + b.gx * T + 15, OY + b.gy * T + 16, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7043';
      ctx.fillRect(OX + b.gx * T + 13, OY + b.gy * T + 3, 4, 4);
    }

    for (const bl of this.blasts) {
      ctx.fillStyle = '#ffb300';
      ctx.fillRect(OX + bl.gx * T + 2, OY + bl.gy * T + 2, T - 4, T - 4);
      ctx.fillStyle = '#fff59d';
      ctx.fillRect(OX + bl.gx * T + 7, OY + bl.gy * T + 7, T - 14, T - 14);
    }

    for (const e of this.enemies) {
      ctx.fillStyle = '#ff7043';
      ctx.fillRect(OX + e.x, OY + e.y, 22, 22);
      ctx.fillStyle = '#fff';
      ctx.fillRect(OX + e.x + 4, OY + e.y + 6, 4, 4);
      ctx.fillRect(OX + e.x + 14, OY + e.y + 6, 4, 4);
    }

    if (this.invuln <= 0 || Math.floor(this.time * 12) % 2 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(OX + this.px, OY + this.py, 22, 22);
      ctx.fillStyle = '#2962ff';
      ctx.fillRect(OX + this.px + 3, OY + this.py + 12, 16, 10);
      ctx.fillStyle = '#e53935';
      ctx.fillRect(OX + this.px + 8, OY + this.py - 2, 6, 4);
    }

    this.text(ctx, `STG ${this.stage}/${this.maxStages}`, 12, 26, 12, '#ffe082');
    this.text(ctx, `LEFT ${this.enemies.length}`, 12, 46, 12, '#fff');
  }
}
