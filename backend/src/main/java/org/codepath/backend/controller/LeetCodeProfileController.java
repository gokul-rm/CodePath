package org.codepath.backend.controller;

import org.codepath.backend.dto.Requests.Link;
import org.codepath.backend.service.*;
import org.codepath.backend.entity.LeetCodeProfile;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;

@RestController @RequiredArgsConstructor @RequestMapping("/api/leetcode")
public class LeetCodeProfileController {
    private final LeetCodeApiService api;
    private final UserService users;
    @PostMapping("/connect") public LeetCodeProfile connect(Principal p,@Valid @RequestBody Link request) {
        return api.connect(users.find(p.getName()),request.leetcodeUsername());
    }
    @GetMapping("/profile") public LeetCodeProfile profile(Principal p) { return api.profile(users.find(p.getName())); }
}
