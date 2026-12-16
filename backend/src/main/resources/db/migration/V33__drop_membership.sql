-- Membership plans are out of scope: loan limits now come from configuration (app.loans.*).
-- Children first: payments and subscriptions both reference subscription_plans.
DROP TABLE subscription_payments;
DROP TABLE subscriptions;
DROP TABLE subscription_plans;
