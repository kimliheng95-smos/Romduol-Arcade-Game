import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { GAMES, GameInfo } from '../../../core/games/game-registry';
import { BrandLogo } from '../../../shared/components/brand-logo/brand-logo';

@Component({
  selector: 'app-home-hero',
  standalone: true,
  imports: [BrandLogo],
  templateUrl: './home-hero.html',
  styleUrl: './home-hero.css',
})
export class HomeHero {
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly games: GameInfo[] = GAMES;
  readonly currentIndex = signal(0);
  readonly activeNav = signal<'Home' | 'Games'>('Home');
  readonly menuOpen = signal(false);
  readonly gamesMenuOpen = signal(false);
  readonly showRules = signal(false);
  readonly isLoggedIn = signal(false);

  readonly currentGame = computed(() => this.games[this.currentIndex()]);

  private rotateTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    afterNextRender(() => {
      this.isLoggedIn.set(Boolean(localStorage.getItem('token')));
      this.startAutoRotate();

      this.destroyRef.onDestroy(() => {
        if (this.rotateTimer !== null) {
          clearInterval(this.rotateTimer);
          this.rotateTimer = null;
        }
      });
    });
  }

  private startAutoRotate(): void {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
    }
    this.rotateTimer = setInterval(() => {
      if (!this.showRules() && !this.gamesMenuOpen() && typeof document !== 'undefined' && !document.hidden) {
        this.go(1);
      }
    }, 4500);
  }

  selectNav(tab: 'Home' | 'Games'): void {
    this.activeNav.set(tab);
    this.gamesMenuOpen.set(false);
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  toggleGamesDropdown(): void {
    this.gamesMenuOpen.update((v) => !v);
  }

  jumpTo(idx: number): void {
    if (!this.games[idx]) {
      return;
    }
    this.currentIndex.set(idx);
    this.activeNav.set('Games');
  }

  go(dir: 1 | -1): void {
    const n = this.games.length;
    this.jumpTo((this.currentIndex() + dir + n) % n);
  }

  openRules(): void {
    this.gamesMenuOpen.set(false);
    this.showRules.set(true);
  }

  closeRules(): void {
    this.showRules.set(false);
  }

  private hasToken(): boolean {
    return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('token'));
  }

  goToAccount(): void {
    this.menuOpen.set(false);
    void this.router.navigate([this.hasToken() ? '/lobby' : '/login']);
  }

  goToBegin(): void {
    this.menuOpen.set(false);
    void this.router.navigate([this.hasToken() ? '/lobby' : '/register']);
  }

  goToLobby(): void {
    this.menuOpen.set(false);
    void this.router.navigate([this.hasToken() ? '/lobby' : '/login']);
  }

  /** Play the featured game (log in first when needed; the game id is carried over). */
  goToPlay(): void {
    this.menuOpen.set(false);
    this.showRules.set(false);
    const game = this.currentGame();
    if (this.hasToken()) {
      void this.router.navigate(['/play', game.id]);
      return;
    }
    void this.router.navigate(['/login'], { queryParams: { game: game.id } });
  }
}
