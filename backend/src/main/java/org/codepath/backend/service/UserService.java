package org.codepath.backend.service;

import lombok.RequiredArgsConstructor;
import org.codepath.backend.entity.User;
import org.codepath.backend.dto.Requests.*;
import org.codepath.backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import java.time.*;
import java.util.*;
import java.nio.charset.StandardCharsets;

@Service @RequiredArgsConstructor
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwt;
    private final Clock clock;

    public User find(String email) {
        return users.findByEmail(email.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED, "Check your email and password."));
    }
    public record Auth(String token) {}
    private Auth session(User user) {
        var now = clock.instant();
        var claims = JwtClaimsSet.builder().subject(user.getEmail()).issuer("codepath")
                .issuedAt(now).expiresAt(now.plus(Duration.ofHours(8)))
                .claim("ver", String.valueOf(user.getTokenVersion())).build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        return new Auth(jwt.encode(JwtEncoderParameters.from(header, claims)).getTokenValue());
    }
    @Transactional
    public Auth register(Register input) {
        String email = input.email().trim().toLowerCase(Locale.ROOT);
        if (users.findByEmail(email).isPresent()) throw new ResponseStatusException(CONFLICT, "Email already registered.");
        if (input.password().getBytes(StandardCharsets.UTF_8).length > 72 || input.password().isBlank())
            throw new ResponseStatusException(BAD_REQUEST, "Use a nonblank password up to 72 bytes.");
        var user = new User();
        user.setEmail(email);
        user.setFullName(input.fullName().trim());
        user.setWeeklyGoal(5);
        user.setPasswordHash(encoder.encode(input.password()));
        return session(users.save(user));
    }
    public Auth login(Login input) {
        var user = find(input.email());
        if (input.password().getBytes(StandardCharsets.UTF_8).length > 72 || !encoder.matches(input.password(), user.getPasswordHash()))
            throw new ResponseStatusException(UNAUTHORIZED, "Check your email and password.");
        return session(user);
    }
    @Transactional
    public User update(String email, Profile p) {
        var u = find(email);
        u.setFullName(p.fullName().trim()); u.setCompany(p.company()); u.setTargetDate(p.targetDate());
        u.setWeeklyGoal(p.weeklyGoal()); u.setProjects(p.projects()); u.setFocus(p.focus()); u.setSource(p.source());
        return u;
    }
    @Transactional public void logout(String email) {
        var user = find(email);
        user.setTokenVersion(user.getTokenVersion() + 1);
    }
}
