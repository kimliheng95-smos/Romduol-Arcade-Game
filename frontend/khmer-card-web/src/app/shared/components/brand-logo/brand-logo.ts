import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Shared sun-ray + Kaushan Script brand mark matching the HomeHero header.
 */
@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [RouterLink],
  template: `
    <a
      [routerLink]="linkTo"
      class="inline-flex h-12 w-28 items-center text-white no-underline transition-opacity hover:opacity-90 sm:h-14 sm:w-32"
      [attr.aria-label]="ariaLabel"
    >
      <svg viewBox="0 0 170 82" fill="none" class="h-full w-full overflow-visible" aria-hidden="true">
        <g stroke="#ffffff" stroke-width="3.2" stroke-linecap="round">
          <path d="M18 22 L11 15" />
          <path d="M33 13 L31 4" />
          <path d="M52 12 L56 3" />
          <path d="M70 17 L78 10" />
          <path d="M108 72 L101 79" />
          <path d="M128 70 L131 79" />
          <path d="M147 64 L155 70" />
        </g>
        <text
          x="4"
          y="58"
          transform="rotate(-5 80 50)"
          fill="#ffffff"
          style="font-family: 'Kaushan Script', cursive; font-size: 38px;"
        >
          Khmer
        </text>
      </svg>
    </a>
  `,
})
export class BrandLogo {
  @Input() linkTo = '/';
  @Input() ariaLabel = 'Khmer Game Arena home';
}
