package org.codepath.backend.controller;

import org.codepath.backend.dto.Requests.*;
import org.codepath.backend.service.*;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import java.security.Principal;

@RestController @RequestMapping("/api/tests") @RequiredArgsConstructor
public class AssessmentController {
    private final UserService users;
    private final AssessmentService service;
    @PostMapping("/start") public AssessmentService.Session start(Principal p,@Valid @RequestBody Start r){
        return service.start(users.find(p.getName()),r.kind());
    }
    @PostMapping("/{id}/submit") public AssessmentService.Grade submit(Principal p,@PathVariable Long id,@Valid @RequestBody Submit r){
        return service.grade(users.find(p.getName()),id,r);
    }
}
