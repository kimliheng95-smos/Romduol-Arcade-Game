import { BaseGame, rectsOverlap } from './base-game';

const U = 10; // sub-cell size (bricks are 10px, tanks are 20px)
const OX = 120; // playfield offset
const FW = 400;
const FH = 360;
const GW = FW / U;
const GH = FH / U;
const TANK = 20;
const TOTAL_ENEMIES = 14;

// Layout in 20px cells: . empty, B brick, S steel, W water, E eagle
const LAYOUT = [
  '....................',
  '.BB..BB..BB..BB..BB.',
  '.BB..BB..BB..BB..BB.',
  '.BB..BB..SS..BB..BB.',
  '.BB..BB..SS..BB..BB.',
  '....................',
  'BB..WW........WW..BB',
  '....WW..BBBB..WW....',
  '.BB.....BBBB.....BB.',
  '.BB.....SSSS.....BB.',
  '....................',
  'BB..BB........BB..BB',
  '....BB..BBBB..BB....',
  '..SS............SS..',
  '....................',
  '.BB..BB..........BB.',
  '.BB..BB.BBBBB.BB.BB.',
  '.....BB.BEB.BB.BB...',
];

type Dir = 0 | 1 | 2 | 3; // up right down left
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

interface Tank {
  x: number;
  y: number;
  dir: Dir;
  cooldown: number;
  ai: boolean;
  think: number;
  color: string;
}

interface Bullet {
  x: number;
  y: number;
  dir: Dir;
  fromPlayer: boolean;
}

interface Boom {
  x: number;
  y: number;
  t: number;
}

/** Battle City / Tank 1990: protect the eagle, destroy every enemy tank. */
export class TankGame extends BaseGame {
  private cells: string[][] = []; // sub-cell grid GH x GW: ' ', B, S, W, E
  private player!: Tank;
  private enemies: Tank[] = [];
  private bullets: Bullet[] = [];
  private booms: Boom[] = [];
  private spawned = 0;
  private killed = 0;
  private stage = 1;
  private readonly maxStages = 5;
  private totalEnemies = 14;
  private spawnTimer = 0;
  private respawn = 0;
  private shield = 0;
  private baseAlive = true;

  protected reset(): void {
    this.stage = 1;
    this.startStage();
  }

  private startStage(): void {
    this.totalEnemies = 10 + this.stage * 4;
    this.cells = Array.from({ length: GH }, () => Array<string>(GW).fill(' '));
    LAYOUT.forEach((row, cy) => {
      [...row].forEach((ch, cx) => {
        if (ch === '.') return;
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < 2; j++) {
            this.cells[cy * 2 + i][cx * 2 + j] = ch;
          }
        }
      });
    });
    this.enemies = [];
    this.bullets = [];
    this.booms = [];
    this.spawned = 0;
    this.killed = 0;
    this.spawnTimer = 0.5;
    this.baseAlive = true;
    this.spawnPlayer();
  }

  private spawnPlayer(): void {
    this.player = { x: 60, y: 340, dir: 0, cooldown: 0, ai: false, think: 0, color: '#f4d03f' };
    this.shield = 2.5;
    this.respawn = 0;
  }

  private blockedAt(x: number, y: number, w: number, h: number): boolean {
    if (x < 0 || y < 0 || x + w > FW || y + h > FH) return true;
    const c0 = Math.floor(x / U);
    const c1 = Math.floor((x + w - 1) / U);
    const r0 = Math.floor(y / U);
    const r1 = Math.floor((y + h - 1) / U);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (this.cells[r][c] !== ' ') return true;
      }
    }
    return false;
  }

  private tankHitsTank(self: Tank, x: number, y: number): boolean {
    const all = [this.player, ...this.enemies];
    return all.some(
      (t) => t !== self && (t !== this.player || this.respawn <= 0) && rectsOverlap(x, y, TANK, TANK, t.x, t.y, TANK, TANK),
    );
  }

  private move(t: Tank, dir: Dir, dist: number): boolean {
    if (dir !== t.dir) {
      // snap the perpendicular axis to the 10px grid so tanks fit corridors
      if (dir % 2 === 0) t.x = Math.round(t.x / U) * U;
      else t.y = Math.round(t.y / U) * U;
      t.dir = dir;
    }
    const nx = t.x + DX[dir] * dist;
    const ny = t.y + DY[dir] * dist;
    if (this.blockedAt(nx, ny, TANK, TANK) || this.tankHitsTank(t, nx, ny)) {
      return false;
    }
    t.x = nx;
    t.y = ny;
    return true;
  }

  private fire(t: Tank): void {
    if (t.cooldown > 0) return;
    const maxBullets = t.ai ? 1 : 2;
    if (this.bullets.filter((b) => b.fromPlayer === !t.ai).length >= (t.ai ? 99 : maxBullets)) return;
    t.cooldown = t.ai ? 1.2 : 0.3;
    if (!t.ai) this.sfx('shoot');
    this.bullets.push({
      x: t.x + TANK / 2 - 2 + DX[t.dir] * 12,
      y: t.y + TANK / 2 - 2 + DY[t.dir] * 12,
      dir: t.dir,
      fromPlayer: !t.ai,
    });
  }

  protected update(dt: number): void {
    // player
    this.shield = Math.max(0, this.shield - dt);
    if (this.respawn > 0) {
      this.respawn -= dt;
      if (this.respawn <= 0) this.spawnPlayer();
    } else {
      const p = this.player;
      p.cooldown -= dt;
      const dir: Dir | null = this.held.has('up')
        ? 0
        : this.held.has('right')
          ? 1
          : this.held.has('down')
            ? 2
            : this.held.has('left')
              ? 3
              : null;
      if (dir !== null) this.move(p, dir, 110 * dt);
      if (this.held.has('a') || this.held.has('b')) this.fire(p);
    }

    // enemy spawning
    this.spawnTimer -= dt;
    if (this.spawned < this.totalEnemies && this.enemies.length < 4 && this.spawnTimer <= 0) {
      const x = [0, 180, 380][this.spawned % 3];
      const probe: Tank = { x, y: 0, dir: 2, cooldown: 1, ai: true, think: 0, color: '#bdc3c7' };
      if (!this.tankHitsTank(probe, x, 0)) {
        probe.color = this.spawned % 4 === 3 ? '#e74c3c' : '#bdc3c7';
        this.enemies.push(probe);
        this.spawned++;
        this.spawnTimer = 2.5;
      }
    }

    // enemy AI
    for (const e of this.enemies) {
      e.cooldown -= dt;
      e.think -= dt;
      const moved = this.move(e, e.dir, 60 * dt);
      if (!moved || e.think <= 0) {
        const r = Math.random();
        e.dir = (r < 0.5 ? 2 : r < 0.67 ? 1 : r < 0.84 ? 3 : 0) as Dir;
        e.think = 0.8 + Math.random() * 1.6;
      }
      if (Math.random() < dt * 1.2) this.fire(e);
    }

    this.updateBullets(dt);
    this.booms.forEach((b) => (b.t -= dt));
    this.booms = this.booms.filter((b) => b.t > 0);

    if (this.killed >= this.totalEnemies) {
      this.addScore(1000);
      if (this.stage < this.maxStages) {
        this.stage++;
        this.sfx('clear');
        this.startStage();
      } else {
        this.finish(true);
      }
    }
  }

  private updateBullets(dt: number): void {
    const alive: Bullet[] = [];
    for (const b of this.bullets) {
      let dead = false;
      const steps = Math.ceil((260 * dt) / 3);
      for (let i = 0; i < steps && !dead; i++) {
        b.x += DX[b.dir] * 3;
        b.y += DY[b.dir] * 3;
        dead = this.bulletHit(b);
      }
      if (!dead) alive.push(b);
    }
    // bullets cancel each other
    this.bullets = alive.filter(
      (a) =>
        !alive.some(
          (o) => o !== a && o.fromPlayer !== a.fromPlayer && rectsOverlap(a.x, a.y, 4, 4, o.x, o.y, 4, 4),
        ),
    );
  }

  private bulletHit(b: Bullet): boolean {
    const cx = b.x + 2;
    const cy = b.y + 2;
    if (cx < 0 || cy < 0 || cx >= FW || cy >= FH) {
      this.booms.push({ x: Math.min(Math.max(cx, 0), FW), y: Math.min(Math.max(cy, 0), FH), t: 0.15 });
      return true;
    }
    const col = Math.floor(cx / U);
    const row = Math.floor(cy / U);
    const hit = this.cells[row][col];
    if (hit === 'B' || hit === 'S' || hit === 'E') {
      if (hit === 'B') {
        this.cells[row][col] = ' ';
        // bite out the neighbouring sub-cell across the bullet's path
        const horizontal = b.dir % 2 === 1;
        const r2 = horizontal ? row + (cy % U < U / 2 ? -1 : 1) : row;
        const c2 = horizontal ? col : col + (cx % U < U / 2 ? -1 : 1);
        if (this.cells[r2]?.[c2] === 'B') this.cells[r2][c2] = ' ';
      } else if (hit === 'E') {
        this.baseAlive = false;
        for (let r = 34; r < 36; r++) for (let c = 18; c < 20; c++) this.cells[r][c] = ' ';
        this.booms.push({ x: 190, y: 350, t: 0.6 });
        this.finish(false);
      }
      this.booms.push({ x: cx, y: cy, t: 0.15 });
      return true;
    }

    if (b.fromPlayer) {
      const idx = this.enemies.findIndex((e) => rectsOverlap(b.x, b.y, 4, 4, e.x, e.y, TANK, TANK));
      if (idx >= 0) {
        const e = this.enemies[idx];
        this.booms.push({ x: e.x + 10, y: e.y + 10, t: 0.35 });
        this.enemies.splice(idx, 1);
        this.killed++;
        this.addScore(e.color === '#e74c3c' ? 200 : 100);
        this.sfx('boom');
        return true;
      }
    } else if (this.respawn <= 0 && rectsOverlap(b.x, b.y, 4, 4, this.player.x, this.player.y, TANK, TANK)) {
      if (this.shield > 0) return true;
      this.booms.push({ x: this.player.x + 10, y: this.player.y + 10, t: 0.4 });
      this.setLives(this.lives - 1);
      this.sfx('hit');
      if (this.lives <= 0) {
        this.finish(false);
      } else {
        this.respawn = 1;
        this.player.x = -100;
      }
      return true;
    }
    return false;
  }

  private drawTank(ctx: CanvasRenderingContext2D, t: Tank): void {
    ctx.save();
    ctx.translate(OX + t.x + TANK / 2, t.y + TANK / 2);
    ctx.rotate((t.dir * Math.PI) / 2);
    ctx.fillStyle = t.color;
    ctx.fillRect(-9, -9, 5, 18); // left track
    ctx.fillRect(4, -9, 5, 18); // right track
    ctx.fillRect(-5, -6, 10, 13); // hull
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = -8; i < 9; i += 4) {
      ctx.fillRect(-9, i, 5, 1);
      ctx.fillRect(4, i, 5, 1);
    }
    ctx.fillStyle = t.color;
    ctx.fillRect(-1.5, -12, 3, 10); // barrel
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#000';
    ctx.fillRect(OX, 0, FW, FH);

    for (let r = 0; r < GH; r++) {
      for (let c = 0; c < GW; c++) {
        const ch = this.cells[r][c];
        if (ch === ' ') continue;
        const x = OX + c * U;
        const y = r * U;
        if (ch === 'B') {
          ctx.fillStyle = '#b5532a';
          ctx.fillRect(x, y, U, U);
          ctx.fillStyle = '#7a2f12';
          ctx.fillRect(x, y + 4, U, 1);
          ctx.fillRect(x + (r % 2 ? 3 : 7), y, 1, 4);
          ctx.fillRect(x + (r % 2 ? 7 : 3), y + 5, 1, 5);
        } else if (ch === 'S') {
          ctx.fillStyle = '#b8bec4';
          ctx.fillRect(x, y, U, U);
          ctx.fillStyle = '#eef1f3';
          ctx.fillRect(x + 1, y + 1, 4, 4);
          ctx.fillStyle = '#6c757b';
          ctx.fillRect(x + 5, y + 5, 5, 5);
        } else if (ch === 'W') {
          ctx.fillStyle = '#1e4fd8';
          ctx.fillRect(x, y, U, U);
          ctx.fillStyle = '#6ea0ff';
          ctx.fillRect(x + 1, y + 3 + ((c + Math.floor(this.time * 3)) % 2) * 3, 8, 1);
        } else if (ch === 'E') {
          ctx.fillStyle = '#d4af37';
          ctx.fillRect(x, y, U, U);
          ctx.fillStyle = '#7a5c00';
          ctx.fillRect(x + 3, y + 3, 4, 4);
        }
      }
    }
    if (!this.baseAlive) {
      ctx.fillStyle = '#777';
      ctx.fillRect(OX + 180, 350, 20, 10);
    }

    if (this.respawn <= 0) {
      if (this.shield <= 0 || Math.floor(this.time * 10) % 2 === 0) {
        this.drawTank(ctx, this.player);
      }
      if (this.shield > 0) {
        ctx.strokeStyle = '#7fd8ff';
        ctx.strokeRect(OX + this.player.x - 1.5, this.player.y - 1.5, TANK + 3, TANK + 3);
      }
    }
    this.enemies.forEach((e) => this.drawTank(ctx, e));

    ctx.fillStyle = '#fff';
    for (const b of this.bullets) ctx.fillRect(OX + b.x, b.y, 4, 4);

    for (const b of this.booms) {
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(OX + b.x, b.y, 4 + (0.4 - b.t) * 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // side panel
    this.text(ctx, 'ENEMY', 20, 40, 14, '#aaa');
    const left = this.totalEnemies - this.killed;
    for (let i = 0; i < left; i++) {
      ctx.fillStyle = '#bdc3c7';
      ctx.fillRect(20 + (i % 4) * 22, 54 + Math.floor(i / 4) * 18, 14, 12);
    }
    this.text(ctx, `STAGE ${this.stage}/${this.maxStages}`, 520 + 20, 40, 14, '#aaa');
    this.text(ctx, `LEFT ${left}`, 520 + 20, 64, 14, '#aaa');
  }
}
