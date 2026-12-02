-- email uniqueness is case-insensitive because the default collation utf8mb4_0900_ai_ci is case-insensitive
CREATE TABLE users (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(100) NULL,
    full_name     VARCHAR(150) NOT NULL,
    role          ENUM ('MEMBER', 'LIBRARIAN', 'ADMIN') NOT NULL DEFAULT 'MEMBER',
    google_sub    VARCHAR(64)  NULL,
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL,
    updated_at    DATETIME(6)  NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT uk_users_google_sub UNIQUE (google_sub)
);

-- only the SHA-256 hex of the token is stored; the raw token lives in the user's HttpOnly cookie
CREATE TABLE refresh_tokens (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT      NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    revoked_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_refresh_tokens_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
