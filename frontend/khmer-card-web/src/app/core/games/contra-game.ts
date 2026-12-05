import { BaseGame, rectsOverlap } from './base-game';

const LEVEL_W = 4800;
const GROUND_Y = 296;
const WATER_Y = 328;
const BOSS_X = 4540;

type WeaponType = 'N' | 'S' | 'M';

interface Platform {
  x: number;
  y: number;
  w: number;
  ground?: boolean;
  water?: boolean;
}

interface BridgeSeg {
  x: number;
  y: number;
  w: number;
  intact: boolean;
  fuse: number; // >0 = about to explode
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
  kind: 'runner' | 'sniper';
  hp: number;
  shoot: number;
  dead: boolean;
}

interface Turret {
  x: number;
  y: number;
  hp: number;
  shoot: number;
  dead: boolean;
}

interface FlyingPod {
  x: number;
  baseY: number;
  y: number;
  vx: number;
  drop: WeaponType | 'B';
  dead: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  big?: boolean;
}

interface Capsule extends Body {
  kind: WeaponType | 'B';
  taken: boolean;
}

interface Spark {
  x: number;
  y: number;
  t: number;
  r: number;
}

// Stage 1 Jungle cliffs (gaps at 920..1240 and 2040..2360 have exploding bridges!)
const PLATFORMS: Platform[] = [
  { x: 0, y: GROUND_Y, w: 920, ground: true },
  { x: 1240, y: GROUND_Y, w: 800, ground: true },
  { x: 2360, y: GROUND_Y, w: 740, ground: true },
  { x: 3200, y: GROUND_Y, w: LEVEL_W - 3200, ground: true },
  // Elevated jungle ledges
  { x: 220, y: 228, w: 180 },
  { x: 460, y: 172, w: 150 },
  { x: 680, y: 228, w: 150 },
  { x: 1340, y: 222, w: 200 },
  { x: 1620, y: 162, w: 180 },
  { x: 1860, y: 222, w: 130 },
  { x: 2480, y: 226, w: 190 },
  { x: 2740, y: 165, w: 170 },
  { x: 2980, y: 226, w: 110 },
  { x: 3340, y: 222, w: 210 },
  { x: 3640, y: 160, w: 180 },
  { x: 3920, y: 222, w: 200 },
  { x: 4220, y: 182, w: 140 },
];

const SNIPER_SPOTS: [number, number][] = [
  [530, 172],
  [1700, 162],
  [2820, 165],
  [3720, 160],
  [4280, 182],
];

const TURRET_SPOTS: [number, number][] = [
  [760, GROUND_Y],
  [1450, 222],
  [1920, GROUND_Y],
  [2600, 226],
  [3450, 222],
  [4020, 222],
  [4340, GROUND_Y],
];

const POD_TRIGGERS: { camX: number; drop: WeaponType | 'B'; spawned?: boolean }[] = [
  { camX: 180, drop: 'S' },
  { camX: 1150, drop: 'M' },
  { camX: 2100, drop: 'B' },
  { camX: 3000, drop: 'S' },
  { camX: 3900, drop: 'S' },
];

/**
 * NES Contra (1988) Stage 1: Jungle — 8-way aiming, exploding suspension bridges,
 * flying weapon pods (Spread / Machine / Barrier), snipers, turrets & the Defense Wall boss.
 */
export class ContraGame extends BaseGame {
  private p!: Body;
  private face = 1;
  private aimX = 1;
  private aimY = 0;
  private prone = false;
  private weapon: WeaponType = 'N';
  private barrier = 0;
  private fireCd = 0;
  private invuln = 0;
  private dying = 0;
  private drop = 0;
  private cam = 0;

  private bridges: BridgeSeg[] = [];
  private soldiers: Soldier[] = [];
  private turrets: Turret[] = [];
  private pods: FlyingPod[] = [];
  private podFlags: boolean[] = [];
  private sniperFlags: boolean[] = [];
  private bullets: Bullet[] = [];
  private enemyBullets: Bullet[] = [];
  private capsules: Capsule[] = [];
  private sparks: Spark[] = [];
  private spawnTimer = 0;

  // Stage 1..3 Defense Wall boss: 2 top cannons + glowing bottom core
  private stage = 1;
  private readonly maxStages = 3;
  private cannonHp = [10, 10];
  private coreHp = 45;
  private bossShoot = 0;

  protected reset(): void {
    this.stage = 1;
    this.weapon = 'N';
    this.barrier = 0;
    this.startStage();
  }

  private startStage(): void {
    this.bridges = [];
    for (const startX of [920, 2040]) {
      for (let i = 0; i < 8; i++) {
        this.bridges.push({ x: startX + i * 40, y: GROUND_Y, w: 40, intact: true, fuse: 0 });
      }
    }
    this.turrets = TURRET_SPOTS.map(([x, y]) => ({
      x,
      y,
      hp: 4 + this.stage,
      shoot: 1 + Math.random(),
      dead: false,
    }));
    this.soldiers = [];
    this.pods = [];
    this.podFlags = POD_TRIGGERS.map(() => false);
    this.sniperFlags = SNIPER_SPOTS.map(() => false);
    this.bullets = [];
    this.enemyBullets = [];
    this.capsules = [];
    this.sparks = [];
    this.spawnTimer = 0.8;
    this.cannonHp = [8 + this.stage * 3, 8 + this.stage * 3];
    this.coreHp = 35 + this.stage * 15;
    this.bossShoot = 1.2;
    this.cam = 0;
    this.spawnPlayer(60);
  }

  private spawnPlayer(x: number): void {
    this.p = { x, y: 120, w: 16, h: 32, vx: 0, vy: 0, onGround: false };
    this.prone = false;
    this.invuln = 2.4;
    this.dying = 0;
    this.face = 1;
    this.aimX = 1;
    this.aimY = 0;
    this.fireCd = 0;
    while (!this.hasSolidBelow(this.p.x + 8)) {
      this.p.x += 24;
    }
  }

  private hasSolidBelow(x: number): boolean {
    if (PLATFORMS.some((pl) => x >= pl.x && x <= pl.x + pl.w)) return true;
    return this.bridges.some((br) => br.intact && x >= br.x && x <= br.x + br.w);
  }

  private land(b: Body, prevBottom: number, ignoreSoft: boolean): void {
    b.onGround = false;
    if (b.vy < 0) return;
    for (const pl of PLATFORMS) {
      if (ignoreSoft && !pl.ground) continue;
      if (prevBottom <= pl.y + 2 && b.y + b.h >= pl.y && b.x + b.w > pl.x && b.x < pl.x + pl.w) {
        b.y = pl.y - b.h;
        b.vy = 0;
        b.onGround = true;
        return;
      }
    }
    for (const br of this.bridges) {
      if (!br.intact) continue;
      if (prevBottom <= br.y + 2 && b.y + b.h >= br.y && b.x + b.w > br.x && b.x < br.x + br.w) {
        b.y = br.y - b.h;
        b.vy = 0;
        b.onGround = true;
        if (b === this.p && br.fuse === 0) {
          br.fuse = 0.28;
        }
        return;
      }
    }
  }

  private step(b: Body, dt: number, ignoreSoft = false): void {
    const prevBottom = b.y + b.h;
    b.vy = Math.min(b.vy + 1120 * dt, 640);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    this.land(b, prevBottom, ignoreSoft);
  }

  protected update(dt: number): void {
    this.sparks.forEach((s) => (s.t -= dt));
    this.sparks = this.sparks.filter((s) => s.t > 0);
    this.barrier = Math.max(0, this.barrier - dt);

    // Exploding bridges countdown
    for (const br of this.bridges) {
      if (br.intact && br.fuse > 0) {
        br.fuse -= dt;
        if (br.fuse <= 0) {
          br.intact = false;
          this.sfx('boom');
          this.sparks.push({ x: br.x + 20, y: br.y + 4, t: 0.35, r: 22 });
        }
      }
    }

    if (this.dying > 0) {
      this.dying -= dt;
      this.p.vy += 1100 * dt;
      this.p.y += this.p.vy * dt;
      if (this.dying <= 0) {
        if (this.lives <= 0) this.finish(false);
        else this.spawnPlayer(Math.min(this.cam + 80, BOSS_X - 240));
      }
      this.moveBullets(dt);
      return;
    }

    this.updatePlayer(dt);
    this.updateSpawns(dt);
    this.updateEnemies(dt);
    this.updatePods(dt);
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
    const targetH = this.prone ? 14 : 32;
    if (targetH !== p.h) {
      p.y += p.h - targetH;
      p.h = targetH;
      p.w = this.prone ? 30 : 16;
    }

    const dir = this.prone ? 0 : (right ? 1 : 0) - (left ? 1 : 0);
    if (dir !== 0) this.face = dir;
    p.vx = dir * 145;

    // 8-way aiming
    if (this.prone) {
      this.aimX = this.face;
      this.aimY = 0;
    } else if (up && dir === 0) {
      this.aimX = 0;
      this.aimY = -1;
    } else if (up && dir !== 0) {
      this.aimX = dir;
      this.aimY = -1;
    } else if (down && dir !== 0) {
      this.aimX = dir;
      this.aimY = 1;
    } else if (down && !p.onGround) {
      this.aimX = 0;
      this.aimY = 1;
    } else {
      this.aimX = this.face;
      this.aimY = 0;
    }

    if (this.pressed.has('a') && p.onGround) {
      const onSoft = PLATFORMS.some(
        (pl) => !pl.ground && Math.abs(p.y + p.h - pl.y) < 3 && p.x + p.w > pl.x && p.x < pl.x + pl.w,
      );
      if (down && onSoft) {
        this.drop = 0.25;
        p.y += 4;
        p.onGround = false;
      } else {
        p.vy = -445;
        p.onGround = false;
        this.sfx('jump');
      }
    }
    this.drop = Math.max(0, this.drop - dt);
    this.step(p, dt, this.drop > 0);

    p.x = Math.max(this.cam, Math.min(p.x, BOSS_X - p.w - 6));
    this.cam = Math.min(Math.max(this.cam, p.x - 220), LEVEL_W - this.W);
    this.invuln = Math.max(0, this.invuln - dt);

    if (p.y > WATER_Y + 18) {
      this.kill(true);
      return;
    }

    this.fireCd -= dt;
    const rate = this.weapon === 'M' ? 0.09 : this.weapon === 'S' ? 0.2 : 0.16;
    if ((this.held.has('b') || this.pressed.has('b')) && this.fireCd <= 0) {
      this.fireCd = rate;
      this.shoot(this.aimX, this.aimY);
    }
  }

  private shoot(dx: number, dy: number): void {
    this.sfx(this.weapon === 'S' ? 'laser' : 'shoot');
    const p = this.p;
    const len = Math.hypot(dx, dy) || 1;
    const ox = p.x + p.w / 2 + (dx / len) * 12;
    const oy = p.y + (this.prone ? 6 : 11) + (dy / len) * 10;
    const base = Math.atan2(dy / len, dx / len);

    if (this.weapon === 'S') {
      // Real NES Contra 5-way Spread Gun
      for (const a of [-0.36, -0.18, 0, 0.18, 0.36]) {
        this.bullets.push({
          x: ox,
          y: oy,
          vx: Math.cos(base + a) * 460,
          vy: Math.sin(base + a) * 460,
          life: 1.0,
          big: true,
        });
      }
    } else {
      this.bullets.push({
        x: ox,
        y: oy,
        vx: Math.cos(base) * 500,
        vy: Math.sin(base) * 500,
        life: 1.1,
        big: this.weapon === 'M',
      });
    }
  }

  private updateSpawns(dt: number): void {
    // Trigger flying weapon pods
    POD_TRIGGERS.forEach((tr, i) => {
      if (!this.podFlags[i] && this.cam >= tr.camX) {
        this.podFlags[i] = true;
        this.pods.push({ x: this.cam - 16, baseY: 95, y: 95, vx: 135, drop: tr.drop, dead: false });
      }
    });

    // Trigger perched snipers
    SNIPER_SPOTS.forEach(([sx, sy], i) => {
      if (!this.sniperFlags[i] && sx < this.cam + this.W + 20) {
        this.sniperFlags[i] = true;
        this.soldiers.push({
          kind: 'sniper',
          x: sx,
          y: sy - 28,
          w: 16,
          h: 28,
          vx: 0,
          vy: 0,
          onGround: true,
          hp: 1,
          shoot: 0.7,
          dead: false,
        });
      }
    });

    // Runner soldiers
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0 || this.cam > BOSS_X - this.W) return;
    this.spawnTimer = 1.2 + Math.random() * 1.4;
    const fromRight = Math.random() < 0.78;
    const x = fromRight ? this.cam + this.W + 10 : this.cam - 18;
    if (this.soldiers.filter((s) => !s.dead && s.kind === 'runner').length >= 5) return;
    const plat = PLATFORMS.find((pl) => x + 8 >= pl.x && x + 8 <= pl.x + pl.w);
    if (!plat) return;
    this.soldiers.push({
      kind: 'runner',
      x,
      y: plat.y - 30,
      w: 16,
      h: 30,
      vx: fromRight ? -85 : 85,
      vy: 0,
      onGround: false,
      hp: 1,
      shoot: 1.1 + Math.random(),
      dead: false,
    });
  }

  private updateEnemies(dt: number): void {
    const p = this.p;
    for (const s of this.soldiers) {
      if (s.dead) continue;
      if (s.kind === 'runner') {
        if (s.onGround && !this.hasSolidBelow(s.x + (s.vx > 0 ? s.w + 4 : -4))) {
          s.vy = -340;
          s.onGround = false;
        }
        this.step(s, dt);
        s.shoot -= dt;
        if (s.shoot <= 0 && Math.abs(s.x - p.x) < 340 && s.x > this.cam && s.x < this.cam + this.W) {
          s.shoot = 1.6 + Math.random();
          const dir = p.x > s.x ? 1 : -1;
          this.enemyBullets.push({ x: s.x + 8, y: s.y + 10, vx: dir * 195, vy: 0, life: 3 });
        }
      } else {
        s.shoot -= dt;
        if (s.shoot <= 0 && s.x > this.cam && s.x < this.cam + this.W) {
          s.shoot = 1.5;
          this.aimedShot(s.x + 8, s.y + 10, 175);
        }
      }
      if (s.y > this.H + 30 || s.x < this.cam - 120) s.dead = true;
    }
    this.soldiers = this.soldiers.filter((s) => !s.dead);

    for (const t of this.turrets) {
      if (t.dead) continue;
      t.shoot -= dt;
      if (t.shoot <= 0 && t.x > this.cam && t.x < this.cam + this.W) {
        t.shoot = 1.6;
        this.aimedShot(t.x, t.y - 14, 155);
      }
    }
  }

  private updatePods(dt: number): void {
    for (const pod of this.pods) {
      if (pod.dead) continue;
      pod.x += pod.vx * dt;
      pod.y = pod.baseY + Math.sin(this.time * 4.5 + pod.x * 0.02) * 28;
      if (pod.x > this.cam + this.W + 40) pod.dead = true;
    }
    this.pods = this.pods.filter((pod) => !pod.dead);
  }

  private aimedShot(x: number, y: number, speed: number, spread = 0): void {
    const p = this.p;
    const a = Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x) + spread;
    this.enemyBullets.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 4 });
  }

  private updateBoss(dt: number): void {
    if (this.coreHp <= 0 || this.cam < LEVEL_W - this.W - 80) return;
    this.bossShoot -= dt;
    if (this.bossShoot <= 0) {
      this.bossShoot = 1.25;
      if (this.cannonHp[0] > 0) this.aimedShot(BOSS_X + 18, 92, 165, -0.15);
      if (this.cannonHp[1] > 0) this.aimedShot(BOSS_X + 74, 92, 165, 0.15);
      this.aimedShot(BOSS_X + 46, 152, 150, 0);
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
        if (c.kind === 'B') this.barrier = 8;
        else this.weapon = c.kind;
        this.addScore(500);
        this.sfx('powerup');
      }
    }
    this.capsules = this.capsules.filter((c) => !c.taken && c.y < this.H + 30);
  }

  private kill(force = false): void {
    if ((!force && (this.invuln > 0 || this.barrier > 0)) || this.dying > 0) return;
    this.setLives(this.lives - 1);
    this.sfx('hit');
    this.dying = 1.1;
    this.p.vy = -310;
    this.weapon = 'N';
    this.sparks.push({ x: this.p.x + 8, y: this.p.y + 16, t: 0.4, r: 22 });
  }

  private checkHits(): void {
    const p = this.p;
    for (const b of this.bullets) {
      let used = false;
      for (const pod of this.pods) {
        if (!pod.dead && rectsOverlap(b.x - 3, b.y - 3, 6, 6, pod.x - 14, pod.y - 10, 28, 20)) {
          pod.dead = true;
          used = true;
          this.sparks.push({ x: pod.x, y: pod.y, t: 0.3, r: 18 });
          this.capsules.push({
            x: pod.x - 9,
            y: pod.y - 6,
            w: 18,
            h: 12,
            vx: 50,
            vy: -190,
            onGround: false,
            kind: pod.drop,
            taken: false,
          });
          break;
        }
      }
      if (!used) {
        for (const s of this.soldiers) {
          if (!s.dead && rectsOverlap(b.x - 3, b.y - 3, 6, 6, s.x, s.y, s.w, s.h)) {
            s.dead = true;
            used = true;
            this.addScore(s.kind === 'sniper' ? 200 : 100);
            this.sfx('boom');
            this.sparks.push({ x: s.x + 8, y: s.y + 14, t: 0.25, r: 15 });
            break;
          }
        }
      }
      if (!used) {
        for (const t of this.turrets) {
          if (!t.dead && rectsOverlap(b.x - 3, b.y - 3, 6, 6, t.x - 14, t.y - 24, 28, 24)) {
            t.hp--;
            used = true;
            this.sparks.push({ x: b.x, y: b.y, t: 0.12, r: 6 });
            if (t.hp <= 0) {
              t.dead = true;
              this.addScore(300);
              this.sparks.push({ x: t.x, y: t.y - 12, t: 0.4, r: 24 });
            }
            break;
          }
        }
      }
      if (!used && this.coreHp > 0) {
        const cannonBoxes: [number, number, number][] = [
          [0, BOSS_X + 4, 82],
          [1, BOSS_X + 60, 82],
        ];
        for (const [idx, cx, cy] of cannonBoxes) {
          if (this.cannonHp[idx] > 0 && rectsOverlap(b.x - 3, b.y - 3, 6, 6, cx, cy, 26, 20)) {
            this.cannonHp[idx]--;
            used = true;
            this.sparks.push({ x: b.x, y: b.y, t: 0.12, r: 7 });
            if (this.cannonHp[idx] <= 0) {
              this.addScore(500);
              this.sparks.push({ x: cx + 13, y: cy + 10, t: 0.45, r: 26 });
            }
            break;
          }
        }
      }
      if (!used && this.coreHp > 0 && rectsOverlap(b.x - 3, b.y - 3, 6, 6, BOSS_X + 26, 200, 40, 56)) {
        used = true;
        this.coreHp--;
        this.sparks.push({ x: b.x, y: b.y, t: 0.12, r: 7 });
        if (this.coreHp <= 0) {
          this.addScore(3000 + this.stage * 1000);
          for (let k = 0; k < 5; k++) {
            this.sparks.push({ x: BOSS_X + 20 + k * 14, y: 120 + (k % 3) * 50, t: 0.9, r: 42 });
          }
          if (this.stage < this.maxStages) {
            this.stage++;
            this.sfx('clear');
            this.startStage();
          } else {
            this.finish(true);
          }
        }
      }
      if (used) b.life = 0;
    }

    if (this.invuln <= 0 && this.barrier <= 0) {
      const hit =
        this.enemyBullets.some((b) => rectsOverlap(b.x - 2, b.y - 2, 4, 4, p.x + 2, p.y + 2, p.w - 4, p.h - 4)) ||
        this.soldiers.some((s) => !s.dead && rectsOverlap(s.x, s.y, s.w, s.h, p.x + 2, p.y + 2, p.w - 4, p.h - 4));
      if (hit) this.kill();
    }
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    const cam = Math.round(this.cam);

    // NES Contra Stage 1: pure black starry night sky + snowy twin peaks
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.W, this.H);

    // Twinkling NES stars
    for (let i = 0; i < 48; i++) {
      const sx = (((i * 173 - cam * 0.12) % this.W) + this.W) % this.W;
      const sy = 14 + ((i * 59) % 140);
      ctx.fillStyle = i % 3 === 0 ? '#6ea8ff' : '#ffffff';
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Distant snowy peaks (upper left, NES Stage 1)
    for (let i = 0; i < 6; i++) {
      const mx = (((i * 640 - cam * 0.18) % 3840) + 3840) % 3840 - 120;
      ctx.fillStyle = '#7c8899';
      ctx.beginPath();
      ctx.moveTo(mx, 160);
      ctx.lineTo(mx + 42, 72);
      ctx.lineTo(mx + 84, 160);
      ctx.fill();
      ctx.fillStyle = '#f4f7ff';
      ctx.beginPath();
      ctx.moveTo(mx + 22, 114);
      ctx.lineTo(mx + 42, 72);
      ctx.lineTo(mx + 62, 114);
      ctx.fill();
    }

    // Dense NES jungle palm treeline behind top ledge
    for (let i = 0; i < 64; i++) {
      const x = (((i * 56 - cam * 0.55) % 3584) + 3584) % 3584 - 60;
      ctx.fillStyle = '#0a3a12';
      ctx.fillRect(x + 10, 148, 8, 56);
      ctx.fillStyle = i % 2 ? '#1f7a1f' : '#145c14';
      ctx.fillRect(x, 134, 28, 18);
      ctx.fillStyle = '#48b832';
      ctx.fillRect(x + 4, 130, 20, 8);
    }

    // Deep NES cobalt water (#2038ec) + white shoreline foam
    ctx.fillStyle = '#2038ec';
    ctx.fillRect(0, WATER_Y - 36, this.W, this.H - (WATER_Y - 36));
    ctx.fillStyle = '#ffffff';
    const wave = Math.floor(this.time * 8) % 24;
    for (let x = -wave; x < this.W; x += 24) {
      ctx.fillRect(x, WATER_Y - 34, 10, 2);
      ctx.fillRect(x + 12, WATER_Y - 20, 8, 2);
    }

    // Multi-tier rocky cliff faces with NES green grass tops
    for (const pl of PLATFORMS) {
      const x = pl.x - cam;
      if (x > this.W || x + pl.w < 0) continue;
      const h = pl.ground ? WATER_Y - pl.y : 22;
      ctx.fillStyle = '#6b5a1e';
      ctx.fillRect(x, pl.y, pl.w, h);
      // Rock facets
      ctx.fillStyle = '#4a3d10';
      for (let gx = 4; gx < pl.w - 12; gx += 26) {
        ctx.fillRect(x + gx, pl.y + 10, 18, Math.max(0, Math.min(12, h - 10)));
        ctx.fillStyle = '#8b772c';
        ctx.fillRect(x + gx + 2, pl.y + 12, 10, 5);
        ctx.fillStyle = '#4a3d10';
      }
      // Bright NES green grass strip
      ctx.fillStyle = '#44c028';
      ctx.fillRect(x, pl.y, pl.w, 6);
      ctx.fillStyle = '#1e7814';
      ctx.fillRect(x, pl.y + 6, pl.w, 3);
    }

    // Silver-grey & red metallic NES suspension bridges
    for (const br of this.bridges) {
      if (!br.intact) continue;
      const x = br.x - cam;
      if (x > this.W || x + br.w < 0) continue;
      const flash = br.fuse > 0 && Math.floor(this.time * 24) % 2 === 0;
      ctx.fillStyle = flash ? '#ff7043' : '#d8dce3';
      ctx.fillRect(x + 1, br.y, br.w - 2, 16);
      ctx.fillStyle = '#6b7280';
      ctx.fillRect(x + 1, br.y + 5, br.w - 2, 3);
      ctx.fillRect(x + 1, br.y + 13, br.w - 2, 3);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(x + 8, br.y + 6, br.w - 16, 4);
      ctx.fillStyle = '#222';
      ctx.fillRect(x + 18, br.y + 10, 4, 6);
    }

    // Stage 1 Boss: Defense Wall
    const bx = BOSS_X - cam;
    if (bx < this.W) {
      ctx.fillStyle = '#555b66';
      ctx.fillRect(bx, 48, LEVEL_W - BOSS_X, WATER_Y - 48);
      ctx.fillStyle = '#2d323b';
      for (let y = 52; y < WATER_Y; y += 22) ctx.fillRect(bx, y, LEVEL_W - BOSS_X, 2);
      // 2 Top cannons
      [
        [0, 4, 82],
        [1, 60, 82],
      ].forEach(([idx, ox, oy]) => {
        if (this.cannonHp[idx] > 0) {
          ctx.fillStyle = '#242933';
          ctx.fillRect(bx + ox, oy, 26, 20);
          ctx.fillStyle = '#d92d1d';
          ctx.fillRect(bx + ox - 8, oy + 7, 12, 6);
        }
      });
      // Center pulsing red core
      if (this.coreHp > 0) {
        const pulse = Math.floor(this.time * 8) % 2 === 0;
        ctx.fillStyle = '#222';
        ctx.fillRect(bx + 22, 194, 48, 68);
        ctx.fillStyle = pulse ? '#ff4d4d' : '#c0392b';
        ctx.fillRect(bx + 26, 200, 40, 56);
        ctx.fillStyle = '#ffe082';
        ctx.fillRect(bx + 38, 218, 16, 20);
        // Core HP bar
        ctx.fillStyle = '#111';
        ctx.fillRect(bx + 20, 182, 52, 6);
        ctx.fillStyle = '#ff5252';
        ctx.fillRect(bx + 20, 182, (52 * this.coreHp) / 45, 6);
      }
    }

    // Turrets
    for (const t of this.turrets) {
      if (t.dead) continue;
      const x = t.x - cam;
      if (x < -30 || x > this.W + 30) continue;
      ctx.fillStyle = '#606875';
      ctx.fillRect(x - 14, t.y - 14, 28, 14);
      ctx.beginPath();
      ctx.arc(x, t.y - 14, 12, Math.PI, 0);
      ctx.fill();
      const a = Math.atan2(this.p.y + 12 - (t.y - 14), this.p.x - t.x);
      ctx.strokeStyle = '#282c34';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, t.y - 14);
      ctx.lineTo(x + Math.cos(a) * 18, t.y - 14 + Math.sin(a) * 18);
      ctx.stroke();
      ctx.fillStyle = '#ff3b30';
      ctx.fillRect(x - 3, t.y - 21, 6, 4);
    }

    // Flying weapon pods
    for (const pod of this.pods) {
      const x = pod.x - cam;
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(x - 12, pod.y - 8, 24, 16);
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(x - 16, pod.y - 4, 4, 8);
      ctx.fillRect(x + 12, pod.y - 4, 4, 8);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(x - 4, pod.y - 4, 8, 8);
    }

    // Bouncing weapon capsules
    for (const c of this.capsules) {
      const x = c.x - cam;
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(x, c.y, c.w, c.h);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(x + 1, c.y + 1, c.w - 2, 2);
      this.text(ctx, c.kind, x + 9, c.y + 10, 10, '#fff', 'center');
    }

    // Soldiers
    for (const s of this.soldiers) this.drawSoldier(ctx, s, cam);

    // Player (blink when invulnerable)
    if (!(this.invuln > 0 && this.dying <= 0 && Math.floor(this.time * 16) % 2 === 0)) {
      this.drawPlayer(ctx, cam);
      if (this.barrier > 0) {
        ctx.strokeStyle = Math.floor(this.time * 12) % 2 ? '#7fd8ff' : '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.p.x - cam - 4, this.p.y - 4, this.p.w + 8, this.p.h + 8);
      }
    }

    // Bullets
    for (const b of this.bullets) {
      ctx.fillStyle = b.big ? '#ff7043' : '#ffe66d';
      ctx.beginPath();
      ctx.arc(b.x - cam, b.y, b.big ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff5252';
    for (const b of this.enemyBullets) {
      ctx.beginPath();
      ctx.arc(b.x - cam, b.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Billowing NES orange-white puff explosions
    for (const s of this.sparks) {
      const r = s.r * (1 - s.t * 0.45);
      ctx.fillStyle = '#d94826';
      ctx.beginPath();
      ctx.arc(s.x - cam, s.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb899';
      ctx.beginPath();
      ctx.arc(s.x - cam - r * 0.25, s.y - r * 0.2, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // NES Medal life icons (top-left)
    for (let i = 0; i < this.lives; i++) {
      const mx = 14 + i * 16;
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(mx, 8, 8, 6);
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.arc(mx + 4, 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const wName = this.weapon === 'S' ? 'SPREAD [S]' : this.weapon === 'M' ? 'MACHINE [M]' : 'RIFLE';
    this.text(ctx, `STAGE ${this.stage}/${this.maxStages} · ${wName}`, 70, 20, 11, '#ffe66d');
    if (this.cam >= LEVEL_W - this.W - 80 && this.coreHp > 0) {
      this.text(ctx, 'DESTROY THE DEFENSE WALL!', this.W / 2, 24, 13, '#ff6b6b', 'center');
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, cam: number): void {
    const p = this.p;
    const x = Math.round(p.x - cam);
    const y = Math.round(p.y);
    ctx.save();
    ctx.translate(x + p.w / 2, y + p.h / 2);
    if (!p.onGround && this.dying <= 0) {
      ctx.rotate(this.face * this.time * 14);
      ctx.fillStyle = '#2962ff';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-6, -10, 12, 4);
      ctx.restore();
      return;
    }
    ctx.translate(0, -p.h / 2);
    ctx.scale(this.face, 1);
    const run = p.onGround && Math.abs(p.vx) > 1 ? Math.floor(this.time * 12) % 2 : 0;
    if (this.prone) {
      ctx.fillStyle = '#2962ff';
      ctx.fillRect(-15, 6, 20, 8);
      ctx.fillStyle = '#f2b98a';
      ctx.fillRect(5, 3, 9, 8);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(5, 1, 9, 3);
      ctx.fillStyle = '#222';
      ctx.fillRect(10, 8, 14, 3);
    } else {
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-6, 0, 12, 4);
      ctx.fillRect(-10, 1, 5, 2);
      ctx.fillStyle = '#f2b98a';
      ctx.fillRect(-5, 4, 10, 6);
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(-6, 10, 12, 10);
      ctx.fillStyle = '#2962ff';
      ctx.fillRect(-6, 20, 12, 5);
      ctx.fillRect(run ? -7 : -5, 25, 5, 7);
      ctx.fillRect(run ? 2 : 1, 25, 5, 7);
      // 8-way rifle barrel
      ctx.fillStyle = '#222';
      if (this.aimY < 0 && this.aimX === 0) ctx.fillRect(0, -8, 3, 18);
      else if (this.aimY < 0) {
        ctx.save();
        ctx.translate(2, 12);
        ctx.rotate(-Math.PI / 4);
        ctx.fillRect(0, -2, 16, 3);
        ctx.restore();
      } else if (this.aimY > 0) {
        ctx.save();
        ctx.translate(2, 14);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(0, -2, 16, 3);
        ctx.restore();
      } else {
        ctx.fillRect(2, 13, 15, 3);
      }
    }
    ctx.restore();
  }

  private drawSoldier(ctx: CanvasRenderingContext2D, s: Soldier, cam: number): void {
    const x = Math.round(s.x - cam);
    const y = Math.round(s.y);
    const dir = this.p.x > s.x ? 1 : -1;
    const run = s.kind === 'runner' ? Math.floor(this.time * 10 + s.x) % 2 : 0;
    ctx.fillStyle = s.kind === 'sniper' ? '#2e7d32' : '#78909c';
    ctx.fillRect(x + 2, y + 8, 12, 12);
    ctx.fillStyle = s.kind === 'sniper' ? '#1b5e20' : '#455a64';
    ctx.fillRect(x + 2, y, 12, 6);
    ctx.fillStyle = '#f2b98a';
    ctx.fillRect(x + 4, y + 5, 8, 4);
    ctx.fillStyle = '#37474f';
    ctx.fillRect(x + (run ? 1 : 3), y + 20, 5, s.h - 20);
    ctx.fillRect(x + (run ? 10 : 8), y + 20, 5, s.h - 20);
    ctx.fillStyle = '#111';
    ctx.fillRect(dir > 0 ? x + 10 : x - 4, y + 12, 10, 3);
  }
}
