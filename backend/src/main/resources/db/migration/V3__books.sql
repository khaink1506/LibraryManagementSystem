-- title/author keep the default accent-insensitive collation on purpose: searching "van hoc" should find "Văn học"
CREATE TABLE books (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    isbn             CHAR(13)      NULL,     -- canonical ISBN-13 (see Isbn.normalize), optional
    title            VARCHAR(255)  NOT NULL,
    author           VARCHAR(255)  NOT NULL,
    publisher        VARCHAR(255)  NULL,
    published_year   INT           NULL,
    language         VARCHAR(50)   NULL,
    description      VARCHAR(4000) NULL,
    cover_url        VARCHAR(500)  NULL,
    total_copies     INT           NOT NULL,
    available_copies INT           NOT NULL,
    on_hold_copies   INT           NOT NULL DEFAULT 0,
    active           BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at       DATETIME(6)   NOT NULL,
    updated_at       DATETIME(6)   NOT NULL,
    CONSTRAINT uk_books_isbn UNIQUE (isbn),
    -- last line of defence: even a buggy UPDATE cannot make stock negative or exceed the total
    CONSTRAINT ck_books_copies CHECK (available_copies >= 0 AND on_hold_copies >= 0
        AND available_copies + on_hold_copies <= total_copies)
);

CREATE TABLE book_genres (
    book_id  BIGINT NOT NULL,
    genre_id BIGINT NOT NULL,
    PRIMARY KEY (book_id, genre_id),
    CONSTRAINT fk_book_genres_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
    -- a genre that still has books cannot be deleted
    CONSTRAINT fk_book_genres_genre FOREIGN KEY (genre_id) REFERENCES genres (id) ON DELETE RESTRICT
);
