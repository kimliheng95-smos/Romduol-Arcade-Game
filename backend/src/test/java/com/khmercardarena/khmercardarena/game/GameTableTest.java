package com.khmercardarena.khmercardarena.game;

import static com.khmercardarena.khmercardarena.game.Card.Rank.*;
import static com.khmercardarena.khmercardarena.game.Card.Suit.HEARTS;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Random;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.khmercardarena.khmercardarena.game.GameDtos.GameState;
import com.khmercardarena.khmercardarena.game.GameTable.HumanInfo;
import com.khmercardarena.khmercardarena.game.GameTable.SeatResult;

class GameTableTest {

    private static Card c(Card.Rank rank) {
        return new Card(rank, HEARTS);
    }

    private GameTable table;

    private GameTable tableWithShoe(boolean bots, Shoe shoe) {
        GameTable t = new GameTable(1L, bots, shoe, new Random(42));
        t.syncSeats(List.of(new HumanInfo(10L, "alice", "Alice", 1000)), 6);
        t.beginBetting(0, 20_000);
        return t;
    }

    @BeforeEach
    void setUp() {
        // Banker 5 vs Player 9? stack: P1=4 B1=2 P2=5 B2=K -> player natural 9 wins
        table = tableWithShoe(false, Shoe.stacked(c(FOUR), c(TWO), c(FIVE), c(KING)));
    }

    @Test
    void settlesWinningPlayerBet() {
        table.placeBet(10L, BetType.PLAYER, 100);
        table.placeBet(10L, BetType.TIE, 10);
        List<SeatResult> results = table.closeBetting(0, 10_000);

        assertNotNull(results);
        assertEquals(1, results.size());
        // +100 on player, -10 on tie
        assertEquals(90, results.get(0).net());
        assertTrue(results.get(0).hadBet());
        GameState state = table.snapshot(0);
        assertEquals("RESULT", state.phase());
        assertEquals("PLAYER", state.round().outcome());
        assertEquals(1090, state.seats().get(0).chips());
        assertEquals(1, state.history().size());
    }

    @Test
    void rejectsInvalidBets() {
        assertThrows(IllegalArgumentException.class, () -> table.placeBet(10L, BetType.PLAYER, 5));
        assertThrows(IllegalArgumentException.class, () -> table.placeBet(10L, BetType.PLAYER, 1001));
        assertThrows(IllegalStateException.class, () -> table.placeBet(99L, BetType.PLAYER, 100));
        table.placeBet(10L, BetType.PLAYER, 100);
        assertThrows(IllegalArgumentException.class, () -> table.placeBet(10L, BetType.BANKER, 100));
        // cannot exceed total chips across spots
        assertThrows(IllegalArgumentException.class, () -> table.placeBet(10L, BetType.TIE, 950));
    }

    @Test
    void maxBetPerSpot() {
        GameTable t = new GameTable(2L, false, Shoe.stacked(c(FOUR), c(TWO), c(FIVE), c(KING)), new Random(1));
        t.syncSeats(List.of(new HumanInfo(1L, "rich", "Rich", 100_000)), 6);
        t.beginBetting(0, 1000);
        t.placeBet(1L, BetType.PLAYER, 5000);
        assertThrows(IllegalArgumentException.class, () -> t.placeBet(1L, BetType.PLAYER, 10));
    }

    @Test
    void cannotBetAfterBettingCloses() {
        table.closeBetting(0, 1000);
        assertThrows(IllegalStateException.class, () -> table.placeBet(10L, BetType.PLAYER, 100));
        assertNull(table.closeBetting(0, 1000), "closing twice does nothing");
    }

    @Test
    void clearBetsRemovesAll() {
        table.placeBet(10L, BetType.PLAYER, 100);
        table.clearBets(10L);
        List<SeatResult> results = table.closeBetting(0, 1000);
        assertFalse(results.get(0).hadBet());
        assertEquals(0, results.get(0).net());
    }

    @Test
    void botsFillEmptySeatsAndBet() {
        GameTable t = new GameTable(3L, true, new Shoe(), new Random(7));
        t.syncSeats(List.of(new HumanInfo(1L, "a", "A", 1000), new HumanInfo(2L, "b", "B", 1000)), 6);
        assertEquals(2, t.humanCount());
        assertEquals(6, t.snapshot(0).seats().size());
        assertEquals(4, t.snapshot(0).seats().stream().filter(s -> s.bot()).count());

        // when a human joins, a bot gives up its seat
        t.syncSeats(List.of(new HumanInfo(1L, "a", "A", 1000), new HumanInfo(2L, "b", "B", 1000),
                new HumanInfo(3L, "c", "C", 1000)), 6);
        assertEquals(6, t.snapshot(0).seats().size());
        assertEquals(3, t.snapshot(0).seats().stream().filter(s -> s.bot()).count());

        // bots never go broke across many rounds
        for (int i = 0; i < 300; i++) {
            t.beginBetting(0, 1000);
            t.closeBetting(0, 1000);
        }
        assertTrue(t.snapshot(0).seats().stream().allMatch(s -> s.chips() >= 0));
    }

    @Test
    void leavingHumanFreesSeat() {
        table.removeHuman(10L);
        assertEquals(0, table.humanCount());
    }

    @Test
    void idleRoundsTrackRoundsWithoutHumanBets() {
        table.closeBetting(0, 1000);
        assertEquals(1, table.idleRounds());
        table.beginBetting(0, 1000);
        table.placeBet(10L, BetType.PLAYER, 10);
        table.closeBetting(0, 1000);
        assertEquals(0, table.idleRounds());
    }

    @Test
    void readyRequiresAllHumansBeforeEarlyDeal() {
        GameTable two = new GameTable(9L, false, Shoe.stacked(c(FOUR), c(TWO), c(FIVE), c(KING)), new Random(1));
        two.syncSeats(List.of(
                new HumanInfo(1L, "a", "A", 1000),
                new HumanInfo(2L, "b", "B", 1000)), 6);
        two.beginBetting(0, 20_000);

        assertFalse(two.markReady(1L));
        assertTrue(two.snapshot(0).seats().get(0).ready());
        assertFalse(two.snapshot(0).seats().get(1).ready());
        assertTrue(two.markReady(2L));
    }
}
