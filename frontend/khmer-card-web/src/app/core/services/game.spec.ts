import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { GameService } from './game';

describe('GameService', () => {
  let service: GameService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(GameService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('starts a game with the bot option', () => {
    service.startGame(5, true).subscribe();
    const req = http.expectOne('http://localhost:8080/api/games/5/start');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ fillBots: true });
    req.flush({});
  });

  it('places a bet', () => {
    service.placeBet(5, 'BANKER', 100).subscribe();
    const req = http.expectOne('http://localhost:8080/api/games/5/bet');
    expect(req.request.body).toEqual({ betType: 'BANKER', amount: 100 });
    req.flush({});
  });

  it('loads the table state', () => {
    service.getState(5).subscribe();
    const req = http.expectOne('http://localhost:8080/api/games/5/state');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('marks ready and allows host to deal early', () => {
    service.markReady(5).subscribe();
    const readyReq = http.expectOne('http://localhost:8080/api/games/5/ready');
    expect(readyReq.request.method).toBe('POST');
    readyReq.flush({});

    service.dealNow(5).subscribe();
    const dealReq = http.expectOne('http://localhost:8080/api/games/5/deal');
    expect(dealReq.request.method).toBe('POST');
    dealReq.flush({});
  });
});
