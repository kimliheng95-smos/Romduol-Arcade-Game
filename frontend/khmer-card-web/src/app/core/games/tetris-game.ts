import { BaseGame } from './base-game';

const COLS = 10;
const ROWS = 18;
const CELL = 18;
const OX = 230;
const OY = 18;

const SHAPES: number[][][] = [
  [[1, 1, 1, 1]], // I
  [
    [1, 1],
    [1, 1],
  ], // O
  [
    [0, 1, 0],
    [1, 1, 1],
  ], // T
  [
    [0, 1, 1],
    [1, 1, 0],
  ], // S
  [
    [1, 1, 0],
    [0, 1, 1],
  ], // Z
  [
    [1, 0, 0],
    [1, 1, 1],
  ], // J
  [
    [0, 0, 1],
    [1, 1, 1],
  ], // L
];

const COLORS = ['#00e5ff', '#ffeb3b', '#ba68c8', '#66bb6a', '#ef5350', '#42a5f5', '#ffa726'];

interface Piece {
  shape: number[][];
  color: string;
  x: number;
  y: number;
}

/** Classic Tetris: move, rotate, hard-drop, clear lines. */
export class TetrisGame extends BaseGame {
  private board: string[][] = [];
  private cur!: Piece;
  private next!: Piece;
  private dropTimer = 0;
  private lines = 0;

  protected reset(): void {
    this.board = Array.from({ length: ROWS }, () => Array<string>(COLS).fill(''));
    this.lines = 0;
    this.dropTimer = 0;
    this.next = this.randomPiece();
    this.spawnPiece();
  }

  private randomPiece(): Piece {
    const idx = Math.floor(Math.random() * SHAPES.length);
    const shape = SHAPES[idx].map((r) => [...r]);
    return {
      shape,
      color: COLORS[idx],
      x: Math.floor((COLS - shape[0].length) / 2),
      y: 0,
    };
  }

  private spawnPiece(): void {
    this.cur = this.next;
    this.next = this.randomPiece();
    if (this.collides(this.cur.shape, this.cur.x, this.cur.y)) {
      this.finish(false);
    }
  }

  private collides(shape: number[][], px: number, py: number): boolean {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const x = px + c;
        const y = py + r;
        if (x < 0 || x >= COLS || y >= ROWS) return true;
        if (y >= 0 && this.board[y][x]) return true;
      }
    }
    return false;
  }

  private rotate(shape: number[][]): number[][] {
    const rows = shape.length;
    const cols = shape[0].length;
    const out = Array.from({ length: cols }, () => Array<number>(rows).fill(0));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out[c][rows - 1 - r] = shape[r][c];
      }
    }
    return out;
  }

  private lock(): void {
    for (let r = 0; r < this.cur.shape.length; r++) {
      for (let c = 0; c < this.cur.shape[r].length; c++) {
        if (!this.cur.shape[r][c]) continue;
        const y = this.cur.y + r;
        if (y >= 0) this.board[y][this.cur.x + c] = this.cur.color;
      }
    }
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (this.board[r].every((cell) => cell !== '')) {
        this.board.splice(r, 1);
        this.board.unshift(Array<string>(COLS).fill(''));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      this.lines += cleared;
      this.addScore([0, 100, 300, 500, 800][cleared] ?? cleared * 200);
      this.sfx('clear');
    } else {
      this.sfx('bounce');
    }
    this.spawnPiece();
  }

  protected update(dt: number): void {
    if (this.pressed.has('left') && !this.collides(this.cur.shape, this.cur.x - 1, this.cur.y)) {
      this.cur.x--;
    }
    if (this.pressed.has('right') && !this.collides(this.cur.shape, this.cur.x + 1, this.cur.y)) {
      this.cur.x++;
    }
    if (this.pressed.has('up') || this.pressed.has('b')) {
      const rot = this.rotate(this.cur.shape);
      if (!this.collides(rot, this.cur.x, this.cur.y)) {
        this.cur.shape = rot;
        this.sfx('rotate');
      } else if (!this.collides(rot, this.cur.x - 1, this.cur.y)) {
        this.cur.shape = rot;
        this.cur.x--;
        this.sfx('rotate');
      } else if (!this.collides(rot, this.cur.x + 1, this.cur.y)) {
        this.cur.shape = rot;
        this.cur.x++;
        this.sfx('rotate');
      }
    }
    if (this.pressed.has('a')) {
      while (!this.collides(this.cur.shape, this.cur.x, this.cur.y + 1)) {
        this.cur.y++;
        this.addScore(2);
      }
      this.lock();
      this.dropTimer = 0;
      return;
    }

    const level = Math.floor(this.lines / 10);
    const interval = this.held.has('down') ? 0.05 : Math.max(0.12, 0.55 - level * 0.05);
    this.dropTimer += dt;
    if (this.dropTimer >= interval) {
      this.dropTimer = 0;
      if (!this.collides(this.cur.shape, this.cur.x, this.cur.y + 1)) {
        this.cur.y++;
      } else {
        this.lock();
      }
    }
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#0f1221';
    ctx.fillRect(0, 0, this.W, this.H);

    // Well
    ctx.fillStyle = '#181c33';
    ctx.fillRect(OX, OY, COLS * CELL, ROWS * CELL);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.strokeRect(OX - 1, OY - 1, COLS * CELL + 2, ROWS * CELL + 2);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const col = this.board[r][c];
        if (col) this.drawBlock(ctx, OX + c * CELL, OY + r * CELL, col);
      }
    }

    // Active piece
    if (this.state === 'playing') {
      for (let r = 0; r < this.cur.shape.length; r++) {
        for (let c = 0; c < this.cur.shape[r].length; c++) {
          if (this.cur.shape[r][c]) {
            this.drawBlock(ctx, OX + (this.cur.x + c) * CELL, OY + (this.cur.y + r) * CELL, this.cur.color);
          }
        }
      }
    }

    // Side HUD
    this.text(ctx, 'NEXT', OX + COLS * CELL + 28, 44, 13, '#9aa5ce');
    for (let r = 0; r < this.next.shape.length; r++) {
      for (let c = 0; c < this.next.shape[r].length; c++) {
        if (this.next.shape[r][c]) {
          this.drawBlock(ctx, OX + COLS * CELL + 28 + c * 14, 58 + r * 14, this.next.color, 14);
        }
      }
    }
    this.text(ctx, `LINES ${this.lines}`, OX + COLS * CELL + 28, 148, 13, '#fff');
    this.text(ctx, `LVL ${1 + Math.floor(this.lines / 10)}`, OX + COLS * CELL + 28, 174, 13, '#ffe082');
  }

  private drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size = CELL): void {
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x + 2, y + 2, size - 4, 3);
  }
}
