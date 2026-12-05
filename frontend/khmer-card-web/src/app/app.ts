import { Component, ElementRef, ViewChild, afterNextRender, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteFooter } from './shared/components/site-footer/site-footer';
import { SiteNavbar } from './shared/components/site-navbar/site-navbar';

export const BG_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260511_230229_7c9bc431-46cf-489a-948d-e8144d8eb5d4.mp4';

@Component({
  imports: [RouterOutlet, SiteNavbar, SiteFooter],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('Romduol Arcade Game');
  readonly bgVideo = BG_VIDEO;

  @ViewChild('bgVideoEl') private bgVideoEl?: ElementRef<HTMLVideoElement>;

  constructor() {
    afterNextRender(() => {
      const video = this.bgVideoEl?.nativeElement;
      if (video && typeof video.play === 'function') {
        video.muted = true;
        try {
          const playResult = video.play();
          if (playResult && typeof playResult.catch === 'function') {
            void playResult.catch(() => {
              // Ignore browser autoplay block; ambient backdrop remains visible underneath.
            });
          }
        } catch {
          // Ignore environments like jsdom where HTMLMediaElement.play is unimplemented.
        }
      }
    });
  }
}
