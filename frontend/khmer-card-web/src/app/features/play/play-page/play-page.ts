import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { Action, BaseGame, GameState } from '../../../core/games/base-game';
import { GameInfo, GAMES, getGame } from '../../../core/games/game-registry';
import {
  ACTION_LIST,
  DEFAULT_KEY_BINDINGS,
  KeyBindings,
  formatKeyCode,
  loadKeyBindings,
  rebindKey,
  resolveKeyAction,
  saveKeyBindings,
} from '../../../core/games/key-bindings';
import { soundFx } from '../../../core/games/sound-fx';
@Component({
  selector: 'app-play-page',
  imports: [],
  templateUrl: './play-page.html',
  styleUrl: './play-page.css',
  host: {
    '(window:keydown)': 'onKey($event, true)',
    '(window:keyup)': 'onKey($event, false)',
    '(window:blur)': 'game?.releaseAll()',
    '(document:fullscreenchange)': 'onFullscreenChange()',
  },
})
export class PlayPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private stageRef = viewChild<ElementRef<HTMLElement>>('stageWrap');

  readonly info = signal<GameInfo | null>(null);
  readonly score = signal(0);
  readonly best = signal(0);
  readonly lives = signal(3);
  readonly state = signal<GameState>('playing');
  readonly paused = signal(false);
  readonly loading = signal(true);
  readonly muted = signal(soundFx.isMuted());
  readonly isFullscreen = signal(false);
  readonly showHelp = signal(true);
  readonly showControls = signal(false);
  readonly listeningAction = signal<Action | null>(null);
  readonly keyBindings = signal<KeyBindings>({ ...DEFAULT_KEY_BINDINGS });
  readonly actionList = ACTION_LIST;
  readonly otherGames = GAMES;

  game: BaseGame | null = null;
  private pausedByControls = false;

  constructor() {
    const info = getGame(this.route.snapshot.paramMap.get('gameId'));
    if (!info) {
      void this.router.navigate(['/lobby']);
      return;
    }
    this.info.set(info);

    afterNextRender(async () => {
      this.keyBindings.set(loadKeyBindings());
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

    // Capturing a new key binding
    const listening = this.listeningAction();
    if (listening && down) {
      event.preventDefault();
      if (event.code === 'Escape') {
        this.listeningAction.set(null);
        return;
      }
      if (event.code === 'KeyP') {
        return;
      }
      const updated = rebindKey(this.keyBindings(), listening, event.code);
      this.keyBindings.set(updated);
      saveKeyBindings(updated);
      this.listeningAction.set(null);
      return;
    }

    if (down && event.code === 'Escape') {
      if (this.showControls()) {
        this.closeControls();
      } else {
        this.togglePause();
      }
      return;
    }

    if (this.showControls() || this.listeningAction()) {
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
    const action = resolveKeyAction(event.code, this.keyBindings());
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

  toggleMute(): void {
    const next = !this.muted();
    soundFx.setMuted(next);
    this.muted.set(next);
  }

  async toggleFullscreen(): Promise<void> {
    const next = !this.isFullscreen();
    this.isFullscreen.set(next);
    const el = this.stageRef()?.nativeElement;
    try {
      if (next && el?.requestFullscreen && !document.fullscreenElement) {
        await el.requestFullscreen();
        const orient = screen.orientation as { lock?: (o: string) => Promise<void> } | undefined;
        await orient?.lock?.('landscape').catch(() => undefined);
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback CSS fullscreen remains active (e.g., iOS Safari)
    }
  }

  onFullscreenChange(): void {
    if (typeof document !== 'undefined' && !document.fullscreenElement && this.isFullscreen()) {
      this.isFullscreen.set(false);
    }
  }

  restart(): void {
    this.paused.set(false);
    this.showControls.set(false);
    this.listeningAction.set(null);
    this.game?.restart();
  }

  exitGame(): void {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
    this.isFullscreen.set(false);
    this.game?.stop();
    void this.router.navigate(['/lobby']);
  }

  openControls(): void {
    this.game?.releaseAll();
    if (this.game && this.state() === 'playing' && !this.paused()) {
      this.paused.set(this.game.togglePause());
      this.pausedByControls = true;
    } else {
      this.pausedByControls = false;
    }
    this.listeningAction.set(null);
    this.showControls.set(true);
  }

  closeControls(): void {
    this.listeningAction.set(null);
    this.showControls.set(false);
    if (this.pausedByControls && this.game && this.state() === 'playing' && this.paused()) {
      this.paused.set(this.game.togglePause());
    }
    this.pausedByControls = false;
  }

  startListening(action: Action): void {
    this.game?.releaseAll();
    this.listeningAction.set(this.listeningAction() === action ? null : action);
  }

  resetControls(): void {
    const defaults = { ...DEFAULT_KEY_BINDINGS };
    this.keyBindings.set(defaults);
    saveKeyBindings(defaults);
    this.listeningAction.set(null);
  }

  visibleActions(): { action: Action; label: string }[] {
    const labels = this.info()?.actionLabels;
    if (!labels) {
      return this.actionList;
    }
    return this.actionList
      .filter((item) => Boolean(labels[item.action]))
      .map((item) => ({ action: item.action, label: labels[item.action]! }));
  }

  keyLabel(action: Action): string {
    return formatKeyCode(this.keyBindings()[action]);
  }

  heart(index: number): boolean {
    return index < this.lives();
  }
}
