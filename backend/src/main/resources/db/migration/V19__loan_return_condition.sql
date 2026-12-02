-- the copy's state when it came back; NULL while the loan is active (and for loans returned before V19)
ALTER TABLE loans
    ADD COLUMN return_condition ENUM ('GOOD', 'DAMAGED', 'LOST') NULL;

-- a copy reported lost on return is written off the stock
ALTER TABLE book_inventory_events
    MODIFY COLUMN reason ENUM ('CREATED', 'ADJUSTED', 'LOST') NOT NULL;
