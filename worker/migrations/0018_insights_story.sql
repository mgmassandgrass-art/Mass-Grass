-- Shop v2, lane D (Dec 2026): insights and the story editor. Counts only: no address, no visitor id, no user agent.
-- orders.test: 1 for orders placed from a local copy or by the test scripts (shown apart in the admin, never in the real figures)
ALTER TABLE orders ADD COLUMN test INTEGER NOT NULL DEFAULT 0;
-- one counter per day and kind: k = view (page seen), entry (first page of a visit), exit (last page of a visit), step (funnel:
-- view, product, bag, checkout), country (visits), src and dev (visits). v = the page, step, country, source or device.
CREATE TABLE IF NOT EXISTS insights(day TEXT NOT NULL, test INTEGER NOT NULL DEFAULT 0, k TEXT NOT NULL, v TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day, test, k, v));
-- the story page: published versions (the last 10 are kept); the draft and the live copy are settings story_draft / story_live
CREATE TABLE IF NOT EXISTS story_versions(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, by TEXT NOT NULL DEFAULT '', data TEXT NOT NULL);
