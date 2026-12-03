# Khmer Card Arena

Multiplayer **Baccarat** for friends: private/public rooms, live tables over WebSocket, virtual chips,
bots to fill empty seats, and win/loss stats.

- Rules: [docs/GAME-RULES.md](docs/GAME-RULES.md) · Requirements: [docs/PRD.md](docs/PRD.md)
- API: [docs/API.md](docs/API.md) · Database: [docs/ERD.md](docs/ERD.md)

## Run it

### 1. Database
PostgreSQL on `localhost:5433` with a database named `khmer_card_arena` (credentials in
`backend/src/main/resources/application.properties`). Tables are created automatically.

### 2. Backend (http://localhost:8080)
```bash
cd backend
./mvnw spring-boot:run        # Windows: .\mvnw.cmd spring-boot:run
```

### 3. Frontend (http://localhost:4200)
```bash
cd frontend/khmer-card-web
npm install
npm start                        # LAN play on same Wi-Fi: npx ng serve --host 0.0.0.0
```

## How to play
1. Register two accounts (use two browsers / a private window) and log in.
2. Account A: **Create Private Room** (or Public) → share the 6-letter code.
3. Account B: enter the code under **Join Room** (or pick a public table).
4. Host presses **Start Baccarat** (tick *Fill empty seats with bots* for a lively table).
5. Pick a chip, click **Player / Tie / Banker** before the timer ends. Cards are revealed, chips are settled, the next round starts automatically.

## Tests
```bash
cd backend && ./mvnw test                        # engine rules, table logic, full REST + WebSocket flow (H2, no PostgreSQL needed)
cd frontend/khmer-card-web && npx ng test --watch=false
```
