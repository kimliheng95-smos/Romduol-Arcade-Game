package com.khmercardarena.khmercardarena.game;

import static com.khmercardarena.khmercardarena.game.Card.Rank.*;
import static com.khmercardarena.khmercardarena.game.Card.Suit.SPADES;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.khmercardarena.khmercardarena.game.BaccaratEngine.RoundResult;

class BaccaratEngineTest {

    private static Card c(Card.Rank rank) {
        return new Card(rank, SPADES);
    }

    @Test
    void handValueIsModuloTen() {
        assertEquals(5, BaccaratEngine.handValue(List.of(c(KING), c(FIVE))));
        assertEquals(1, BaccaratEngine.handValue(List.of(c(NINE), c(TWO))));
        assertEquals(0, BaccaratEngine.handValue(List.of(c(TEN), c(QUEEN), c(JACK))));
        assertEquals(1, BaccaratEngine.handValue(List.of(c(ACE))));
    }

    @Test
    void playerDrawsOnZeroToFive() {
        for (int t = 0; t <= 5; t++) {
            assertTrue(BaccaratEngine.playerDraws(t), "total " + t);
        }
        assertFalse(BaccaratEngine.playerDraws(6));
        assertFalse(BaccaratEngine.playerDraws(7));
    }

    @Test
    void bankerRuleWhenPlayerStood() {
        for (int t = 0; t <= 5; t++) {
            assertTrue(BaccaratEngine.bankerDraws(t, null));
        }
        assertFalse(BaccaratEngine.bankerDraws(6, null));
        assertFalse(BaccaratEngine.bankerDraws(7, null));
    }

    @Test
    void bankerRuleWhenPlayerDrew() {
        // banker 0-2 always draws
        for (int b = 0; b <= 2; b++) {
            for (Card.Rank r : Card.Rank.values()) {
                assertTrue(BaccaratEngine.bankerDraws(b, c(r)));
            }
        }
        // banker 3 draws unless player third is 8
        assertFalse(BaccaratEngine.bankerDraws(3, c(EIGHT)));
        assertTrue(BaccaratEngine.bankerDraws(3, c(SEVEN)));
        assertTrue(BaccaratEngine.bankerDraws(3, c(KING)));
        // banker 4 draws on 2-7
        assertFalse(BaccaratEngine.bankerDraws(4, c(ACE)));
        assertTrue(BaccaratEngine.bankerDraws(4, c(TWO)));
        assertTrue(BaccaratEngine.bankerDraws(4, c(SEVEN)));
        assertFalse(BaccaratEngine.bankerDraws(4, c(EIGHT)));
        assertFalse(BaccaratEngine.bankerDraws(4, c(KING)));
        // banker 5 draws on 4-7
        assertFalse(BaccaratEngine.bankerDraws(5, c(THREE)));
        assertTrue(BaccaratEngine.bankerDraws(5, c(FOUR)));
        assertTrue(BaccaratEngine.bankerDraws(5, c(SEVEN)));
        assertFalse(BaccaratEngine.bankerDraws(5, c(EIGHT)));
        // banker 6 draws on 6-7
        assertFalse(BaccaratEngine.bankerDraws(6, c(FIVE)));
        assertTrue(BaccaratEngine.bankerDraws(6, c(SIX)));
        assertTrue(BaccaratEngine.bankerDraws(6, c(SEVEN)));
        assertFalse(BaccaratEngine.bankerDraws(6, c(EIGHT)));
        // banker 7 stands
        for (Card.Rank r : Card.Rank.values()) {
            assertFalse(BaccaratEngine.bankerDraws(7, c(r)));
        }
    }

    @Test
    void naturalStopsDrawing() {
        // P: 4,5 = 9 (natural) ; B: 2,K = 2 ; no third cards even though banker would draw
        Shoe shoe = Shoe.stacked(c(FOUR), c(TWO), c(FIVE), c(KING), c(ACE), c(ACE));
        RoundResult r = BaccaratEngine.play(shoe);
        assertTrue(r.natural());
        assertEquals(2, r.playerCards().size());
        assertEquals(2, r.bankerCards().size());
        assertEquals(BetType.PLAYER, r.outcome());
        assertEquals(9, r.playerTotal());
        assertEquals(2, r.bankerTotal());
    }

    @Test
    void bothDrawThirdCards() {
        // P: 2,3 = 5 draws ; B: 3,K = 3 ; player third = 4 -> banker 3 draws (not 8)
        // order: P1,B1,P2,B2,P3,B3
        Shoe shoe = Shoe.stacked(c(TWO), c(THREE), c(THREE), c(KING), c(FOUR), c(THREE));
        RoundResult r = BaccaratEngine.play(shoe);
        assertFalse(r.natural());
        assertEquals(3, r.playerCards().size());
        assertEquals(3, r.bankerCards().size());
        assertEquals(9, r.playerTotal());
        assertEquals(6, r.bankerTotal());
        assertEquals(BetType.PLAYER, r.outcome());
    }

    @Test
    void bankerStandsOnThreeWhenPlayerThirdIsEight() {
        // P: 2,3 = 5 draws 8 -> 3 ; B: 3,K = 3 stands
        Shoe shoe = Shoe.stacked(c(TWO), c(THREE), c(THREE), c(KING), c(EIGHT), c(NINE));
        RoundResult r = BaccaratEngine.play(shoe);
        assertEquals(3, r.playerCards().size());
        assertEquals(2, r.bankerCards().size());
        assertEquals(3, r.playerTotal());
        assertEquals(3, r.bankerTotal());
        assertEquals(BetType.TIE, r.outcome());
    }

    @Test
    void tieAtSix() {
        // both stand on 6 and 6
        Shoe shoe = Shoe.stacked(c(THREE), c(FOUR), c(THREE), c(TWO), c(ACE), c(ACE));
        RoundResult r = BaccaratEngine.play(shoe);
        assertEquals(6, r.playerTotal());
        assertEquals(6, r.bankerTotal());
        assertEquals(BetType.TIE, r.outcome());
    }

    @Test
    void payouts() {
        // player bets
        assertEquals(100, BaccaratEngine.net(BetType.PLAYER, 100, BetType.PLAYER));
        assertEquals(-100, BaccaratEngine.net(BetType.PLAYER, 100, BetType.BANKER));
        assertEquals(0, BaccaratEngine.net(BetType.PLAYER, 100, BetType.TIE));
        // banker bets: 5% commission
        assertEquals(95, BaccaratEngine.net(BetType.BANKER, 100, BetType.BANKER));
        assertEquals(9, BaccaratEngine.net(BetType.BANKER, 10, BetType.BANKER));
        assertEquals(-100, BaccaratEngine.net(BetType.BANKER, 100, BetType.PLAYER));
        assertEquals(0, BaccaratEngine.net(BetType.BANKER, 100, BetType.TIE));
        // tie bets
        assertEquals(800, BaccaratEngine.net(BetType.TIE, 100, BetType.TIE));
        assertEquals(-100, BaccaratEngine.net(BetType.TIE, 100, BetType.PLAYER));
        assertEquals(-100, BaccaratEngine.net(BetType.TIE, 100, BetType.BANKER));
    }

    @Test
    void shoeHasEightDecksAndReshuffles() {
        Shoe shoe = new Shoe();
        assertEquals(416, shoe.remaining());
        for (int i = 0; i < 400; i++) {
            shoe.deal();
        }
        assertTrue(shoe.needsShuffle());
        shoe.shuffle();
        assertEquals(416, shoe.remaining());
    }

    @Test
    void fullRoundsAlwaysProduceValidResults() {
        Shoe shoe = new Shoe();
        for (int i = 0; i < 2000; i++) {
            if (shoe.needsShuffle()) {
                shoe.shuffle();
            }
            RoundResult r = BaccaratEngine.play(shoe);
            assertTrue(r.playerCards().size() >= 2 && r.playerCards().size() <= 3);
            assertTrue(r.bankerCards().size() >= 2 && r.bankerCards().size() <= 3);
            assertEquals(BaccaratEngine.handValue(r.playerCards()), r.playerTotal());
            assertEquals(BaccaratEngine.handValue(r.bankerCards()), r.bankerTotal());
            assertEquals(BaccaratEngine.outcome(r.playerTotal(), r.bankerTotal()), r.outcome());
        }
    }
}
