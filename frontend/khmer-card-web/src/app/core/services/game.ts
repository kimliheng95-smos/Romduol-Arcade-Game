import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Client } from '@stomp/stompjs';
import { Observable } from 'rxjs';
import { apiBaseUrl, wsBrokerUrl } from '../utils/api-url';

export type BetType = 'PLAYER' | 'BANKER' | 'TIE';
export type GamePhase = 'NOT_STARTED' | 'BETTING' | 'RESULT' | 'ENDED';
export type Suit = 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS';

export interface Card {
  rank: string;
  suit: Suit;
  value: number;
}

export interface RoundView {
  playerCards: Card[];
  bankerCards: Card[];
  playerTotal: number;
  bankerTotal: number;
  outcome: BetType;
  natural: boolean;
}

export interface Seat {
  userId: number | null;
  username: string;
  displayName: string;
  bot: boolean;
  chips: number;
  bets: Partial<Record<BetType, number>>;
  totalBet: number;
  lastNet: number;
  ready?: boolean;
}

export interface HistoryEntry {
  round: number;
  outcome: BetType;
  playerTotal: number;
  bankerTotal: number;
}

export interface GameState {
  roomId: number;
  phase: GamePhase;
  roundNumber: number;
  phaseEndsAt: number;
  /** Length of the RESULT phase in ms (0 before the first round is dealt). */
  resultMillis: number;
  serverTime: number;
  minBet: number;
  maxBet: number;
  shoeRemaining: number;
  seats: Seat[];
  round: RoundView | null;
  history: HistoryEntry[];
  message: string;
}

export interface RoomEvent {
  type: 'PLAYERS_CHANGED' | 'GAME_STARTED' | 'GAME_STOPPED';
  status: string;
}

export interface ChatMessage {
  userId: number;
  username: string;
  displayName: string;
  text: string;
  sentAt: number;
}

export interface RoomSocketHandlers {
  onGame?: (state: GameState) => void;
  onEvent?: (event: RoomEvent) => void;
  onChat?: (message: ChatMessage) => void;
  onConnectionChange?: (connected: boolean) => void;
}

/** Duration of the RESULT phase on the server (used to pace the card reveal). */
export const RESULT_PHASE_MILLIS = 10_000;

@Injectable({
  providedIn: 'root',
})
export class GameService {
  private apiUrl = `${apiBaseUrl()}/games`;
  private wsUrl = wsBrokerUrl();

  constructor(private http: HttpClient) {}

  startGame(roomId: number, fillBots: boolean): Observable<GameState> {
    return this.http.post<GameState>(`${this.apiUrl}/${roomId}/start`, { fillBots });
  }

  stopGame(roomId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${roomId}/stop`, {});
  }

  placeBet(roomId: number, betType: BetType, amount: number): Observable<GameState> {
    return this.http.post<GameState>(`${this.apiUrl}/${roomId}/bet`, { betType, amount });
  }

  clearBets(roomId: number): Observable<GameState> {
    return this.http.post<GameState>(`${this.apiUrl}/${roomId}/clear-bets`, {});
  }

  markReady(roomId: number): Observable<GameState> {
    return this.http.post<GameState>(`${this.apiUrl}/${roomId}/ready`, {});
  }

  dealNow(roomId: number): Observable<GameState> {
    return this.http.post<GameState>(`${this.apiUrl}/${roomId}/deal`, {});
  }

  getState(roomId: number): Observable<GameState> {
    return this.http.get<GameState>(`${this.apiUrl}/${roomId}/state`);
  }

  /**
   * Opens a STOMP connection and subscribes to the room's game, event, and chat topics.
   * Returns a function that closes the connection. Reconnects automatically.
   * Browser only (call from afterNextRender / ngOnInit in the browser).
   */
  connect(roomId: number, handlers: RoomSocketHandlers): () => void {
    const token = localStorage.getItem('token') ?? '';

    const client = new Client({
      brokerURL: this.wsUrl,
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
    });

    client.onConnect = () => {
      client.subscribe(`/topic/room/${roomId}/game`, (message) =>
        handlers.onGame?.(JSON.parse(message.body) as GameState),
      );
      client.subscribe(`/topic/room/${roomId}/events`, (message) =>
        handlers.onEvent?.(JSON.parse(message.body) as RoomEvent),
      );
      client.subscribe(`/topic/room/${roomId}/chat`, (message) =>
        handlers.onChat?.(JSON.parse(message.body) as ChatMessage),
      );
      handlers.onConnectionChange?.(true);
    };
    client.onWebSocketClose = () => handlers.onConnectionChange?.(false);
    client.onStompError = (frame) => console.error('STOMP error:', frame.headers['message']);

    client.activate();

    return () => {
      void client.deactivate();
    };
  }
}
