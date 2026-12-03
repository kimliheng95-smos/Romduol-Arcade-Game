package com.khmercardarena.khmercardarena.game;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.khmercardarena.khmercardarena.user.User;
import com.khmercardarena.khmercardarena.user.UserRepository;

/** Persists the outcome of baccarat rounds to the user's chip balance and stats. */
@Service
public class GameSettlementService {

    /** Players who go broke get topped up to this amount so they can keep playing. */
    public static final long RELIEF_CHIPS = 1000;

    private final UserRepository userRepository;

    public GameSettlementService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /** Applies net chips and stats; returns the user's new chip balance. */
    @Transactional
    public long apply(Long userId, long net) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("User not found: " + userId));

        long chips = user.getChips() + net;
        if (chips < GameTable.MIN_BET) {
            chips = RELIEF_CHIPS;
        }
        user.setChips(chips);
        user.setRoundsPlayed(user.getRoundsPlayed() + 1);
        if (net > 0) {
            user.setRoundsWon(user.getRoundsWon() + 1);
        } else if (net < 0) {
            user.setRoundsLost(user.getRoundsLost() + 1);
        }
        userRepository.save(user);
        return chips;
    }
}
