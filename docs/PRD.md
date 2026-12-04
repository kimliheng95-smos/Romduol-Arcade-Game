# Khmer Game Arena — Product Requirements

## Vision
A web arcade of childhood classics. Players sign up, pick a game from the lobby and play instantly
in the browser. No gambling, no virtual money — only fun and personal high scores.

## Games
Super Mario (platformer), Contra (run & gun), Tank 1990 (Battle City), Pac-Man (maze) and Snake (arcade).
See [GAMES.md](GAMES.md).

## Core Features
- **Accounts**: register, login (JWT), profile editing.
- **Lobby**: game picker with best scores and a "Surprise Me" random game button.
- **Play page**: canvas game, score / best / lives HUD, pause, restart, how-to-play overlay,
  keyboard controls on desktop and on-screen touch controls on phones/tablets.
- **High scores**: stored locally in the browser (`kga-best-<game>`).