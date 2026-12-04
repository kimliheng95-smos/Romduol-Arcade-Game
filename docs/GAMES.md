# Games

All games are rendered on an HTML canvas (640×360, no image assets) by classes in
`frontend/khmer-card-web/src/app/core/games/`. Each extends `BaseGame` (game loop, input mapping,
pause, lives, score) and is registered in `game-registry.ts`. Add a new game by creating a class with
`reset / update / draw` and adding an entry to `GAMES`.

## Keys
| Action | Keys |
|--------|------|
| Move | Arrow keys / WASD |
| Primary (jump / fire) | Space, Z, J |
| Secondary (run / fire) | X, K, Shift |
| Pause | P |
| Restart after game over | Enter |

## Super Mario
`←/→` move · `Space/↑/Z` jump (hold = higher) · `X/Shift` run. Stomp goombas from above, bump `?` blocks
(coins, mushroom = Super Mario), break bricks when Super, avoid pits, touch the flag to win.

## Contra
`←/→` run · `Z/Space` jump (`↓`+jump drops through platforms) · `X` fire (hold `↑`/`↓` to aim, `↓` on ground = prone).
Red `S` capsules give the spread gun. Destroy the boss core at the end of the level. 3 lives.

## Tank 1990
Arrow keys drive, `Space/Z/X` fire. Destroy 14 enemy tanks; losing the eagle base or all 3 lives ends the game.
Bricks can be shot away, steel is solid, water blocks tanks but not bullets.

## Pac-Man
Steer with arrows. Eat all dots to win; power pellets make ghosts edible (combo bonus); the middle row is a tunnel.

## Snake
Turn with arrows. Apples add 10 points and speed the snake up; walls and your own tail are fatal.