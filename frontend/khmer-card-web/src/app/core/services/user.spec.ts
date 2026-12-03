import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { User } from './user';

describe('User', () => {
  let service: User;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(User);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads current user profile and stats', () => {
    service.getCurrentUser().subscribe();
    const req = http.expectOne('http://localhost:8080/api/users/me');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('updates current user profile', () => {
    service.updateProfile({ displayName: 'Sokha', email: 'sokha@test.com' }).subscribe();
    const req = http.expectOne('http://localhost:8080/api/users/me');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ displayName: 'Sokha', email: 'sokha@test.com' });
    req.flush({});
  });
});
