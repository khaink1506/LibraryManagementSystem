CREATE TABLE subscription_plans (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    code                    VARCHAR(30)   NOT NULL,
    name                    VARCHAR(100)  NOT NULL,
    description             VARCHAR(1000) NULL,
    price_minor             BIGINT        NOT NULL DEFAULT 0, -- VND, display only (no payment module)
    duration_days           INT           NULL,               -- NULL = never expires (the default plan)
    max_active_loans        INT           NOT NULL,
    loan_period_days        INT           NOT NULL,
    max_renewals            INT           NOT NULL,
    max_active_reservations INT           NOT NULL,
    is_default              BOOLEAN       NOT NULL DEFAULT FALSE,
    active                  BOOLEAN       NOT NULL DEFAULT TRUE,
    -- UNIQUE ignores NULLs: at most one row can have is_default = TRUE
    default_flag            TINYINT AS (IF(is_default, 1, NULL)) STORED,
    created_at              DATETIME(6)   NOT NULL,
    updated_at              DATETIME(6)   NOT NULL,
    CONSTRAINT uk_subscription_plans_code UNIQUE (code),
    CONSTRAINT uk_subscription_plans_default UNIQUE (default_flag),
    CONSTRAINT ck_subscription_plans_limits CHECK (price_minor >= 0 AND max_active_loans >= 0 AND loan_period_days > 0
        AND max_renewals >= 0 AND max_active_reservations >= 0 AND (duration_days IS NULL OR duration_days > 0))
);

INSERT INTO subscription_plans (code, name, description, duration_days, max_active_loans, loan_period_days, max_renewals,
                                max_active_reservations, is_default, created_at, updated_at)
VALUES ('FREE', 'Miễn phí', 'Gói mặc định cho mọi thành viên', NULL, 2, 14, 1, 2, TRUE, NOW(6), NOW(6));

CREATE TABLE subscriptions (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id        BIGINT      NOT NULL,
    plan_id        BIGINT      NOT NULL,
    status         ENUM ('ACTIVE', 'EXPIRED', 'CANCELLED') NOT NULL,
    starts_at      DATETIME(6) NOT NULL,
    ends_at        DATETIME(6) NULL,
    assigned_by    BIGINT      NULL, -- admin who assigned it; NULL for the automatic FREE plan
    -- MySQL has no partial unique index: this makes the DB guarantee at most one ACTIVE subscription per user
    active_user_id BIGINT AS (IF(status = 'ACTIVE', user_id, NULL)) STORED,
    created_at     DATETIME(6) NOT NULL,
    updated_at     DATETIME(6) NOT NULL,
    CONSTRAINT uk_subscriptions_active_user UNIQUE (active_user_id),
    -- RESTRICT, not CASCADE: MySQL forbids CASCADE on a column used by a stored generated column
    CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_subscriptions_plan FOREIGN KEY (plan_id) REFERENCES subscription_plans (id),
    CONSTRAINT fk_subscriptions_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id),
    INDEX ix_subscriptions_user (user_id, status)
);

-- users registered before this migration get the default plan too
INSERT INTO subscriptions (user_id, plan_id, status, starts_at, created_at, updated_at)
SELECT u.id, p.id, 'ACTIVE', NOW(6), NOW(6), NOW(6)
FROM users u
         JOIN subscription_plans p ON p.is_default;
