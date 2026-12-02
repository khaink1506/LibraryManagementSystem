-- fine settings live in the single policy row so admins can change them without a deploy (amounts in VND)
ALTER TABLE library_policy
    ADD COLUMN fine_per_day_minor           BIGINT NOT NULL DEFAULT 5000,
    ADD COLUMN fine_grace_days              INT    NOT NULL DEFAULT 0,
    ADD COLUMN fine_cap_minor               BIGINT NOT NULL DEFAULT 100000,
    ADD COLUMN borrow_block_threshold_minor BIGINT NOT NULL DEFAULT 50000,
    ADD CONSTRAINT ck_library_policy_fine CHECK (fine_per_day_minor >= 0 AND fine_grace_days >= 0
        AND fine_cap_minor >= 0 AND borrow_block_threshold_minor >= 0);

-- one fine per late return; the rate is copied from the policy at that moment so later policy edits never change it
CREATE TABLE fines (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    loan_id            BIGINT        NOT NULL,
    user_id            BIGINT        NOT NULL,
    overdue_days       INT           NOT NULL,
    rate_per_day_minor BIGINT        NOT NULL,
    amount_minor       BIGINT        NOT NULL,
    status             ENUM ('UNPAID', 'WAIVED') NOT NULL,
    waived_by          BIGINT        NULL,
    waived_at          DATETIME(6)   NULL,
    waive_reason       VARCHAR(500)  NULL,
    created_at         DATETIME(6)   NOT NULL,
    version            BIGINT        NOT NULL DEFAULT 0,
    CONSTRAINT uk_fines_loan UNIQUE (loan_id),
    CONSTRAINT ck_fines_amount CHECK (amount_minor > 0 AND overdue_days > 0),
    CONSTRAINT fk_fines_loan FOREIGN KEY (loan_id) REFERENCES loans (id),
    CONSTRAINT fk_fines_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_fines_waived_by FOREIGN KEY (waived_by) REFERENCES users (id),
    INDEX ix_fines_user (user_id, status),
    INDEX ix_fines_status (status, created_at)
);
