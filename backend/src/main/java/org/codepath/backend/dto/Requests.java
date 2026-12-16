package org.codepath.backend.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;

public final class Requests {
    private Requests() {}
    public record Register(@NotBlank @Size(max=70) String fullName, @Email @NotBlank @Size(max=200) String email,
                           @NotNull @Size(min=8,max=72) String password) {}
    public record Login(@NotBlank @Email String email, @NotBlank @Size(max=72) String password) {}
    public record Profile(@NotBlank @Size(max=70) String fullName, @Size(max=80) String company,
                          LocalDate targetDate, @Min(1) @Max(50) int weeklyGoal, @Min(0) @Max(15) int projects,
                          @Size(max=80) String focus, @Size(max=1000) @Pattern(regexp="https://.+|") String source) {}
    public record Link(@NotBlank @Pattern(regexp="[A-Za-z0-9_-]{1,40}") String leetcodeUsername) {}
    public record Entry(@NotBlank @Size(max=140) String title, @Size(max=1000) @Pattern(regexp="https?://.+|") String url,
                        @NotBlank @Size(max=60) String topic, @Size(max=100) String pattern,
                        @NotNull @Pattern(regexp="Easy|Medium|Hard") String difficulty, @Size(max=60) String language,
                        @NotNull LocalDate solvedOn, @Size(max=8000) String notes, @Size(max=8000) String approach,
                        @Size(max=100) String timeComplexity, @Size(max=100) String spaceComplexity, boolean bookmarked) {}
    public record Recall(@NotNull @Pattern(regexp="Remembered|Partial|Hinted|Forgotten") String outcome, @Min(0) @Max(99) int hints,
                         @Min(1) @Max(5) int confidence, @Min(0) @Max(86400) int seconds) {}
    public record Start(@NotNull @Pattern(regexp="SQL|OOP|Mock|Daily|Java|DSA|Systems") String kind) {}
    public record Submit(@Size(max=20) List<@NotNull Integer> answers, @Size(max=18000) String code,
                         @Size(max=20) String language) {}
}
