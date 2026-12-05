import { Component, afterNextRender, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { GameInfo, GAMES } from '../../../core/games/game-registry';
import { BrandLogo } from '../../../shared/components/brand-logo/brand-logo';

@Component({
  imports: [RouterLink, BrandLogo],
  selector: 'app-lobby',
  styleUrl: './lobby.css',
  templateUrl: './lobby.html',
})
export class Lobby {
  private router = inject(Router);

  readonly games: GameInfo[] = GAMES;
  readonly bestScores = signal<Record<string, number>>({});

  constructor() {
    afterNextRender(() => {
      this.loadBestScores();
    });
  }

  private loadBestScores(): void {
    const scores: Record<string, number> = {};
    for (const game of GAMES) {
      scores[game.id] = Number(localStorage.getItem(`kga-best-${game.id}`) ?? 0);
    }
    this.bestScores.set(scores);
  }

  randomGame(): void {
    const game = GAMES[Math.floor(Math.random() * GAMES.length)];
    void this.router.navigate(['/play', game.id]);
  }
}
