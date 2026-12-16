package org.codepath.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity @Getter @Setter
@Table(name="leetcode_study")
public class StudyProfile {
    @Id @Column(name="user_id")
    private Long userId;
    @Column(name="study_json",columnDefinition="LONGTEXT")
    private String studyJson;
}
