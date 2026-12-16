-- Reservations / holds are out of scope. A copy is now either on the shelf or lent out.

-- 1. copies held for a reader go back on the shelf, so no copy is lost
UPDATE books SET available_copies = available_copies + on_hold_copies WHERE on_hold_copies > 0;

-- 2. the stock check names on_hold_copies: replace it before the column can go
ALTER TABLE books DROP CHECK ck_books_copies;
ALTER TABLE books
    DROP COLUMN on_hold_copies,
    ADD CONSTRAINT ck_books_copies CHECK (available_copies >= 0 AND available_copies <= total_copies);

-- 3. loans point at the hold they came from: drop that link before the table
ALTER TABLE loans DROP FOREIGN KEY fk_loans_reservation;
ALTER TABLE loans
    DROP INDEX uk_loans_reservation,
    DROP COLUMN reservation_id;

DROP TABLE reservations;

-- 4. settings that only applied to holds
ALTER TABLE library_policy DROP CHECK ck_library_policy_hold;
ALTER TABLE library_policy DROP COLUMN hold_period_days;
ALTER TABLE users DROP COLUMN notify_reservation_ready;
