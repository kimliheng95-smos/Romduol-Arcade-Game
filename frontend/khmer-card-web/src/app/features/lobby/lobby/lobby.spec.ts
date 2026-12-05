import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Lobby } from './lobby';

describe('Lobby', () => {
  let component: Lobby;
  let fixture: ComponentFixture<Lobby>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Lobby],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Lobby);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and show all ten games', () => {
    expect(component).toBeTruthy();
    expect(component.games.length).toBe(10);
    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('section[aria-label="Games"] a');
    expect(cards.length).toBe(10);
  });
});
