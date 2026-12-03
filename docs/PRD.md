# Khmer Card Arena — Product Requirements

## Vision
A real-time, multiplayer card-game room for friends. Players sign up, create or join a
room (private by code, or public from a list) and play **Baccarat (Punto Banco)** together
with virtual chips. Empty seats can be filled with bots so a table is never empty.

## Users
- **Player** – registers, logs in, manages a profile, owns a chip balance and win/loss stats.
- **Host** – the player who created the room (or inherited it when the host left). Starts and ends the game.

## Features (all implemented)
| Area | Feature |
|------|---------|
| Accounts | Register, login (username or email), JWT auth, profile (`/api/users/me`) |
| Chips & stats | 10,000 starting chips, rounds played / won / lost, bankruptcy relief (reset to 1,000 chips when you drop below the minimum bet) |
| Rooms | Create private/public room (6-char code), join by code, join public table from lobby list, up to 6 players, leave room, automatic host hand-over, room closes when empty |
| Live updates | STOMP over WebSocket: players joining/leaving, game start/stop, table state |
| Baccarat | Server-authoritative dealing (8-deck shoe, official third-card rules), Player / Banker / Tie bets, 20 s betting timer, 10 s result display, automatic next round |
| Bots | Host can fill empty seats with bots which bet randomly; bots give up their seat when humans join |
| UI | Lobby with public tables, room lobby, game table with animated card reveal, chip selector, countdown, bead-plate history, per-seat bets and results |
| Safety | Idle tables (5 rounds without a human bet) close automatically; stale `PLAYING` rooms are reset on server restart |

## Non-goals
Real money, chat, leaderboards, other card games.

## Tech stack
- Backend: Java 17, Spring Boot 4, Spring Security (JWT), Spring Data JPA (PostgreSQL), Spring WebSocket (STOMP)
- Frontend: Angular 22 (signals, SSR build), Tailwind CSS, `@stomp/stompjs`
- Tests: JUnit 5 + H2 (backend, incl. an end-to-end WebSocket test), Vitest (frontend)
