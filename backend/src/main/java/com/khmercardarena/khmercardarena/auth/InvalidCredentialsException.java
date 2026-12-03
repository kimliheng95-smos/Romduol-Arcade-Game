
package com.khmercardarena.khmercardarena.auth;

public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Invalid username/email or password!");
    }
}
