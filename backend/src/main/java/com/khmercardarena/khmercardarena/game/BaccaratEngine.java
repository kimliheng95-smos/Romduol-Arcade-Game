package com.khmercardarena.khmercardarena.game;

import java.util.ArrayList;
import java.util.List;

/** Pure punto banco baccarat rules: drawing rules, outcome and payouts. */
public final class BaccaratEngine {

    private BaccaratEngine() {
    }

    /** Result of one dealt round. */
    public record RoundResult(
            List<Card> playerCards,
            List<Card> bankerCards,
            int playerTotal,
            int bankerTotal,
            BetType outcome,
            boolean natural) {
    }

    /** Hand total: sum of card values modulo 10. */
    public static int handValue(List<Card> cards) {
        int sum = 0;
        for (Card card : cards) {
            sum += card.value();
        }
        return sum % 10;
    }

    /** Player draws a third card on 0-5, stands on 6-7 (and 8-9 naturals). */
    public static boolean playerDraws(int playerTotal) {
        return playerTotal <= 5;
    }

    /**
     * Banker third-card rule.
     *
     * @param bankerTotal current banker total of the first two cards
     * @param playerThird the player's third card or null if the player stood
     */
    public static boolean bankerDraws(int bankerTotal, Card playerThird) {
        if (playerThird == null) {
            return bankerTotal <= 5;
        }
        int v = playerThird.value();
        return switch (bankerTotal) {
            case 0, 1, 2 -> true;
            case 3 -> v != 8;
            case 4 -> v >= 2 && v <= 7;
            case 5 -> v >= 4 && v <= 7;
            case 6 -> v == 6 || v == 7;
            default -> false;
        };
    }

    public static BetType outcome(int playerTotal, int bankerTotal) {
        if (playerTotal > bankerTotal) {
            return BetType.PLAYER;
        }
        if (bankerTotal > playerTotal) {
            return BetType.BANKER;
        }
        return BetType.TIE;
    }

    /** Deals a complete round from the shoe following the official drawing rules. */
    public static RoundResult play(Shoe shoe) {
        List<Card> player = new ArrayList<>();
        List<Card> banker = new ArrayList<>();

        player.add(shoe.deal());
        banker.add(shoe.deal());
        player.add(shoe.deal());
        banker.add(shoe.deal());

        int playerTotal = handValue(player);
        int bankerTotal = handValue(banker);
        boolean natural = playerTotal >= 8 || bankerTotal >= 8;

        if (!natural) {
            Card playerThird = null;
            if (playerDraws(playerTotal)) {
                playerThird = shoe.deal();
                player.add(playerThird);
            }
            if (bankerDraws(bankerTotal, playerThird)) {
                banker.add(shoe.deal());
            }
            playerTotal = handValue(player);
            bankerTotal = handValue(banker);
        }

        return new RoundResult(
                List.copyOf(player),
                List.copyOf(banker),
                playerTotal,
                bankerTotal,
                outcome(playerTotal, bankerTotal),
                natural);
    }

    /**
     * Net chips won (positive) or lost (negative) for a bet.
     * Player pays 1:1, Banker pays 0.95:1 (5% commission, rounded down), Tie pays 8:1.
     * Player and Banker bets push (0) when the round ties.
     */
    public static long net(BetType bet, long amount, BetType outcome) {
        if (outcome == BetType.TIE && bet != BetType.TIE) {
            return 0;
        }
        if (bet != outcome) {
            return -amount;
        }
        return switch (bet) {
            case PLAYER -> amount;
            case BANKER -> amount * 95 / 100;
            case TIE -> amount * 8;
        };
    }
}
