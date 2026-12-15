package com.library.repository.book;

import java.util.List;

import com.library.entity.WishlistItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WishlistRepository extends JpaRepository<WishlistItem, Long> {

	List<WishlistItem> findByUserIdOrderByCreatedAtDesc(Long userId);

	// INSERT IGNORE also hides FK errors, so callers check that the book exists first
	@Modifying
	@Query(nativeQuery = true, value = "insert ignore into wishlist_items (user_id, book_id, created_at) values (:userId, :bookId, utc_timestamp(6))")
	int addIfAbsent(@Param("userId") Long userId, @Param("bookId") Long bookId);

	@Modifying
	@Query("delete from WishlistItem w where w.userId = :userId and w.bookId = :bookId")
	int deleteItem(@Param("userId") Long userId, @Param("bookId") Long bookId);

	@Modifying
	@Query("delete from WishlistItem w where w.userId = :userId")
	int deleteAllOfUser(@Param("userId") Long userId);

	// 0 = the book is not in this reader's wishlist
	@Modifying
	@Query(nativeQuery = true, value = "update wishlist_items set notify_when_available = :enabled where user_id = :userId and book_id = :bookId")
	int setNotify(@Param("userId") Long userId, @Param("bookId") Long bookId, @Param("enabled") boolean enabled);

}
