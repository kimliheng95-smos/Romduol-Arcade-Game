import { BaseGame, rectsOverlap } from './base-game';

const TS = 24;
const ROWS = 15;
const COLS = 170;
const GROUND = 13; // first solid ground row

const EMPTY = 0;
const GROUND_T = 1;
const BRICK = 2;
const QCOIN = 3;
const QSHROOM = 4;
const USED = 5;
const HARD = 6;
const PIPE = 7;

interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  onGround: boolean;
}

interface Goomba extends Body {
  dir: number;
  active: boolean;
  squash: number;
  dead: boolean;
}

interface Mushroom extends Body {
  dir: number;
  gone: boolean;
}

interface Coin {
  x: number;
  y: number;
  got: boolean;
}

interface Debris {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Super Mario Bros.-style side scroller: stomp goombas, bump blocks, reach the flag. */
export class MarioGame extends BaseGame {
  private tiles: number[][] = [];
  private bumps = new Map<string, number>();
  private goombas: Goomba[] = [];
  private mushrooms: Mushroom[] = [];
  private coinsList: Coin[] = [];
  private debris: Debris[] = [];
  private p!: Body;
  private big = false;
  private face = 1;
  private cam = 0;
  private invuln = 0;
  private dying = 0;
  private coyote = 0;
  private coins = 0;
  private stage = 1;
  private readonly maxStages = 4;

  protected reset(): void {
    this.stage = 1;
    this.big = false;
    this.coins = 0;
    this.respawn();
  }

  private respawn(keepBig = false): void {
    const wasBig = keepBig && this.big;
    this.p = {
      x: 2 * TS,
      y: (GROUND - 1) * TS - (wasBig ? 22 : 4),
      w: 18,
      h: wasBig ? 40 : 22,
      vx: 0,
      vy: 0,
      onGround: false,
    };
    this.big = wasBig;
    this.cam = 0;
    this.invuln = 0;
    this.dying = 0;
    this.mushrooms = [];
    this.debris = [];
    this.bumps.clear();
    this.buildLevel();
  }

  private buildLevel(): void {
    this.tiles = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(EMPTY));
    const pits = new Set<number>();
    const addPit = (a: number, b: number) => {
      for (let c = a; c <= b; c++) pits.add(c);
    };
    addPit(48, 49);
    addPit(86, 88);
    addPit(118, 121);
    addPit(140, 141);
    for (let c = 0; c < COLS; c++) {
      if (pits.has(c)) continue;
      this.tiles[GROUND][c] = GROUND_T;
      this.tiles[GROUND + 1][c] = GROUND_T;
    }
    const set = (c: number, r: number, t: number) => {
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) this.tiles[r][c] = t;
    };
    const pipe = (c: number, h: number) => {
      for (let i = 0; i < h; i++) {
        set(c, GROUND - 1 - i, PIPE);
        set(c + 1, GROUND - 1 - i, PIPE);
      }
    };
    const stairs = (c: number, h: number) => {
      for (let i = 0; i < h; i++) set(c, GROUND - 1 - i, HARD);
    };

    set(16, 9, QCOIN);
    set(20, 9, BRICK);
    set(21, 9, QSHROOM);
    set(22, 9, BRICK);
    set(23, 9, QCOIN);
    set(24, 9, BRICK);
    set(22, 5, QCOIN);
    pipe(28, 2);
    pipe(36, 3);
    pipe(44, 4);
    pipe(57, 2);
    for (let c = 64; c <= 68; c++) set(c, 9, c === 66 ? QSHROOM : BRICK);
    for (let c = 67; c <= 72; c++) set(c, 5, c % 2 ? QCOIN : BRICK);
    for (let c = 78; c <= 82; c++) set(c, 9, BRICK);
    set(80, 5, QCOIN);
    for (let c = 94; c <= 99; c++) set(c, 9, c === 96 ? QSHROOM : BRICK);
    pipe(104, 3);
    for (let i = 0; i < 4; i++) stairs(114 + i, i + 1);
    for (let i = 0; i < 4; i++) stairs(122 + i, 4 - i);
    for (let c = 130; c <= 135; c++) set(c, 9, c === 132 ? QCOIN : BRICK);
    for (let i = 0; i < 8; i++) stairs(148 + i, i + 1);
    stairs(156, 8);

    this.goombas = [22, 34, 40, 52, 60, 70, 76, 92, 98, 108, 128, 133, 145].map((c) => ({
      x: c * TS + 2,
      y: (GROUND - 1) * TS + 4,
      w: 20,
      h: 20,
      vx: 0,
      vy: 0,
      dir: -1,
      onGround: false,
      active: false,
      squash: 0,
      dead: false,
    }));

    const coinSpots: [number, number][] = [];
    for (let i = 0; i < 5; i++) coinSpots.push([10 + i, 9], [52 + i, 6], [86 + i, 7], [124 + i, 5]);
    this.coinsList = coinSpots.map(([c, r]) => ({ x: c * TS + 6, y: r * TS + 4, got: false }));
  }

  // ---------- physics helpers ----------
  private solid(c: number, r: number): boolean {
    if (c < 0 || c >= COLS) return true;
    if (r < 0 || r >= ROWS) return false;
    return this.tiles[r][c] !== EMPTY;
  }

  private collides(b: Body): boolean {
    const c0 = Math.floor(b.x / TS);
    const c1 = Math.floor((b.x + b.w - 0.01) / TS);
    const r0 = Math.floor(b.y / TS);
    const r1 = Math.floor((b.y + b.h - 0.01) / TS);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (this.solid(c, r)) return true;
    return false;
  }

  /** Moves a body with tile collisions; returns whether it was blocked horizontally and the bumped tile. */
  private moveBody(b: Body, dt: number): { hitX: boolean; bump: [number, number] | null } {
    let hitX = false;
    let bump: [number, number] | null = null;

    b.x += b.vx * dt;
    if (this.collides(b)) {
      if (b.vx > 0) b.x = Math.floor((b.x + b.w) / TS) * TS - b.w - 0.01;
      else b.x = (Math.floor(b.x / TS) + 1) * TS + 0.01;
      b.vx = 0;
      hitX = true;
    }

    const total = b.vy * dt;
    const steps = Math.max(1, Math.ceil(Math.abs(total) / 8));
    const dy = total / steps;
    b.onGround = false;
    for (let i = 0; i < steps; i++) {
      b.y += dy;
      if (this.collides(b)) {
        if (dy > 0) {
          b.y = Math.floor((b.y + b.h) / TS) * TS - b.h - 0.01;
          b.onGround = true;
        } else {
          const row = Math.floor(b.y / TS);
          const cols = [
            Math.floor((b.x + b.w / 2) / TS),
            Math.floor(b.x / TS),
            Math.floor((b.x + b.w - 0.01) / TS),
          ];
          bump = [cols.find((c) => this.solid(c, row)) ?? cols[0], row];
          b.y = (row + 1) * TS + 0.01;
        }
        b.vy = 0;
        break;
      }
    }
    return { hitX, bump };
  }

  private bumpTile(c: number, r: number): void {
    const t = this.tiles[r]?.[c];
    if (t === QCOIN) {
      this.tiles[r][c] = USED;
      this.bumps.set(`${c},${r}`, 0.15);
      this.coins++;
      this.addScore(200);
      this.sfx('coin');
    } else if (t === QSHROOM) {
      this.tiles[r][c] = USED;
      this.bumps.set(`${c},${r}`, 0.15);
      this.sfx('powerup');
      this.mushrooms.push({
        x: c * TS + 2,
        y: (r - 1) * TS + 2,
        w: 20,
        h: 20,
        vx: 0,
        vy: -120,
        dir: 1,
        onGround: false,
        gone: false,
      });
    } else if (t === BRICK) {
      if (this.big) {
        this.tiles[r][c] = EMPTY;
        this.addScore(50);
        for (const [dx, dy] of [
          [-60, -260],
          [60, -260],
          [-40, -160],
          [40, -160],
        ]) {
          this.debris.push({ x: c * TS + 12, y: r * TS + 12, vx: dx, vy: dy });
        }
      } else {
        this.bumps.set(`${c},${r}`, 0.15);
      }
    } else {
      return;
    }
    // enemies standing on the bumped block get knocked out
    for (const g of this.goombas) {
      if (!g.dead && Math.abs(g.y + g.h - r * TS) < 4 && g.x + g.w > c * TS && g.x < (c + 1) * TS) {
        g.dead = true;
        g.squash = 0.4;
        this.addScore(100);
      }
    }
  }

  // ---------- update ----------
  protected update(dt: number): void {
    if (this.dying > 0) {
      this.dying -= dt;
      this.p.vy += 1400 * dt;
      this.p.y += this.p.vy * dt;
      if (this.dying <= 0) {
        if (this.lives <= 0) this.finish(false);
        else this.respawn();
      }
      return;
    }

    const p = this.p;
    const run = this.held.has('b');
    const dir = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    const jumpHeld = this.held.has('a') || this.held.has('up');
    const jumpPressed = this.pressed.has('a') || this.pressed.has('up');

    const maxSpeed = run ? 190 : 125;
    const accel = p.onGround ? 820 : 520;
    if (dir !== 0) {
      this.face = dir;
      p.vx += dir * accel * dt;
      p.vx = Math.max(-maxSpeed, Math.min(maxSpeed, p.vx));
    } else {
      const f = (p.onGround ? 900 : 120) * dt;
      p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
    }

    this.coyote = p.onGround ? 0.09 : this.coyote - dt;
    if (jumpPressed && this.coyote > 0) {
      p.vy = -480 - Math.abs(p.vx) * 0.25;
      this.coyote = 0;
      this.sfx('jump');
    }
    const g = p.vy < 0 && jumpHeld ? 1100 : 2400;
    p.vy = Math.min(p.vy + g * dt, 640);

    const res = this.moveBody(p, dt);
    if (res.bump) this.bumpTile(res.bump[0], res.bump[1]);
    if (p.x < this.cam) {
      p.x = this.cam;
      p.vx = Math.max(0, p.vx);
    }

    this.cam = Math.min(Math.max(this.cam, p.x - 250), COLS * TS - this.W);
    this.invuln = Math.max(0, this.invuln - dt);
    this.updateBumps(dt);

    if (p.y > ROWS * TS + 10) {
      this.die();
      return;
    }

    this.updateGoombas(dt);
    this.updateMushrooms(dt);
    this.updateCoins();
    this.debris.forEach((d) => {
      d.vy += 1200 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    });
    this.debris = this.debris.filter((d) => d.y < this.H + 40);

    if (p.x + p.w > 164 * TS) {
      this.addScore(1000 + Math.max(0, Math.round((ROWS * TS - p.y) / 2)));
      if (this.stage < this.maxStages) {
        this.stage++;
        this.sfx('clear');
        this.respawn(true);
      } else {
        this.finish(true);
      }
    }
  }

  private updateBumps(dt: number): void {
    for (const [k, v] of this.bumps) {
      if (v - dt <= 0) this.bumps.delete(k);
      else this.bumps.set(k, v - dt);
    }
  }

  private setBig(big: boolean): void {
    if (big === this.big) return;
    const p = this.p;
    const newH = big ? 40 : 22;
    p.y -= newH - p.h;
    p.h = newH;
    this.big = big;
    if (big && this.collides(p)) {
      p.y += newH - 22;
      p.h = 22;
      this.big = false;
    }
  }

  private hurt(): void {
    if (this.invuln > 0) return;
    if (this.big) {
      this.setBig(false);
      this.invuln = 1.6;
    } else {
      this.die();
    }
  }

  private die(): void {
    if (this.dying > 0) return;
    this.setLives(this.lives - 1);
    this.sfx('hit');
    this.dying = 1.4;
    this.p.vy = -480;
    this.p.vx = 0;
  }

  private updateGoombas(dt: number): void {
    const p = this.p;
    for (const gb of this.goombas) {
      if (gb.dead) {
        gb.squash -= dt;
        continue;
      }
      if (!gb.active) {
        if (gb.x < this.cam + this.W + 40) gb.active = true;
        else continue;
      }
      gb.vx = gb.dir * (40 + (this.stage - 1) * 14);
      gb.vy = Math.min(gb.vy + 1800 * dt, 600);
      const r = this.moveBody(gb, dt);
      if (r.hitX) gb.dir = -gb.dir;
      if (gb.y > ROWS * TS + 40) {
        gb.dead = true;
        gb.squash = 0;
      }
    }

    for (const gb of this.goombas) {
      if (gb.dead || !gb.active) continue;
      if (rectsOverlap(p.x, p.y, p.w, p.h, gb.x, gb.y, gb.w, gb.h)) {
        if (p.vy > 0 && p.y + p.h - gb.y < 16) {
          gb.dead = true;
          gb.squash = 0.4;
          p.vy = this.held.has('a') || this.held.has('up') ? -480 : -300;
          this.addScore(100);
          this.sfx('bounce');
        } else {
          this.hurt();
        }
      }
    }
    this.goombas = this.goombas.filter((g) => !(g.dead && g.squash <= 0));
  }

  private updateMushrooms(dt: number): void {
    const p = this.p;
    for (const m of this.mushrooms) {
      m.vx = m.dir * 55;
      m.vy = Math.min(m.vy + 1800 * dt, 600);
      const r = this.moveBody(m, dt);
      if (r.hitX) m.dir = -m.dir;
      if (m.y > ROWS * TS + 40) m.gone = true;
      if (!m.gone && rectsOverlap(p.x, p.y, p.w, p.h, m.x, m.y, m.w, m.h)) {
        m.gone = true;
        this.setBig(true);
        this.addScore(1000);
        this.sfx('powerup');
      }
    }
    this.mushrooms = this.mushrooms.filter((m) => !m.gone);
  }

  private updateCoins(): void {
    const p = this.p;
    for (const c of this.coinsList) {
      if (!c.got && rectsOverlap(p.x, p.y, p.w, p.h, c.x, c.y, 12, 16)) {
        c.got = true;
        this.coins++;
        this.addScore(100);
        this.sfx('coin');
      }
    }
  }

  // ---------- drawing ----------
  protected draw(ctx: CanvasRenderingContext2D): void {
    const skies = ['#5c94fc', '#0d1b3e', '#d96b43', '#160b24'];
    ctx.fillStyle = skies[(this.stage - 1) % skies.length];
    ctx.fillRect(0, 0, this.W, this.H);
    const cam = Math.round(this.cam);

    // parallax clouds and hills
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 14; i++) {
      const x = ((i * 260 - cam * 0.3) % 3640 + 3640) % 3640 - 100;
      const y = 40 + (i % 3) * 36;
      ctx.fillRect(x, y + 8, 64, 16);
      ctx.fillRect(x + 12, y, 40, 24);
    }
    ctx.fillStyle = '#2f9d3f';
    for (let i = 0; i < 12; i++) {
      const x = ((i * 380 - cam * 0.5) % 4560 + 4560) % 4560 - 160;
      ctx.beginPath();
      ctx.moveTo(x, GROUND * TS);
      ctx.quadraticCurveTo(x + 70, GROUND * TS - 110, x + 140, GROUND * TS);
      ctx.fill();
    }

    const c0 = Math.floor(cam / TS);
    const c1 = Math.min(COLS - 1, c0 + Math.ceil(this.W / TS) + 1);
    for (let r = 0; r < ROWS; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = this.tiles[r][c];
        if (t === EMPTY) continue;
        const bump = this.bumps.get(`${c},${r}`);
        const off = bump ? -Math.sin((bump / 0.15) * Math.PI) * 8 : 0;
        this.drawTile(ctx, t, c * TS - cam, r * TS + off, r, c);
      }
    }

    // flag pole
    const fx = 164 * TS - cam;
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(fx + 10, 3 * TS, 4, (GROUND - 3) * TS);
    ctx.fillStyle = '#2ecc71';
    ctx.beginPath();
    ctx.arc(fx + 12, 3 * TS - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(fx + 10, 3 * TS + 4);
    ctx.lineTo(fx - 14, 3 * TS + 14);
    ctx.lineTo(fx + 10, 3 * TS + 24);
    ctx.fill();

    // coins
    for (const c of this.coinsList) {
      if (c.got) continue;
      const w = Math.abs(Math.sin(this.time * 5 + c.x)) * 10 + 2;
      ctx.fillStyle = '#ffd400';
      ctx.fillRect(c.x - cam + 6 - w / 2, c.y, w, 16);
      ctx.fillStyle = '#c99700';
      ctx.fillRect(c.x - cam + 6 - w / 2 + w - 2, c.y, 2, 16);
    }

    for (const m of this.mushrooms) this.drawMushroom(ctx, m.x - cam, m.y);
    for (const g of this.goombas) {
      if (g.active || g.dead) this.drawGoomba(ctx, g, cam);
    }
    for (const d of this.debris) {
      ctx.fillStyle = '#b5532a';
      ctx.fillRect(d.x - cam, d.y, 8, 8);
    }

    this.drawMario(ctx, cam);

    this.text(ctx, `COINS x${String(this.coins).padStart(2, '0')} · 1-${this.stage}`, 12, 22, 14, '#fff');
    this.text(ctx, this.big ? 'SUPER' : 'SMALL', this.W - 12, 22, 14, '#fff', 'right');
  }

  private drawTile(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, r: number, c: number): void {
    if (t === GROUND_T) {
      ctx.fillStyle = '#c84c0c';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#7a2d00';
      ctx.fillRect(x, y + 11, TS, 2);
      ctx.fillRect(x + 11, y, 2, 11);
      ctx.fillRect(x + 5, y + 13, 2, 11);
      ctx.fillRect(x + 17, y + 13, 2, 11);
      if (this.tiles[r - 1]?.[c] === EMPTY) {
        ctx.fillStyle = '#58b82c';
        ctx.fillRect(x, y, TS, 5);
      }
    } else if (t === BRICK) {
      ctx.fillStyle = '#b5532a';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#4a1d08';
      ctx.fillRect(x, y + 7, TS, 2);
      ctx.fillRect(x, y + 15, TS, 2);
      ctx.fillRect(x + 11, y, 2, 7);
      ctx.fillRect(x + 5, y + 9, 2, 6);
      ctx.fillRect(x + 17, y + 9, 2, 6);
      ctx.fillRect(x + 11, y + 17, 2, 7);
    } else if (t === QCOIN || t === QSHROOM) {
      ctx.fillStyle = Math.floor(this.time * 3) % 3 === 0 ? '#ffd35c' : '#f8a800';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#7a4a00';
      ctx.fillRect(x, y, TS, 2);
      ctx.fillRect(x, y + TS - 2, TS, 2);
      ctx.fillRect(x, y, 2, TS);
      ctx.fillRect(x + TS - 2, y, 2, TS);
      this.text(ctx, '?', x + TS / 2, y + 18, 16, '#7a2d00', 'center');
    } else if (t === USED) {
      ctx.fillStyle = '#8a6a3a';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#5a4020';
      ctx.fillRect(x + 2, y + 2, 3, 3);
      ctx.fillRect(x + TS - 5, y + 2, 3, 3);
    } else if (t === HARD) {
      ctx.fillStyle = '#a8a8a8';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#e8e8e8';
      ctx.fillRect(x, y, TS, 3);
      ctx.fillRect(x, y, 3, TS);
      ctx.fillStyle = '#585858';
      ctx.fillRect(x, y + TS - 3, TS, 3);
      ctx.fillRect(x + TS - 3, y, 3, TS);
    } else if (t === PIPE) {
      const top = this.tiles[r - 1]?.[c] !== PIPE;
      const left = this.tiles[r][c - 1] !== PIPE;
      ctx.fillStyle = '#1fa040';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#7be08a';
      ctx.fillRect(x + (left ? 4 : 0), y, 4, TS);
      ctx.fillStyle = '#0a5a20';
      ctx.fillRect(x + (left ? TS - 3 : TS - 3), y, 3, TS);
      if (top) {
        ctx.fillStyle = '#1fa040';
        ctx.fillRect(x - (left ? 0 : 0), y, TS, 8);
        ctx.fillStyle = '#0a5a20';
        ctx.fillRect(x, y + 8, TS, 2);
        ctx.fillStyle = '#7be08a';
        ctx.fillRect(x + (left ? 2 : 0), y, 4, 8);
      }
    }
  }

  private drawGoomba(ctx: CanvasRenderingContext2D, g: Goomba, cam: number): void {
    const x = g.x - cam;
    const y = g.y;
    if (g.dead) {
      ctx.fillStyle = '#8b4513';
      ctx.fillRect(x, y + 14, 20, 6);
      return;
    }
    const step = Math.floor(this.time * 6) % 2;
    ctx.fillStyle = '#8b4513';
    ctx.beginPath();
    ctx.arc(x + 10, y + 9, 10, Math.PI, 0);
    ctx.lineTo(x + 20, y + 14);
    ctx.lineTo(x, y + 14);
    ctx.fill();
    ctx.fillStyle = '#f3d9b1';
    ctx.fillRect(x + 5, y + 13, 10, 5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 4, y + 6, 5, 6);
    ctx.fillRect(x + 11, y + 6, 5, 6);
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 6, y + 8, 2, 3);
    ctx.fillRect(x + 12, y + 8, 2, 3);
    ctx.fillRect(x + 4, y + 5, 6, 2);
    ctx.fillRect(x + 11, y + 5, 6, 2);
    ctx.fillStyle = '#2a1500';
    ctx.fillRect(x + (step ? 1 : 3), y + 17, 7, 3);
    ctx.fillRect(x + (step ? 12 : 10), y + 17, 7, 3);
  }

  private drawMushroom(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.fillStyle = '#e52521';
    ctx.beginPath();
    ctx.arc(x + 10, y + 10, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 3, y + 4, 5, 5);
    ctx.fillRect(x + 12, y + 4, 5, 5);
    ctx.fillStyle = '#f3d9b1';
    ctx.fillRect(x + 4, y + 10, 12, 10);
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 6, y + 12, 2, 4);
    ctx.fillRect(x + 12, y + 12, 2, 4);
  }

  private drawMario(ctx: CanvasRenderingContext2D, cam: number): void {
    const p = this.p;
    if (this.invuln > 0 && this.dying <= 0 && Math.floor(this.time * 14) % 2 === 0) return;
    const x = Math.round(p.x - cam);
    const y = Math.round(p.y);
    const { w, h } = p;
    const unit = h / 22;
    ctx.save();
    if (this.face < 0) {
      ctx.translate(x + w, 0);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, 0);
    }
    const walk = p.onGround && Math.abs(p.vx) > 10 ? Math.floor(this.time * 12) % 2 : 0;
    ctx.fillStyle = '#e52521';
    ctx.fillRect(2, y, 14, 5 * unit); // cap
    ctx.fillRect(10, y + 3 * unit, 8, 3 * unit); // brim
    ctx.fillStyle = '#f5b48b';
    ctx.fillRect(3, y + 5 * unit, 13, 5 * unit); // face
    ctx.fillStyle = '#5b2c06';
    ctx.fillRect(3, y + 5 * unit, 4, 4 * unit); // hair
    ctx.fillStyle = '#000';
    ctx.fillRect(12, y + 6 * unit, 2, 2 * unit); // eye
    ctx.fillRect(10, y + 9 * unit, 6, 1.5 * unit); // moustache
    ctx.fillStyle = '#e52521';
    ctx.fillRect(2, y + 10 * unit, 14, 5 * unit); // shirt
    ctx.fillStyle = '#2038ec';
    ctx.fillRect(4, y + 12 * unit, 10, 5 * unit); // overalls
    ctx.fillRect(2, y + 17 * unit, walk ? 6 : 5, 3 * unit);
    ctx.fillRect(11, y + 17 * unit, walk ? 5 : 5, 3 * unit);
    ctx.fillStyle = '#5b2c06';
    ctx.fillRect(walk ? 0 : 1, y + 20 * unit, 7, 2 * unit); // shoes
    ctx.fillRect(walk ? 12 : 11, y + 20 * unit, 7, 2 * unit);
    ctx.restore();
  }
}
