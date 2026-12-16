package org.codepath.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Getter @Setter
@Entity @Table(name = "reviews")
public class Review {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;
    @Column(name = "problem_id")
    private Long problemId;
    @Column(name = "topic")
    private String topic;
    @Column(name = "outcome")
    private String outcome;
    @Column(name = "study_day")
    private LocalDate day;
    @Column(name = "hints")
    private int hints;
    @Column(name = "confidence")
    private int confidence;
    @Column(name = "seconds")
    private int seconds;
}
