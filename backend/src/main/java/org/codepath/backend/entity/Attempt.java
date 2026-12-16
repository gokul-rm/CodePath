package org.codepath.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Getter @Setter
@Entity @Table(name = "attempts")
public class Attempt {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;
    @Column(name = "kind")
    private String kind;
    @Column(name = "topic")
    private String topic;
    @Column(name = "exercise")
    private String exercise;
    @Column(name = "language")
    private String language;
    @JsonIgnore @Column(name = "submission", columnDefinition = "TEXT")
    private String submission;
    @Column(name = "study_day")
    private LocalDate day;
    @Column(name = "score")
    private int score;
    @Column(name = "total")
    private int total;
    @Column(name = "seconds")
    private int seconds;
    @Column(name = "started")
    private Instant started;
    @Column(name = "finished")
    private boolean finished;
}
