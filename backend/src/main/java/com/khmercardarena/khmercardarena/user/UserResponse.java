
package com.khmercardarena.khmercardarena.user;

import java.time.LocalDateTime;

public class UserResponse {

    private Long id;
    private String username;
    private String email;
    private String displayName;
    private LocalDateTime createdAt;
    private long chips;
    private long roundsPlayed;
    private long roundsWon;
    private long roundsLost;

    public UserResponse(User user) {

        this.id = user.getId();
        this.username = user.getUsername();
        this.email = user.getEmail();
        this.displayName = user.getDisplayName();
        this.createdAt = user.getCreatedAt();
        this.chips = user.getChips();
        this.roundsPlayed = user.getRoundsPlayed();
        this.roundsWon = user.getRoundsWon();
        this.roundsLost = user.getRoundsLost();
    }

    public long getChips() {
        return chips;
    }

    public long getRoundsPlayed() {
        return roundsPlayed;
    }

    public long getRoundsWon() {
        return roundsWon;
    }

    public long getRoundsLost() {
        return roundsLost;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public String getDisplayName() {
        return displayName;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
