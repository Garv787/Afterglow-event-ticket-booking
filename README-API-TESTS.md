# Afterglow backend API tests

## What this adds
- Jest + ts-jest as the TypeScript test runner.
- Supertest for HTTP-level Express API tests.
- 18 automated API test cases covering health, public events, search validation, registration, login/JWT, authorization, and booking request flow.
- Mocked database calls. These tests do not connect to Supabase and do not create, update, or delete production records.

## Run the tests

The test dependencies and npm scripts are already included in this repository. After installing dependencies from the repository root, run:

```bash
npm install
npm run test:api
```

For watch mode or a coverage report, run `npm run test:api:watch` or `npm run test:api:coverage`.

## Important scope
These are HTTP/API behaviour tests with a mocked database adapter. They verify route handling and expected transaction command flow, but they do not prove SQL correctness, Supabase connectivity, actual row locking, or real concurrent booking safety. Those require a dedicated non-production database or a deliberately provisioned isolated test schema. Do not point destructive integration tests at the live production data.
