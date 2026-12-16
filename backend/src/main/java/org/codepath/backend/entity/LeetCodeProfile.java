package org.codepath.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Getter @Setter
@Entity @Table(name = "leetcode_profiles")
public class LeetCodeProfile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @JsonIgnore
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;
    @Column(name = "leetcode_username")
    private String leetcodeUsername;
    @Column(name = "total_solved")
    private int totalSolved;
    @Column(name = "easy_solved")
    private int easySolved;
    @Column(name = "medium_solved")
    private int mediumSolved;
    @Column(name = "hard_solved")
    private int hardSolved;
    @Column(name = "synced")
    private Instant synced;
}
