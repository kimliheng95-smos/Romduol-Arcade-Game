# Romduol Arcade Game — Product Requirements

## Vision
An offline-ready browser arcade of childhood classics. Players open the site, pick any of the
five retro games from the lobby, and play immediately — no login, no registration, no server needed.

## Games
Super Mario (platformer), Contra (run & gun), Tank 1990 (Battle City), Pac-Man (maze) and Snake (arcade).
See [GAMES.md](GAMES.md).

## Core Features
- **Instant Offline Play**: All five games run locally in the browser on an HTML canvas (`640×360`).
- **Lobby**: Game picker with local best scores and a "Surprise Me" random game button.
- **Play Page**: Canvas game, score / best / lives HUD, pause, restart, how-to-play overlay,
  keyboard controls on desktop and on-screen touch controls on phones/tablets.
- **High Scores**: Stored locally in the browser (`kga-best-<game>`).
