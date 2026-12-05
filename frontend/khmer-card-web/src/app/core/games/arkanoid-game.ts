import { BaseGame, rectsOverlap } from './base-game';

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  alive: boolean;
}

/** Arkanoid / Brick Breaker: bounce the ball, shatter every brick. */
export class ArkanoidGame extends BaseGame {
  private padX = 270;
  private padW = 100;
  private bx = 320;
  private by = 280;
  private vx = 180;
  private vy = -220;
  private bricks: Brick[] = [];
  private stuck = true;
  private stage = 1;
  private readonly maxStages = 5;

  protected reset(): void {
    this.stage = 1;
    this.startStage();
  }

  private startStage(): void {
    this.padX = 270;
    this.padW = Math.max(68, 104 - (this.stage - 1) * 8);
    this.stuck = true;
    this.resetBall();
    const rowColors = ['#ef5350', '#ffa726', '#ffee58', '#66bb6a', '#42a5f5'];
    this.bricks = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 10; c++) {
        this.bricks.push({
          x: 28 + c * 59,
          y: 44 + r * 22,
          w: 53,
          h: 16,
          color: rowColors[r],
          alive: true,
        });
      }
    }
  }

  private resetBall(): void {
    this.stuck = true;
    this.bx = this.padX + this.padW / 2;
    this.by = this.H - 42;
    const boost = (this.stage - 1) * 22;
    this.vx = (175 + boost) * (Math.random() < 0.5 ? 1 : -1);
    this.vy = -(230 + boost);
  }

  protected update(dt: number): void {
    const dir = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    this.padX = Math.max(10, Math.min(this.W - this.padW - 10, this.padX + dir * 320 * dt));

    if (this.stuck) {
      this.bx = this.padX + this.padW / 2;
      this.by = this.H - 42;
      if (this.pressed.has('a') || this.pressed.has('b') || this.pressed.has('up')) {
        this.stuck = false;
      }
      return;
    }

    this.bx += this.vx * dt;
    this.by += this.vy * dt;

    if (this.bx < 8) {
      this.bx = 8;
      this.vx = Math.abs(this.vx);
    } else if (this.bx > this.W - 8) {
      this.bx = this.W - 8;
      this.vx = -Math.abs(this.vx);
    }
    if (this.by < 8) {
      this.by = 8;
      this.vy = Math.abs(this.vy);
    }

    // Paddle bounce
    if (
      this.vy > 0 &&
      rectsOverlap(this.bx - 6, this.by - 6, 12, 12, this.padX, this.H - 32, this.padW, 12)
    ) {
      const hit = (this.bx - (this.padX + this.padW / 2)) / (this.padW / 2);
      this.vx = hit * 280;
      this.vy = -Math.min(340, Math.abs(this.vy) + 4);
      this.by = this.H - 38;
      this.sfx('bounce');
    }

    // Brick collisions
    for (const br of this.bricks) {
      if (!br.alive) continue;
      if (rectsOverlap(this.bx - 6, this.by - 6, 12, 12, br.x, br.y, br.w, br.h)) {
        br.alive = false;
        this.vy = -this.vy;
        this.addScore(50);
        this.sfx('clear');
        break;
      }
    }

    if (this.bricks.every((b) => !b.alive)) {
      this.addScore(1000);
      if (this.stage < this.maxStages) {
        this.stage++;
        this.sfx('clear');
        this.startStage();
      } else {
        this.finish(true);
      }
      return;
    }

    if (this.by > this.H + 16) {
      this.setLives(this.lives - 1);
      this.sfx('hit');
      if (this.lives <= 0) this.finish(false);
      else this.resetBall();
    }
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#111629';
    ctx.fillRect(0, 0, this.W, this.H);

    for (const br of this.bricks) {
      if (!br.alive) continue;
      ctx.fillStyle = br.color;
      ctx.fillRect(br.x, br.y, br.w, br.h);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(br.x + 2, br.y + 2, br.w - 4, 3);
    }

    // Paddle
    ctx.fillStyle = '#e0e7ff';
    ctx.fillRect(this.padX, this.H - 32, this.padW, 12);
    ctx.fillStyle = '#ef5350';
    ctx.fillRect(this.padX, this.H - 32, 12, 12);
    ctx.fillRect(this.padX + this.padW - 12, this.H - 32, 12, 12);

    // Ball
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.bx, this.by, 6, 0, Math.PI * 2);
    ctx.fill();

    this.text(ctx, `STAGE ${this.stage}/${this.maxStages}`, 12, 22, 12, '#ffe082');

    if (this.stuck) {
      this.text(ctx, 'PRESS JUMP / FIRE TO LAUNCH', this.W / 2, this.H / 2 + 40, 13, '#ffe082', 'center');
    }
  }
}
