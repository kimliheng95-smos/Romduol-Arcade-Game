import { BaseGame } from './base-game';

const T = 20;
const OX = 110;
const OY = 10;

const HALF_TOP = [
  '#####################',
  '#.........#.........#',
  '#o###.###.#.###.###o#',
  '#...................#',
  '#.###.#.#####.#.###.#',
  '#.....#...#...#.....#',
  '#####.###.#.###.#####',
  '#####.#.......#.#####',
];
export const PACMAN_MAP: string[] = [
  ...HALF_TOP,
  '.......###.###.......',
  ...[...HALF_TOP].reverse(),
];
const ROWS = PACMAN_MAP.length;
const COLS = PACMAN_MAP[0].length;

interface Mover {
  tx: number;
  ty: number;
  dx: number;
  dy: number;
  prog: number;
}

interface Ghost extends Mover {
  color: string;
  wait: number;
  scared: boolean;
  home: { x: number; y: number };
}

const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/** Pac-Man: eat every dot, avoid ghosts, power pellets turn the tables. */
export class PacmanGame extends BaseGame {
  private grid: string[][] = [];
  private dotsLeft = 0;
  private pac: Mover = { tx: 10, ty: 13, dx: 0, dy: 0, prog: 0 };
  private want = { x: 0, y: 0 };
  private ghosts: Ghost[] = [];
  private scaredTimer = 0;
  private combo = 0;
  private freeze = 0;
  private level = 1;

  protected reset(): void {
    this.level = 1;
    this.startLevel();
  }

  private startLevel(): void {
    this.grid = PACMAN_MAP.map((r) => r.split(''));
    this.dotsLeft = this.grid.flat().filter((c) => c === '.' || c === 'o').length;
    this.scaredTimer = 0;
    this.resetActors();
  }

  private resetActors(): void {
    this.pac = { tx: 10, ty: 13, dx: 0, dy: 0, prog: 0 };
    this.want = { x: 0, y: 0 };
    const colors = ['#ff3b30', '#ff8fd0', '#35e0ff', '#ffa733'];
    const homes = [
      { x: 10, y: 8 },
      { x: 7, y: 7 },
      { x: 13, y: 7 },
      { x: 10, y: 9 },
    ];
    this.ghosts = homes.map((h, i) => ({
      tx: h.x,
      ty: h.y,
      dx: 0,
      dy: 0,
      prog: 0,
      color: colors[i],
      wait: 1 + i * 3,
      scared: false,
      home: h,
    }));
    this.freeze = 1.2;
  }

  private wrap(x: number): number {
    return (x + COLS) % COLS;
  }

  private wall(x: number, y: number): boolean {
    if (y < 0 || y >= ROWS) {
      return true;
    }
    return this.grid[y][this.wrap(x)] === '#';
  }

  private advance(m: Mover, speed: number, dt: number, choose: (m: Mover) => void): void {
    if (m.dx === 0 && m.dy === 0) {
      choose(m);
      if (m.dx === 0 && m.dy === 0) {
        return;
      }
    }
    m.prog += speed * dt;
    while (m.prog >= 1) {
      m.tx = this.wrap(m.tx + m.dx);
      m.ty += m.dy;
      m.prog -= 1;
      choose(m);
      if (m.dx === 0 && m.dy === 0) {
        m.prog = 0;
        break;
      }
    }
  }

  private reverse(m: Mover): void {
    if (m.dx === 0 && m.dy === 0) {
      return;
    }
    m.tx = this.wrap(m.tx + m.dx);
    m.ty += m.dy;
    m.prog = 1 - m.prog;
    m.dx = -m.dx;
    m.dy = -m.dy;
  }

  private px(m: Mover): { x: number; y: number } {
    return {
      x: OX + (m.tx + m.dx * m.prog + 0.5) * T,
      y: OY + (m.ty + m.dy * m.prog + 0.5) * T,
    };
  }

  protected update(dt: number): void {
    if (this.pressed.has('left')) this.want = { x: -1, y: 0 };
    else if (this.pressed.has('right')) this.want = { x: 1, y: 0 };
    else if (this.pressed.has('up')) this.want = { x: 0, y: -1 };
    else if (this.pressed.has('down')) this.want = { x: 0, y: 1 };

    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }

    // Pac-Man
    if (this.want.x === -this.pac.dx && this.want.y === -this.pac.dy) {
      this.reverse(this.pac);
    }
    this.advance(this.pac, 5.2, dt, (m) => {
      if (this.want.x || this.want.y) {
        if (!this.wall(m.tx + this.want.x, m.ty + this.want.y)) {
          m.dx = this.want.x;
          m.dy = this.want.y;
          return;
        }
      }
      if (m.dx || m.dy) {
        if (this.wall(m.tx + m.dx, m.ty + m.dy)) {
          m.dx = 0;
          m.dy = 0;
        }
      }
    });
    this.eat();

    // ghosts
    this.scaredTimer = Math.max(0, this.scaredTimer - dt);
    if (this.scaredTimer === 0) {
      this.combo = 0;
      this.ghosts.forEach((g) => (g.scared = false));
    }
    for (const g of this.ghosts) {
      if (g.wait > 0) {
        g.wait -= dt;
        continue;
      }
      this.advance(g, g.scared ? 3 : Math.min(7.5, 4.4 + (this.level - 1) * 0.45), dt, (m) =>
        this.chooseGhost(m as Ghost),
      );
    }
    this.collide();
  }

  private eat(): void {
    const ex = this.wrap(this.pac.tx + (this.pac.prog >= 0.5 ? this.pac.dx : 0));
    const ey = this.pac.ty + (this.pac.prog >= 0.5 ? this.pac.dy : 0);
    const cell = this.grid[ey]?.[ex];
    if (cell === '.' || cell === 'o') {
      this.grid[ey][ex] = ' ';
      this.dotsLeft--;
      this.addScore(cell === 'o' ? 50 : 10);
      this.sfx(cell === 'o' ? 'powerup' : 'chomp');
      if (cell === 'o') {
        this.scaredTimer = 6;
        this.combo = 0;
        for (const g of this.ghosts) {
          g.scared = true;
          if (g.wait <= 0) {
            this.reverse(g);
          }
        }
      }
      if (this.dotsLeft <= 0) {
        this.addScore(500);
        this.level++;
        this.sfx('clear');
        this.startLevel();
      }
    }
  }

  private chooseGhost(g: Ghost): void {
    const options = DIRS.filter((d) => !this.wall(g.tx + d.x, g.ty + d.y));
    const forward = options.filter((d) => !(d.x === -g.dx && d.y === -g.dy));
    const pool = forward.length ? forward : options;
    if (!pool.length) {
      g.dx = 0;
      g.dy = 0;
      return;
    }
    let pick = pool[Math.floor(Math.random() * pool.length)];
    const chase = !g.scared && Math.random() < 0.75;
    if (chase) {
      let best = Infinity;
      for (const d of pool) {
        const nx = g.tx + d.x;
        const ny = g.ty + d.y;
        const dist = (nx - this.pac.tx) ** 2 + (ny - this.pac.ty) ** 2;
        if (dist < best) {
          best = dist;
          pick = d;
        }
      }
    }
    g.dx = pick.x;
    g.dy = pick.y;
  }

  private collide(): void {
    const p = this.px(this.pac);
    for (const g of this.ghosts) {
      const q = this.px(g);
      if (Math.hypot(p.x - q.x, p.y - q.y) < 12) {
        if (g.scared) {
          this.combo++;
          this.addScore(100 * 2 ** this.combo);
          this.sfx('eat');
          g.tx = g.home.x;
          g.ty = g.home.y;
          g.dx = 0;
          g.dy = 0;
          g.prog = 0;
          g.scared = false;
          g.wait = 2.5;
        } else {
          this.setLives(this.lives - 1);
          this.sfx('hit');
          if (this.lives <= 0) {
            this.finish(false);
          } else {
            this.resetActors();
          }
          return;
        }
      }
    }
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.W, this.H);

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const c = this.grid[y][x];
        const px = OX + x * T;
        const py = OY + y * T;
        if (c === '#') {
          ctx.fillStyle = '#2121de';
          ctx.fillRect(px + 1, py + 1, T - 2, T - 2);
          ctx.fillStyle = '#000';
          ctx.fillRect(px + 5, py + 5, T - 10, T - 10);
        } else if (c === '.') {
          ctx.fillStyle = '#ffd9b3';
          ctx.fillRect(px + 8, py + 8, 4, 4);
        } else if (c === 'o' && Math.floor(this.time * 4) % 2 === 0) {
          ctx.fillStyle = '#ffd9b3';
          ctx.beginPath();
          ctx.arc(px + 10, py + 10, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Pac-Man
    const p = this.px(this.pac);
    const mouth = (Math.sin(this.time * 18) + 1) * 0.22 + 0.04;
    const face = Math.atan2(this.pac.dy || 0, this.pac.dx || (this.pac.dy ? 0 : 1));
    ctx.fillStyle = '#ffeb3b';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, 8.5, face + mouth * Math.PI, face + (2 - mouth) * Math.PI);
    ctx.closePath();
    ctx.fill();

    // ghosts
    for (const g of this.ghosts) {
      const q = this.px(g);
      const flashing = g.scared && this.scaredTimer < 2 && Math.floor(this.time * 6) % 2 === 0;
      ctx.fillStyle = g.scared ? (flashing ? '#fff' : '#2a3bff') : g.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y - 1, 8.5, Math.PI, 0);
      ctx.lineTo(q.x + 8.5, q.y + 8);
      for (let i = 0; i < 3; i++) {
        ctx.lineTo(q.x + 8.5 - (i + 0.5) * 5.67, q.y + 5);
        ctx.lineTo(q.x + 8.5 - (i + 1) * 5.67, q.y + 8);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(q.x - 5, q.y - 4, 4, 5);
      ctx.fillRect(q.x + 1, q.y - 4, 4, 5);
      ctx.fillStyle = g.scared ? '#fff' : '#111';
      ctx.fillRect(q.x - 4 + (g.dx > 0 ? 1 : 0), q.y - 2, 2, 3);
      ctx.fillRect(q.x + 2 + (g.dx > 0 ? 1 : 0), q.y - 2, 2, 3);
    }

    this.text(ctx, `LVL ${this.level}`, 12, 22, 13, '#ffeb3b');
    if (this.freeze > 0 && this.state === 'playing') {
      this.text(ctx, 'READY!', OX + (COLS * T) / 2, OY + 10 * T + 6, 16, '#ffeb3b', 'center');
    }
  }
}
