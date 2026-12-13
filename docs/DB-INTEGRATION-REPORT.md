# Database integration test report

## Run details

| Field | Value |
|---|---|
| Run started | 13 Dec 2026, 1:18:53 PM IST |
| Run finished | 13 Dec 2026, 1:19:30 PM IST |
| Environment | Local Node.js process connected to the configured Supabase PostgreSQL database |
| Test data | Unique prefix `dbsuite_1797148133882_5c11x5` |
| Result | 25 checks passed, 0 failed; cleanup verified |
| Raw report | `test-results/db-integration-dbsuite_1797148133882_5c11x5.json` (ignored by Git) |

## Phase results

| Phase | Result | Details |
|---|---|---|
| DB-01 Connection and pool | PASS | PostgreSQL identity query, 8 pooled clients, and a parameterized round-trip succeeded. |
| DB-02 CRUD | PASS | Tagged users, category, events, and booking CRUD behaved as expected. |
| DB-03 Constraints | PASS | Unique, CHECK, NOT NULL, and foreign-key constraints rejected invalid rows. |
| DB-04 Relationships | PASS | Event/category and booking references worked; `ON DELETE SET NULL` was verified. |
| DB-05 Transactions | PASS | Commit changed seats and inserted a booking; forced failure and insufficient seats rolled back. |
| DB-06 Concurrency | PASS — see load finding below | Final-seat contention did not oversell; 12 requests against 5 seats yielded 5 bookings; seat invariants held at 2/10/50/100 request load levels. |
| DB-07 Performance and indexes | PASS | 100 indexed lookups took 5,872.5 ms; required indexes existed; `EXPLAIN` returned a plan. |
| DB-08 Reliability | PASS | SQL error recovery, client rollback/reuse, and seat invariants succeeded. |
| Cleanup | PASS | The suite verified zero rows remained with this run's prefix. |

## 100-request load finding

At 2, 10, and 50 concurrent booking attempts, all requests completed. At 100 concurrent attempts, 70 bookings committed and 30 requests were rejected with `timeout exceeded when trying to connect` while waiting to acquire a client from the test pool. The event had 30 seats remaining, and the database booking total matched the seats sold, so no oversell or partial transaction was observed.

The DB-06.3 check passes its data-integrity assertion and records these request-level timeouts. This is a capacity/latency finding: the configured 10-second pool acquisition timeout did not serve all 100 queued requests. The test suite does not increase the pool limit or timeout automatically.

## Scope

All test rows used the unique prefix above and were removed by cleanup. Tests ran against the real configured database; unlike the mocked API tests, they verify PostgreSQL constraints and transactions. They do not test HTTP concurrency through Express or validate schema rules that do not currently exist.
