-- staff can now record a fine payment received at the desk (cash or a bank transfer they confirmed)
ALTER TABLE fine_payments
    MODIFY COLUMN method ENUM ('CARD', 'EWALLET', 'BANK', 'CASH', 'TRANSFER') NOT NULL,
    -- the admin who recorded it; NULL = the reader paid online themselves
    ADD COLUMN recorded_by BIGINT       NULL,
    ADD COLUMN note        VARCHAR(500) NULL,
    ADD CONSTRAINT fk_fine_payments_recorded_by FOREIGN KEY (recorded_by) REFERENCES users (id);
