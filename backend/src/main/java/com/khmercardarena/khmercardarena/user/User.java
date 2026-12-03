
package com.khmercardarena.khmercardarena.user;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Column(length = 100)
    private String displayName;

    @Column(nullable = false, columnDefinition = "bigint default 10000")
    private long chips = 10000;

    @Column(nullable = false, columnDefinition = "bigint default 0")
    private long roundsPlayed = 0;

    @Column(nullable = false, columnDefinition = "bigint default 0")
    private long roundsWon = 0;

    @Column(nullable = false, columnDefinition = "bigint default 0")
    private long roundsLost = 0;

    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public User() {
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    @JsonIgnore
    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public long getChips() {
        return chips;
    }

    public void setChips(long chips) {
        this.chips = chips;
    }

    public long getRoundsPlayed() {
        return roundsPlayed;
    }

    public void setRoundsPlayed(long roundsPlayed) {
        this.roundsPlayed = roundsPlayed;
    }

    public long getRoundsWon() {
        return roundsWon;
    }

    public void setRoundsWon(long roundsWon) {
        this.roundsWon = roundsWon;
    }

    public long getRoundsLost() {
        return roundsLost;
    }

    public void setRoundsLost(long roundsLost) {
        this.roundsLost = roundsLost;
    }
}
