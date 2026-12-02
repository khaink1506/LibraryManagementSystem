-- how many times each book was lent out, for "most popular" sorting in the catalog; incremented on each desk checkout
ALTER TABLE books ADD COLUMN loan_count INT NOT NULL DEFAULT 0;

UPDATE books b SET loan_count = (SELECT COUNT(*) FROM loans l WHERE l.book_id = b.id);
