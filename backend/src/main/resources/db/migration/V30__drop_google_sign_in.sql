-- Google sign-in was never built (only a "coming soon" button), so the column linking an account to Google goes.
-- Every account now signs in with a password, so password_hash can no longer be empty (no row has it NULL).
ALTER TABLE users
    DROP INDEX uk_users_google_sub,
    DROP COLUMN google_sub,
    MODIFY password_hash VARCHAR(100) NOT NULL;
