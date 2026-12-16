-- Reviews are out of scope: drop the review tables (children first, they reference reviews) and the rating
-- columns that were kept in step with them.
DROP TABLE review_reports;
DROP TABLE review_votes;
DROP TABLE reviews;

ALTER TABLE books
    DROP COLUMN avg_rating,
    DROP COLUMN review_count;
