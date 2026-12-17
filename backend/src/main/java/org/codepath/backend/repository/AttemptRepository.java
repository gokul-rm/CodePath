package org.codepath.backend.repository;

import java.util.*;
import org.codepath.backend.entity.Attempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

public interface AttemptRepository extends JpaRepository<Attempt, Long> {
    List<Attempt> findByUserIdAndFinishedTrueOrderByIdDesc(Long userId);
    long countByUserIdAndKindAndFinishedTrue(Long userId, String kind);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Attempt> findByIdAndUserId(Long id, Long userId);
}
