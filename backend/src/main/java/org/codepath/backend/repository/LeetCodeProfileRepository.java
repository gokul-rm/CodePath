package org.codepath.backend.repository;

import java.util.*;
import org.codepath.backend.entity.LeetCodeProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

public interface LeetCodeProfileRepository extends JpaRepository<LeetCodeProfile, Long> {
    Optional<LeetCodeProfile> findByUserId(Long userId);
}
