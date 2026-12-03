import { Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { Auth } from '../../../core/services/auth';
import { Room, RoomService } from '../../../core/services/room';
import { User, UserResponse } from '../../../core/services/user';
import { extractErrorMessage } from '../../../core/utils/http-error';

@Component({
  imports: [DecimalPipe, FormsModule],
  selector: 'app-lobby',
  styleUrl: './lobby.css',
  templateUrl: './lobby.html',
})
export class Lobby {
  private userService = inject(User);
  private roomService = inject(RoomService);
  private auth = inject(Auth);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly user = signal<UserResponse | null>(null);

  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly isProfileOpen = signal(false);
  readonly isEditingProfile = signal(false);
  readonly isSavingProfile = signal(false);
  readonly profileError = signal('');

  readonly isCreatingRoom = signal(false);
  readonly isJoiningRoom = signal(false);

  readonly publicRooms = signal<Room[]>([]);
  readonly myRooms = signal<Room[]>([]);
  readonly selectedMaxPlayers = signal(6);
  readonly seatOptions = [2, 3, 4, 5, 6];

  editDisplayName = '';
  editEmail = '';

  constructor() {
    afterNextRender(() => {
      this.loadProfile();
      this.loadPublicRooms();
      this.loadMyRooms();

      const refreshTimer = setInterval(() => {
        this.loadPublicRooms();
        this.loadMyRooms();
      }, 5_000);

      this.destroyRef.onDestroy(() => clearInterval(refreshTimer));
    });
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

  selectMaxPlayers(count: number): void {
    this.selectedMaxPlayers.set(count);
  }

  createRoom(roomType: 'PRIVATE' | 'PUBLIC'): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.isCreatingRoom.set(true);

    this.roomService.createRoom(roomType, this.selectedMaxPlayers()).subscribe({
      next: (response) => {
        this.isCreatingRoom.set(false);
        void this.router.navigate(['/room', response.roomId]);
      },
      error: (error) => {
        this.isCreatingRoom.set(false);
        this.errorMessage.set(extractErrorMessage(error, 'Unable to create room.'));
      },
    });
  }

  loadPublicRooms(): void {
    this.roomService.getPublicRooms().subscribe({
      next: (rooms) => this.publicRooms.set(rooms),
      error: (error) => console.error('Public Rooms Error:', error),
    });
  }

  loadMyRooms(): void {
    this.roomService.getMyRooms().subscribe({
      next: (rooms) => this.myRooms.set(rooms),
      error: (error) => console.error('My Rooms Error:', error),
    });
  }

  openRoom(room: Room): void {
    if (room.status === 'PLAYING') {
      void this.router.navigate(['/game', room.roomId]);
    } else {
      void this.router.navigate(['/room', room.roomId]);
    }
  }

  leaveMyRoom(room: Room): void {
    this.roomService.leaveRoom(room.roomId).subscribe({
      next: () => {
        this.loadMyRooms();
        this.loadPublicRooms();
      },
      error: (error) =>
        this.errorMessage.set(extractErrorMessage(error, 'Unable to leave room.')),
    });
  }

  joinPublicRoom(room: Room): void {
    this.errorMessage.set('');
    this.isJoiningRoom.set(true);

    this.roomService.joinPublicRoom(room.roomId).subscribe({
      next: (response) => {
        this.isJoiningRoom.set(false);
        void this.router.navigate(['/room', response.roomId]);
      },
      error: (error) => {
        this.isJoiningRoom.set(false);
        this.errorMessage.set(extractErrorMessage(error, 'Unable to join room.'));
        this.loadPublicRooms();
      },
    });
  }

  joinPrivateRoom(roomCode: string): void {
    const code = roomCode.trim().toUpperCase();
    if (!code) {
      this.errorMessage.set('Please enter room code.');
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');
    this.isJoiningRoom.set(true);

    this.roomService.joinPrivateRoom(code).subscribe({
      next: (response) => {
        this.isJoiningRoom.set(false);
        void this.router.navigate(['/room', response.roomId]);
      },
      error: (error) => {
        this.isJoiningRoom.set(false);
        this.errorMessage.set(extractErrorMessage(error, 'Unable to join room.'));
      },
    });
  }
}
