-- denormalized so the catalog shows ratings without aggregating reviews on every read;
-- always recomputed from the reviews table by one UPDATE (BookRepository.refreshRating)
ALTER TABLE books
    ADD COLUMN avg_rating   DECIMAL(3, 2) NOT NULL DEFAULT 0,
    ADD COLUMN review_count INT           NOT NULL DEFAULT 0;

CREATE TABLE reviews (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT        NOT NULL,
    book_id    BIGINT        NOT NULL,
    rating     TINYINT       NOT NULL,
    comment    VARCHAR(2000) NULL,
    created_at DATETIME(6)   NOT NULL,
    updated_at DATETIME(6)   NOT NULL,
    CONSTRAINT uk_reviews_user_book UNIQUE (user_id, book_id),
    CONSTRAINT ck_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_reviews_book FOREIGN KEY (book_id) REFERENCES books (id),
    INDEX ix_reviews_book (book_id, created_at)
);

CREATE TABLE wishlist_items (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT      NOT NULL,
    book_id    BIGINT      NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_wishlist_user_book UNIQUE (user_id, book_id),
    CONSTRAINT fk_wishlist_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_wishlist_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE
);
