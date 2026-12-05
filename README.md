# Romduol Arcade Game

Play five childhood classics right in your browser — 100% offline-ready, no login or register required.
(លេងល្បែងកុមារភាពទាំង ៥ នៅលើ browser របស់អ្នក ដោយមិនបាច់ login ឬ internet ក្រោយ load)

## Games Included
| Game | Genre | Goal |
|------|-------|------|
| **Super Mario** (ស៊ូពើម៉ារីយ៉ូ) | Platformer | Stomp goombas, bump `?` blocks for mushrooms, reach the flag |
| **Contra** (កុងត្រា) | Run & Gun | Shoot soldiers and turrets, grab the spread gun, destroy the boss core |
| **Tank 1990** (រថក្រោះ ១៩៩០) | Battle City | Protect the eagle base and destroy 14 enemy tanks |
| **Pac-Man** (ផាក់ម៉ាន) | Maze | Eat every dot, outsmart four ghosts, use power pellets |
| **Snake** (ពស់ស៊ីផ្លែឈើ) | Arcade | Eat apples, grow longer, never bite yourself |

Controls and rules are shown in-game (keyboard on desktop, on-screen buttons on phones).
Best scores are stored locally in your browser (`localStorage`). Details: [docs/GAMES.md](docs/GAMES.md).

## Run it (Frontend Only)
```powershell
cd frontend\khmer-card-web
npm install
npm start                        # Local: http://localhost:4200
npx ng serve --host 0.0.0.0      # Same Wi-Fi / LAN devices
```

## Tests & Production Build
```powershell
cd frontend\khmer-card-web
npx ng test --watch=false
npx ng build --base-href /Romduol-Arcade-Game/
```
