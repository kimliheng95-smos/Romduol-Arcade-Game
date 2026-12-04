# Khmer Game Arena

Play five childhood classics right in your browser — no betting, no cards, just nostalgia and high scores.
(លេងល្បែងកុមារភាពទាំង ៥ នៅលើ browser របស់អ្នក)

## Games Included
| Game | Genre | Goal |
|------|-------|------|
| **Super Mario** (ស៊ូពើម៉ារីយ៉ូ) | Platformer | Stomp goombas, bump `?` blocks for mushrooms, reach the flag |
| **Contra** (កុងត្រា) | Run & Gun | Shoot soldiers and turrets, grab the spread gun, destroy the boss core |
| **Tank 1990** (រថក្រោះ ១៩៩០) | Battle City | Protect the eagle base and destroy 14 enemy tanks |
| **Pac-Man** (ផាក់ម៉ាន) | Maze | Eat every dot, outsmart four ghosts, use power pellets |
| **Snake** (ពស់ស៊ីផ្លែឈើ) | Arcade | Eat apples, grow longer, never bite yourself |

Controls and rules are shown in-game (keyboard on desktop, on-screen buttons on phones).
Best scores are stored in your browser (`localStorage`). Details: [docs/GAMES.md](docs/GAMES.md).

- Requirements: [docs/PRD.md](docs/PRD.md) · API: [docs/API.md](docs/API.md) · Database: [docs/ERD.md](docs/ERD.md)

## Run it

### 1. Database
PostgreSQL on `localhost:5433` with a database named `khmer_card_arena` (credentials in
`backend/src/main/resources/application.properties`). Tables are created automatically.
The database is only used for accounts (register / login / profile).

### 2. Backend (`http://localhost:8080`)
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### 3. Frontend (`http://localhost:4200`)
```powershell
cd frontend\khmer-card-web
npm install
npm start                        # Local only: http://localhost:4200/login
npx ng serve --host 0.0.0.0      # Same Wi-Fi / LAN friends too
```

## Tests
```powershell
cd backend; .\mvnw.cmd test
cd frontend\khmer-card-web; npx ng test --watch=false
```