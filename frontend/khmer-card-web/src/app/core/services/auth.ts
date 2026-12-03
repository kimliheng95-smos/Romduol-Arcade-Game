import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { apiBaseUrl } from '../utils/api-url';

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  id: number;
  username: string;
  email: string;
  displayName: string;
  token: string;
  tokenType: string;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private apiUrl = `${apiBaseUrl()}/auth`;

  constructor(private http: HttpClient) {}

  login(data: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, data);
  }
  logout(): void {
    localStorage.removeItem('token');
  }
  register(data: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.apiUrl}/register`, data);
  }
}
export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  displayName: string;
}

export interface RegisterResponse {
  id: number;
  username: string;
  email: string;
  displayName: string;
  message: string;
}
