-- "overdue" is not a stored status: it is status = 'ACTIVE' AND due_date < today, so it can never be stale
CREATE TABLE loans (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id        BIGINT      NOT NULL,
    book_id        BIGINT      NOT NULL,
    reservation_id BIGINT      NULL,  -- the hold this loan came from; NULL for a walk-in loan
    issued_by      BIGINT      NOT NULL,
    returned_to    BIGINT      NULL,
    borrowed_at    DATETIME(6) NOT NULL,
    due_date       DATE        NOT NULL, -- a calendar day in the library's time zone
    returned_at    DATETIME(6) NULL,
    renew_count    INT         NOT NULL DEFAULT 0,
    status         ENUM ('ACTIVE', 'RETURNED') NOT NULL,
    version        BIGINT      NOT NULL DEFAULT 0,
    CONSTRAINT uk_loans_reservation UNIQUE (reservation_id),
    CONSTRAINT ck_loans_renew_count CHECK (renew_count >= 0),
    CONSTRAINT fk_loans_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_loans_book FOREIGN KEY (book_id) REFERENCES books (id),
    CONSTRAINT fk_loans_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id),
    CONSTRAINT fk_loans_issued_by FOREIGN KEY (issued_by) REFERENCES users (id),
    CONSTRAINT fk_loans_returned_to FOREIGN KEY (returned_to) REFERENCES users (id),
    INDEX ix_loans_user (user_id, status, due_date),
    INDEX ix_loans_book (book_id, status)
);
