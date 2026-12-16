-- The wishlist is out of scope. Nothing references wishlist_items, so it is dropped on its own
-- (its foreign keys to users and books go with it).
DROP TABLE wishlist_items;
