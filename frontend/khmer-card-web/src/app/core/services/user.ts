import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { apiBaseUrl } from '../utils/api-url';

export interface UserResponse {
  id: number;
  username: string;
  email: string;
  displayName: string;
  createdAt: string;
  chips: number;
  roundsPlayed: number;
  roundsWon: number;
  roundsLost: number;
}

export interface UpdateProfileRequest {
  displayName: string;
  email: string;
}

@Injectable({
  providedIn: 'root',
})
export class User {
  private apiUrl = `${apiBaseUrl()}/users`;

  constructor(private http: HttpClient) {}

  getCurrentUser(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.apiUrl}/me`);
  }

  updateProfile(data: UpdateProfileRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.apiUrl}/me`, data);
  }
}
