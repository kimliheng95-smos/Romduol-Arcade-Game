import { SoundName, soundFx } from './sound-fx';

export type Action = 'left' | 'right' | 'up' | 'down' | 'a' | 'b';
export type GameState = 'playing' | 'over' | 'won';

export interface GameHost {
  onScore(score: number): void;
  onLives(lives: number): void;
  onState(state: GameState): void;
}

export const KEY_ACTIONS: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'a',
  KeyZ: 'a',
  KeyJ: 'a',
  KeyX: 'b',
  KeyK: 'b',
  ShiftLeft: 'b',
  ShiftRight: 'b',
};

export const VIEW_W = 640;
export const VIEW_H = 360;

/**
 * Shared loop, input handling and lifecycle for every retro game.
 * Subclasses implement reset / update / draw and use plain canvas rectangles (no assets).
 */
export abstract class BaseGame {
  protected readonly ctx: CanvasRenderingContext2D;
  protected readonly W = VIEW_W;
  protected readonly H = VIEW_H;
  protected held = new Set<Action>();
  protected pressed = new Set<Action>();
  protected state: GameState = 'playing';
  protected score = 0;
  protected lives = 3;
  protected time = 0;

  private raf = 0;
  private last = 0;
  private running = false;
  private paused = false;

  constructor(
    protected readonly canvas: HTMLCanvasElement,
    protected readonly host: GameHost,
  ) {
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is not available.');
    }
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
  }

  protected abstract reset(): void;
  protected abstract update(dt: number): void;
  protected abstract draw(ctx: CanvasRenderingContext2D): void;

  setAction(action: Action, down: boolean): void {
    if (down && !this.held.has(action)) {
      this.pressed.add(action);
    }
    if (down) {
      this.held.add(action);
    } else {
      this.held.delete(action);
    }
  }

  releaseAll(): void {
    this.held.clear();
    this.pressed.clear();
  }

  start(): void {
    this.restart();
    this.running = true;
    this.last = 0;
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  restart(): void {
    this.state = 'playing';
    this.paused = false;
    this.score = 0;
    this.lives = 3;
    this.time = 0;
    this.releaseAll();
    this.reset();
    this.host.onScore(0);
    this.host.onLives(this.lives);
    this.host.onState('playing');
  }

  togglePause(): boolean {
    this.paused = !this.paused;
    this.releaseAll();
    return this.paused;
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  protected addScore(points: number): void {
    this.score += points;
    this.host.onScore(this.score);
  }

  protected setLives(lives: number): void {
    this.lives = lives;
    this.host.onLives(lives);
  }

  protected sfx(name: SoundName): void {
    soundFx.play(name);
  }

  protected finish(won: boolean): void {
    if (this.state !== 'playing') {
      return;
    }
    this.state = won ? 'won' : 'over';
    this.sfx(won ? 'win' : 'gameover');
    this.host.onState(this.state);
  }

  private loop(now: number): void {
    if (!this.running) {
      return;
    }
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : 0;
    this.last = now;
    if (!this.paused) {
      if (this.state === 'playing') {
        this.time += dt;
        this.update(dt);
      }
      this.pressed.clear();
    }
    this.draw(this.ctx);
    if (this.paused) {
      this.ctx.fillStyle = 'rgba(0,0,0,0.55)';
      this.ctx.fillRect(0, 0, this.W, this.H);
      this.ctx.fillStyle = '#fff';
      this.ctx.font = 'bold 28px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('PAUSED', this.W / 2, this.H / 2);
    }
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  protected text(
    ctx: CanvasRenderingContext2D,
    value: string,
    x: number,
    y: number,
    size = 16,
    color = '#fff',
    align: CanvasTextAlign = 'left',
  ): void {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }
}

export function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
