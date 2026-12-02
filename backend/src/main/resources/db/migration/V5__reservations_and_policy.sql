-- exactly one row (id = 1); fine rules are added to it by the fines migration
CREATE TABLE library_policy (
    id               TINYINT     NOT NULL PRIMARY KEY,
    hold_period_days INT         NOT NULL,
    updated_at       DATETIME(6) NOT NULL,
    updated_by       BIGINT      NULL,
    CONSTRAINT ck_library_policy_single_row CHECK (id = 1),
    CONSTRAINT ck_library_policy_hold CHECK (hold_period_days BETWEEN 1 AND 30),
    CONSTRAINT fk_library_policy_updated_by FOREIGN KEY (updated_by) REFERENCES users (id)
);

INSERT INTO library_policy (id, hold_period_days, updated_at) VALUES (1, 3, NOW(6));

CREATE TABLE reservations (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT      NOT NULL,
    book_id         BIGINT      NOT NULL,
    status          ENUM ('WAITING', 'READY', 'FULFILLED', 'CANCELLED', 'EXPIRED') NOT NULL,
    queued_at       DATETIME(6) NOT NULL, -- FIFO order (ties broken by id)
    ready_at        DATETIME(6) NULL,
    hold_expires_at DATETIME(6) NULL,
    closed_at       DATETIME(6) NULL,
    version         BIGINT      NOT NULL DEFAULT 0,
    -- at most one open (WAITING/READY) reservation per user and book, enforced by the DB
    open_key        VARCHAR(41) AS (IF(status IN ('WAITING', 'READY'), CONCAT(user_id, ':', book_id), NULL)) STORED,
    CONSTRAINT uk_reservations_open UNIQUE (open_key),
    CONSTRAINT fk_reservations_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_reservations_book FOREIGN KEY (book_id) REFERENCES books (id),
    INDEX ix_reservations_queue (book_id, status, queued_at),
    INDEX ix_reservations_user (user_id, status),
    INDEX ix_reservations_hold_expiry (status, hold_expires_at)
);
