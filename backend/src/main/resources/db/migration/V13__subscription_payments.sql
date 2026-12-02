-- Readers buying or renewing a plan themselves, through the same simulated gateway as fine payments.
-- billing PERIOD = one plan period at the plan price; YEAR = 12 periods at 20% off. FAILED attempts are kept too.
CREATE TABLE subscription_payments (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT       NOT NULL,
    plan_id      BIGINT       NOT NULL,
    code         VARCHAR(32)  NOT NULL,
    billing      ENUM ('PERIOD', 'YEAR') NOT NULL,
    periods      INT          NOT NULL,
    method       ENUM ('CARD', 'EWALLET', 'BANK') NOT NULL,
    amount_minor BIGINT       NOT NULL,
    status       ENUM ('SUCCEEDED', 'FAILED') NOT NULL,
    card_last4   CHAR(4)      NULL,
    created_at   DATETIME(6)  NOT NULL,
    CONSTRAINT uk_subscription_payments_code UNIQUE (code),
    -- >= 0: an admin may create a non-default plan priced 0đ
    CONSTRAINT ck_subscription_payments_amount CHECK (amount_minor >= 0 AND periods > 0),
    CONSTRAINT fk_subscription_payments_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_subscription_payments_plan FOREIGN KEY (plan_id) REFERENCES subscription_plans (id),
    INDEX ix_subscription_payments_user (user_id, created_at)
);
