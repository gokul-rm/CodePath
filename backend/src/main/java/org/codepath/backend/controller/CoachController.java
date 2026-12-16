package org.codepath.backend.controller;

import org.codepath.backend.service.*;
import org.codepath.backend.dto.Requests.Link;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Clock;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController @RequiredArgsConstructor @RequestMapping("/api/leetcode")
public class CoachController {
    private final UserService users;
    private final PublicProgress provider;
    private final StudySync sync;
    private final Clock clock;
    public record Connect(@NotBlank @Pattern(regexp="[A-Za-z0-9_-]{1,40}") String leetcodeUsername,
                          @NotBlank @Size(max=80) String company){}
    public record Open(@NotBlank @Pattern(regexp="[A-Za-z0-9_-]{1,40}") String leetcodeUsername,
                       @NotBlank @Pattern(regexp="[a-z0-9-]{1,180}") String slug){}
    @PostMapping("/analyze")
    public StudySync.Feed analyze(Principal principal,@Valid @RequestBody Connect input){
        var user=users.find(principal.getName());
        return sync.apply(user,provider.fetch(input.leetcodeUsername(),true),input.company(),true);
    }
    @PostMapping("/sync")
    public StudySync.Feed sync(Principal principal,@Valid @RequestBody Link input){
        var user=users.find(principal.getName());
        var saved=sync.current(user.getId());
        if(!StudySync.same(saved,input.leetcodeUsername()))throw new ResponseStatusException(CONFLICT,"Reconnect your profile.");

        boolean tracking=saved.visits().values().stream().anyMatch(v->v.day().equals(java.time.LocalDate.now(clock).toString()));
        boolean newVisit=saved.visits().values().stream().anyMatch(v->v.started()>=saved.checkedAt());
        if(!newVisit && clock.millis()-saved.checkedAt()<(tracking?3000:20000))return saved;
        return sync.apply(user,provider.fetch(saved.handle(),false,tracking),null,false);
    }
    @PostMapping("/open")
    public StudySync.Visit open(Principal principal,@Valid @RequestBody Open input){
        return sync.open(users.find(principal.getName()),input.leetcodeUsername(),input.slug());
    }
}
