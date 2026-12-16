package org.codepath.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.codepath.backend.dto.Requests.*;
import org.codepath.backend.entity.*;
import org.codepath.backend.service.*;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;

@RestController @RequiredArgsConstructor @RequestMapping("/api")
public class StudyController {
    private final StudyService study;
    private final UserService users;

    @GetMapping("/workspace") public StudyService.Workspace workspace(Principal p) { return study.workspace(users.find(p.getName())); }
    @GetMapping("/problems") public List<Problem> library(Principal p) { return workspace(p).problems(); }
    @PostMapping("/problems") public Problem add(Principal p,@Valid @RequestBody Entry entry) {
        return study.save(users.find(p.getName()),null,entry);
    }
    @PutMapping("/problems/{id}") public Problem edit(Principal p,@PathVariable Long id,@Valid @RequestBody Entry entry) {
        return study.save(users.find(p.getName()),id,entry);
    }
    public record Batch(@jakarta.validation.constraints.NotNull List<@jakarta.validation.constraints.NotNull @Valid Entry> entries) {}
    @PostMapping("/problems/import") public void upload(Principal p,@Valid @RequestBody Batch request) {
        study.batch(users.find(p.getName()),request.entries());
    }
    @DeleteMapping("/problems/{id}") public void remove(Principal p,@PathVariable Long id) {
        study.remove(users.find(p.getName()),id);
    }
    @PostMapping("/revisions/{id}/submit") public Review recall(Principal p,@PathVariable Long id,@Valid @RequestBody Recall request) {
        return study.review(users.find(p.getName()),id,request);
    }
}
