# API request notes

Base path: `/api`. JSON request and response bodies are used. Protected endpoints require `Authorization: Bearer <JWT>`.

## Event search

`GET /events/search?search=music&category=concerts&from=2027-01-01&to=2027-12-31&minPrice=500&maxPrice=2500&page=1&limit=12`

All filters are optional. `limit` is capped at 24. `GET /events` supports the same filters and returns upcoming events.

## Register

`POST /auth/register`

```json
{"name":"Taylor Reed","email":"taylor@example.com","password":"use-a-strong-password"}
```

## Login

`POST /auth/login`

```json
{"email":"taylor@example.com","password":"use-a-strong-password"}
```

Successful login returns `{ success, token, user }`.

## Create booking

`POST /events/:id/book`

```json
{"tickets":2}
```

The endpoint validates the quantity and event start time, serializes seat inventory changes by locking the event row, snapshots the unit price and inserts the booking in one transaction.

## Cancel booking

`POST /bookings/:id/cancel`

No body is required. The booking owner must be authenticated. The endpoint only permits cancellation before event start and restores seats exactly once.

## Admin create event

`POST /events` (admin JWT)

```json
{
  "event_code":"LIVE-2027-001",
  "name":"Example Live Show",
  "description":"An evening of live performances.",
  "venue":"Example Arena, New Delhi",
  "category_id":"<category UUID>",
  "event_date":"2027-07-18T19:30:00+05:30",
  "ticket_price":1200,
  "total_seats":500,
  "image_url":"https://example.com/event-image.jpg"
}
```

## Important response behavior

- `400`: invalid input
- `401`: missing, invalid or expired authentication
- `403`: authenticated user lacks permission or does not own booking
- `404`: resource not found
- `409`: duplicate event code, insufficient seats, event already started, already-cancelled booking or related conflict
- `429`: rate limit exceeded
- `500`: generic server error; details are logged server-side and not exposed to clients
