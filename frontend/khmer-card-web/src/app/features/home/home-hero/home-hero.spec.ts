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

  it('should create and default to Super Mario featured', () => {
    expect(component).toBeTruthy();
    expect(component.currentGame().id).toBe('mario');
    expect(component.games.length).toBe(5);
  });

  it('should cycle games, toggle mobile menu, and open the how-to modal', () => {
    component.go(1);
    expect(component.currentIndex()).toBe(1);
    component.go(-1);
    expect(component.currentIndex()).toBe(0);
    component.go(-1);
    expect(component.currentIndex()).toBe(4);

    component.toggleMenu();
    expect(component.menuOpen()).toBe(true);

    component.openRules();
    expect(component.showRules()).toBe(true);
    component.closeRules();
    expect(component.showRules()).toBe(false);
  });
});
