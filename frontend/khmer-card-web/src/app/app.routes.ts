import { Routes } from '@angular/router';

import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Lobby } from './features/lobby/lobby/lobby';

import { authGuard } from './core/guards/auth-guard';
import { RoomLobby } from './features/room/room-lobby/room-lobby';
import { GameTable } from './features/game/game-table/game-table';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    component: Login,
  },
  {
    path: 'register',
    component: Register,
  },
  {
    path: 'lobby',
    component: Lobby,
    canActivate: [authGuard],
  },
  {
    path: 'room/:roomId',
    component: RoomLobby,
    canActivate: [authGuard],
  },
  {
    path: 'game/:roomId',
    component: GameTable,
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
