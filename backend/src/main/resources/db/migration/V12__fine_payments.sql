-- Readers can now pay fines (through a simulated gateway). A fine is PAID once paid_minor reaches amount_minor;
-- an UNPAID fine with paid_minor > 0 is "partially paid". What is still owed = amount_minor - paid_minor.
ALTER TABLE fines
    MODIFY status ENUM ('UNPAID', 'PAID', 'WAIVED') NOT NULL,
    ADD COLUMN paid_minor BIGINT NOT NULL DEFAULT 0 AFTER amount_minor,
    ADD CONSTRAINT ck_fines_paid CHECK (paid_minor >= 0 AND paid_minor <= amount_minor);

-- one checkout attempt; FAILED attempts are kept so the reader sees them in the history
CREATE TABLE fine_payments (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT       NOT NULL,
    code         VARCHAR(32)  NOT NULL,
    method       ENUM ('CARD', 'EWALLET', 'BANK') NOT NULL,
    amount_minor BIGINT       NOT NULL,
    status       ENUM ('SUCCEEDED', 'FAILED') NOT NULL,
    card_last4   CHAR(4)      NULL,
    created_at   DATETIME(6)  NOT NULL,
    CONSTRAINT uk_fine_payments_code UNIQUE (code),
    CONSTRAINT ck_fine_payments_amount CHECK (amount_minor > 0),
    CONSTRAINT fk_fine_payments_user FOREIGN KEY (user_id) REFERENCES users (id),
    INDEX ix_fine_payments_user (user_id, created_at)
);

-- how a successful payment was split over the fines it paid (oldest fine first)
CREATE TABLE fine_payment_items (
    payment_id   BIGINT NOT NULL,
    fine_id      BIGINT NOT NULL,
    amount_minor BIGINT NOT NULL,
    PRIMARY KEY (payment_id, fine_id),
    CONSTRAINT ck_fine_payment_items_amount CHECK (amount_minor > 0),
    CONSTRAINT fk_fine_payment_items_payment FOREIGN KEY (payment_id) REFERENCES fine_payments (id) ON DELETE CASCADE,
    CONSTRAINT fk_fine_payment_items_fine FOREIGN KEY (fine_id) REFERENCES fines (id)
);
