
package com.khmercardarena.khmercardarena.auth;

import com.khmercardarena.khmercardarena.auth.dto.RegisterRequest;
import com.khmercardarena.khmercardarena.auth.dto.RegisterResponse;
import com.khmercardarena.khmercardarena.auth.dto.LoginRequest;
import com.khmercardarena.khmercardarena.auth.dto.LoginResponse;
import com.khmercardarena.khmercardarena.security.JwtService;
import com.khmercardarena.khmercardarena.user.User;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;

    public AuthController(
            AuthService authService,
            JwtService jwtService) {

        this.authService = authService;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisterResponse register(
            @Valid @RequestBody RegisterRequest request) {

        User user = authService.register(request);

        return new RegisterResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getDisplayName(),
                "Account registered successfully!");
    }

    @PostMapping("/login")
    public LoginResponse login(
            @Valid @RequestBody LoginRequest request) {

        User user = authService.login(request);

        String token = jwtService.generateToken(
                user.getUsername());

        return new LoginResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getDisplayName(),
                token,
                "Login successful!");
    }
}
