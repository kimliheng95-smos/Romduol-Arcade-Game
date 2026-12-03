# Game Rules — Baccarat (Punto Banco)

Every player at the table bets against the same two hands, **Player** and **Banker**. The
server deals; nobody (including the host) can influence the cards.

## Card values
| Card | Points |
|------|--------|
| A | 1 |
| 2 – 9 | face value |
| 10, J, Q, K | 0 |

A hand's total is the sum of its cards **modulo 10** (e.g. 7 + 8 = 15 → 5).

## Round flow
1. **Betting phase (20 s)** – place chips on PLAYER, BANKER and/or TIE. Click a spot repeatedly to stack chips. You may use *Clear bets* to start over.
2. **Deal** – Player, Banker, Player, Banker (two cards each).
3. **Natural** – if either hand totals 8 or 9, no more cards are drawn.
4. **Third card** – otherwise:
   - **Player** draws on 0–5, stands on 6–7.
   - **Banker**, if the Player stood: draws on 0–5, stands on 6–7.
   - **Banker**, if the Player drew a third card (value *v*):

     | Banker total | Banker draws when *v* is |
     |--------------|--------------------------|
     | 0, 1, 2 | always |
     | 3 | anything except 8 |
     | 4 | 2 – 7 |
     | 5 | 4 – 7 |
     | 6 | 6 – 7 |
     | 7 | never (stands) |
5. **Result (10 s)** – the hand closest to 9 wins. Cards are revealed one by one, chips are settled, then the next round starts automatically.

## Bets and payouts
| Bet | Pays | Notes |
|-----|------|-------|
| Player | 1 : 1 | pushes (returned) on a tie |
| Banker | 0.95 : 1 | 5 % commission, rounded down; pushes on a tie |
| Tie | 8 : 1 | loses if Player or Banker wins |

## Limits
- Minimum bet: **10** chips per click; maximum **5,000** per spot.
- You cannot bet on both Player and Banker in the same round.
- Total bets in a round cannot exceed your chip balance.
- Starting balance: **10,000** chips. If your balance drops below the minimum bet you are given **1,000** chips so you can keep playing.

## Table
- Up to **6** seats per room. The host may *fill empty seats with bots*; bots bet randomly (Player 45 %, Banker 45 %, Tie 10 %) and are replaced when humans join.
- The 8-deck shoe is re-shuffled when fewer than 20 cards remain.
- A table closes automatically after 5 rounds in a row without any human bet.
- If the host leaves, the player who has been in the room longest becomes host. When the last player leaves the room is closed.

## Stats
For every round in which you placed at least one bet: *played* +1; *won* +1 if your net result is positive; *lost* +1 if negative (a push counts only as played).
