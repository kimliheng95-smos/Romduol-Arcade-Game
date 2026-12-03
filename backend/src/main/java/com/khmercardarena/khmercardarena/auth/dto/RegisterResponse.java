
package com.khmercardarena.khmercardarena.auth.dto;

public class RegisterResponse {

    private Long id;
    private String username;
    private String email;
    private String displayName;
    private String message;

    public RegisterResponse(
            Long id,
            String username,
            String email,
            String displayName,
            String message) {

        this.id = id;
        this.username = username;
        this.email = email;
        this.displayName = displayName;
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

    public String getMessage() {
        return message;
    }
}
