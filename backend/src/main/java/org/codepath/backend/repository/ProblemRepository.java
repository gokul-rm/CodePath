package org.codepath.backend.repository;

import java.util.*;
import org.codepath.backend.entity.Problem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

public interface ProblemRepository extends JpaRepository<Problem, Long> {
    List<Problem> findByUserIdOrderByIdDesc(Long userId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Problem> findByIdAndUserId(Long id, Long userId);
}
