-- optional contact number given at sign-up
ALTER TABLE users ADD COLUMN phone VARCHAR(20) NULL AFTER full_name;

-- FALSE = "remember me" was unticked: the cookie is a browser-session cookie, and stays one after each refresh.
-- Existing sessions were issued as persistent cookies, hence DEFAULT TRUE.
ALTER TABLE refresh_tokens ADD COLUMN persistent BOOLEAN NOT NULL DEFAULT TRUE AFTER expires_at;
