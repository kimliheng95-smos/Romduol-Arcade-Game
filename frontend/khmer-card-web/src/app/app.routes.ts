import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home-hero/home-hero').then((m) => m.HomeHero),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: 'lobby',
    loadComponent: () =>
      import('./features/lobby/lobby/lobby').then((m) => m.Lobby),
    canActivate: [authGuard],
  },
  {
    path: 'play/:gameId',
    loadComponent: () =>
      import('./features/play/play-page/play-page').then((m) => m.PlayPage),
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
