package com.khmercardarena.khmercardarena.game;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.khmercardarena.khmercardarena.game.GameDtos.BetRequest;
import com.khmercardarena.khmercardarena.game.GameDtos.GameState;
import com.khmercardarena.khmercardarena.game.GameDtos.StartGameRequest;

@RestController
@RequestMapping("/api/games")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    // Host starts baccarat in a room
    @PostMapping("/{roomId}/start")
    public GameState start(
            @PathVariable Long roomId,
            @RequestBody(required = false) StartGameRequest request,
            Authentication authentication) {
        boolean fillBots = request == null || request.fillBots();
        return gameService.startGame(authentication.getName(), roomId, fillBots);
    }

    // Host stops the game and returns the room to the waiting state
    @PostMapping("/{roomId}/stop")
    public void stop(@PathVariable Long roomId, Authentication authentication) {
        gameService.stopGame(authentication.getName(), roomId);
    }

    // Place (add) a bet on PLAYER, BANKER or TIE during the betting phase
    @PostMapping("/{roomId}/bet")
    public GameState bet(
            @PathVariable Long roomId,
            @RequestBody BetRequest request,
            Authentication authentication) {
        if (request == null) {
            return gameService.placeBet(authentication.getName(), roomId, null, 0);
        }
        return gameService.placeBet(authentication.getName(), roomId, request.betType(), request.amount());
    }

    // Remove all of my bets for the current round
    @PostMapping("/{roomId}/clear-bets")
    public GameState clearBets(@PathVariable Long roomId, Authentication authentication) {
        return gameService.clearBets(authentication.getName(), roomId);
    }

    // Player marks ready; if all seated humans are ready, the round deals immediately
    @PostMapping("/{roomId}/ready")
    public GameState ready(@PathVariable Long roomId, Authentication authentication) {
        return gameService.markReady(authentication.getName(), roomId);
    }

    // Host deals immediately without waiting for the betting timer
    @PostMapping("/{roomId}/deal")
    public GameState dealNow(@PathVariable Long roomId, Authentication authentication) {
        return gameService.dealNow(authentication.getName(), roomId);
    }

    // Current table state (used on page load / reconnect)
    @GetMapping("/{roomId}/state")
    public GameState state(@PathVariable Long roomId, Authentication authentication) {
        return gameService.getState(authentication.getName(), roomId);
    }
}
