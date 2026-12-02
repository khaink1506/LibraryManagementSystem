-- a yearly price the admin sets by hand; NULL keeps the automatic one (12 periods at 20% off), so existing plans
-- keep charging exactly what they did
ALTER TABLE subscription_plans
    ADD COLUMN yearly_price_minor BIGINT NULL,
    ADD CONSTRAINT ck_subscription_plans_yearly CHECK (yearly_price_minor IS NULL OR yearly_price_minor >= 0);
