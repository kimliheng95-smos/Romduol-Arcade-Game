package com.khmercardarena.khmercardarena.game;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

/** A shuffled multi-deck shoe of cards. */
public class Shoe {

    public static final int DEFAULT_DECKS = 8;
    /** The shoe is re-shuffled between rounds when fewer cards than this remain. */
    public static final int RESHUFFLE_THRESHOLD = 20;

    private final int decks;
    private final Random random;
    private final List<Card> cards = new ArrayList<>();

    public Shoe(int decks, Random random) {
        this.decks = decks;
        this.random = random;
        shuffle();
    }

    public Shoe() {
        this(DEFAULT_DECKS, new Random());
    }

    /** Rebuilds all decks and shuffles. */
    public final void shuffle() {
        cards.clear();
        for (int d = 0; d < decks; d++) {
            for (Card.Suit suit : Card.Suit.values()) {
                for (Card.Rank rank : Card.Rank.values()) {
                    cards.add(new Card(rank, suit));
                }
            }
        }
        Collections.shuffle(cards, random);
    }

    public Card deal() {
        if (cards.isEmpty()) {
            shuffle();
        }
        return cards.remove(cards.size() - 1);
    }

    public int remaining() {
        return cards.size();
    }

    public boolean needsShuffle() {
        return cards.size() < RESHUFFLE_THRESHOLD;
    }

    /** Test helper: next cards will be dealt in the order given. */
    static Shoe stacked(Card... order) {
        Shoe shoe = new Shoe(1, new Random(0));
        shoe.cards.clear();
        // filler at the bottom so the shoe does not trigger a reshuffle
        for (int i = 0; i < RESHUFFLE_THRESHOLD + 10; i++) {
            shoe.cards.add(new Card(Card.Rank.TEN, Card.Suit.CLUBS));
        }
        for (int i = order.length - 1; i >= 0; i--) {
            shoe.cards.add(order[i]);
        }
        return shoe;
    }
}
