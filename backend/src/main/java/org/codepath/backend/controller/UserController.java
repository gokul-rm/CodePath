package org.codepath.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.codepath.backend.dto.Requests.*;
import org.codepath.backend.service.UserService;
import org.codepath.backend.entity.User;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;

@RestController @RequiredArgsConstructor
@RequestMapping("/api/users")
public class UserController {
    private final UserService users;
    @PostMapping("/register") public UserService.Auth register(@Valid @RequestBody Register r) { return users.register(r); }
    @PostMapping("/login") public UserService.Auth login(@Valid @RequestBody Login r) { return users.login(r); }
    @GetMapping("/profile") public User profile(Principal p) { return users.find(p.getName()); }
    @PutMapping("/profile") public User update(Principal p,@Valid @RequestBody Profile r) { return users.update(p.getName(), r); }
    @PostMapping("/logout") public void logout(Principal p) { users.logout(p.getName()); }
}
