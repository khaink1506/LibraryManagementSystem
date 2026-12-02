-- admin moderation: a hidden review disappears from the book page and from its rating (avg, count, star chart)
ALTER TABLE reviews
    ADD COLUMN hidden      BOOLEAN      NOT NULL DEFAULT FALSE,
    ADD COLUMN hidden_at   DATETIME(6)  NULL,
    ADD COLUMN hidden_by   BIGINT       NULL,
    ADD COLUMN hide_reason VARCHAR(500) NULL,
    ADD CONSTRAINT fk_reviews_hidden_by FOREIGN KEY (hidden_by) REFERENCES users (id),
    ADD INDEX ix_reviews_moderation (hidden, created_at);

-- readers flag other readers' reviews; one report per reader per review (the primary key enforces it).
-- "Đã xem xét" (dismiss) deletes a review's reports; deleting the review deletes them too.
CREATE TABLE review_reports (
    review_id  BIGINT       NOT NULL,
    user_id    BIGINT       NOT NULL,
    reason     VARCHAR(300) NOT NULL,
    created_at DATETIME(6)  NOT NULL,
    PRIMARY KEY (review_id, user_id),
    CONSTRAINT fk_review_reports_review FOREIGN KEY (review_id) REFERENCES reviews (id) ON DELETE CASCADE,
    CONSTRAINT fk_review_reports_user FOREIGN KEY (user_id) REFERENCES users (id)
);
