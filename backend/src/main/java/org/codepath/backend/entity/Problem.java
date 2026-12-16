package org.codepath.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Getter @Setter
@Entity @Table(name = "problems")
public class Problem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;
    @Column(name = "title")
    private String title;
    @Column(name = "url", columnDefinition = "TEXT")
    private String url;
    @Column(name = "topic")
    private String topic;
    @Column(name = "pattern")
    private String pattern;
    @Column(name = "difficulty")
    private String difficulty;
    @Column(name = "language")
    private String language;
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;
    @Column(name = "approach", columnDefinition = "TEXT")
    private String approach;
    @Column(name = "time_complexity")
    private String timeComplexity;
    @Column(name = "space_complexity")
    private String spaceComplexity;
    @Column(name = "solved_on")
    private LocalDate solvedOn;
    @Column(name = "next_review")
    private LocalDate nextReview;
    @Column(name = "stage")
    private int stage;
    @Column(name = "bookmarked")
    private boolean bookmarked;
}
