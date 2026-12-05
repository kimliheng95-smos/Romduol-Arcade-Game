import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [RouterLink],
  template: `
    <a
      [routerLink]="linkTo"
      class="inline-flex items-center gap-2.5 text-white no-underline transition-opacity hover:opacity-90"
      [attr.aria-label]="ariaLabel"
    >
      <img src="logo.svg" alt="" class="h-10 w-10" aria-hidden="true" />
      <span class="text-base font-extrabold tracking-wider text-[#FACC15]">ROMDUOL</span>
    </a>
  `,
})
export class BrandLogo {
  @Input() linkTo = '/';
  @Input() ariaLabel = 'Romduol Arcade Game home';
}
