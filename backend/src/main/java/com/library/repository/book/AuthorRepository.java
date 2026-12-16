package com.library.repository.book;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import com.library.entity.Author;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuthorRepository extends JpaRepository<Author, Long> {

	// compared by the column collation: "nguyen du" finds "Nguyễn Du"
	Optional<Author> findByName(String name);

	// pattern is an escaped LIKE pattern
	@Query("select a from Author a where a.name like :pattern escape '\\'")
	Page<Author> search(@Param("pattern") String pattern, Pageable pageable);

	// [authorId, number of books (hidden ones included)] for the authors among these ids that have any
	@Query("select aid, count(b) from Book b join b.authorIds aid where aid in :ids group by aid")
	List<Object[]> countBooks(@Param("ids") Collection<Long> ids);

	// [name, number of active books], most books first (catalog author filter); pattern is an escaped LIKE pattern
	@Query("""
			select a.name, count(b) from Book b join b.authorIds aid, Author a
			where a.id = aid and b.active = true and a.name like :pattern escape '\\'
			group by a.id, a.name order by count(b) desc, a.name""")
	List<Object[]> findWithActiveBooksPage(@Param("pattern") String pattern, Pageable page);

	default List<Object[]> findWithActiveBooks(String pattern) {
		return findWithActiveBooksPage(pattern, PageRequest.of(0, 20));
	}

	/**
	 * After a rename: rebuilds books.author (the display text) of this author's books from their author links.
	 * Cut at the column's 255 characters; the links themselves hold every author.
	 */
	@Modifying
	@Query(value = """
			UPDATE books b SET b.author = LEFT((
			    SELECT GROUP_CONCAT(a.name ORDER BY ba.sort_order SEPARATOR ', ')
			    FROM book_authors ba JOIN authors a ON a.id = ba.author_id WHERE ba.book_id = b.id), 255)
			WHERE b.id IN (SELECT ba.book_id FROM book_authors ba WHERE ba.author_id = :authorId)""", nativeQuery = true)
	int refreshBookAuthorText(@Param("authorId") Long authorId);

}
