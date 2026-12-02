-- "Helpful" votes on reviews: one per reader per review (the primary key enforces it)
CREATE TABLE review_votes (
    review_id  BIGINT      NOT NULL,
    user_id    BIGINT      NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (review_id, user_id),
    CONSTRAINT fk_review_votes_review FOREIGN KEY (review_id) REFERENCES reviews (id) ON DELETE CASCADE,
    CONSTRAINT fk_review_votes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- kept in step with review_votes, so "most helpful first" can sort without counting votes per page
ALTER TABLE reviews ADD COLUMN helpful_count INT NOT NULL DEFAULT 0;
