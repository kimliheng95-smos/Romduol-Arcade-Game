import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { extractErrorMessage } from '../../../core/utils/http-error';

@Component({
  imports: [RouterLink, FormsModule],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private auth = inject(Auth);
  private router = inject(Router);

  username = '';
  displayName = '';
  email = '';
  password = '';
  confirmPassword = '';

  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly isLoading = signal(false);

  register() {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (!this.username.trim() || !this.email.trim() || !this.password || !this.confirmPassword) {
      this.errorMessage.set('Please fill in all fields.');
      return;
    }

    if (this.username.trim().length < 3) {
      this.errorMessage.set('Username must be at least 3 characters.');
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    if (this.password.length < 8) {
      this.errorMessage.set('Password must be at least 8 characters.');
      return;
    }

    this.isLoading.set(true);

    const name = this.displayName.trim() || this.username.trim();

    this.auth
      .register({
        username: this.username.trim(),
        email: this.email.trim(),
        password: this.password,
        displayName: name,
      })
      .subscribe({
        next: (response) => {
          this.isLoading.set(false);
          this.successMessage.set(response.message);
          void this.router.navigate(['/login']);
        },
        error: (error) => {
          this.isLoading.set(false);
          this.errorMessage.set(
            extractErrorMessage(error, 'Registration failed. Please try again.'),
          );
        },
      });
  }
}
