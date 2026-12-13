// These values are intentionally local placeholders. API tests mock the database
// module and must never connect to Supabase or use production credentials.
process.env.NODE_ENV = 'test';
process.env.PORT = '10000';
process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/afterglow_api_tests';
process.env.JWT_SECRET = 'local-api-test-secret-at-least-32-characters-long';
process.env.JWT_EXPIRES_IN = '1d';
process.env.CLIENT_ORIGIN = 'http://localhost:3001';
