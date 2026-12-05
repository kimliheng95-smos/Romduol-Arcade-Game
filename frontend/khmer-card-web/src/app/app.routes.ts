import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home-hero/home-hero').then((m) => m.HomeHero),
  },
  {
    path: 'lobby',
    loadComponent: () =>
      import('./features/lobby/lobby/lobby').then((m) => m.Lobby),
  },
  {
    path: 'play/:gameId',
    loadComponent: () =>
      import('./features/play/play-page/play-page').then((m) => m.PlayPage),
  },
  {
    path: 'contact',
    loadComponent: () =>
      import('./features/contact/contact-page/contact-page').then((m) => m.ContactPage),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
