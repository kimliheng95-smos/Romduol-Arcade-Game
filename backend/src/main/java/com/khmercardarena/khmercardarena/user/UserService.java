
package com.khmercardarena.khmercardarena.user;

import org.springframework.stereotype.Service;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUserByUsername(String username) {

        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found!"));
    }

    @Transactional
    public User updateProfile(String username, UpdateProfileRequest request) {

        User user = getUserByUsername(username);

        if (!user.getEmail().equals(request.getEmail())) {

            if (userRepository.findByEmail(request.getEmail()).isPresent()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Email already exists!");
            }
        }

        user.setDisplayName(request.getDisplayName());
        user.setEmail(request.getEmail());

        return userRepository.save(user);
    }

}
