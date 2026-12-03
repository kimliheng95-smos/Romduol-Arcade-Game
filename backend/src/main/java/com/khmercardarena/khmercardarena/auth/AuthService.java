
package com.khmercardarena.khmercardarena.auth;

import com.khmercardarena.khmercardarena.auth.dto.RegisterRequest;
import com.khmercardarena.khmercardarena.user.User;
import com.khmercardarena.khmercardarena.user.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import com.khmercardarena.khmercardarena.auth.dto.LoginRequest;
import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User login(LoginRequest request) {

        String identifier = request.getIdentifier();

        Optional<User> optionalUser = userRepository.findByUsername(identifier);

        if (optionalUser.isEmpty()) {
            optionalUser = userRepository.findByEmail(identifier);
        }

        if (optionalUser.isEmpty()) {
            throw new InvalidCredentialsException();
        }

        User user = optionalUser.get();

        boolean passwordMatch = passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash());

        if (!passwordMatch) {
            throw new InvalidCredentialsException();
        }

        return user;
    }

    public User register(RegisterRequest request) {

        if (userRepository.findByUsername(request.getUsername()).isPresent()) {
            throw new DuplicateUserException("Username already exists!");
        }

        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new DuplicateUserException("Email already exists!");
        }

        User user = new User();

        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());

        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword()));

        user.setDisplayName(request.getDisplayName());

        return userRepository.save(user);
    }

}
