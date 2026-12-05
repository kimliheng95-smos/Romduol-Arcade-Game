import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { BrandLogo } from '../../../shared/components/brand-logo/brand-logo';

@Component({
  selector: 'app-contact-page',
  imports: [RouterLink, BrandLogo],
  templateUrl: './contact-page.html',
  styleUrl: './contact-page.css',
})
export class ContactPage {
  readonly photoFailed = signal(false);

  readonly creator = {
    name: 'Kim Liheng',
    nameKm: 'គឹម លីហេង',
    role: 'Web & Game Developer',
    school: 'SETEC Institute (វិទ្យាស្ថាន ស៊ីតិក)',
    major: 'Management Information Systems (MIS)',
    location: 'Phnom Penh, Cambodia',
    photoUrl: 'https://github.com/kimliheng95-smos.png',
    githubUrl: 'https://github.com/kimliheng95-smos',
    repoUrl: 'https://github.com/kimliheng95-smos/Khmer-Game-Arena',
    bio: 'និស្សិតនៅវិទ្យាស្ថាន SETEC ដែលចូលចិត្តការបង្កើតវេបសាយ និងហ្គេមកុមារភាពបុរាណ។ Khmer Game Arena ត្រូវបានបង្កើតឡើងដើម្បីរំលឹកអនុស្សាវរីយ៍ល្បែងកុមារភាពទាំង ១០ ឲ្យលេងបានងាយស្រួលលើ Browser ដោយមិនបាច់ Login។',
    bioEn:
      'Student at SETEC Institute passionate about web engineering and classic retro games. Built Khmer Game Arena so anyone can enjoy 10 childhood classics right in the browser, offline-ready.',
  };

  onPhotoError(): void {
    this.photoFailed.set(true);
  }
}
