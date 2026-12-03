import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { EMPTY } from 'rxjs';

import { GameTable } from './game-table';
import { GameService, GameState } from '../../../core/services/game';

function baseState(overrides: Partial<GameState> = {}): GameState {
  return {
    roomId: 1,
    phase: 'BETTING',
    roundNumber: 3,
    phaseEndsAt: Date.now() + 15_000,
    resultMillis: 10_000,
    serverTime: Date.now(),
    minBet: 10,
    maxBet: 5000,
    shoeRemaining: 400,
    seats: [
      {
        userId: 7,
        username: 'alice',
        displayName: 'Alice',
        bot: false,
        chips: 1000,
        bets: { PLAYER: 100 },
        totalBet: 100,
        lastNet: 0,
      },
      {
        userId: null,
        username: 'bot1',
        displayName: 'Bot Sokha',
        bot: true,
        chips: 5000,
        bets: { BANKER: 50, TIE: 10 },
        totalBet: 60,
        lastNet: 0,
      },
    ],
    round: null,
    history: [],
    message: '',
    ...overrides,
  };
}

describe('GameTable', () => {
  let component: GameTable;
  let fixture: ComponentFixture<GameTable>;
  let placeBetSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    placeBetSpy = vi.fn(() => EMPTY);
    await TestBed.configureTestingModule({
      imports: [GameTable],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: GameService,
          useValue: {
            connect: () => () => {},
            getState: () => EMPTY,
            placeBet: placeBetSpy,
            clearBets: () => EMPTY,
            stopGame: () => EMPTY,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GameTable);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('lets a seated player bet only during the betting phase', () => {
    component.myUserId.set(7);
    component.state.set(baseState());
    expect(component.mySeat()?.displayName).toBe('Alice');
    expect(component.canBet()).toBe(true);
    expect(component.myBet('PLAYER')).toBe(100);
    expect(component.tableBet('BANKER')).toBe(50);

    component.state.set(baseState({ phase: 'RESULT' }));
    expect(component.canBet()).toBe(false);
  });

  it('does not allow betting for spectators', () => {
    component.myUserId.set(999);
    component.state.set(baseState());
    expect(component.mySeat()).toBeNull();
    expect(component.canBet()).toBe(false);
  });

  it('reveals all cards and totals once the result animation is over', () => {
    component.myUserId.set(7);
    component.state.set(
      baseState({
        phase: 'RESULT',
        phaseEndsAt: Date.now() - 1000, // result phase started long ago
        round: {
          playerCards: [
            { rank: '4', suit: 'SPADES', value: 4 },
            { rank: 'K', suit: 'HEARTS', value: 0 },
            { rank: '3', suit: 'CLUBS', value: 3 },
          ],
          bankerCards: [
            { rank: '9', suit: 'DIAMONDS', value: 9 },
            { rank: 'A', suit: 'SPADES', value: 1 },
          ],
          playerTotal: 7,
          bankerTotal: 0,
          outcome: 'PLAYER',
          natural: false,
        },
      }),
    );

    expect(component.revealFinished()).toBe(true);
    expect(component.playerTotalShown()).toBe(7);
    expect(component.bankerTotalShown()).toBe(0);
    expect(component.isRevealed('P', 2)).toBe(true);
    expect(component.outcomeLabel('PLAYER')).toBe('PLAYER WINS');
  });

  it('builds a bead plate from history and counts outcomes', () => {
    component.state.set(
      baseState({
        history: [
          { round: 1, outcome: 'PLAYER', playerTotal: 6, bankerTotal: 3 },
          { round: 2, outcome: 'BANKER', playerTotal: 2, bankerTotal: 8 },
          { round: 3, outcome: 'TIE', playerTotal: 5, bankerTotal: 5 },
          { round: 4, outcome: 'PLAYER', playerTotal: 9, bankerTotal: 1 },
        ],
      }),
    );
    expect(component.historyCounts()).toEqual({ PLAYER: 2, BANKER: 1, TIE: 1 });
    expect(component.beadPlate().length % 6).toBe(0);
    expect(component.beadPlate().filter((e) => e !== null).length).toBe(4);
    expect(component.beadLetter('TIE')).toBe('T');
  });

  it('remembers last bets for rebetting and toggles rules', () => {
    component.myUserId.set(7);
    component.roomId = 1;
    component.lastBets.set({ PLAYER: 200 });
    component.state.set(
      baseState({
        seats: [
          {
            userId: 7,
            username: 'alice',
            displayName: 'Alice',
            bot: false,
            chips: 1000,
            bets: {},
            totalBet: 0,
            lastNet: 0,
          },
        ],
      }),
    );

    expect(component.hasLastBets()).toBe(true);
    component.rebet();
    expect(placeBetSpy).toHaveBeenCalledWith(1, 'PLAYER', 200);

    expect(component.showRules()).toBe(false);
    component.toggleRules();
    expect(component.showRules()).toBe(true);
  });
});
