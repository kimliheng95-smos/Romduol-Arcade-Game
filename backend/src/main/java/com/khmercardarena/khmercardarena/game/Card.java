package com.khmercardarena.khmercardarena.game;

/** A single playing card. */
public record Card(Rank rank, Suit suit) {

    public enum Suit {
        SPADES, HEARTS, DIAMONDS, CLUBS
    }

    public enum Rank {
        ACE("A", 1), TWO("2", 2), THREE("3", 3), FOUR("4", 4), FIVE("5", 5), SIX("6", 6),
        SEVEN("7", 7), EIGHT("8", 8), NINE("9", 9), TEN("10", 0), JACK("J", 0),
        QUEEN("Q", 0), KING("K", 0);

        private final String symbol;
        private final int baccaratValue;

        Rank(String symbol, int baccaratValue) {
            this.symbol = symbol;
            this.baccaratValue = baccaratValue;
        }

        public String symbol() {
            return symbol;
        }

        public int baccaratValue() {
            return baccaratValue;
        }
    }

    /** Baccarat point value: A=1, 2-9 face value, 10/J/Q/K=0. */
    public int value() {
        return rank.baccaratValue();
    }
}
