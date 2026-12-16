-- Readers no longer pay fines online; staff record cash or transfers at the desk, which never carry a card.
-- Past online payments stay (with their method and status) as the record of why those fines are paid;
-- only the card's last 4 digits, which nothing reads any more, are dropped.
ALTER TABLE fine_payments DROP COLUMN card_last4;
