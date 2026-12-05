import { ArkanoidGame } from './arkanoid-game';
import { BaseGame, GameHost, Action } from './base-game';
import { BombermanGame } from './bomberman-game';
import { ContraGame } from './contra-game';
import { FlappyGame } from './flappy-game';
import { GalagaGame } from './galaga-game';
import { MarioGame } from './mario-game';
import { PACMAN_MAP, PacmanGame } from './pacman-game';
import { SnakeGame } from './snake-game';
import { TankGame } from './tank-game';
import { TetrisGame } from './tetris-game';
import { GAMES } from './game-registry';
import {
  DEFAULT_KEY_BINDINGS,
  formatKeyCode,
  rebindKey,
  resolveKeyAction,
} from './key-bindings';

/** A canvas 2D context that accepts every drawing call (headless smoke tests). */
function fakeCanvas(): HTMLCanvasElement {
  const ctx: Record<string, unknown> = new Proxy(
    {},
    {
      get: (target: Record<string, unknown>, prop: string) => {
        if (prop in target) return target[prop];
        if (prop === 'createLinearGradient') return () => ({ addColorStop: () => undefined });
        return () => undefined;
      },
      set: (target: Record<string, unknown>, prop: string, value: unknown) => {
        target[prop] = value;
        return true;
      },
    },
  );
  return { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
}

interface Internals {
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  state: string;
  pressed: Set<Action>;
  held: Set<Action>;
  restart(): void;
  ctx: CanvasRenderingContext2D;
}

function host(): GameHost & { score: number; states: string[] } {
  const h = {
    score: 0,
    states: [] as string[],
    onScore: (v: number) => (h.score = v),
    onLives: () => undefined,
    onState: (s: string) => h.states.push(s),
  };
  return h;
}

function simulate(game: BaseGame, seconds: number, seed = 1): void {
  const g = game as unknown as Internals;
  g.restart();
  const actions: Action[] = ['left', 'right', 'up', 'down', 'a', 'b'];
  let rnd = seed;
  const next = () => {
    rnd = (rnd * 1664525 + 1013904223) % 4294967296;
    return rnd / 4294967296;
  };
  for (let i = 0; i < seconds * 60; i++) {
    if (i % 20 === 0) {
      g.held.clear();
      g.held.add(actions[Math.floor(next() * actions.length)]);
      g.held.add('b');
      g.held.add('right');
      if (next() < 0.5) g.pressed.add(actions[Math.floor(next() * actions.length)]);
    }
    if (g.state === 'playing') g.update(1 / 60);
    g.pressed.clear();
    g.draw(g.ctx);
  }
}

describe('retro games', () => {
  const factories: [string, (c: HTMLCanvasElement, h: GameHost) => BaseGame][] = [
    ['mario', (c, h) => new MarioGame(c, h)],
    ['contra', (c, h) => new ContraGame(c, h)],
    ['tank', (c, h) => new TankGame(c, h)],
    ['pacman', (c, h) => new PacmanGame(c, h)],
    ['snake', (c, h) => new SnakeGame(c, h)],
    ['tetris', (c, h) => new TetrisGame(c, h)],
    ['bomberman', (c, h) => new BombermanGame(c, h)],
    ['galaga', (c, h) => new GalagaGame(c, h)],
    ['arkanoid', (c, h) => new ArkanoidGame(c, h)],
    ['flappy', (c, h) => new FlappyGame(c, h)],
  ];

  it('registers all ten games', () => {
    expect(GAMES.map((g) => g.id).sort()).toEqual([
      'arkanoid',
      'bomberman',
      'contra',
      'flappy',
      'galaga',
      'mario',
      'pacman',
      'snake',
      'tank',
      'tetris',
    ]);
  });

  for (const [name, make] of factories) {
    it(`${name} runs 60 simulated seconds without errors`, () => {
      const h = host();
      const game = make(fakeCanvas(), h);
      for (const seed of [1, 7, 42]) {
        expect(() => simulate(game, 60, seed)).not.toThrow();
      }
      expect(h.states[0]).toBe('playing');
    });
  }

  it('pac-man maze is rectangular and every dot is reachable', () => {
    const w = PACMAN_MAP[0].length;
    expect(PACMAN_MAP.every((r) => r.length === w)).toBe(true);
    const start = { x: 10, y: 13 };
    const seen = new Set<string>([`${start.x},${start.y}`]);
    const queue = [start];
    while (queue.length) {
      const { x, y } = queue.shift()!;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = (x + dx + w) % w;
        const ny = y + dy;
        const key = `${nx},${ny}`;
        if (ny < 0 || ny >= PACMAN_MAP.length || PACMAN_MAP[ny][nx] === '#' || seen.has(key)) continue;
        seen.add(key);
        queue.push({ x: nx, y: ny });
      }
    }
    PACMAN_MAP.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === '.' || c === 'o') expect(seen.has(`${x},${y}`)).toBe(true);
      }),
    );
  });

  it('snake dies when it hits the wall', () => {
    const h = host();
    const game = new SnakeGame(fakeCanvas(), h);
    const g = game as unknown as Internals;
    g.restart();
    for (let i = 0; i < 60 * 10 && g.state === 'playing'; i++) g.update(1 / 60);
    expect(g.state).toBe('over');
    expect(h.states).toContain('over');
  });

  it('custom key bindings rebind, swap conflicts, and resolve actions', () => {
    const rebound = rebindKey(DEFAULT_KEY_BINDINGS, 'a', 'KeyJ');
    expect(rebound.a).toBe('KeyJ');
    expect(resolveKeyAction('KeyJ', rebound)).toBe('a');

    // Binding 'a' to KeyW (secondary up) takes priority for 'a'
    const swapW = rebindKey(DEFAULT_KEY_BINDINGS, 'a', 'KeyW');
    expect(resolveKeyAction('KeyW', swapW)).toBe('a');

    // Binding 'left' to 'ArrowRight' swaps them cleanly
    const swapped = rebindKey(DEFAULT_KEY_BINDINGS, 'left', 'ArrowRight');
    expect(swapped.left).toBe('ArrowRight');
    expect(swapped.right).toBe('ArrowLeft');

    expect(formatKeyCode('ArrowLeft')).toBe('←');
    expect(formatKeyCode('KeyW')).toBe('W');
  });
});
