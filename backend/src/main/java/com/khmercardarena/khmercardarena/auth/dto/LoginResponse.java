
package com.khmercardarena.khmercardarena.auth.dto;

public class LoginResponse {

    private Long id;
    private String username;
    private String email;
    private String displayName;
    private String token;
    private String tokenType;
    private String message;

    public LoginResponse(
            Long id,
            String username,
            String email,
            String displayName,
            String token,
            String message) {

        this.id = id;
        this.username = username;
        this.email = email;
        this.displayName = displayName;
        this.token = token;
        this.tokenType = "Bearer";
        this.message = message;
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

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
    }

    public String getMessage() {
        return message;
    }
}
