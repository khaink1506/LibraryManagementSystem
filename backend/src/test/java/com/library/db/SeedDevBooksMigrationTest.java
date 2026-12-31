package com.library.db;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.junit.jupiter.api.io.TempDir;

/**
 * Runs the real migrations and the dev seed on a MySQL server. Skipped unless a server is given, and only ever touches
 * the database it creates itself: -Dseed.db.url=jdbc:mysql://127.0.0.1:3399 [-Dseed.db.user=root -Dseed.db.password=]
 */
@EnabledIfSystemProperty(named = "seed.db.url", matches = ".+")
class SeedDevBooksMigrationTest {

	private static final String SERVER = System.getProperty("seed.db.url");
	private static final String USER = System.getProperty("seed.db.user", "root");
	private static final String PASSWORD = System.getProperty("seed.db.password", "");
	private static final String MIGRATIONS = "classpath:db/migration";
	private static final String OLD_URL = "CONCAT('https://covers.openlibrary.org/b/isbn/', isbn, '-L.jpg?default=false')";
	private static final String GATSBY = "9780743273565";

	private final String schema = "seedtest_" + System.nanoTime();
	private Connection db;

	@BeforeEach
	void createSchema() throws SQLException {
		db = DriverManager.getConnection(SERVER + "/", USER, PASSWORD);
		run("CREATE DATABASE " + schema);
		db.setCatalog(schema);
	}

	@AfterEach
	void dropSchema() throws SQLException {
		run("DROP DATABASE " + schema);
		db.close();
	}

	@Test
	void freshDatabaseGetsLocalCovers() throws SQLException {
		migrate("classpath:db/seed");

		assertEquals(50, count("books"));
		assertEquals(50, one("SELECT COUNT(*) FROM books WHERE cover_url = CONCAT('/seed-covers/', isbn, '.jpg')"));
		assertEquals(50, count("book_inventory_events"));
		assertEquals(50, one("SELECT COUNT(DISTINCT book_id) FROM book_genres"));
	}

	@Test
	void oldDatabaseMovesOnlyUntouchedSeedCovers(@TempDir Path oldSeed) throws Exception {
		writeSeed(oldSeed, OLD_URL, "");
		migrate("filesystem:" + oldSeed);
		assertEquals(50, one("SELECT COUNT(*) FROM books WHERE cover_url LIKE 'https://covers.openlibrary.org/%'"));

		// covers an admin changed, which must survive
		List<String> changed = List.of(
				"9780061120084|'https://example.com/mine.jpg'",
				"9780451524935|'/api/covers/0123456789abcdef0123456789abcdef.png'",
				"9780141439518|NULL",
				"9780316769488|'https://covers.openlibrary.org/b/isbn/9780316769488-M.jpg'",
				"9780061122415|'https://covers.openlibrary.org/b/isbn/9780061122415-L.jpg'",
				// another book's old link: picked on purpose
				"9780060883287|'https://covers.openlibrary.org/b/isbn/" + GATSBY + "-L.jpg?default=false'");
		for (String row : changed) {
			String[] p = row.split("\\|");
			run("UPDATE books SET cover_url = " + p[1] + " WHERE isbn = '" + p[0] + "'");
		}
		// a book outside the seed that happens to use the same kind of link
		run("INSERT INTO books (isbn, title, author, cover_url, total_copies, available_copies, created_at, updated_at)"
				+ " VALUES ('9999999999999', 'Own', 'Me', 'https://covers.openlibrary.org/b/isbn/9999999999999-L.jpg"
				+ "?default=false', 1, 1, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))");
		// stock already on loan must not be reset
		run("UPDATE books SET available_copies = 1 WHERE isbn = '" + GATSBY + "'");
		run("UPDATE books SET updated_at = '2000-01-01'");
		List<String> others = otherTables();
		String untouched = "SELECT CONCAT_WS('|', isbn, cover_url, updated_at) FROM books"
				+ " WHERE cover_url IS NULL OR cover_url NOT LIKE '/seed-covers/%' ORDER BY isbn";
		List<String> before = rows("SELECT CONCAT_WS('|', isbn, cover_url, updated_at) FROM books WHERE isbn IN"
				+ " ('9780061120084','9780451524935','9780141439518','9780316769488','9780061122415','9780060883287',"
				+ "'9999999999999') ORDER BY isbn");

		migrate("classpath:db/seed");

		assertEquals(before, rows(untouched));
		assertEquals(44, one("SELECT COUNT(*) FROM books WHERE cover_url = CONCAT('/seed-covers/', isbn, '.jpg')"
				+ " AND updated_at > '2001-01-01'"));
		assertEquals(others, otherTables());
		assertEquals(1, one("SELECT available_copies FROM books WHERE isbn = '" + GATSBY + "'"));
	}

	@Test
	void seedRerunChangesNothing(@TempDir Path edited) throws Exception {
		migrate("classpath:db/seed");
		List<String> books = rows("SELECT CONCAT_WS('|', id, isbn, author, cover_url, updated_at) FROM books ORDER BY id");
		List<String> others = otherTables();

		writeSeed(edited, null, "\n-- checksum change\n");
		migrate("filesystem:" + edited);

		assertEquals(books, rows("SELECT CONCAT_WS('|', id, isbn, author, cover_url, updated_at) FROM books ORDER BY id"));
		assertEquals(others, otherTables());
	}

	/** A copy of the current seed: newBooksUrl replaces the cover of newly inserted books, suffix is appended. */
	private static void writeSeed(Path dir, String newBooksUrl, String suffix) throws IOException {
		String sql = Files.readString(Path.of("src/main/resources/db/seed/R__seed_dev_books.sql"), StandardCharsets.UTF_8);
		if (newBooksUrl != null) {
			String current = "CONCAT('/seed-covers/', isbn, '.jpg'),";
			assertTrue(sql.contains(current), "the seed no longer inserts " + current);
			sql = sql.replace(current, newBooksUrl + ",");
		}
		Files.writeString(dir.resolve("R__seed_dev_books.sql"), sql + suffix, StandardCharsets.UTF_8);
	}

	private void migrate(String seedLocation) {
		var result = Flyway.configure().dataSource(SERVER + "/" + schema, USER, PASSWORD)
				.locations(MIGRATIONS, seedLocation).load().migrate();
		assertTrue(result.success && result.migrationsExecuted > 0);
	}

	private List<String> otherTables() throws SQLException {
		List<String> counts = new ArrayList<>();
		for (String table : List.of("books", "authors", "genres", "book_authors", "book_genres", "book_inventory_events")) {
			counts.add(table + "=" + count(table));
		}
		return counts;
	}

	private long count(String table) throws SQLException {
		return one("SELECT COUNT(*) FROM " + table);
	}

	private long one(String sql) throws SQLException {
		return Long.parseLong(rows(sql).get(0));
	}

	private List<String> rows(String sql) throws SQLException {
		try (Statement statement = db.createStatement(); var result = statement.executeQuery(sql)) {
			List<String> rows = new ArrayList<>();
			while (result.next()) {
				rows.add(result.getString(1));
			}
			return rows;
		}
	}

	private void run(String sql) throws SQLException {
		try (Statement statement = db.createStatement()) {
			statement.execute(sql);
		}
	}
}
