import { Component, afterNextRender, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { GameInfo, GAMES } from '../../../core/games/game-registry';
import { Auth } from '../../../core/services/auth';
import { User, UserResponse } from '../../../core/services/user';
import { extractErrorMessage } from '../../../core/utils/http-error';
import { BrandLogo } from '../../../shared/components/brand-logo/brand-logo';

@Component({
  imports: [FormsModule, RouterLink, BrandLogo],
  selector: 'app-lobby',
  styleUrl: './lobby.css',
  templateUrl: './lobby.html',
})
export class Lobby {
  private userService = inject(User);
  private auth = inject(Auth);
  private router = inject(Router);

  readonly user = signal<UserResponse | null>(null);
  readonly games: GameInfo[] = GAMES;
  readonly bestScores = signal<Record<string, number>>({});

  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly isProfileOpen = signal(false);
  readonly isEditingProfile = signal(false);
  readonly isSavingProfile = signal(false);
  readonly profileError = signal('');

  editDisplayName = '';
  editEmail = '';

  constructor() {
    afterNextRender(() => {
      this.loadProfile();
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

  private loadProfile(): void {
    this.userService.getCurrentUser().subscribe({
      next: (response) => {
        this.user.set(response);
        this.isLoading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(extractErrorMessage(error, 'Unable to load user profile.'));
        this.isLoading.set(false);
      },
    });
  }

  randomGame(): void {
    const game = GAMES[Math.floor(Math.random() * GAMES.length)];
    void this.router.navigate(['/play', game.id]);
  }

  toggleProfile(): void {
    const next = !this.isProfileOpen();
    this.isProfileOpen.set(next);
    if (!next) {
      this.isEditingProfile.set(false);
      this.profileError.set('');
    }
  }

  startEditProfile(): void {
    const current = this.user();
    if (!current) {
      return;
    }
    this.editDisplayName = current.displayName || current.username;
    this.editEmail = current.email;
    this.profileError.set('');
    this.isEditingProfile.set(true);
  }

  cancelEditProfile(): void {
    this.isEditingProfile.set(false);
    this.profileError.set('');
  }

  saveProfile(): void {
    const displayName = this.editDisplayName.trim();
    const email = this.editEmail.trim();
    if (!displayName || !email) {
      this.profileError.set('Display name and email are required.');
      return;
    }

    this.profileError.set('');
    this.isSavingProfile.set(true);

    this.userService.updateProfile({ displayName, email }).subscribe({
      next: (updated) => {
        this.user.set(updated);
        this.isSavingProfile.set(false);
        this.isEditingProfile.set(false);
        this.successMessage.set('Profile updated successfully.');
      },
      error: (error) => {
        this.isSavingProfile.set(false);
        this.profileError.set(extractErrorMessage(error, 'Unable to update profile.'));
      },
    });
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
