import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomeHero } from './home-hero';

describe('HomeHero', () => {
  let component: HomeHero;
  let fixture: ComponentFixture<HomeHero>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeHero],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeHero);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and default to Super Mario split-word slide', () => {
    expect(component).toBeTruthy();
    expect(component.currentSlide().id).toBe('mario');
    expect(component.slides.length).toBe(10);
    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.querySelector('#w1')?.textContent).toContain('SUPER');
    expect(hostEl.querySelector('#w2')?.textContent).toContain('MARIO');
    expect(hostEl.querySelectorAll('.bowl').length).toBe(20);
  });

  it('should cycle through all 10 game slides', () => {
    component.go(1);
    expect(component.currentIndex()).toBe(1);
    expect(component.currentSlide().id).toBe('contra');
    component.go(-1);
    expect(component.currentIndex()).toBe(0);
    component.go(-1);
    expect(component.currentIndex()).toBe(9);
    expect(component.currentSlide().id).toBe('flappy');
  });
});
