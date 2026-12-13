# Afterglow — Comprehensive Test Case Catalogue

**Status:** Planned test inventory. These cases have not yet been executed against the user's Supabase project or Render deployment. A test is PASS only after execution and evidence capture.

**Priority:** P0 = release blocker; P1 = important; P2 = quality/accessibility/operational improvement.

## 1. Authentication and authorization

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| AUTH-01 | P0 | Register with valid name, email and password | Account created; password stored as hash |
| AUTH-02 | P0 | Register with malformed email | 400; no account inserted |
| AUTH-03 | P0 | Register with missing name | 400; no account inserted |
| AUTH-04 | P0 | Register with whitespace-only name | 400; no account inserted |
| AUTH-05 | P0 | Register with password below minimum length | 400; no account inserted |
| AUTH-06 | P1 | Register with password beyond supported maximum | 400; no account inserted |
| AUTH-07 | P0 | Register using existing email with same casing | 409; original account unchanged |
| AUTH-08 | P1 | Register using existing email with different casing | 409; email uniqueness is case-insensitive |
| AUTH-09 | P0 | Login with valid credentials | 200; JWT and safe user profile returned |
| AUTH-10 | P0 | Login with incorrect password | 401; no token returned |
| AUTH-11 | P0 | Login with unknown email | 401; generic error does not reveal account existence |
| AUTH-12 | P0 | Access protected endpoint without token | 401 |
| AUTH-13 | P0 | Access protected endpoint with malformed token | 401 |
| AUTH-14 | P0 | Access protected endpoint with expired token | 401 |
| AUTH-15 | P0 | Normal user attempts admin event operation | 403; no data changed |
| AUTH-16 | P0 | Admin accesses admin event operation | Authorized operation succeeds |
| AUTH-17 | P1 | User logs out and reuses old browser session | Frontend clears local session; protected API rejects missing/invalid token as applicable |
| AUTH-18 | P1 | Repeated login attempts exceed configured rate limit | 429; service remains available |

## 2. Events, categories, search and filtering

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| EVT-01 | P0 | List upcoming events | Only future events returned, ordered by date |
| EVT-02 | P0 | Request events when none exist | 200 with an empty collection |
| EVT-03 | P1 | Search by full event name | Matching event returned |
| EVT-04 | P1 | Search by partial event name | Matching events returned |
| EVT-05 | P1 | Search by venue | Matching events returned |
| EVT-06 | P0 | Filter by valid category slug | Only events in that category returned |
| EVT-07 | P1 | Filter by unknown category slug | Empty result or documented 400 response; no unrelated events |
| EVT-08 | P1 | Filter by date range | Results fall within inclusive/exclusive contract boundaries |
| EVT-09 | P1 | Filter by minimum and maximum price | Results respect both bounds |
| EVT-10 | P1 | Request pagination | Page size is capped; pages have stable ordering |
| EVT-11 | P0 | Get valid event ID | Correct event details returned |
| EVT-12 | P1 | Get unknown event ID | 404 |
| EVT-13 | P0 | Admin creates valid event | 201; initial availability matches configured capacity |
| EVT-14 | P0 | Create event with duplicate event code | 409; duplicate row not inserted |
| EVT-15 | P0 | Update event code to another event's code | 409; original event remains unchanged |
| EVT-16 | P0 | Create event with missing required field | 400; no event inserted |
| EVT-17 | P0 | Create event with negative ticket price | 400; no event inserted |
| EVT-18 | P0 | Create event with zero/negative/fractional seat count | 400; no event inserted |
| EVT-19 | P0 | Create event with invalid date/time | 400; no event inserted |
| EVT-20 | P0 | Non-admin creates, updates or deletes event | 403; database unchanged |
| EVT-21 | P1 | Admin updates valid event details | 200; changed fields persisted |
| EVT-22 | P1 | Admin deletes event with no booking history | Event removed or marked deleted according to implementation contract |
| EVT-23 | P0 | Admin deletes event with booking history | 409 or safe archival; booking history retained |
| EVT-24 | P0 | Admin adds a positive whole number of seats | Total and available seats increase by the requested amount |
| EVT-25 | P0 | Admin adds zero, negative or fractional seats | 400; seat counts unchanged |
| EVT-26 | P1 | Search contains SQL-like input | Treated as data; no SQL injection or query failure |
| EVT-27 | P1 | Event has zero available seats | Event remains visible but cannot be booked |
| EVT-28 | P1 | Event has already started | Event is not bookable |

## 3. Booking, pricing, cancellation and concurrency

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| BKG-01 | P0 | Book one ticket when seats are available | Confirmed booking; availability decreases by one |
| BKG-02 | P0 | Book multiple tickets | Correct ticket count and total stored |
| BKG-03 | P0 | Request zero tickets | 400; no booking or seat change |
| BKG-04 | P0 | Request negative tickets | 400; no booking or seat change |
| BKG-05 | P0 | Request fractional tickets | 400; no booking or seat change |
| BKG-06 | P0 | Request more than allowed maximum per booking | 400; no booking or seat change |
| BKG-07 | P0 | Request more tickets than available | 409; no booking or seat change |
| BKG-08 | P0 | Book an event that has started | 409; no booking or seat change |
| BKG-09 | P0 | Book an event that is in the past | 409; no booking or seat change |
| BKG-10 | P0 | Two simultaneous requests compete for the final seats | At most one succeeds; availability never becomes negative |
| BKG-11 | P0 | Booking insert fails after seat reservation | Entire transaction rolls back; availability restored |
| BKG-12 | P0 | Event price changes after a booking | Existing booking retains original unit/total price snapshot |
| BKG-13 | P0 | User views own bookings | Only that user's bookings returned, newest first |
| BKG-14 | P0 | User attempts to view another user's bookings | No other user's booking data disclosed |
| BKG-15 | P0 | User cancels own upcoming confirmed booking | Status becomes cancelled; seats restored exactly once |
| BKG-16 | P0 | User cancels another user's booking | 403; booking and seats unchanged |
| BKG-17 | P0 | User cancels an already cancelled booking | 409; seats not restored again |
| BKG-18 | P0 | User cancels booking after event starts | 409; booking remains confirmed |
| BKG-19 | P0 | Two concurrent cancellation requests for same booking | One succeeds; other fails; seats restored once |
| BKG-20 | P0 | Failure occurs while updating cancellation status or seats | Entire transaction rolls back |
| BKG-21 | P1 | User books maximum permitted ticket quantity | Booking succeeds if capacity permits |
| BKG-22 | P1 | User books when available seats exactly equal requested quantity | Booking succeeds; availability becomes zero |
| BKG-23 | P1 | User books when available seats are one less than requested | 409; no partial booking |
| BKG-24 | P1 | Client tampers with displayed total price | Server recalculates from trusted event price; client total ignored |
| BKG-25 | P1 | User double-clicks confirm booking | No duplicate booking from one confirmation interaction; server-side idempotency/guard policy enforced if implemented |

## 4. Frontend navigation, categories and search

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| UI-01 | P0 | Open discover page with no category query | All events selected and all events displayed |
| UI-02 | P0 | Click Concerts category pill | URL becomes `/?category=concerts`; Concerts selected; only concert events displayed |
| UI-03 | P0 | Click Sports category pill | URL and selected pill update; only sports events displayed |
| UI-04 | P0 | Click Theatre category pill | URL and selected pill update; only theatre events displayed |
| UI-05 | P0 | Click All events after selecting a category | Category query removed; All events selected; all events displayed |
| UI-06 | P0 | Open `/?category=concerts` directly | Concerts remains selected after data loads |
| UI-07 | P0 | Refresh a category-filtered URL | Same category remains selected and results remain filtered |
| UI-08 | P0 | Use browser Back after changing category | Previous URL, selected pill and results restored |
| UI-09 | P1 | Use browser Forward after category Back | Forward category restored |
| UI-10 | P1 | Click category tile in lower category section | Same URL-driven filter behaviour as category pill |
| UI-11 | P1 | Click Discover in navigation | Category query cleared and all events displayed |
| UI-12 | P1 | Search by event name | Matching cards displayed |
| UI-13 | P1 | Search by venue | Matching cards displayed |
| UI-14 | P1 | Search and category filter together | Results satisfy both filters |
| UI-15 | P1 | Search returns no matches | Helpful empty state displayed |
| UI-16 | P1 | API returns no events | Empty state displayed without broken layout |
| UI-17 | P1 | API unavailable | Clear error shown; preview data clearly identified if fallback is used |
| UI-18 | P1 | Click an event card | Correct event detail page opens |
| UI-19 | P1 | Browser Back from event detail | Returns to prior discovery URL/category |
| UI-20 | P1 | Open unknown event route | Friendly not-found state displayed |

## 5. Event details and checkout confirmation UX

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| CHK-01 | P0 | Event details load | Correct image, title, description, date, venue and price displayed |
| CHK-02 | P0 | Increase ticket quantity | Quantity and total update immediately |
| CHK-03 | P0 | Decrease ticket quantity | Quantity and total update immediately |
| CHK-04 | P0 | Decrease quantity below one | Control disabled; quantity remains at least one |
| CHK-05 | P0 | Increase quantity above available seats | Control disabled; quantity never exceeds availability |
| CHK-06 | P1 | Increase quantity above configured per-booking cap | Control disabled at configured cap |
| CHK-07 | P0 | Click Continue to checkout while logged in | Branded in-app confirmation dialog opens |
| CHK-08 | P0 | Open confirmation dialog | Event name, venue/date, ticket quantity and total shown correctly |
| CHK-09 | P0 | Open confirmation dialog | Booking API is not called merely by opening the dialog |
| CHK-10 | P0 | Click Go back in confirmation dialog | Dialog closes; no booking request is made |
| CHK-11 | P0 | Click close button in confirmation dialog | Dialog closes; no booking request is made |
| CHK-12 | P1 | Press Escape in confirmation dialog | Dialog closes when no request is in progress |
| CHK-13 | P0 | Confirm booking | Booking API called with selected ticket quantity |
| CHK-14 | P0 | Booking API succeeds | Success state shown only after successful API response |
| CHK-15 | P0 | Booking API returns 409/500 | Error displayed; no success state shown |
| CHK-16 | P0 | Payment provider is not configured | UI clearly says reservation only/no payment collected; does not claim payment success |
| CHK-17 | P0 | Click Continue to checkout while logged out | User is sent to login; no booking request made |
| CHK-18 | P1 | Event sold out | Booking action disabled |
| CHK-19 | P1 | Event already started | Booking action disabled |
| CHK-20 | P1 | Dialog opened on mobile viewport | Dialog fits viewport and actions remain usable |
| CHK-21 | P1 | Keyboard navigation in dialog | Focusable controls have visible focus and meaningful accessible names |

## 6. Authentication and booking frontend flows

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| FLOW-01 | P1 | Submit empty login form | Required-field validation prevents submission |
| FLOW-02 | P1 | Submit malformed email | Email validation prevents submission |
| FLOW-03 | P1 | Register valid user | Account created and login can proceed |
| FLOW-04 | P1 | Login valid user | User name and logout action displayed |
| FLOW-05 | P1 | Refresh after login | Session is restored according to token storage policy |
| FLOW-06 | P1 | Logout | Local session cleared and protected views no longer accessible |
| FLOW-07 | P0 | Open My Tickets while logged out | Login prompt shown |
| FLOW-08 | P0 | Open My Tickets while logged in | Only current user's bookings shown |
| FLOW-09 | P1 | Cancel eligible booking | Booking cancellation API called and list refreshed |
| FLOW-10 | P1 | Cancel ineligible/past booking | Cancel action hidden or disabled |
| FLOW-11 | P1 | Cancellation API fails | Error shown; UI does not falsely mark booking cancelled |

## 7. Admin UI

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| ADM-01 | P0 | Normal user opens Admin page | Admin controls unavailable; access denied message shown |
| ADM-02 | P0 | Admin opens Admin page | Event management interface shown |
| ADM-03 | P1 | Admin submits valid event form | Event created and list refreshed |
| ADM-04 | P0 | Admin submits invalid required fields | Validation shown; no API mutation |
| ADM-05 | P0 | Admin creates duplicate event code | Clear conflict message shown |
| ADM-06 | P1 | Admin edits event | Updated event details shown after success |
| ADM-07 | P1 | Admin adds valid seats | Availability refreshed after success |
| ADM-08 | P0 | Admin attempts invalid seat addition | Error shown; no seat count change |
| ADM-09 | P1 | Admin deletes event with no bookings | Confirmation required; event removed after success |
| ADM-10 | P0 | Admin deletes event with booking history | API conflict shown; history preserved |

## 8. Security, reliability, performance and operations

| ID | Priority | Scenario | Expected result |
|---|---|---|---|
| OPS-01 | P0 | Health endpoint requested | `/api/health` returns healthy response |
| OPS-02 | P0 | Invalid JSON body sent | Controlled 4xx response; process remains running |
| OPS-03 | P1 | Request body exceeds configured limit | 413 response |
| OPS-04 | P0 | Excessive API requests | 429 response and rate-limit headers |
| OPS-05 | P0 | Database unavailable | Safe 5xx response; no sensitive connection details exposed |
| OPS-06 | P0 | Missing/weak JWT secret at startup | Application refuses to start |
| OPS-07 | P0 | Production error response | No stack trace, SQL text, password or secrets exposed |
| OPS-08 | P0 | SQL injection strings in search/input | Parameterized query treats input as data |
| OPS-09 | P0 | Supabase TLS connection | Certificate validation enabled; no insecure TLS bypass |
| OPS-10 | P1 | Render health check after deployment | Health endpoint succeeds |
| OPS-11 | P1 | Database connection pool reaches configured capacity | Requests queue/fail safely; no process crash |
| OPS-12 | P1 | Repeated database pool errors | Structured logs emitted without credentials |
| OPS-13 | P1 | Frontend JavaScript/API error | Useful console/error log emitted; user receives understandable message |
| OPS-14 | P1 | Images fail to load | Text and booking controls remain usable |
| OPS-15 | P1 | Desktop viewport | Layout has no unintended horizontal overflow |
| OPS-16 | P1 | Mobile viewport | Navigation, cards, forms and modal remain usable |
| OPS-17 | P2 | Keyboard-only navigation | All interactive controls reachable with visible focus |
| OPS-18 | P2 | Screen reader inspection | Buttons, inputs, dialog and errors have meaningful labels/roles |
| OPS-19 | P1 | Slow API response | Loading state shown; duplicate actions prevented while request is pending |
| OPS-20 | P1 | Concurrent bookings at database layer | Seat count never negative and booking/seat update remains atomic |

## 9. Playwright browser automation coverage

The initial Playwright suite is intended to automate these browser-level cases:

- UI-01 through UI-08: category selection, URL synchronization, All events reset, deep links and browser history.
- CHK-02 through CHK-05: quantity and total calculation.
- CHK-07 through CHK-16: branded checkout modal, no request before confirmation, cancel/back behaviour, success and failure handling.

Playwright browser tests use mocked API responses, so they validate frontend behaviour deterministically. They do **not** prove that Supabase, Express routes, SQL transactions or concurrent booking logic work. Those need backend/API integration tests against a dedicated non-production database or controlled test data.

## 10. Execution report template

For every test actually executed, record:

| Field | Value |
|---|---|
| Test ID | e.g. UI-02 |
| Date/time | Actual execution timestamp |
| Commit/build | Git commit SHA or build identifier |
| Environment | Local browser / Render production |
| Result | PASS / FAIL / BLOCKED / NOT RUN |
| Actual result | What happened |
| Evidence | Screenshot, trace, log or API response |
| Defect reference | Issue/bug ID, if failed |

Do not mark planned or unexecuted cases as PASS. Never run destructive booking/admin automation against production customer data.
