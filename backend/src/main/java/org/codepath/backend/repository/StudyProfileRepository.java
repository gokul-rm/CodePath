package org.codepath.backend.repository;

import org.codepath.backend.entity.StudyProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface StudyProfileRepository extends JpaRepository<StudyProfile,Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<StudyProfile> findByUserId(Long userId);
}
