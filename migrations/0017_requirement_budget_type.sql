-- How a task's budget is presented to experts: fixed, negotiable,
-- open_to_offers or not_disclosed. `budget` keeps the text the poster typed.
ALTER TABLE requirements ADD COLUMN budget_type TEXT NOT NULL DEFAULT 'fixed';
-- Tasks posted before this change had an optional "guide" figure, so those
-- without an amount are treated as negotiable rather than a fixed budget.
UPDATE requirements SET budget_type = 'negotiable' WHERE budget IS NULL OR trim(budget) = '';
