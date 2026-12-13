# Playwright Run Report

## Run details

| Field | Value |
|---|---|
| Date/time | 12 Dec 2026, 8:21 PM IST |
| Commit/build | Working tree build; no commit SHA assigned |
| Environment | Local Chromium via Playwright, frontend served at `http://localhost:3001` |
| Test data | Mocked API responses; no Supabase database or production data used |
| Result | 9 passed, 0 failed |

## Executed cases

| Test IDs | Result | Actual result |
|---|---|---|
| UI-01 | PASS | All events is selected by default and both mocked events display. |
| UI-02, UI-05 | PASS | Selecting Concerts updates the URL, selected state, and results. Selecting All events removes the category query and restores both events. |
| UI-06, UI-08, UI-09 | PASS | A category deep link stays selected; Back and Forward restore the matching URL, selected pill, and results. |
| UI-10, UI-11 | PASS | A category tile applies its category filter; Discover clears it and restores all events. |
| CHK-17 | PASS | A logged-out user is sent to login without a booking request. |
| CHK-02, CHK-07, CHK-08, CHK-09 | PASS | Quantity and total update; the branded dialog shows the event details and no-payment message; opening it sends no booking request. |
| CHK-10, CHK-11, CHK-12, CHK-21 | PASS | Go back, close, and Escape dismiss the dialog without booking; keyboard focus cycles within the dialog. |
| CHK-13, CHK-14 | PASS | Confirming sends one booking request and displays success only after the mocked API succeeds. |
| CHK-15 | PASS | A mocked booking conflict displays an error without showing booking success. |

## Commands run

```text
npm.cmd run build:frontend  PASS
npm.cmd run test:e2e        PASS (9 tests)
```

This report covers only the listed browser cases. It does not verify Express, PostgreSQL transactions, Supabase connectivity, authentication against a real backend, or the remaining catalogue cases.

## Backend API tests

| Field | Value |
|---|---|
| Date/time | 12 Dec 2026, 9:00 PM IST |
| Environment | Local Jest/Supertest HTTP tests; database adapter mocked |
| Result | 18 passed, 0 failed |

`npm.cmd run test:api` passed API-001 through API-018, covering health, event listing/search and price validation, registration, login/JWT, authorization, booking request validation and mocked transaction flow. These tests do not verify SQL against PostgreSQL, Supabase connectivity, actual row locking, or real concurrency. They do not change any database records.
