package org.codepath.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Getter @Setter
@Entity @Table(name = "learners")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "full_name")
    private String fullName;
    @Column(name = "email")
    private String email;
    @JsonIgnore @Column(name = "password_hash")
    private String passwordHash;
    @Column(name = "company")
    private String company;
    @Column(name = "focus")
    private String focus;
    @Column(name = "focus_source", columnDefinition = "TEXT")
    private String source;
    @Column(name = "target_date")
    private LocalDate targetDate;
    @Column(name = "weekly_goal")
    private int weeklyGoal;
    @Column(name = "projects")
    private int projects;
    @JsonIgnore @Column(name = "token_version")
    private int tokenVersion;
}
