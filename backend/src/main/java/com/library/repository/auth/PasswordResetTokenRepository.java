package com.library.repository.auth;

import java.time.Instant;
import java.util.Optional;

import com.library.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

	Optional<PasswordResetToken> findByTokenHash(String tokenHash);

	// a link was sent to this user after `since` (the "one email per minute" limit)
	boolean existsByUserIdAndCreatedAtAfter(Long userId, Instant since);

	/**
	 * Marks the token used, if it still can be: 0 means already used, expired, or another request used it first.
	 * One conditional UPDATE, so two requests with the same link cannot both reset the password.
	 */
	@Modifying
	@Query("""
			update PasswordResetToken t set t.usedAt = :now
			where t.id = :id and t.usedAt is null and t.expiresAt > :now""")
	int use(@Param("id") Long id, @Param("now") Instant now);

	// every link of this user that still works stops working
	@Modifying
	@Query("update PasswordResetToken t set t.usedAt = :now where t.userId = :userId and t.usedAt is null")
	int invalidateAll(@Param("userId") Long userId, @Param("now") Instant now);

}
