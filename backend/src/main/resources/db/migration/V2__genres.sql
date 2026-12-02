CREATE TABLE genres (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    -- accent-sensitive, case-insensitive: Vietnamese "Mã" and "Ma" are different names, "Văn học" and "văn học" are not
    name       VARCHAR(100) COLLATE utf8mb4_0900_as_ci NOT NULL,
    parent_id  BIGINT NULL,
    -- UNIQUE ignores NULLs, so root genres (parent_id NULL) get key 0 to be unique among themselves too
    parent_key BIGINT AS (IFNULL(parent_id, 0)) STORED,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_genres_parent FOREIGN KEY (parent_id) REFERENCES genres (id) ON DELETE RESTRICT,
    CONSTRAINT uk_genres_parent_name UNIQUE (parent_key, name)
);
