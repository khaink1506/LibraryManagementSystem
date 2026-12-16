-- Authors as their own rows, linked to books in order. books.author stays: it is the display text ("A, B") that
-- search, lists and exports already read, and the app rewrites it from these links whenever they change.
-- name keeps the default accent- and case-insensitive collation, like books.author: "Nguyen Du" and "Nguyễn Du" are
-- one author, and searching "nguyen" finds both spellings.
CREATE TABLE authors (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(255) NOT NULL,
    created_at DATETIME(6)  NOT NULL,
    updated_at DATETIME(6)  NOT NULL,
    CONSTRAINT uk_authors_name UNIQUE (name)
);

CREATE TABLE book_authors (
    book_id    BIGINT NOT NULL,
    author_id  BIGINT NOT NULL,
    sort_order INT    NOT NULL, -- 0 = first author, as entered
    PRIMARY KEY (book_id, sort_order),
    CONSTRAINT uk_book_authors UNIQUE (book_id, author_id),
    CONSTRAINT fk_book_authors_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
    -- an author who still has books cannot be deleted
    CONSTRAINT fk_book_authors_author FOREIGN KEY (author_id) REFERENCES authors (id) ON DELETE RESTRICT,
    INDEX ix_book_authors_author (author_id)
);

-- Backfill from books.author, which held several names separated by "," (what the book form asked for) or ";".
-- The text is turned into a JSON array to split it: quotes and backslashes are escaped and control characters become
-- spaces first, so every name parses. Names are trimmed and empty pieces dropped.
CREATE TEMPORARY TABLE author_names AS
SELECT b.id AS book_id, t.ord, TRIM(t.name) AS name
FROM books b,
     JSON_TABLE(
         CONCAT('["', REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(b.author,
             '\\', '\\\\'), '"', '\\"'),
             CHAR(9 USING utf8mb4), ' '), CHAR(10 USING utf8mb4), ' '), CHAR(13 USING utf8mb4), ' '),
             ';', ','), ',', '","'), '"]'),
         '$[*]' COLUMNS (ord FOR ORDINALITY, name VARCHAR(255) PATH '$')) t
WHERE TRIM(t.name) <> '';

-- one row per distinct name (spellings equal under the collation share one row; the first one alphabetically is kept)
INSERT INTO authors (name, created_at, updated_at)
SELECT MIN(name), UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)
FROM author_names
GROUP BY name;

-- each book's authors in their original order; a name repeated within one book is linked once
INSERT INTO book_authors (book_id, author_id, sort_order)
SELECT n.book_id, a.id, ROW_NUMBER() OVER (PARTITION BY n.book_id ORDER BY MIN(n.ord)) - 1
FROM author_names n
JOIN authors a ON a.name = n.name
GROUP BY n.book_id, a.id;

DROP TEMPORARY TABLE author_names;
