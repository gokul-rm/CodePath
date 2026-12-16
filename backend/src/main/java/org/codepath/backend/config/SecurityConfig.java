package org.codepath.backend.config;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.codepath.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.time.*;
import java.util.Base64;

@Configuration
public class SecurityConfig {
    @Bean Clock studyClock(@Value("${codepath.zone}") String zone) { return Clock.system(ZoneId.of(zone)); }
    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(12); }
    @Bean SecretKey signingKey(@Value("${codepath.secret}") String secret) {
        var bytes = Base64.getDecoder().decode(secret);
        if (bytes.length < 32) throw new IllegalArgumentException("JWT_SECRET requires 32 random bytes or more.");
        return new SecretKeySpec(bytes, "HmacSHA256");
    }
    @Bean JwtEncoder encoder(SecretKey key) { return new NimbusJwtEncoder(new ImmutableSecret<>(key)); }
    @Bean JwtDecoder decoder(SecretKey key, UserRepository users) {
        var decoder = NimbusJwtDecoder.withSecretKey(key).build();
        OAuth2TokenValidator<Jwt> signedIn = jwt -> users.findByEmail(jwt.getSubject())
                .filter(u -> String.valueOf(u.getTokenVersion()).equals(jwt.getClaimAsString("ver")))
                .map(u -> OAuth2TokenValidatorResult.success())
                .orElseGet(() -> OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token")));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer("codepath"), signedIn));
        return decoder;
    }
    @Bean SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        // This API only accepts an explicit bearer header. No authentication cookies.
        return http.csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(r -> r.requestMatchers("/", "/index.html", "/assets/**",
                        "/api/users/login", "/api/users/register", "/error").permitAll()
                        .anyRequest().authenticated())
                .oauth2ResourceServer(r -> r.jwt(j -> {})).build();
    }
}
