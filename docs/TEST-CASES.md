# Test case catalogue — Event Ticket Booking System

These cases are the planned verification set. They have not been executed against a configured Supabase database or deployed Render service. Execute and record actual results before submission. The assessment asks for test-first development, Red-Green-Refactor history and a test report; this document is the test inventory, not proof of execution.

## Authentication and authorization

| ID | Scenario | Expected result |
|---|---|---|
| AUTH-01 | Register with valid name, email and 8+ character password | Account created; password stored as hash only |
| AUTH-02 | Register with malformed email | 400; no account inserted |
| AUTH-03 | Register with missing/short name | 400; no account inserted |
| AUTH-04 | Register with password shorter than 8 characters or longer than 72 | 400; no account inserted |
| AUTH-05 | Register using an existing email (case-insensitive) | 409; existing account unchanged |
| AUTH-06 | Login with valid credentials | 200; JWT and safe user profile returned |
| AUTH-07 | Login with wrong password or unknown email | 401; generic error; no token |
| AUTH-08 | Access protected endpoint without token | 401 |
| AUTH-09 | Access protected endpoint with malformed/expired token | 401 |
| AUTH-10 | User attempts admin event operation | 403 |
| AUTH-11 | Admin accesses admin event operation | Allowed |
| AUTH-12 | Repeated login attempts exceed rate limit | 429 response |

## Events and search

| ID | Scenario | Expected result |
|---|---|---|
| EVT-01 | List upcoming events | Only future events returned, ordered by date |
| EVT-02 | Search by partial event name | Matching events returned |
| EVT-03 | Search by venue | Matching events returned |
| EVT-04 | Filter by category | Only matching category returned |
| EVT-05 | Filter by date range | Results constrained to range |
| EVT-06 | Request pagination | Page size capped at 24; stable ordering |
| EVT-07 | Get valid event ID | Event details returned |
| EVT-08 | Get unknown event ID | 404 |
| EVT-09 | Admin creates valid event | 201; initial available seats equal total seats |
| EVT-10 | Create event with duplicate event code | 409; no duplicate row |
| EVT-11 | Create event with missing required field | 400; no event inserted |
| EVT-12 | Create event with negative price, fractional seats or invalid date | 400; no event inserted |
| EVT-13 | Non-admin creates/updates/deletes event | 403 |
| EVT-14 | Admin adds a positive whole number of seats | Total and available seats both increase by amount |
| EVT-15 | Admin adds zero, negative or fractional seats | 400; counts unchanged |
| EVT-16 | Delete event with booking history | 409; history retained |

## Booking and concurrency

| ID | Scenario | Expected result |
|---|---|---|
| BKG-01 | Book one ticket when seats available | Booking confirmed; availability decreases by one |
| BKG-02 | Book multiple tickets | Correct ticket count and total stored |
| BKG-03 | Request zero, negative, fractional or >10 tickets | 400; no booking and no seat change |
| BKG-04 | Request more tickets than available | 409; no booking and no seat change |
| BKG-05 | Book an event that has started | 409; no booking and no seat change |
| BKG-06 | Two simultaneous requests compete for final seats | At most one valid transaction succeeds; availability never negative |
| BKG-07 | Force booking insert failure after seat decrement | Transaction rolls back; seat count restored |
| BKG-08 | Event price changes after booking | Existing booking unit_price and total_price remain unchanged |
| BKG-09 | User views own bookings | Only their bookings returned, newest first |
| BKG-10 | User cancels own upcoming confirmed booking | Status cancelled; seats restored exactly once |
| BKG-11 | User cancels another user's booking | 403; booking and seats unchanged |
| BKG-12 | Cancel already cancelled booking | 409; seats not restored again |
| BKG-13 | Cancel booking after event starts | 409; booking remains confirmed |
| BKG-14 | Two concurrent cancellation requests for same booking | One succeeds; the other fails; seats restored once |
| BKG-15 | Failure while restoring seats/status update | Entire cancellation transaction rolls back |

## Frontend, integration and accessibility

| ID | Scenario | Expected result |
|---|---|---|
| UI-01 | Login form empty/invalid email | Browser validation prevents submission |
| UI-02 | Register valid user | Account created; user can log in |
| UI-03 | Login and refresh page | Session token remains available; protected pages still load |
| UI-04 | Logout | Token/profile removed; protected data no longer accessible |
| UI-05 | Search/filter events | Cards update to match query/category |
| UI-06 | Select event card | Correct event detail route and details shown |
| UI-07 | Increase/decrease ticket quantity | Total updates immediately; quantity stays within bounds |
| UI-08 | Submit booking while logged out | User redirected to login |
| UI-09 | Submit booking while logged in | Booking API called; confirmation shown only after API success |
| UI-10 | Cancel booking from My Tickets | Confirmation prompt; updated status after API success |
| UI-11 | API unavailable | Clear error shown; no false booking confirmation |
| UI-12 | Mobile viewport | Navigation, cards, form and checkout remain usable without horizontal overflow |
| UI-13 | Keyboard-only navigation | Interactive controls reachable and visibly focused |
| UI-14 | Images fail to load | Layout remains usable; text details and actions remain accessible |

## Operational and security checks

| ID | Scenario | Expected result |
|---|---|---|
| OPS-01 | Health endpoint | `/api/health` returns success |
| OPS-02 | Invalid JSON body | Controlled 4xx response, not process crash |
| OPS-03 | Large JSON body over 1 MB | Request rejected |
| OPS-04 | Excessive API requests | 429 response with standard rate-limit headers |
| OPS-05 | Database unavailable | Request fails safely; no sensitive connection details returned |
| OPS-06 | Missing/weak JWT secret at startup | Application refuses to start |
| OPS-07 | Production error response | Generic message; stack trace not exposed |
| OPS-08 | SQL injection strings in search/input | Treated as data through parameterized SQL |
| OPS-09 | Render deployment health check | `/api/health` succeeds after deployment |
| OPS-10 | Supabase TLS connection | Database connection uses TLS outside localhost |

## Execution report template

For each test, record: ID, execution date, build/commit, environment, actual result, PASS/FAIL/BLOCKED, evidence/screenshot and defect reference. Do not mark a case PASS until it has actually been executed.
