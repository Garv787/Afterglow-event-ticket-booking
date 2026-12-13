import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const mockQuery = jest.fn();
const mockClientQuery = jest.fn();
const mockRelease = jest.fn();
const mockConnect = jest.fn();

jest.mock('../../backend/src/config/db', () => ({
  query: (...args: unknown[]) => mockQuery(...args),
  pool: {
    connect: (...args: unknown[]) => mockConnect(...args),
  },
}));

import app from '../../backend/src/app';

const secret = 'local-api-test-secret-at-least-32-characters-long';
const user = { id: '11111111-1111-4111-8111-111111111111', name: 'API Test User', email: 'api-user@example.test', role: 'user' as const };
const admin = { id: '22222222-2222-4222-8222-222222222222', name: 'API Test Admin', email: 'api-admin@example.test', role: 'admin' as const };
const tokenFor = (identity: typeof user | typeof admin) => jwt.sign({ id: identity.id, email: identity.email, role: identity.role }, secret, { expiresIn: '1h' });
const userToken = tokenFor(user);
const adminToken = tokenFor(admin);
const futureEvent = {
  id: '33333333-3333-4333-8333-333333333333', event_code: 'API-EVENT-01', name: 'Test Concert',
  description: 'An API test event', venue: 'Test Arena', category_id: '44444444-4444-4444-8444-444444444444',
  category_name: 'Concerts', event_date: '2099-06-01T18:00:00.000Z', ticket_price: '100.00',
  total_seats: 20, available_seats: 20,
};

function mockTransaction(responses: Array<{ rows?: unknown[]; rowCount?: number }>) {
  let index = 0;
  mockClientQuery.mockImplementation(async () => responses[index++] ?? { rows: [], rowCount: 1 });
  mockConnect.mockResolvedValue({ query: mockClientQuery, release: mockRelease });
}

describe('Afterglow backend API', () => {
  beforeEach(() => {
    mockQuery.mockReset();
    mockClientQuery.mockReset();
    mockConnect.mockReset();
    mockRelease.mockReset();
  });

  describe('health and public event APIs', () => {
    test('API-001: health endpoint returns 200', async () => {
      const response = await request(app).get('/api/health').expect(200);
      expect(response.body).toMatchObject({ success: true, status: 'ok' });
    });

    test('API-002: GET events returns upcoming events', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [futureEvent], rowCount: 1 });
      const response = await request(app).get('/api/events').expect(200);
      expect(response.body.success).toBe(true);
      expect(response.body.events).toHaveLength(1);
      expect(response.body.events[0].event_code).toBe('API-EVENT-01');
    });

    test('API-003: categories endpoint returns categories', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ id: '1', name: 'Concerts', slug: 'concerts' }], rowCount: 1 });
      const response = await request(app).get('/api/events/categories').expect(200);
      expect(response.body.categories).toEqual([{ id: '1', name: 'Concerts', slug: 'concerts' }]);
    });

    test('API-004: event search forwards search and category filters to the query', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [futureEvent], rowCount: 1 });
      await request(app).get('/api/events/search?search=Test&category=concerts').expect(200);
      expect(mockQuery).toHaveBeenCalledTimes(1);
      const [sql, values] = mockQuery.mock.calls[0] as [string, unknown[]];
      expect(sql).toContain('e.name ILIKE $1 OR e.venue ILIKE $1');
      expect(sql).toContain('c.slug=$2');
      expect(values).toEqual(['%Test%', 'concerts', 12, 0]);
    });

    test('API-005: invalid price range is rejected', async () => {
      const response = await request(app).get('/api/events?minPrice=500&maxPrice=100').expect(400);
      expect(response.body.message).toMatch(/Minimum price cannot exceed maximum price/);
      expect(mockQuery).not.toHaveBeenCalled();
    });

    test('API-006: negative price filter is rejected', async () => {
      const response = await request(app).get('/api/events?minPrice=-1').expect(400);
      expect(response.body.success).toBe(false);
      expect(mockQuery).not.toHaveBeenCalled();
    });

    test('API-007: unknown event ID returns 404', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [], rowCount: 0 });
      const response = await request(app).get('/api/events/does-not-exist').expect(404);
      expect(response.body.message).toBe('Event not found');
    });
  });

  describe('authentication APIs', () => {
    test('API-008: registration validates required fields', async () => {
      const response = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '123' }).expect(400);
      expect(response.body.success).toBe(false);
      expect(mockQuery).not.toHaveBeenCalled();
    });

    test('API-009: registration creates a user and returns 201', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ id: user.id, name: user.name, email: user.email, role: 'user' }], rowCount: 1 });
      const response = await request(app).post('/api/auth/register').send({ name: user.name, email: user.email, password: 'StrongPass123!' }).expect(201);
      expect(response.body.user.email).toBe(user.email);
      const insertedHash = mockQuery.mock.calls[0][1][2] as string;
      expect(insertedHash).not.toBe('StrongPass123!');
      expect(await bcrypt.compare('StrongPass123!', insertedHash)).toBe(true);
    });

    test('API-010: duplicate registration email returns 409', async () => {
      mockQuery.mockRejectedValueOnce({ code: '23505' });
      const response = await request(app).post('/api/auth/register').send({ name: user.name, email: user.email, password: 'StrongPass123!' }).expect(409);
      expect(response.body.message).toMatch(/already exists/i);
    });

    test('API-011: login rejects invalid credentials', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [], rowCount: 0 });
      const response = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-password' }).expect(401);
      expect(response.body.message).toBe('Invalid email or password');
    });

    test('API-012: login returns a signed JWT for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('StrongPass123!', 4);
      mockQuery.mockResolvedValueOnce({ rows: [{ ...user, password_hash: passwordHash }], rowCount: 1 });
      const response = await request(app).post('/api/auth/login').send({ email: user.email, password: 'StrongPass123!' }).expect(200);
      expect(response.body.success).toBe(true);
      expect(jwt.verify(response.body.token, secret)).toMatchObject({ id: user.id, role: 'user' });
    });
  });

  describe('authorization and booking APIs', () => {
    test('API-013: booking without JWT returns 401', async () => {
      const response = await request(app).post(`/api/events/${futureEvent.id}/book`).send({ tickets: 1 }).expect(401);
      expect(response.body.message).toBe('Authentication required');
      expect(mockConnect).not.toHaveBeenCalled();
    });

    test('API-014: admin-only event creation rejects a normal user', async () => {
      const response = await request(app).post('/api/events').set('Authorization', `Bearer ${userToken}`).send({}).expect(403);
      expect(response.body.message).toBe('Administrator access required');
      expect(mockQuery).not.toHaveBeenCalled();
    });

    test('API-015: admin can create an event', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [futureEvent], rowCount: 1 });
      const response = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send({
        event_code: 'API-EVENT-01', name: 'Test Concert', venue: 'Test Arena', event_date: '2099-06-01T18:00:00.000Z',
        ticket_price: 100, total_seats: 20, category_id: futureEvent.category_id,
      }).expect(201);
      expect(response.body.event.event_code).toBe('API-EVENT-01');
    });

    test('API-016: booking validates ticket quantity before starting a transaction', async () => {
      const response = await request(app).post(`/api/events/${futureEvent.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 0 }).expect(400);
      expect(response.body.message).toMatch(/between 1 and 10/);
      expect(mockConnect).not.toHaveBeenCalled();
    });

    test('API-017: booking commits a valid reservation', async () => {
      const booking = { id: '55555555-5555-4555-8555-555555555555', user_id: user.id, event_id: futureEvent.id, tickets: 2, total_price: '200.00', status: 'confirmed' };
      mockTransaction([
        { rows: [], rowCount: 0 },
        { rows: [{ id: futureEvent.id, event_date: '2099-06-01T18:00:00.000Z', ticket_price: '100.00', available_seats: 20 }], rowCount: 1 },
        { rows: [], rowCount: 1 },
        { rows: [booking], rowCount: 1 },
        { rows: [], rowCount: 0 },
      ]);
      const response = await request(app).post(`/api/events/${futureEvent.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 2 }).expect(201);
      expect(response.body.booking).toMatchObject({ tickets: 2, status: 'confirmed' });
      expect(response.body.payment.status).toBe('pending');
      expect(mockClientQuery).toHaveBeenCalledWith('COMMIT');
      expect(mockRelease).toHaveBeenCalledTimes(1);
    });

    test('API-018: my bookings requires authentication', async () => {
      await request(app).get('/api/bookings/me').expect(401);
      expect(mockQuery).not.toHaveBeenCalled();
    });
  });
});
