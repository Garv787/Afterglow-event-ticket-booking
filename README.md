# Afterglow — Event Ticket Booking System

Afterglow is a full-stack event discovery and ticket booking application built for the Incubyte Event Ticket Booking System assessment. It provides a cinematic, dark-themed interface for discovering concerts, sports, theatre, festivals and other live experiences, then booking and managing tickets.

**Live application:** https://afterglow-event-booking-oupc.onrender.com  
**Source code:** https://github.com/Garv787/Afterglow-event-ticket-booking

The interface uses an original implementation inspired by the visual direction of live-event platforms: immersive photography, violet accents, responsive event cards and focused booking flows.

## Technology stack

- **Backend:** Node.js, TypeScript, Express
- **Frontend:** React, TypeScript, HTML5, CSS3, Tailwind CSS
- **Bundling and development server:** Webpack
- **Database:** Supabase PostgreSQL, accessed through the `pg` driver and SQL queries
- **Authentication:** JWT and bcryptjs
- **Security and middleware:** Helmet, CORS, express-rate-limit
- **Automated testing:** Jest, Supertest and Playwright
- **CI/CD:** GitHub Actions
- **Deployment:** One Render Web Service; Supabase hosts PostgreSQL

The project does not use Vite, Prisma, Zod or Docker.

## Features

- User registration and login with JWT authentication.
- Password hashing and role-based admin authorization.
- Event discovery with text search, category/date filters and pagination.
- Event detail information including venue, schedule, description, availability and ticket price.
- Ticket quantity selection and live total calculation.
- Transactional booking with PostgreSQL row locking to protect seat inventory from concurrent bookings.
- Booking history and owner-only cancellation with seat restoration.
- Admin endpoints for creating, editing and deleting events and adding seats.
- Centralized API error handling, structured server-side error logging, security headers, CORS and rate limiting.
- Responsive interface with event imagery, category discovery and booking dialogs.

## Payment limitation

The current checkout is a demo booking flow. It creates a confirmed booking but does not collect money or integrate a payment gateway. This application must not be used to process real payments. Before enabling real-money ticket sales, integrate a payment provider, verified payment webhooks, a pending-payment state, an expiry/seat-hold policy and idempotency protection.

## Prerequisites

- Node.js 20 or newer (Node.js 22 is used in CI).
- npm.
- A Supabase project with PostgreSQL enabled.

## Local setup

1. Clone the repository and open the project root:
   ```bash
   git clone https://github.com/Garv787/Afterglow-event-ticket-booking.git
   cd Afterglow-event-ticket-booking
   ```
2. Create a Supabase project.
3. In the Supabase SQL Editor, execute `backend/sql/schema.sql`.
4. Optionally execute `backend/sql/seed.sql` to insert the sample events.
5. Copy `.env.example` to `.env` and fill in the values:
   ```env
   DATABASE_URL=your_supabase_postgresql_connection_string
   JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
   PORT=10000
   NODE_ENV=development
   CLIENT_ORIGIN=http://localhost:3001
   ```
   Use the Supabase connection string appropriate for your environment. The transaction pooler is generally suitable for hosted application connections; follow the connection details shown in your Supabase project. Keep the database password and JWT secret private.
6. Install dependencies:
   ```bash
   npm install
   ```
7. Start the local development processes:
   ```bash
   npm run dev
   ```
   The backend uses the configured `PORT` (10000 by default); the Webpack development server runs on port 3001.
8. Open the local frontend URL shown by Webpack (normally `http://localhost:3001`). The production build is served by the backend after running `npm run build` and `npm start`.

Do not commit `.env`, database credentials, JWT secrets or other private configuration.

## Create an administrator

Public registration creates ordinary users only. To grant admin access, register the intended account and then run this statement in the Supabase SQL Editor, replacing the email with that account's email:

```sql
UPDATE users
SET role = 'admin'
WHERE email = 'your-admin-email@example.com';
```

Log out and log back in so the newly issued JWT includes the updated role. Never expose database credentials or add a public admin-role registration option.

## Production deployment — Render

The project is configured for one Render Web Service using the root `render.yaml` Blueprint.

1. Ensure the repository's `main` branch contains the current application and deployment configuration.
2. In Render, choose **New → Blueprint**, connect the GitHub repository and select the `main` branch.
3. Review the detected service configuration:
   - Runtime: Node
   - Build command: `npm ci --include=dev && npm run build`
   - Start command: `npm start`
   - Health check path: `/api/health`
4. Supply the requested environment variables:
   - `DATABASE_URL`: the Supabase PostgreSQL connection string (use the pooler connection recommended for the deployment environment).
   - `CLIENT_ORIGIN`: the exact deployed Render origin, for example `https://your-service.onrender.com`.
   - `JWT_SECRET`: generate a long, random secret. The Blueprint is configured to generate this value.
   - `NODE_ENV`: `production` (set by the Blueprint).
5. Run the schema and optional seed SQL scripts in Supabase before using the deployed app.
6. After deployment, verify `https://your-service.onrender.com/api/health`, then test registration/login, event discovery, booking and cancellation in the browser.

The Blueprint sets automatic deployment to wait for GitHub Actions checks to pass. Render's free service may spin down after inactivity, so the first request after an idle period can take longer. Check the current Render plan limits and behavior before relying on the service.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Login and receive a JWT |
| GET | `/api/events` | Public | List upcoming events with search, filters and pagination |
| GET | `/api/events/search` | Public | Search events by name, venue, category, date or price range |
| GET | `/api/events/categories` | Public | List event categories |
| GET | `/api/events/:id` | Public | Get event details |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event (blocked when bookings reference it) |
| POST | `/api/events/:id/add-seats` | Admin | Increase event capacity |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |
| GET | `/api/bookings/me` | Authenticated | List the current user's bookings |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel a booking |
| GET | `/api/health` | Public | Health check |

Authenticated API requests use `Authorization: Bearer <JWT>`.

## Database and booking concurrency

The booking endpoint uses a PostgreSQL transaction and locks the selected event row with `SELECT ... FOR UPDATE`. It validates the event date and available seats, decrements inventory and inserts the booking before committing. If an operation fails, the transaction is rolled back.

Cancellation also runs transactionally: it verifies booking ownership and status, locks the relevant records, marks the booking cancelled and restores the seats. The schema is defined in `backend/sql/schema.sql`. Booking records preserve the unit price and total at booking time so later event price changes do not rewrite booking history.

## Project structure

```text
backend/
  src/
    config/          Environment configuration and PostgreSQL pool
    middleware/      Authentication, authorization and error handling
    modules/         Auth, events and bookings routes
  sql/               PostgreSQL schema and sample seed data
frontend/
  src/
    components/      Shared UI components
    pages/           Page-level components
    services/        API client and session helpers
    styles/          Theme and responsive layout
  webpack.config.js  Webpack build/development configuration
docs/                Test-case catalogue and execution reports
tests/               API, browser and database test suites
screenshots/         Final application screenshots (add supplied images)
.github/workflows/   GitHub Actions CI pipeline
render.yaml          Render Blueprint
```

## Testing

The repository has separate test layers. Their scope is different; a passing mocked test does not prove production database connectivity.

### Build

```bash
npm ci
npm run build
```

### Backend API tests — Jest and Supertest

```bash
npm run test:api
```

The API suite contains 18 tests. It uses a mocked database adapter and does not connect to Supabase or change database records. See [README-API-TESTS.md](README-API-TESTS.md).

### Frontend end-to-end tests — Playwright

```bash
npx playwright install chromium
npm run test:e2e
```

The browser suite uses mocked API responses. The recorded run on 12 December 2026 passed 9 tests with 0 failures. It covers the event category/deep-link flow and selected booking dialog and checkout behavior. It does not test live backend or database integration.

### Real PostgreSQL integration suite

```bash
npm run test:db:all
```

This suite uses the configured `DATABASE_URL` and creates uniquely tagged temporary records that it cleans up by exact run prefix. It tests PostgreSQL connectivity, CRUD, constraints, relationships, transactions, concurrency, indexes and recovery after SQL errors. Read [docs/DB-INTEGRATION-TESTS.md](docs/DB-INTEGRATION-TESTS.md) before running it. Do not run destructive integration tests against a database containing data you need to preserve.

### Test evidence

- [Playwright and API test report](docs/PLAYWRIGHT-REPORT.md)
- [Backend API test scope](README-API-TESTS.md)
- [Database integration test instructions](docs/DB-INTEGRATION-TESTS.md)

The committed Playwright/API report records 9 browser tests and 18 API tests passing in the reported local runs. The separate DB integration suite has also been run against the project's Supabase database during development; consult the latest [database integration report](docs/DB-INTEGRATION-REPORT.md) for its recorded outcome. Do not interpret these results as a fresh test run of every test on the deployed production service.

## My AI Usage

### AI tools used

- **ChatGPT (OpenAI):** Used during this assessment for requirements clarification, discussing the application architecture and implementation approach, reviewing and improving code, debugging build/API/deployment issues, planning tests, and preparing technical documentation.
- No other AI coding assistant is used.

### How AI tools were used

ChatGPT was used as an assistant during development rather than as a substitute for understanding or verification. I discussed the assessment requirements and project structure, asked for help reasoning about the React/Express/Supabase implementation, and used it to investigate errors and interpret test output. I also used it to plan and review the GitHub Actions workflow, Render deployment configuration, API test coverage, database integration checks and this README.

### Human review and responsibility

I made the project and technology decisions, configured the Supabase and Render deployment, reviewed the proposed changes before applying them, ran the build and test commands, inspected the deployed application in the browser, and checked the resulting behavior. AI-generated suggestions were treated as suggestions: I reviewed and adjusted them to fit the repository, ran tests where possible, and did not treat an explanation or generated test as proof that a feature worked.

### Reflection

AI assistance helped me move faster when exploring implementation options, tracing errors across the frontend/backend/database boundary, and organizing test and deployment work. It was most useful for explaining unfamiliar errors and proposing a structured debugging path. Its suggestions still required repository-specific checking: a proposed fix could assume a file, script, environment variable or behavior that differed from the actual code. I learned to verify suggestions against the source, run the relevant command, inspect the real browser/API/database result, and distinguish mocked test coverage from live integration evidence.

### Required AI conversation history

The assessment requires the complete, unedited AI chat history for every session used during the assessment to be placed in a root-level `prompts/` folder (or supplied as public share links). Export the original conversations in their native/exported format and include every relevant session. Do not replace them with summaries or reconstructed transcripts. Redact only credentials, personal information and local file paths as permitted by the assessment. This folder must be populated with the actual exports before submission; this README is not a substitute for the required history.

For commits where AI contributed to code, follow the assessment's co-author attribution requirement and add the correct `Co-authored-by` trailer for the tool identity specified by the assessment. Do not invent an author identity.

## Submission checklist

- [ ] Confirm the repository contains the final application and deployment configuration.
- [ ] Add the final application screenshots to `screenshots/` using the filenames listed above.
- [ ] Confirm Supabase schema and sample seed data are set up as intended.
- [ ] Verify the deployed Render app and `/api/health` endpoint.
- [ ] Run the build and the relevant test suites; preserve the actual test reports.
- [ ] Complete any additional test report required by the assessment.
- [ ] Export every AI conversation used during the assessment and place the original, unedited exports in the root `prompts/` folder.
- [ ] Review commit history and add required AI co-author trailers where applicable.
- [ ] Confirm no secrets, `.env` files, passwords or private credentials are committed.

## Screenshots

The screenshots below show the deployed application.
<img width="958" height="480" alt="Screenshot 2026-12-13 180020" src="https://github.com/user-attachments/assets/3e7ea160-3a35-4d1b-b4d9-c5ecc510feee" />
<img width="946" height="410" alt="Screenshot 2026-12-13 180051" src="https://github.com/user-attachments/assets/e1299853-e1d9-48c8-9ab9-581b992433d2" />
<img width="948" height="413" alt="Screenshot 2026-12-13 180121" src="https://github.com/user-attachments/assets/92d06b64-fa53-468e-9d0d-7dd7c48ca456" />
<img width="959" height="474" alt="image" src="https://github.com/user-attachments/assets/41865ec8-a081-4fea-b032-dc8266861cfa" />
<img width="948" height="475" alt="image" src="https://github.com/user-attachments/assets/5bd37a5a-e805-442c-8163-8d95558674ab" />
<img width="947" height="471" alt="image" src="https://github.com/user-attachments/assets/0a8a4b22-9883-42dd-a50f-c9d272ce8170" />
<img width="947" height="416" alt="Screenshot 2026-12-13 180134" src="https://github.com/user-attachments/assets/c4ce24be-5f36-41c2-a49c-16b4e08404e4" />
<img width="947" height="351" alt="Screenshot 2026-12-13 180151" src="https://github.com/user-attachments/assets/d462468e-d395-4722-9344-e6c5e91875c9" />
<img width="947" height="414" alt="Screenshot 2026-12-13 180204" src="https://github.com/user-attachments/assets/f38153f8-75bc-4e56-88bb-d071769e50f1" />
<img width="946" height="413" alt="image" src="https://github.com/user-attachments/assets/8e2dc3f4-965e-4a7d-ad3a-d99d811b2119" />
<img width="946" height="478" alt="image" src="https://github.com/user-attachments/assets/b8c26d5e-2e12-4fba-b83b-4675a8ea05e5" />
<img width="947" height="476" alt="image" src="https://github.com/user-attachments/assets/349dbffb-596d-4254-8790-c963487f8ccf" />
