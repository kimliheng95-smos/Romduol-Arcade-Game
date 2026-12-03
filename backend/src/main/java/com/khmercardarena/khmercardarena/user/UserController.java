
package com.khmercardarena.khmercardarena.user;

import org.springframework.web.bind.annotation.*;
import java.util.List;
import org.springframework.security.core.Authentication;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserResponse> getAllUsers() {

        return userService.getAllUsers()
                .stream()
                .map(UserResponse::new)
                .toList();
    }

    @GetMapping("/me")
    public UserResponse getCurrentUser(Authentication authentication) {

        String username = authentication.getName();

        User user = userService.getUserByUsername(username);

        return new UserResponse(user);
    }

    @PutMapping("/me")
    public UserResponse updateCurrentUser(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request) {

        String username = authentication.getName();

        User user = userService.updateProfile(username, request);

        return new UserResponse(user);
    }
}
