import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { GameId } from '../../../core/games/game-registry';

export interface HeroGameSlide {
  id: GameId;
  navLabel: string;
  color: string;
  accent: string;
  wordTop: string;
  wordBottom: string;
  title: string;
  titleKm: string;
  genre: string;
  spec: string;
  description: string;
  pill1: string;
  pill2: string;
  priceLabel: string;
  icon: string;
  subIcon: string;
  subLabel: string;
}

export const HERO_GAME_SLIDES: HeroGameSlide[] = [
  {
    id: 'mario',
    navLabel: 'Mario',
    color: '#C8577A',
    accent: '#FFD3DF',
    wordTop: 'SUPER',
    wordBottom: 'MARIO',
    title: 'Super Mario',
    titleKm: 'ស៊ូពើម៉ារីយ៉ូ',
    genre: 'Platformer',
    spec: 'Stomp Goombas + ? Blocks + Flagpole',
    description:
      'Run across classic brick worlds, bump question blocks for Super Mushrooms, stomp goombas and reach the flagpole.',
    pill1: 'Offline Ready',
    pill2: 'Custom Keys',
    priceLabel: 'FREE',
    icon: '🍄',
    subIcon: '⭐',
    subLabel: '1UP',
  },
  {
    id: 'contra',
    navLabel: 'Contra',
    color: '#5B7FA6',
    accent: '#E3F0FF',
    wordTop: 'CONTRA',
    wordBottom: 'HERO',
    title: 'Contra',
    titleKm: 'កុងត្រា',
    genre: 'Run & Gun',
    spec: 'Spread Shot + Turrets + Alien Core',
    description:
      'Charge through the jungle, grab red S capsules for the spread gun, dodge enemy fire and destroy the boss core.',
    pill1: '3 Lives',
    pill2: 'Spread Gun',
    priceLabel: 'FREE',
    icon: '🔫',
    subIcon: '💥',
    subLabel: 'SPREAD',
  },
  {
    id: 'tank',
    navLabel: 'Tank 1990',
    color: '#E8A07A',
    accent: '#FFF4EA',
    wordTop: 'TANK',
    wordBottom: '1990',
    title: 'Tank 1990',
    titleKm: 'រថក្រោះ ១៩៩០',
    genre: 'Battle City',
    spec: 'Defend Eagle + Brick Walls + 14 Tanks',
    description:
      'Guard your eagle base from waves of enemy tanks. Blast through brick walls, take cover behind steel and clear Stage 1.',
    pill1: '14 Enemies',
    pill2: 'Base Defense',
    priceLabel: 'FREE',
    icon: '🛡️',
    subIcon: '🦅',
    subLabel: 'EAGLE',
  },
  {
    id: 'pacman',
    navLabel: 'Pac-Man',
    color: '#9C84C8',
    accent: '#F3ECFF',
    wordTop: 'PAC',
    wordBottom: 'MAN',
    title: 'Pac-Man',
    titleKm: 'ផាក់ម៉ាន',
    genre: 'Maze Arcade',
    spec: 'All Dots + Power Pellets + 4 Ghosts',
    description:
      'Zip through the neon maze, eat every dot, warp through side tunnels and grab power pellets to turn the tables on ghosts.',
    pill1: '4 Ghosts',
    pill2: 'Power Pellets',
    priceLabel: 'FREE',
    icon: '🟡',
    subIcon: '👻',
    subLabel: 'PELLET',
  },
  {
    id: 'snake',
    navLabel: 'Snake',
    color: '#5F9E8F',
    accent: '#E6FFF7',
    wordTop: 'SNAKE',
    wordBottom: 'NOKIA',
    title: 'Snake',
    titleKm: 'ពស់ស៊ីផ្លែឈើ',
    genre: 'Classic Arcade',
    spec: 'Eat Apples + Grow Longer + Speed Up',
    description:
      'The iconic pocket classic: steer cleanly, eat apples to grow longer and faster, and never bite your own tail or the wall.',
    pill1: 'High Score',
    pill2: 'Speed Up',
    priceLabel: 'FREE',
    icon: '🐍',
    subIcon: '🍎',
    subLabel: '+10 PTS',
  },
  {
    id: 'tetris',
    navLabel: 'Tetris',
    color: '#6A7FDB',
    accent: '#E6EAFF',
    wordTop: 'TETRIS',
    wordBottom: 'BLOCKS',
    title: 'Tetris',
    titleKm: 'តេទ្រីស',
    genre: 'Puzzle',
    spec: 'Rotate + Hard Drop + Clear 4 Lines',
    description:
      'Rotate falling tetrominoes into place, clear horizontal lines for bonus points and keep up as the drop speed rises.',
    pill1: 'Classic Puzzle',
    pill2: 'Hard Drop',
    priceLabel: 'FREE',
    icon: '🧱',
    subIcon: '🟦',
    subLabel: '4X LINE',
  },
  {
    id: 'bomberman',
    navLabel: 'Bomber',
    color: '#D47A6A',
    accent: '#FFEAE6',
    wordTop: 'BOMBER',
    wordBottom: 'MAN',
    title: 'Bomberman',
    titleKm: 'បំផ្ទុះគ្រាប់បែក',
    genre: 'Maze Action',
    spec: 'Plant Bombs + Break Bricks + Exit Door',
    description:
      'Navigate the brick maze, drop timed bombs to blast monsters and walls, then escape through the hidden exit door.',
    pill1: '5 Monsters',
    pill2: 'Timed Bombs',
    priceLabel: 'FREE',
    icon: '💣',
    subIcon: '🔥',
    subLabel: 'BLAST',
  },
  {
    id: 'galaga',
    navLabel: 'Galaga',
    color: '#7B68EE',
    accent: '#EDE9FF',
    wordTop: 'GALAGA',
    wordBottom: 'SPACE',
    title: 'Galaga',
    titleKm: 'បាញ់យន្តហោះ',
    genre: 'Space Shooter',
    spec: 'Starfighter + Diving Bugs + 3 Waves',
    description:
      'Pilot your starfighter across the scrolling starfield, dodge diving alien bugs and clear all three retro space waves.',
    pill1: '3 Waves',
    pill2: 'Rapid Laser',
    priceLabel: 'FREE',
    icon: '🚀',
    subIcon: '👾',
    subLabel: 'WAVE 3',
  },
  {
    id: 'arkanoid',
    navLabel: 'Breaker',
    color: '#D9825B',
    accent: '#FFF0E6',
    wordTop: 'BRICK',
    wordBottom: 'BREAK',
    title: 'Brick Breaker',
    titleKm: 'វាយបំបែកឥដ្ឋ',
    genre: 'Arcade',
    spec: 'Energy Ball + Paddle + 50 Bricks',
    description:
      'Launch the energy ball, angle your rebounds off the paddle and shatter all fifty colored bricks without dropping.',
    pill1: '50 Bricks',
    pill2: '3 Lives',
    priceLabel: 'FREE',
    icon: '🏓',
    subIcon: '⚡',
    subLabel: 'BOUNCE',
  },
  {
    id: 'flappy',
    navLabel: 'Flappy',
    color: '#57A773',
    accent: '#E6FFE9',
    wordTop: 'FLAPPY',
    wordBottom: 'BIRD',
    title: 'Flappy Bird',
    titleKm: 'បក្សីហោះ',
    genre: 'Endless',
    spec: 'Tap Wings + Green Pipes + High Score',
    description:
      'Time every flap cleanly to thread through endless green pipes and set a new personal high score.',
    pill1: 'One-Button',
    pill2: 'Endless',
    priceLabel: 'FREE',
    icon: '🐤',
    subIcon: '🪶',
    subLabel: 'FLAP',
  },
];

function decay(k: number, durationSec: number): (tSec: number) => number {
  const denom = 1 - Math.exp(-k * durationSec);
  return (tSec: number) => (Math.exp(-k * tSec) - Math.exp(-k * durationSec)) / denom;
}

function sampleCurve(
  durationMs: number,
  buildFrame: (tSec: number) => Keyframe,
): Keyframe[] {
  const stepMs = 20;
  const count = Math.max(2, Math.round(durationMs / stepMs));
  const frames: Keyframe[] = [];
  for (let i = 0; i <= count; i++) {
    const offset = i / count;
    const tSec = (offset * durationMs) / 1000;
    const frame = buildFrame(tSec);
    frame.offset = offset;
    frames.push(frame);
  }
  return frames;
}

@Component({
  selector: 'app-home-hero',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home-hero.html',
  styleUrl: './home-hero.css',
})
export class HomeHero {
  private hostEl = inject(ElementRef<HTMLElement>);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  private heroRef = viewChild<ElementRef<HTMLElement>>('heroEl');
  private bgARef = viewChild<ElementRef<HTMLElement>>('bgA');
  private bgBRef = viewChild<ElementRef<HTMLElement>>('bgB');
  private bloomRef = viewChild<ElementRef<HTMLElement>>('bloomEl');
  private frameRef = viewChild<ElementRef<HTMLElement>>('frameEl');
  private w1Ref = viewChild<ElementRef<HTMLElement>>('w1El');
  private w2Ref = viewChild<ElementRef<HTMLElement>>('w2El');

  readonly slides = HERO_GAME_SLIDES;
  readonly currentIndex = signal(0);
  readonly bgAColor = signal(HERO_GAME_SLIDES[0].color);
  readonly bgBColor = signal(HERO_GAME_SLIDES[0].color);
  readonly currentSlide = computed(() => this.slides[this.currentIndex()]);

  private reducedMotion = false;
  private transitioning = false;
  private activeAnims: Animation[] = [];
  private timers: ReturnType<typeof setTimeout>[] = [];
  private autoplayTimer: ReturnType<typeof setTimeout> | null = null;
  private dragStart: { x: number; y: number } | null = null;
  private lastWheelStep = 0;
  private lastWheelEvent = 0;

  constructor() {
    afterNextRender(() => {
      this.reducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const onVisibility = () => {
        if (typeof document !== 'undefined' && document.hidden) {
          this.clearAutoplay();
        } else {
          this.scheduleAutoplay(3000);
        }
      };
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVisibility);
      }

      const failsafe = setTimeout(() => this.heroRef()?.nativeElement.classList.remove('pre'), 2500);
      this.timers.push(failsafe);

      const startEntrance = () => {
        clearTimeout(failsafe);
        this.runEntrance();
      };

      const fontsReady =
        typeof document !== 'undefined' && document.fonts?.ready
          ? document.fonts.ready
          : Promise.resolve();
      void Promise.race([fontsReady, new Promise<void>((r) => setTimeout(r, 2500))]).then(() =>
        requestAnimationFrame(startEntrance),
      );

      this.destroyRef.onDestroy(() => {
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', onVisibility);
        }
        this.clearAutoplay();
        this.timers.forEach((t) => clearTimeout(t));
        this.activeAnims.forEach((a) => a.cancel());
      });
    });
  }

  private frameUnit(): number {
    const w = this.frameRef()?.nativeElement.getBoundingClientRect().width ?? 0;
    return w > 0 ? w / 1440 : 1;
  }

  private supportsAnimate(el: Element | null | undefined): el is HTMLElement {
    return Boolean(el && typeof (el as HTMLElement).animate === 'function');
  }

  private animateEl(
    el: Element | null | undefined,
    keyframes: Keyframe[],
    options: KeyframeAnimationOptions,
  ): Animation | null {
    if (!this.supportsAnimate(el)) {
      return null;
    }
    const anim = el.animate(keyframes, { fill: 'both', ...options });
    this.activeAnims.push(anim);
    return anim;
  }

  private fade(el: Element | null | undefined, delay: number, duration: number, y: number): void {
    this.animateEl(
      el,
      [
        { opacity: 0, transform: `translateY(${y}px)` },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { delay, duration, easing: 'cubic-bezier(.2,.75,.25,1)' },
    );
  }

  private runEntrance(): void {
    const hero = this.heroRef()?.nativeElement;
    if (!hero) {
      return;
    }
    hero.classList.remove('pre');
    if (this.reducedMotion) {
      return;
    }

    const f = this.frameUnit();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;

    // Bloom disc
    this.animateEl(
      this.bloomRef()?.nativeElement,
      [
        { opacity: 1, transform: 'translate(-50%, -50%) scale(1.06)' },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.86)' },
      ],
      { delay: 0, duration: 260, easing: 'cubic-bezier(.3,.6,.3,1)' },
    );

    // Logo
    this.animateEl(hero.querySelector('.logo'), [{ opacity: 0 }, { opacity: 1 }], {
      delay: 167,
      duration: 300,
      easing: 'ease-out',
    });

    // Nav links
    hero.querySelectorAll('.links a, .links button').forEach((el, i) => {
      this.fade(el, 233 + 67 * i, 350, 6);
    });

    // Giant split word halves
    const w1 = this.w1Ref()?.nativeElement;
    if (w1) {
      const r1 = w1.getBoundingClientRect();
      const startX1 = -(r1.right + 4);
      const curve = decay(5.5, 1.0);
      this.animateEl(
        w1,
        sampleCurve(1000, (t) => ({
          opacity: 1,
          transform: `translateX(${startX1 * curve(t)}px)`,
        })),
        { delay: 233, duration: 1000, easing: 'linear' },
      );
    }

    const w2 = this.w2Ref()?.nativeElement;
    if (w2) {
      const r2 = w2.getBoundingClientRect();
      const startX2 = vw - r2.left + 4;
      const curve = decay(5.5, 1.0);
      this.animateEl(
        w2,
        sampleCurve(1000, (t) => ({
          opacity: 1,
          transform: `translateX(${startX2 * curve(t)}px)`,
        })),
        { delay: 300, duration: 1000, easing: 'linear' },
      );
    }

    // Centerpiece pair rising from below viewport
    const small = hero.querySelector('.bowl.small.s0, .bowl.small[data-slide="0"]');
    const big = hero.querySelector('.bowl.big.s0, .bowl.big[data-slide="0"]');
    const risePiece = (
      el: Element | null,
      delay: number,
      L: number,
      startXUnits: number,
      restDeg: number,
      tiltDeltaDeg: number,
    ) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const y0 = Math.max(200, vh - rect.top + 10);
      const slow = decay(4.6, 0.9);
      this.animateEl(
        el,
        sampleCurve(900, (t) => {
          const s = slow(t);
          const y = (y0 - L * f) * Math.exp(-14 * t) + L * f * s;
          const x = startXUnits * f * s;
          const deg = restDeg + tiltDeltaDeg * s;
          return {
            opacity: 1,
            transform: `translate(${x}px, ${y}px) rotate(${deg}deg)`,
          };
        }),
        { delay, duration: 900, easing: 'linear' },
      );
    };

    risePiece(small, 400, 160, 53, -8, 6);
    risePiece(big, 430, 60, -25, -12, -8);

    // UI elements
    this.fade(hero.querySelector('.para'), 567, 420, 8);
    hero.querySelectorAll('.ic').forEach((el, i) => this.fade(el, 700 + 67 * i, 320, 6));
    this.fade(hero.querySelector('.back'), 733, 420, 14);
    this.fade(hero.querySelector('.name'), 733, 420, 14);
    this.fade(hero.querySelector('.spec'), 867, 420, 14);
    this.fade(hero.querySelector('.price'), 933, 420, 14);
    this.fade(hero.querySelector('.pills'), 967, 420, 14);
    this.fade(hero.querySelector('.step'), 1033, 420, 14);
    this.fade(hero.querySelector('.cta'), 1100, 420, 14);

    this.scheduleAutoplay(3200);
  }

  private clearAutoplay(): void {
    if (this.autoplayTimer !== null) {
      clearTimeout(this.autoplayTimer);
      this.autoplayTimer = null;
    }
  }

  private scheduleAutoplay(ms = 3030): void {
    this.clearAutoplay();
    if (this.reducedMotion) {
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }
    this.autoplayTimer = setTimeout(() => this.go(1), ms);
  }

  private applyColors(slide: HeroGameSlide): void {
    const el = this.hostEl.nativeElement;
    el.style.setProperty('--c', slide.color);
    el.style.setProperty('--accent', slide.accent);
  }

  private finishTransition(targetIdx: number): void {
    const hero = this.heroRef()?.nativeElement;
    const slide = this.slides[targetIdx];
    this.activeAnims.forEach((a) => a.cancel());
    this.activeAnims = [];
    this.bgAColor.set(slide.color);
    const bgB = this.bgBRef()?.nativeElement;
    if (bgB) {
      bgB.style.opacity = '0';
    }
    if (hero) {
      hero.querySelectorAll('.bowl').forEach((b) => {
        const idx = Number(b.getAttribute('data-slide'));
        b.classList.toggle('on', idx === targetIdx);
      });
    }
    this.applyColors(slide);
    this.transitioning = false;
  }

  jumpTo(idx: number): void {
    const cur = this.currentIndex();
    if (idx === cur || idx < 0 || idx >= this.slides.length) {
      return;
    }
    const dir: 1 | -1 = idx > cur ? 1 : -1;
    this.goTo(idx, dir);
  }

  go(dir: 1 | -1): void {
    const n = this.slides.length;
    const nextIdx = (this.currentIndex() + dir + n) % n;
    this.goTo(nextIdx, dir);
  }

  private goTo(nextIdx: number, dir: 1 | -1): void {
    const hero = this.heroRef()?.nativeElement;
    const prevIdx = this.currentIndex();
    if (nextIdx === prevIdx) {
      return;
    }
    if (this.transitioning) {
      this.timers.forEach((t) => clearTimeout(t));
      this.timers = [];
      this.finishTransition(prevIdx);
    }

    const nextSlide = this.slides[nextIdx];
    this.currentIndex.set(nextIdx);
    this.clearAutoplay();

    if (this.reducedMotion || !hero) {
      this.bgAColor.set(nextSlide.color);
      this.applyColors(nextSlide);
      hero?.querySelectorAll('.bowl').forEach((b) => {
        b.classList.toggle('on', Number(b.getAttribute('data-slide')) === nextIdx);
      });
      return;
    }

    this.transitioning = true;
    const f = this.frameUnit();
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;

    const oldSmall = hero.querySelector(`.bowl.small[data-slide="${prevIdx}"]`);
    const oldBig = hero.querySelector(`.bowl.big[data-slide="${prevIdx}"]`);
    const newSmall = hero.querySelector(`.bowl.small[data-slide="${nextIdx}"]`);
    const newBig = hero.querySelector(`.bowl.big[data-slide="${nextIdx}"]`);

    // 1. Old pair leaves
    const leavePiece = (
      el: Element | null,
      delay: number,
      sidePx: number,
      restDeg: number,
      tiltDeg: number,
    ) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const outY = dir > 0 ? -(rect.bottom + 40) : vh - rect.top + 40;
      this.animateEl(
        el,
        sampleCurve(280, (t) => {
          const p = t / 0.28;
          const q = Math.pow(p, 1.5);
          return {
            transform: `translate(${sidePx * q}px, ${outY * q}px) rotate(${restDeg + tiltDeg * p}deg)`,
          };
        }),
        { delay, duration: 280, easing: 'linear' },
      );
    };
    leavePiece(oldSmall, 0, -50, -8, -8);
    leavePiece(oldBig, 15, 15, -12, 10);

    // 2. New pair arrives
    const enterPiece = (
      el: Element | null,
      delay: number,
      startXUnits: number,
      restDeg: number,
      tiltDeltaDeg: number,
    ) => {
      if (!el) return;
      el.classList.add('on');
      const rect = el.getBoundingClientRect();
      const startY = dir > 0 ? Math.max(200, vh - rect.top + 20) : -(rect.bottom + 20);
      const curve = decay(7.5, 0.75);
      this.animateEl(
        el,
        sampleCurve(750, (t) => {
          const e = curve(t);
          return {
            transform: `translate(${startXUnits * f * e}px, ${startY * e}px) rotate(${restDeg + tiltDeltaDeg * e}deg)`,
          };
        }),
        { delay, duration: 750, easing: 'linear' },
      );
    };
    enterPiece(newSmall, 120, 53, -8, 6);
    enterPiece(newBig, 150, -25, -12, -8);

    // 3. Background crossfade at 470ms
    this.bgBColor.set(nextSlide.color);
    const bgB = this.bgBRef()?.nativeElement;
    this.animateEl(bgB, [{ opacity: 0 }, { opacity: 1 }], {
      delay: 470,
      duration: 230,
      easing: 'ease-in-out',
    });

    const colorTimer = setTimeout(() => this.applyColors(nextSlide), 470);
    const doneTimer = setTimeout(() => {
      this.finishTransition(nextIdx);
      this.scheduleAutoplay(2000);
    }, 930);
    this.timers.push(colorTimer, doneTimer);
  }

  onPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button')) {
      return;
    }
    this.clearAutoplay();
    this.dragStart = { x: event.clientX, y: event.clientY };
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.dragStart) {
      return;
    }
    const dx = event.clientX - this.dragStart.x;
    const dy = event.clientY - this.dragStart.y;
    this.dragStart = null;
    if (Math.hypot(dx, dy) > 40) {
      const axis = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
      this.go(axis < 0 ? 1 : -1);
    } else {
      this.scheduleAutoplay(3000);
    }
  }

  onPointerCancel(): void {
    this.dragStart = null;
  }

  onWheel(event: WheelEvent): void {
    if (typeof window !== 'undefined' && window.innerWidth <= 820) {
      return;
    }
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (Math.abs(delta) < 6) {
      return;
    }
    event.preventDefault();
    const now = Date.now();
    const quiet = now - this.lastWheelEvent > 380;
    const elapsed = now - this.lastWheelStep > 520;
    this.lastWheelEvent = now;
    if (quiet || elapsed) {
      this.lastWheelStep = now;
      this.go(delta > 0 ? 1 : -1);
    }
  }

  goToPlay(): void {
    void this.router.navigate(['/play', this.currentSlide().id]);
  }
}
