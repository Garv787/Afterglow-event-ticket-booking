import dotenv from 'dotenv';
dotenv.config();
const required = ['DATABASE_URL','JWT_SECRET'] as const;
for (const key of required) if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
if ((process.env.JWT_SECRET || '').length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');
export const env = {
  port: Number(process.env.PORT || 10000), nodeEnv: process.env.NODE_ENV || 'production',
  databaseUrl: process.env.DATABASE_URL!, jwtSecret: process.env.JWT_SECRET!,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d', clientOrigin: process.env.CLIENT_ORIGIN || '*'
};
