-- queue order, separate from queued_at so staff can move readers up or down without changing their reserved date.
-- Lower rank = nearer the head. Existing rows keep their FIFO order (ids grew with queued_at).
ALTER TABLE reservations
    ADD COLUMN queue_rank       BIGINT      NULL,
    -- last "Nhắc nhận sách" sent from the desk for a READY hold
    ADD COLUMN last_reminded_at DATETIME(6) NULL;

UPDATE reservations SET queue_rank = id;

ALTER TABLE reservations
    MODIFY COLUMN queue_rank BIGINT NOT NULL,
    DROP INDEX ix_reservations_queue,
    ADD INDEX ix_reservations_queue (book_id, status, queue_rank);
