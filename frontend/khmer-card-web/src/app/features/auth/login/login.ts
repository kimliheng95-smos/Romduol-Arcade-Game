import { Component, afterNextRender, inject, signal } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { extractErrorMessage } from '../../../core/utils/http-error';

@Component({
  imports: [RouterLink, FormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);

  identifier = '';
  password = '';

  readonly errorMessage = signal('');
  readonly isLoading = signal(false);

  constructor() {
    afterNextRender(() => {
      if (localStorage.getItem('token')) {
        void this.router.navigate(['/lobby']);
      }
    });
  }

  onLogin() {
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
          void this.router.navigate(['/lobby']);
        },
        error: (error) => {
          this.isLoading.set(false);
          this.errorMessage.set(extractErrorMessage(error, 'Login failed! Please try again.'));
        },
      });
  }
}
