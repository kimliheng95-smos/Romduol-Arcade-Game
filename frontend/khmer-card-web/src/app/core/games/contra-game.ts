import { BaseGame, rectsOverlap } from './base-game';

const LEVEL_W = 4800;
const GROUND_Y = 300;
const BOSS_X = 4560;

interface Platform {
  x: number;
  y: number;
  w: number;
  ground?: boolean;
}

interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  onGround: boolean;
}

interface Soldier extends Body {
  hp: number;
  shoot: number;
  dead: boolean;
}

interface Turret {
  x: number;
  y: number; // bottom
  hp: number;
  shoot: number;
  drop: boolean;
  dead: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Capsule extends Body {
  taken: boolean;
}

interface Spark {
  x: number;
  y: number;
  t: number;
  r: number;
}

const PLATFORMS: Platform[] = [
  { x: 0, y: GROUND_Y, w: 900, ground: true },
  { x: 1000, y: GROUND_Y, w: 700, ground: true },
  { x: 1800, y: GROUND_Y, w: 800, ground: true },
  { x: 2700, y: GROUND_Y, w: 800, ground: true },
  { x: 3600, y: GROUND_Y, w: LEVEL_W - 3600, ground: true },
  { x: 300, y: 230, w: 160 },
  { x: 520, y: 170, w: 140 },
  { x: 1100, y: 225, w: 200 },
  { x: 1350, y: 160, w: 150 },
  { x: 1900, y: 230, w: 160 },
  { x: 2150, y: 170, w: 200 },
  { x: 2800, y: 225, w: 160 },
  { x: 3050, y: 155, w: 180 },
  { x: 3300, y: 225, w: 140 },
];

/** Contra-style run & gun: dodge bullets, shoot soldiers and turrets, destroy the boss core. */
export class ContraGame extends BaseGame {
  private p!: Body;
  private face = 1;
  private prone = false;
  private spread = false;
  private fireCd = 0;
  private invuln = 0;
  private dying = 0;
  private drop = 0;
  private cam = 0;
  private soldiers: Soldier[] = [];
  private turrets: Turret[] = [];
  private bullets: Bullet[] = [];
  private enemyBullets: Bullet[] = [];
  private capsules: Capsule[] = [];
  private sparks: Spark[] = [];
  private spawnTimer = 0;
  private bossHp = 40;
  private bossShoot = 0;

  protected reset(): void {
    this.turrets = (
      [
        [700, 300, false],
        [1200, 225, true],
        [1450, 160, false],
        [2000, 230, false],
        [2300, 170, true],
        [2900, 225, false],
        [3150, 155, true],
        [3400, 300, false],
        [3900, 300, false],
      ] as [number, number, boolean][]
    ).map(([x, y, drop]) => ({ x, y, hp: 4, shoot: 1 + Math.random(), drop, dead: false }));
    this.soldiers = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.capsules = [];
    this.sparks = [];
    this.spawnTimer = 1;
    this.bossHp = 40;
    this.bossShoot = 1.5;
    this.spread = false;
    this.cam = 0;
    this.spawnPlayer(60);
  }

  private spawnPlayer(x: number): void {
    this.p = { x, y: 0, w: 16, h: 32, vx: 0, vy: 0, onGround: false };
    this.prone = false;
    this.invuln = 2.2;
    this.dying = 0;
    this.face = 1;
    this.fireCd = 0;
    // make sure we do not respawn over a pit
    while (!PLATFORMS.some((pl) => this.p.x + 8 >= pl.x && this.p.x + 8 <= pl.x + pl.w)) {
      this.p.x += 20;
    }
  }

  private land(b: Body, prevBottom: number, ignoreSoft: boolean): void {
    b.onGround = false;
    if (b.vy < 0) return;
    for (const pl of PLATFORMS) {
      if (ignoreSoft && !pl.ground) continue;
      if (
        prevBottom <= pl.y + 1 &&
        b.y + b.h >= pl.y &&
        b.x + b.w > pl.x &&
        b.x < pl.x + pl.w
      ) {
        b.y = pl.y - b.h;
        b.vy = 0;
        b.onGround = true;
        return;
      }
    }
  }

  private step(b: Body, dt: number, ignoreSoft = false): void {
    const prevBottom = b.y + b.h;
    b.vy = Math.min(b.vy + 1100 * dt, 640);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    this.land(b, prevBottom, ignoreSoft);
  }

  private platformsAt(x: number): Platform[] {
    return PLATFORMS.filter((pl) => x >= pl.x && x <= pl.x + pl.w);
  }

  protected update(dt: number): void {
    this.sparks.forEach((s) => (s.t -= dt));
    this.sparks = this.sparks.filter((s) => s.t > 0);

    if (this.dying > 0) {
      this.dying -= dt;
      this.p.vy += 1100 * dt;
      this.p.y += this.p.vy * dt;
      if (this.dying <= 0) {
        if (this.lives <= 0) this.finish(false);
        else this.spawnPlayer(this.cam + 80);
      }
      this.moveBullets(dt);
      return;
    }

    this.updatePlayer(dt);
    this.updateSpawns(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.moveBullets(dt);
    this.updateCapsules(dt);
    this.checkHits();
  }

  private updatePlayer(dt: number): void {
    const p = this.p;
    const left = this.held.has('left');
    const right = this.held.has('right');
    const up = this.held.has('up');
    const down = this.held.has('down');

    this.prone = p.onGround && down && !left && !right;
    const height = this.prone ? 14 : 32;
    if (height !== p.h) {
      p.y += p.h - height;
      p.h = height;
      p.w = this.prone ? 32 : 16;
    }

    const dir = this.prone ? 0 : (right ? 1 : 0) - (left ? 1 : 0);
    if (left !== right || this.prone) {
      if (right && !left) this.face = 1;
      if (left && !right) this.face = -1;
    }
    p.vx = dir * 140;

    if (this.pressed.has('a') && p.onGround) {
      if (down && PLATFORMS.some((pl) => !pl.ground && Math.abs(p.y + p.h - pl.y) < 2 && p.x + p.w > pl.x && p.x < pl.x + pl.w)) {
        this.drop = 0.25;
        p.y += 3;
        p.onGround = false;
      } else {
        p.vy = -440;
        p.onGround = false;
      }
    }
    this.drop = Math.max(0, this.drop - dt);
    this.step(p, dt, this.drop > 0);

    p.x = Math.max(this.cam, Math.min(p.x, BOSS_X - p.w - 4));
    this.cam = Math.min(Math.max(this.cam, p.x - 220), LEVEL_W - this.W);
    this.invuln = Math.max(0, this.invuln - dt);

    if (p.y > this.H + 30) {
      this.kill(true);
      return;
    }

    this.fireCd -= dt;
    if ((this.held.has('b') || this.pressed.has('b')) && this.fireCd <= 0) {
      this.fireCd = this.spread ? 0.22 : 0.16;
      let dx = this.face;
      let dy = 0;
      if (up) {
        dy = -1;
        if (!left && !right) dx = 0;
      } else if (down && !p.onGround) {
        dy = 1;
        if (!left && !right) dx = 0;
      }
      this.shoot(dx, dy);
    }
  }

  private shoot(dx: number, dy: number): void {
    const p = this.p;
    const ox = p.x + p.w / 2 + dx * 10;
    const oy = p.y + (this.prone ? 6 : 10) + dy * 8;
    const len = Math.hypot(dx, dy) || 1;
    const base = Math.atan2(dy / len, dx / len);
    const angles = this.spread ? [-0.28, 0, 0.28] : [0];
    for (const a of angles) {
      this.bullets.push({
        x: ox,
        y: oy,
        vx: Math.cos(base + a) * 460,
        vy: Math.sin(base + a) * 460,
        life: 1.1,
      });
    }
  }

  private updateSpawns(dt: number): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0 || this.cam > LEVEL_W - this.W - 200) return;
    this.spawnTimer = 1.4 + Math.random() * 1.8;
    const behind = Math.random() < 0.18;
    const x = behind ? this.cam - 20 : this.cam + this.W + 10;
    const options = this.platformsAt(x + 8);
    if (!options.length || this.soldiers.filter((s) => !s.dead).length > 5) return;
    const pl = options[Math.floor(Math.random() * options.length)];
    this.soldiers.push({
      x,
      y: pl.y - 30,
      w: 16,
      h: 30,
      vx: 0,
      vy: 0,
      onGround: false,
      hp: 1,
      shoot: 0.8 + Math.random() * 1.5,
      dead: false,
    });
  }

  private updateEnemies(dt: number): void {
    const p = this.p;
    for (const s of this.soldiers) {
      if (s.dead) continue;
      s.vx = (p.x > s.x ? 1 : -1) * 75;
      this.step(s, dt);
      s.shoot -= dt;
      if (s.shoot <= 0 && Math.abs(s.x - p.x) < 340 && s.x > this.cam && s.x < this.cam + this.W) {
        s.shoot = 1.6 + Math.random() * 1.2;
        const dir = p.x > s.x ? 1 : -1;
        this.enemyBullets.push({ x: s.x + 8, y: s.y + 10, vx: dir * 190, vy: 0, life: 3 });
      }
      if (s.y > this.H + 40) s.dead = true;
    }
    this.soldiers = this.soldiers.filter((s) => !s.dead || s.y < this.H);

    for (const t of this.turrets) {
      if (t.dead) continue;
      t.shoot -= dt;
      const visible = t.x > this.cam && t.x < this.cam + this.W;
      if (t.shoot <= 0 && visible) {
        t.shoot = 1.7;
        this.aimedShot(t.x, t.y - 14, 150);
      }
    }
  }

  private aimedShot(x: number, y: number, speed: number, spread = 0): void {
    const p = this.p;
    const a = Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x) + spread;
    this.enemyBullets.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 4 });
  }

  private updateBoss(dt: number): void {
    if (this.bossHp <= 0 || this.cam < LEVEL_W - this.W - 40) return;
    this.bossShoot -= dt;
    if (this.bossShoot <= 0) {
      this.bossShoot = 1.3;
      for (const cy of [100, 215]) {
        for (const s of [-0.25, 0, 0.25]) this.aimedShot(BOSS_X + 20, cy, 170, s);
      }
    }
  }

  private moveBullets(dt: number): void {
    for (const b of [...this.bullets, ...this.enemyBullets]) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    const inView = (b: Bullet) =>
      b.life > 0 && b.x > this.cam - 40 && b.x < this.cam + this.W + 40 && b.y > -40 && b.y < this.H + 40;
    this.bullets = this.bullets.filter(inView);
    this.enemyBullets = this.enemyBullets.filter(inView);
  }

  private updateCapsules(dt: number): void {
    for (const c of this.capsules) {
      this.step(c, dt);
      if (!c.taken && rectsOverlap(c.x, c.y, c.w, c.h, this.p.x, this.p.y, this.p.w, this.p.h)) {
        c.taken = true;
        this.spread = true;
        this.addScore(500);
      }
    }
    this.capsules = this.capsules.filter((c) => !c.taken && c.y < this.H + 30);
  }

  private kill(force = false): void {
    if ((this.invuln > 0 && !force) || this.dying > 0) return;
    this.setLives(this.lives - 1);
    this.dying = 1.2;
    this.p.vy = -300;
    this.spread = false;
    this.sparks.push({ x: this.p.x + 8, y: this.p.y + 16, t: 0.4, r: 22 });
  }

  private checkHits(): void {
    const p = this.p;

    // player bullets vs enemies
    for (const b of this.bullets) {
      let used = false;
      for (const s of this.soldiers) {
        if (!s.dead && rectsOverlap(b.x - 2, b.y - 2, 4, 4, s.x, s.y, s.w, s.h)) {
          s.dead = true;
          used = true;
          this.addScore(100);
          this.sparks.push({ x: s.x + 8, y: s.y + 12, t: 0.25, r: 14 });
          break;
        }
      }
      if (!used) {
        for (const t of this.turrets) {
          if (!t.dead && rectsOverlap(b.x - 2, b.y - 2, 4, 4, t.x - 14, t.y - 24, 28, 24)) {
            t.hp--;
            used = true;
            this.sparks.push({ x: b.x, y: b.y, t: 0.12, r: 6 });
            if (t.hp <= 0) {
              t.dead = true;
              this.addScore(300);
              this.sparks.push({ x: t.x, y: t.y - 12, t: 0.4, r: 24 });
              if (t.drop) {
                this.capsules.push({ x: t.x - 8, y: t.y - 40, w: 18, h: 12, vx: 0, vy: -200, onGround: false, taken: false });
              }
            }
            break;
          }
        }
      }
      if (!used && this.bossHp > 0 && rectsOverlap(b.x - 2, b.y - 2, 4, 4, BOSS_X + 30, 120, 44, 70)) {
        used = true;
        this.bossHp--;
        this.sparks.push({ x: b.x, y: b.y, t: 0.12, r: 6 });
        if (this.bossHp <= 0) {
          this.addScore(5000);
          this.sparks.push({ x: BOSS_X + 50, y: 150, t: 1, r: 60 });
          this.finish(true);
        }
      }
      if (used) b.life = 0;
    }

    // enemy bullets and bodies vs player
    if (this.invuln <= 0) {
      const hit =
        this.enemyBullets.some((b) => rectsOverlap(b.x - 2, b.y - 2, 4, 4, p.x + 2, p.y + 2, p.w - 4, p.h - 4)) ||
        this.soldiers.some((s) => !s.dead && rectsOverlap(s.x, s.y, s.w, s.h, p.x + 2, p.y + 2, p.w - 4, p.h - 4));
      if (hit) this.kill();
    }
  }

  // ---------- drawing ----------
  protected draw(ctx: CanvasRenderingContext2D): void {
    const cam = Math.round(this.cam);
    const sky = ctx.createLinearGradient(0, 0, 0, this.H);
    sky.addColorStop(0, '#07131f');
    sky.addColorStop(1, '#1a4a3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.W, this.H);

    // parallax mountains + trees
    ctx.fillStyle = '#0e2a2f';
    for (let i = 0; i < 12; i++) {
      const x = (((i * 300 - cam * 0.25) % 3600) + 3600) % 3600 - 300;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x + 150, 130);
      ctx.lineTo(x + 300, GROUND_Y);
      ctx.fill();
    }
    ctx.fillStyle = '#0c3b1e';
    for (let i = 0; i < 30; i++) {
      const x = (((i * 120 - cam * 0.55) % 3600) + 3600) % 3600 - 100;
      ctx.fillRect(x + 20, 190 + (i % 3) * 8, 10, 110);
      ctx.beginPath();
      ctx.arc(x + 25, 190 + (i % 3) * 8, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    // platforms
    for (const pl of PLATFORMS) {
      const x = pl.x - cam;
      if (x > this.W || x + pl.w < 0) continue;
      const bottom = pl.ground ? this.H : pl.y + 16;
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x, pl.y, pl.w, bottom - pl.y);
      ctx.fillStyle = '#3c9a3a';
      ctx.fillRect(x, pl.y, pl.w, 7);
      ctx.fillStyle = '#245f26';
      ctx.fillRect(x, pl.y + 7, pl.w, 3);
    }

    // boss wall
    const bx = BOSS_X - cam;
    if (bx < this.W) {
      ctx.fillStyle = '#4a4f57';
      ctx.fillRect(bx, 40, LEVEL_W - BOSS_X, GROUND_Y - 40);
      ctx.fillStyle = '#2d3138';
      for (let y = 40; y < GROUND_Y; y += 20) ctx.fillRect(bx, y, LEVEL_W - BOSS_X, 2);
      for (const cy of [100, 215]) {
        ctx.fillStyle = '#20242a';
        ctx.fillRect(bx - 6, cy - 10, 36, 20);
        ctx.fillStyle = '#c0392b';
        ctx.fillRect(bx - 6, cy - 3, 8, 6);
      }
      if (this.bossHp > 0) {
        const flash = Math.floor(this.time * 6) % 2 === 0;
        ctx.fillStyle = flash ? '#ff5a4a' : '#d92d1d';
        ctx.fillRect(bx + 30, 120, 44, 70);
        ctx.fillStyle = '#ffd27a';
        ctx.fillRect(bx + 44, 144, 16, 22);
        ctx.fillStyle = '#111';
        ctx.fillRect(bx + 30, 108, 44, 6);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(bx + 30, 108, (44 * this.bossHp) / 40, 6);
      }
    }

    // turrets
    for (const t of this.turrets) {
      if (t.dead) continue;
      const x = t.x - cam;
      if (x < -40 || x > this.W + 40) continue;
      ctx.fillStyle = '#5b6470';
      ctx.fillRect(x - 14, t.y - 14, 28, 14);
      ctx.beginPath();
      ctx.arc(x, t.y - 14, 12, Math.PI, 0);
      ctx.fill();
      const a = Math.atan2(this.p.y + 10 - (t.y - 14), this.p.x - t.x);
      ctx.strokeStyle = '#2f353d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, t.y - 14);
      ctx.lineTo(x + Math.cos(a) * 18, t.y - 14 + Math.sin(a) * 18);
      ctx.stroke();
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(x - 3, t.y - 22, 6, 4);
    }

    for (const c of this.capsules) {
      const x = c.x - cam;
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(x, c.y, c.w, c.h);
      ctx.fillStyle = '#fff';
      this.text(ctx, 'S', x + 9, c.y + 10, 11, '#fff', 'center');
    }

    for (const s of this.soldiers) this.drawSoldier(ctx, s, cam);

    // player
    if (!(this.invuln > 0 && this.dying <= 0 && Math.floor(this.time * 14) % 2 === 0)) {
      this.drawPlayer(ctx, cam);
    }

    ctx.fillStyle = '#ffe66d';
    for (const b of this.bullets) ctx.fillRect(b.x - cam - 2, b.y - 2, 5, 5);
    ctx.fillStyle = '#ff6b6b';
    for (const b of this.enemyBullets) {
      ctx.beginPath();
      ctx.arc(b.x - cam, b.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of this.sparks) {
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(s.x - cam, s.y, s.r * (1 - s.t * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }

    this.text(ctx, this.spread ? 'GUN: SPREAD' : 'GUN: NORMAL', 12, 22, 13, '#ffe66d');
    if (this.cam >= LEVEL_W - this.W - 40 && this.bossHp > 0) {
      this.text(ctx, 'DESTROY THE CORE!', this.W / 2, 24, 14, '#ff6b6b', 'center');
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, cam: number): void {
    const p = this.p;
    const x = Math.round(p.x - cam);
    const y = Math.round(p.y);
    ctx.save();
    ctx.translate(x + p.w / 2, y);
    ctx.scale(this.face, 1);
    const run = p.onGround && Math.abs(p.vx) > 1 ? Math.floor(this.time * 12) % 2 : 0;
    if (this.prone) {
      ctx.fillStyle = '#2f6fdb';
      ctx.fillRect(-16, 6, 22, 8);
      ctx.fillStyle = '#f2b98a';
      ctx.fillRect(6, 3, 9, 8);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(6, 1, 9, 3);
      ctx.fillStyle = '#333';
      ctx.fillRect(10, 8, 14, 3);
    } else {
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-6, 0, 12, 4); // bandana
      ctx.fillRect(-9, 1, 4, 2);
      ctx.fillStyle = '#f2b98a';
      ctx.fillRect(-5, 4, 10, 6);
      ctx.fillStyle = '#ddd';
      ctx.fillRect(-6, 10, 12, 10); // tank top
      ctx.fillStyle = '#2f6fdb';
      ctx.fillRect(-6, 20, 12, 5);
      if (p.onGround) {
        ctx.fillRect(run ? -7 : -5, 25, 5, 7);
        ctx.fillRect(run ? 2 : 1, 25, 5, 7);
      } else {
        ctx.fillRect(-7, 25, 5, 5);
        ctx.fillRect(3, 24, 5, 5);
      }
      ctx.fillStyle = '#333';
      if (this.held.has('up')) {
        ctx.fillRect(0, -8, 3, 16);
      } else {
        ctx.fillRect(2, 13, 15, 3);
      }
    }
    ctx.restore();
  }

  private drawSoldier(ctx: CanvasRenderingContext2D, s: Soldier, cam: number): void {
    if (s.dead) return;
    const x = Math.round(s.x - cam);
    const y = Math.round(s.y);
    const dir = this.p.x > s.x ? 1 : -1;
    const run = Math.floor(this.time * 10 + s.x) % 2;
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(x + 2, y + 8, 12, 12);
    ctx.fillStyle = '#6b7075';
    ctx.fillRect(x + 2, y, 12, 6);
    ctx.fillStyle = '#f2b98a';
    ctx.fillRect(x + 4, y + 5, 8, 4);
    ctx.fillStyle = '#555a60';
    ctx.fillRect(x + (run ? 1 : 3), y + 20, 5, 10);
    ctx.fillRect(x + (run ? 10 : 8), y + 20, 5, 10);
    ctx.fillStyle = '#222';
    ctx.fillRect(dir > 0 ? x + 10 : x - 4, y + 12, 10, 3);
  }
}
