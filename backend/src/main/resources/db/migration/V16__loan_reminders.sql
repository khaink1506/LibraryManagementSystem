-- "Nhắc trả" on the admin dashboard: the reader's notification bell shows the reminder for 7 days;
-- a loan can be reminded again only 24 hours later
ALTER TABLE loans ADD COLUMN last_reminded_at DATETIME(6) NULL;
