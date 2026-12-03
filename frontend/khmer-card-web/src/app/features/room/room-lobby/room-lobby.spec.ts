import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RoomLobby } from './room-lobby';

describe('RoomLobby', () => {
  let component: RoomLobby;
  let fixture: ComponentFixture<RoomLobby>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoomLobby],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RoomLobby);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
