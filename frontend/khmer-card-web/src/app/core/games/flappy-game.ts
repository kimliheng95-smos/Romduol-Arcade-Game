import { BaseGame, rectsOverlap } from './base-game';

interface Pipe {
  x: number;
  gapY: number;
  scored: boolean;
}

const GAP = 104;
const PIPE_W = 48;
const GROUND_H = 44;

/** Flappy Bird: flap through green pipes without touching the ground or pipes. */
export class FlappyGame extends BaseGame {
  private by = 160;
  private vy = 0;
  private pipes: Pipe[] = [];
  private spawnTimer = 0;
  private started = false;

  protected reset(): void {
    this.by = 160;
    this.vy = 0;
    this.pipes = [];
    this.spawnTimer = 0.6;
    this.started = false;
    this.setLives(1);
  }

  protected update(dt: number): void {
    const flap = this.pressed.has('a') || this.pressed.has('up') || this.pressed.has('b');
    if (!this.started) {
      if (flap) {
        this.started = true;
        this.vy = -290;
        this.sfx('flap');
      }
      return;
    }

    if (flap) {
      this.vy = -290;
      this.sfx('flap');
    }
    this.vy = Math.min(this.vy + 900 * dt, 480);
    this.by += this.vy * dt;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.45;
      const gapY = 65 + Math.random() * (this.H - GROUND_H - GAP - 130);
      this.pipes.push({ x: this.W + 10, gapY, scored: false });
    }

    for (const p of this.pipes) {
      p.x -= 160 * dt;
      if (!p.scored && p.x + PIPE_W < 140) {
        p.scored = true;
        this.addScore(10);
        this.sfx('coin');
      }
      const hitTop = rectsOverlap(140, this.by, 24, 18, p.x, 0, PIPE_W, p.gapY);
      const hitBot = rectsOverlap(140, this.by, 24, 18, p.x, p.gapY + GAP, PIPE_W, this.H - GROUND_H - (p.gapY + GAP));
      if (hitTop || hitBot) {
        this.setLives(0);
        this.finish(false);
        return;
      }
    }
    this.pipes = this.pipes.filter((p) => p.x + PIPE_W > -10);

    if (this.by < 0 || this.by + 18 >= this.H - GROUND_H) {
      this.setLives(0);
      this.finish(false);
    }
  }

  protected draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#4ec0ca';
    ctx.fillRect(0, 0, this.W, this.H);

    // Clouds
    ctx.fillStyle = '#e0f7fa';
    for (let i = 0; i < 6; i++) {
      const cx = (((i * 140 - this.time * 20) % (this.W + 80)) + this.W + 80) % (this.W + 80) - 40;
      ctx.fillRect(cx, 60 + (i % 2) * 35, 56, 18);
    }

    // Pipes
    for (const p of this.pipes) {
      ctx.fillStyle = '#73bf2e';
      ctx.fillRect(p.x, 0, PIPE_W, p.gapY);
      ctx.fillRect(p.x - 4, p.gapY - 18, PIPE_W + 8, 18);
      const botY = p.gapY + GAP;
      ctx.fillRect(p.x, botY, PIPE_W, this.H - GROUND_H - botY);
      ctx.fillRect(p.x - 4, botY, PIPE_W + 8, 18);
      ctx.fillStyle = '#558b2f';
      ctx.fillRect(p.x + PIPE_W - 8, 0, 8, p.gapY);
      ctx.fillRect(p.x + PIPE_W - 8, botY, 8, this.H - GROUND_H - botY);
    }

    // Ground
    ctx.fillStyle = '#ded895';
    ctx.fillRect(0, this.H - GROUND_H, this.W, GROUND_H);
    ctx.fillStyle = '#73bf2e';
    ctx.fillRect(0, this.H - GROUND_H, this.W, 10);

    // Bird
    ctx.fillStyle = '#f7d51d';
    ctx.fillRect(140, this.by, 24, 18);
    ctx.fillStyle = '#fff';
    ctx.fillRect(154, this.by + 3, 7, 7);
    ctx.fillStyle = '#000';
    ctx.fillRect(158, this.by + 5, 3, 3);
    ctx.fillStyle = '#f4511e';
    ctx.fillRect(162, this.by + 9, 8, 5);
    ctx.fillStyle = '#fff9c4';
    ctx.fillRect(143, this.by + 7, 10, 6);

    if (!this.started) {
      this.text(ctx, 'PRESS JUMP / UP TO FLAP', this.W / 2, 110, 14, '#fff', 'center');
    }
  }
}
