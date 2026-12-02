-- profile page: address, avatar picture, and which reminders the notification bell shows
ALTER TABLE users
    ADD COLUMN address                  VARCHAR(255) NULL AFTER phone,
    -- random file name inside app.uploads.dir/avatars; the API serves it at /api/avatars/{file}
    ADD COLUMN avatar_file              VARCHAR(64)  NULL AFTER address,
    ADD COLUMN notify_due_reminders     BOOLEAN      NOT NULL DEFAULT TRUE,
    ADD COLUMN notify_reservation_ready BOOLEAN      NOT NULL DEFAULT TRUE;
