-- who changed a book's number of copies, and when; written with the change itself (from V17 on)
CREATE TABLE book_inventory_events (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    book_id    BIGINT      NOT NULL,
    changed_by BIGINT      NULL,
    from_total INT         NOT NULL,
    to_total   INT         NOT NULL,
    reason     ENUM ('CREATED', 'ADJUSTED') NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_book_inventory_events_book FOREIGN KEY (book_id) REFERENCES books (id),
    CONSTRAINT fk_book_inventory_events_user FOREIGN KEY (changed_by) REFERENCES users (id),
    INDEX ix_book_inventory_events_book (book_id, created_at)
);
