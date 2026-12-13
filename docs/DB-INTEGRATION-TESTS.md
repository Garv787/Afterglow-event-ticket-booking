# Database integration tests

The DB-01 through DB-08 suite runs real PostgreSQL queries against the database in the project-root `.env` `DATABASE_URL`. Unlike the Jest/Supertest API tests, it does not mock `pg`.

## Run

From the project root, run:

```powershell
npm.cmd run test:db:all
```

The suite uses `backend/certs/prod-ca-2021.crt` when present and verifies TLS certificates. It exercises connection pooling, fixture CRUD, constraints, foreign keys, transactions, concurrent booking updates at 2, 10, 50 and 100 simultaneous requests, indexed-query diagnostics, and recovery after SQL errors. Timings and PASS/FAIL results are written to a uniquely named JSON file under `test-results/`.

## Data cleanup and limits

Each run generates a unique `dbsuite_<timestamp>_<random>` prefix. All fixture users, categories, events, and bookings carry that prefix. Cleanup deletes bookings tied to those tagged users/events first, then only tagged events, users, and categories. It uses exact prefix comparisons rather than SQL `LIKE` patterns, so underscores in the tag cannot act as wildcards. Cleanup runs in the suite's `finally` block, including after individual test failures or partially created fixtures. The suite does not truncate tables, drop schemas, reset the database, or delete untagged rows.

The tests create and remove temporary rows in the configured database and run up to 100 concurrent booking transactions. Run when no one is actively using the same demo database. This validates actual PostgreSQL behavior, but is not a substitute for testing SQL under a separately provisioned staging database. It does not deliberately terminate Supabase or interrupt networking.

DB-06 verifies the booking lock/update/insert pattern directly with PostgreSQL. It does not issue concurrent HTTP requests through Express. DB-07 timing is diagnostic and depends on network distance, Supabase tier, and current database load. The suite also records the current schema's behavior for price totals and cancellation timestamps; it does not alter the schema.

See `docs/DB-INTEGRATION-REPORT.md` for the most recent recorded run and its concurrency results.
