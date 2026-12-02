-- "Báo khi có sách": the reader's notification bell lists the book while it has a copy on the shelf
ALTER TABLE wishlist_items ADD COLUMN notify_when_available BOOLEAN NOT NULL DEFAULT FALSE;
