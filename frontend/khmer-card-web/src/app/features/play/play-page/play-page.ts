import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Action, BaseGame, GameState, KEY_ACTIONS } from '../../../core/games/base-game';
import { GameInfo, GAMES, getGame } from '../../../core/games/game-registry';
import { BrandLogo } from '../../../shared/components/brand-logo/brand-logo';

@Component({
  selector: 'app-play-page',
  imports: [RouterLink, BrandLogo],
  templateUrl: './play-page.html',
  styleUrl: './play-page.css',
  host: {
    '(window:keydown)': 'onKey($event, true)',
    '(window:keyup)': 'onKey($event, false)',
    '(window:blur)': 'game?.releaseAll()',
  },
})
export class PlayPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  readonly info = signal<GameInfo | null>(null);
  readonly score = signal(0);
  readonly best = signal(0);
  readonly lives = signal(3);
  readonly state = signal<GameState>('playing');
  readonly paused = signal(false);
  readonly loading = signal(true);
  readonly showHelp = signal(true);
  readonly otherGames = GAMES;

  game: BaseGame | null = null;

  constructor() {
    const info = getGame(this.route.snapshot.paramMap.get('gameId'));
    if (!info) {
      void this.router.navigate(['/lobby']);
      return;
    }
    this.info.set(info);

    afterNextRender(async () => {
      const canvas = this.canvasRef()?.nativeElement;
      if (!canvas) {
        return;
      }
      this.best.set(Number(localStorage.getItem(this.bestKey(info)) ?? 0));
      const game = await info.create(canvas, {
        onScore: (value) => {
          this.score.set(value);
          if (value > this.best()) {
            this.best.set(value);
            localStorage.setItem(this.bestKey(info), String(value));
          }
        },
        onLives: (value) => this.lives.set(value),
        onState: (value) => this.state.set(value),
      });
      this.game = game;
      this.loading.set(false);
      game.start();
      this.destroyRef.onDestroy(() => game.stop());
    });
  }

  private bestKey(info: GameInfo): string {
    return `kga-best-${info.id}`;
  }

  onKey(event: KeyboardEvent, down: boolean): void {
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
      return;
    }
    if (down && event.code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (down && event.code === 'Enter' && this.state() !== 'playing') {
      this.restart();
      return;
    }
    const action = KEY_ACTIONS[event.code];
    if (!action) {
      return;
    }
    event.preventDefault();
    this.showHelp.set(false);
    this.game?.setAction(action, down);
  }

  touch(action: Action, down: boolean, event: Event): void {
    event.preventDefault();
    this.showHelp.set(false);
    this.game?.setAction(action, down);
  }

  togglePause(): void {
    if (this.game && this.state() === 'playing') {
      this.paused.set(this.game.togglePause());
    }
  }

  restart(): void {
    this.paused.set(false);
    this.game?.restart();
  }

  heart(index: number): boolean {
    return index < this.lives();
  }
}
