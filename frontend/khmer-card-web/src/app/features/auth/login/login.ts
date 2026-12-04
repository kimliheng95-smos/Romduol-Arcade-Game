import { Component, afterNextRender, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { GameId, getGame } from '../../../core/games/game-registry';
import { extractErrorMessage } from '../../../core/utils/http-error';
import { BrandLogo } from '../../../shared/components/brand-logo/brand-logo';

@Component({
  imports: [RouterLink, FormsModule, BrandLogo],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);
  private route = inject(ActivatedRoute, { optional: true });

  readonly selectedGame = signal<GameId | null>(null);

  identifier = '';
  password = '';

  readonly errorMessage = signal('');
  readonly isLoading = signal(false);

  constructor() {
    const qp = this.route?.snapshot?.queryParamMap;
    const game = getGame(qp?.get('game'));
    if (game) {
      this.selectedGame.set(game.id);
    }

    afterNextRender(() => {
      if (localStorage.getItem('token')) {
        void this.navigateAfterAuth();
      }
    });
  }

  queryCarryOver(): Record<string, string> {
    const game = this.selectedGame();
    return game ? { game } : {};
  }

  private navigateAfterAuth(): Promise<boolean> {
    const game = this.selectedGame();
    return this.router.navigate(game ? ['/play', game] : ['/lobby']);
  }

  onLogin(): void {
    this.errorMessage.set('');

    if (!this.identifier.trim() || !this.password) {
      this.errorMessage.set('Please enter your username/email and password.');
      return;
    }

    this.isLoading.set(true);

    this.auth
      .login({
        identifier: this.identifier.trim(),
        password: this.password,
      })
      .subscribe({
        next: (response) => {
          localStorage.setItem('token', response.token);
          this.isLoading.set(false);
          void this.navigateAfterAuth();
        },
        error: (error) => {
          this.isLoading.set(false);
          this.errorMessage.set(extractErrorMessage(error, 'Login failed! Please try again.'));
        },
      });
  }
}
