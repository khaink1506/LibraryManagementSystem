-- one row per reminder email queued; the primary key is what stops a second email for the same loan, kind and day.
-- DUE_SOON keys on the due date (a renewed loan gets a new reminder), OVERDUE on the day it was sent (one per day).
CREATE TABLE loan_email_reminders (
    loan_id       BIGINT                       NOT NULL,
    kind          ENUM ('DUE_SOON', 'OVERDUE') NOT NULL,
    reminder_date DATE                         NOT NULL,
    created_at    DATETIME(6)                  NOT NULL,
    PRIMARY KEY (loan_id, kind, reminder_date),
    CONSTRAINT fk_loan_email_reminders_loan FOREIGN KEY (loan_id) REFERENCES loans (id)
);
