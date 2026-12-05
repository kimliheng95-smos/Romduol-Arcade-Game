import { BaseGame } from './base-game';

interface Cell {
  x: number;
  y: number;
}

const CELL = 20;
const COLS = 32;
const ROWS = 18;

/** Classic Nokia-style Snake. */
export class SnakeGame extends BaseGame {
  private body: Cell[] = [];
  private dir: Cell = { x: 1, y: 0 };
  private queue: Cell[] = [];
  private apple: Cell = { x: 10, y: 9 };
  private tick = 0;
  private interval = 0.12;

  protected reset(): void {
    this.body = [
      { x: 8, y: 9 },
      { x: 7, y: 9 },
      { x: 6, y: 9 },
    ];
    this.dir = { x: 1, y: 0 };
    this.queue = [];
    this.tick = 0;
    this.interval = 0.12;
    this.placeApple();
  }

  private placeApple(): void {
    for (let i = 0; i < 500; i++) {
      const c = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
      if (!this.body.some((b) => b.x === c.x && b.y === c.y)) {
        this.apple = c;
        return;
      }
    }
  }

  protected update(dt: number): void {
    const want: Cell | null = this.pressed.has('left')
      ? { x: -1, y: 0 }
      : this.pressed.has('right')
        ? { x: 1, y: 0 }
        : this.pressed.has('up')
          ? { x: 0, y: -1 }
          : this.pressed.has('down')
            ? { x: 0, y: 1 }
            : null;
    if (want) {
      const ref = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
      if (want.x !== -ref.x || want.y !== -ref.y) {
        if (this.queue.length < 3) {
          this.queue.push(want);
        }
      }
    }

    this.tick += dt;
    while (this.tick >= this.interval && this.state === 'playing') {
      this.tick -= this.interval;
      this.step();
    }
  }

  private step(): void {
    const next = this.queue.shift();
    if (next) {
      this.dir = next;
    }
    const head = this.body[0];
    const nx = head.x + this.dir.x;
    const ny = head.y + this.dir.y;
    const eating = nx === this.apple.x && ny === this.apple.y;
    const tail = eating ? this.body.length : this.body.length - 1;
    const hitSelf = this.body.slice(0, tail).some((b) => b.x === nx && b.y === ny);
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || hitSelf) {
      this.finish(false);
      return;
    }
    this.body.unshift({ x: nx, y: ny });
    if (eating) {
      this.addScore(10);
      this.sfx('eat');
      this.interval = Math.max(0.05, this.interval - 0.003);
      if (this.body.length >= COLS * ROWS) {
        this.finish(true);
        return;
      }
      this.placeApple();
    } else {
      this.body.pop();
    }
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = 'rgba(15,56,15,0.08)';
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }
    }

    // apple
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(this.apple.x * CELL + 3, this.apple.y * CELL + 4, CELL - 6, CELL - 6);
    ctx.fillStyle = '#2d6a1f';
    ctx.fillRect(this.apple.x * CELL + 9, this.apple.y * CELL + 1, 3, 4);

    // snake
    this.body.forEach((b, i) => {
      ctx.fillStyle = i === 0 ? '#0f380f' : i % 2 ? '#306230' : '#2b5a2b';
      ctx.fillRect(b.x * CELL + 1, b.y * CELL + 1, CELL - 2, CELL - 2);
    });
    const h = this.body[0];
    ctx.fillStyle = '#9bbc0f';
    const front = (d: number) => (d > 0 ? 13 : 4);
    const eyes =
      this.dir.x !== 0
        ? [
            [front(this.dir.x), 4],
            [front(this.dir.x), 13],
          ]
        : [
            [4, front(this.dir.y)],
            [13, front(this.dir.y)],
          ];
    for (const [ox, oy] of eyes) {
      ctx.fillRect(h.x * CELL + ox, h.y * CELL + oy, 3, 3);
    }

    this.text(ctx, `LENGTH ${this.body.length}`, 8, 16, 12, '#0f380f');
  }
}
