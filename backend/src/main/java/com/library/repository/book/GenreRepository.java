package com.library.repository.book;

import java.util.List;

import com.library.entity.Genre;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface GenreRepository extends JpaRepository<Genre, Long> {

	boolean existsByParentId(Long parentId);

	// SELECT ... FOR UPDATE on every row: concurrent moves wait for each other, so two moves cannot form a cycle together
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select g from Genre g")
	List<Genre> findAllForUpdate();

	// [genre_id, book_id] for every active book: the tree counts books per genre subtree from these pairs
	@Query(nativeQuery = true, value = """
			select bg.genre_id, bg.book_id from book_genres bg
			join books b on b.id = bg.book_id where b.active = true""")
	List<Object[]> findActiveBookGenrePairs();

}
