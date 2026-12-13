# Afterglow — Event Ticket Booking System

A full-stack event discovery and ticket booking application built for the Incubyte Event Ticket Booking System assessment. The UI takes inspiration from the supplied concert/event references: dark cinematic photography, violet gradients, event cards, category discovery and a focused event-detail/checkout flow. It is an original implementation, not a copy of the reference designs.

## Stack

- Backend: Node.js, TypeScript, Express
- Frontend: React, TypeScript, HTML5, CSS3, Tailwind CSS
- Frontend bundling: Webpack (Vite is not used)
- Database: Supabase PostgreSQL, accessed with the `pg` driver (no Prisma)
- Authentication: JWT and bcryptjs
- Hosting target: one Render web service; Supabase hosts PostgreSQL

No Docker, Prisma or Zod is included. Playwright covers selected browser workflows; see `tests/e2e/afterglow.spec.ts` for the current automated coverage and `docs/TEST-CASES.md` for the full planned test inventory. Record actual outcomes in a test report before final submission.

## Features included

- User registration and login with JWT
- Password hashing and role-based admin authorization
- Upcoming event listing, text search, category/date filters and pagination
- Event detail page with venue, schedule, description, availability and ticket price
- Ticket quantity selection and live total calculation
- Transactional booking with row locking to protect concurrent seat inventory
- Booking history and owner-only cancellation with seat restoration
- Admin event creation, editing, deletion and seat addition endpoints
- Centralized API errors, structured server error logging, Helmet, CORS and rate limiting
- Responsive concert-inspired React interface
- Render health endpoint at `/api/health`

## Important payment limitation

The assessment's required booking flow does not define a payment provider. The current checkout creates a confirmed booking in demo mode and explicitly reports that no payment was collected. Do not use this as a real-money ticketing system. A payment provider (for example, Razorpay or Stripe), verified payment webhooks, pending-payment state, expiry/seat-hold policy and idempotency keys must be designed before real payments are enabled.

## Requirements

- Node.js 20 or newer
- npm
- Supabase project with PostgreSQL access

## Local setup

1. Create a Supabase project and open its SQL Editor.
2. Run `backend/sql/schema.sql`.
3. Optionally run `backend/sql/seed.sql` to add sample upcoming events.
4. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`, `PORT`, `NODE_ENV` and `CLIENT_ORIGIN`.
5. Use the Supabase PostgreSQL connection string. Prefer the direct connection when the host supports it; use the Supabase pooler connection if your deployment/network requires it. Keep the password and JWT secret private.
6. Install dependencies: `npm install`.
7. Build: `npm run build`.
8. Start: `npm start`.
9. Open `http://localhost:10000` (or the configured port).

For local iteration, `npm run dev` starts the backend and Webpack development server. This is a local developer workflow, not a second deployed environment. The production deployment target remains a single Render service.

## Create an administrator

Registration intentionally creates ordinary users only. After registering the account that should administer the application, run this SQL manually in Supabase SQL Editor:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-admin-email@example.com';
```

Log out and log back in so the newly issued JWT contains the admin role. Never expose database credentials or grant admin role through a public registration field.

## Render deployment (single production service)

1. Push this repository to a new GitHub repository. Ensure the first commit is dated after the assessment was received.
2. In Render, create a Web Service connected to the repository.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Add environment variables: `NODE_ENV=production`, `DATABASE_URL` (Supabase connection string), `JWT_SECRET` (long random secret), and `CLIENT_ORIGIN` (the deployed Render URL). Render can generate `JWT_SECRET` for you.
6. Set health check path to `/api/health`.
7. Run the SQL schema and optional seed script in Supabase before using the app.

A `render.yaml` blueprint is included as a starting point. Review the service name and environment values before deploying. Render free-plan availability, sleep behavior and database/network limits can change; verify current plan details.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET | `/api/events` | Public | Upcoming events, search/filter/pagination |
| GET | `/api/events/search` | Public | Search events by name, venue, category, date or price range |
| GET | `/api/events/categories` | Public | List categories |
| GET | `/api/events/:id` | Public | Event detail |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/:id` | Admin | Update event |
| DELETE | `/api/events/:id` | Admin | Delete event (blocked if bookings reference it) |
| POST | `/api/events/:id/add-seats` | Admin | Increase event capacity |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |
| GET | `/api/bookings/me` | Authenticated | Current user's bookings |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel booking |
| GET | `/api/health` | Public | Health check |

Authenticated requests use `Authorization: Bearer <JWT>`.

## Database and concurrency notes

The booking endpoint opens a PostgreSQL transaction, locks the target event row with `SELECT ... FOR UPDATE`, validates the event date and remaining seats, decrements inventory and inserts the booking before committing. If any operation fails, the transaction rolls back. Cancellation locks the booking and event rows, checks ownership/status/event start time, marks the booking cancelled and restores seats in one transaction.

The database constraints are in `backend/sql/schema.sql`. The schema preserves the booking-time unit price and total so later event price changes do not rewrite historical bookings.

## Project structure

```text
backend/
  src/config/          Environment and PostgreSQL pool
  src/middleware/      Authentication, authorization, error handling
  src/modules/         Auth, events and bookings routes
  sql/                 PostgreSQL schema and sample seed data
frontend/
  src/components/      Shared UI components
  src/pages/           (reserved for future page extraction)
  src/services/        API client and session helpers
  src/styles/          Responsive theme and layout
  webpack.config.js    Webpack build/dev configuration
 docs/                 Test-case catalogue and execution guidance
```

## Test plan

Read `docs/TEST-CASES.md` before testing a feature. It covers authentication, role access, event validation/search, booking, cancellation, concurrency, frontend workflows, deployment and security. The test inventory is not an executed test report. Record actual outcomes and evidence; do not claim unrun cases passed.

### Playwright browser tests

The end-to-end suite mocks API responses so it can test frontend behavior without connecting to Supabase or changing database records. Install the project dependencies and Chromium once, then run the suite:

```bash
npm install
npx playwright install chromium
npm run test:e2e
```

The Playwright configuration starts the frontend development server on port 3001. Current execution results are recorded in `docs/PLAYWRIGHT-REPORT.md`; the report covers only the cases listed there.

Backend HTTP tests use Jest, ts-jest and Supertest with a mocked database adapter. They do not connect to Supabase. Run them with `npm run test:api`; setup details and scope are in `README-API-TESTS.md`.

Real PostgreSQL integration checks are available separately through `npm run test:db:all`. They use the configured `DATABASE_URL`, create uniquely tagged fixtures, and clean up only rows matching their exact run prefix. Review `docs/DB-INTEGRATION-TESTS.md` before using them; they create and delete temporary records in the configured database.

## My AI Usage

Complete this section honestly before submission:

- AI tools used: [list the tools actually used].
- How they were used: [describe the actual requirements analysis, architecture discussions, code assistance, debugging and documentation support].
- Human review: [describe what you personally inspected, changed, tested and understood].
- Reflection: [explain what AI accelerated, where its output needed correction, and what you learned].

The assessment requires AI co-author attribution for commits where AI contributed to code. Add the appropriate `Co-authored-by` trailer to each such commit, using the correct identity for the tool actually used. It also requires complete, unedited AI chat histories in the root `prompts/` folder (or public share links). Export every session used for the assessment; redact only credentials, personal information and local file paths as permitted by the assessment. Do not summarize or edit the histories.

## Before assessment submission

- [ ] Run schema and seed scripts on Supabase.
- [ ] Configure Render environment variables and verify `/api/health`.
- [ ] Execute and record test cases in `docs/TEST-CASES.md` or a separate test report.
- [ ] Verify the live UI on desktop and mobile.
- [ ] Add screenshots to `screenshots/`.
- [ ] Complete the truthful `My AI Usage` section.
- [ ] Add all required AI chat exports to `prompts/`.
- [ ] Review commit history for meaningful messages and AI co-author trailers.
- [ ] Confirm no secrets, `.env` files or credentials are committed.
