import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { GAMES } from '../../../core/games/game-registry';

@Component({
  selector: 'app-site-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './site-navbar.html',
  styleUrl: './site-navbar.css',
})
export class SiteNavbar {
  readonly totalGames = GAMES.length;
}
