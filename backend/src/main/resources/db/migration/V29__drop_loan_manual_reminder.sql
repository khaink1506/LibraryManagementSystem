-- The admin "Nhắc trả" button is removed (it only stamped this date; the automatic reminder emails replace it).
-- loan_email_reminders, used by those emails, stays.
ALTER TABLE loans DROP COLUMN last_reminded_at;
