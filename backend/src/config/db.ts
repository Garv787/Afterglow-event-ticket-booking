import { Pool, QueryResultRow } from 'pg';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { env } from './env';

const isLocal = env.databaseUrl.includes('localhost');

const pool = new Pool({
  connectionString: env.databaseUrl,

  ssl: isLocal
    ? false
    : {
        ca: readFileSync(
          resolve(process.cwd(), 'backend/certs/prod-ca-2021.crt'),
          'utf8'
        ),
        rejectUnauthorized: true
      },

  max: 10,
  min: isLocal ? 0 : 1,
  idleTimeoutMillis: 300000,
  connectionTimeoutMillis: 10000
});

pool.on('error', (error) => {
  console.error({
    level: 'error',
    event: 'db_pool_error',
    message: error.message
  });
});

export { pool };

export async function query<T extends QueryResultRow = any>(
  text: string,
  values: unknown[] = []
) {
  return pool.query<T>(text, values);
}
