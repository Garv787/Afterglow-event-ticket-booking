import { expect, Page, test } from '@playwright/test';

const events = [
  {
    id: 'concert-1', event_code: 'LIVE-001', name: 'Neon Nights: Live in Concert',
    description: 'Live music under the city lights.', venue: 'JLN Stadium, New Delhi',
    category_name: 'Concerts', category_slug: 'concerts', event_date: '2027-02-14T19:00:00+05:30',
    ticket_price: 1499, available_seats: 5, image_url: ''
  },
  {
    id: 'sports-1', event_code: 'SPORT-001', name: 'Champions League: Fan Experience',
    description: 'A night of football.', venue: 'Indira Gandhi Arena, New Delhi',
    category_name: 'Sports', category_slug: 'sports', event_date: '2027-02-20T18:30:00+05:30',
    ticket_price: 799, available_seats: 8, image_url: ''
  }
];

async function mockApi(page: Page, bookingStatus = 201) {
  let bookingRequests = 0;
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;

    if (pathname === '/api/events/categories') {
      return route.fulfill({ json: { success: true, categories: [
        { id: 'cat-concerts', name: 'Concerts', slug: 'concerts' },
        { id: 'cat-sports', name: 'Sports', slug: 'sports' }
      ] } });
    }

    if (pathname === '/api/events' && route.request().method() === 'GET') {
      const category = url.searchParams.get('category');
      const results = category ? events.filter(event => event.category_slug === category) : events;
      return route.fulfill({ json: { success: true, events: results, page: 1, limit: 12 } });
    }

    const eventMatch = pathname.match(/^\/api\/events\/([^/]+)$/);
    if (eventMatch && route.request().method() === 'GET') {
      const event = events.find(item => item.id === eventMatch[1]);
      return route.fulfill(event
        ? { json: { success: true, event } }
        : { status: 404, json: { message: 'Event not found' } });
    }

    if (/^\/api\/events\/[^/]+\/book$/.test(pathname) && route.request().method() === 'POST') {
      bookingRequests += 1;
      return route.fulfill(bookingStatus === 201
        ? { status: 201, json: { success: true, booking: { id: 'booking-123', tickets: 2, total_price: 2998 } } }
        : { status: bookingStatus, json: { message: 'Not enough seats are available.' } });
    }

    return route.fulfill({ status: 404, json: { message: 'Unexpected API request' } });
  });
  return () => bookingRequests;
}

async function signInTestUser(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('afterglow_token', 'playwright-test-token');
    localStorage.setItem('afterglow_user', JSON.stringify({ id: 'user-1', name: 'Garv Test', role: 'user' }));
  });
}

test.describe('discover category navigation', () => {
  test('starts with all events selected and all events visible (UI-01)', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');

    await expect(page.locator('.category-pills').getByRole('button', { name: 'All events' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Neon Nights: Live in Concert/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Champions League: Fan Experience/ })).toBeVisible();
  });

  test('selecting a category updates URL and results; All events resets both (UI-02, UI-05)', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');

    const pills = page.locator('.category-pills');
    await pills.getByRole('button', { name: 'Concerts' }).click();
    await expect(page).toHaveURL('/?category=concerts');
    await expect(pills.getByRole('button', { name: 'Concerts' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Neon Nights: Live in Concert/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Champions League/ })).toHaveCount(0);

    await pills.getByRole('button', { name: 'All events' }).click();
    await expect(page).toHaveURL('/');
    await expect(pills.getByRole('button', { name: 'All events' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Neon Nights: Live in Concert/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Champions League: Fan Experience/ })).toBeVisible();
  });

  test('deep links and browser Back/Forward keep the selected category in sync (UI-06, UI-08, UI-09)', async ({ page }) => {
    await mockApi(page);
    await page.goto('/?category=concerts');
    const pills = page.locator('.category-pills');
    await expect(pills.getByRole('button', { name: 'Concerts' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Champions League/ })).toHaveCount(0);

    await pills.getByRole('button', { name: 'Sports' }).click();
    await expect(page).toHaveURL('/?category=sports');
    await page.goBack();
    await expect(page).toHaveURL('/?category=concerts');
    await expect(pills.getByRole('button', { name: 'Concerts' })).toHaveAttribute('aria-pressed', 'true');
    await page.goForward();
    await expect(page).toHaveURL('/?category=sports');
    await expect(pills.getByRole('button', { name: 'Sports' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('category tiles and Discover navigation use the same URL-driven filter (UI-10, UI-11)', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await page.getByRole('button', { name: /Concerts Explore/ }).click();
    await expect(page).toHaveURL('/?category=concerts');
    await expect(page.locator('.category-pills').getByRole('button', { name: 'Concerts' })).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('navigation').getByRole('button', { name: 'Discover' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('.category-pills').getByRole('button', { name: 'All events' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Champions League: Fan Experience/ })).toBeVisible();
  });
});

test('logged-out users are redirected to login without a booking request (CHK-17)', async ({ page }) => {
  const bookingRequests = await mockApi(page);
  await page.goto('/events/concert-1');
  await page.getByRole('button', { name: /Log in to book/ }).click();

  await expect(page).toHaveURL('/login');
  expect(bookingRequests()).toBe(0);
});

test.describe('checkout confirmation', () => {
  test.beforeEach(async ({ page }) => {
    await signInTestUser(page);
  });

  test('shows selected quantity and total; opening dialog does not book (CHK-02, CHK-07, CHK-08, CHK-09)', async ({ page }) => {
    const bookingRequests = await mockApi(page);
    await page.goto('/');
    await page.getByRole('button', { name: /Neon Nights: Live in Concert/ }).click();
    await expect(page.getByRole('heading', { name: 'Neon Nights: Live in Concert' })).toBeVisible();
    await page.locator('.quantity button').last().click();
    await expect(page.locator('.quantity b')).toHaveText('2');
    await page.getByRole('button', { name: /Continue to checkout/ }).click();

    const dialog = page.getByRole('dialog', { name: 'Confirm your tickets' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Neon Nights: Live in Concert')).toBeVisible();
    await expect(dialog.getByText('JLN Stadium, New Delhi')).toBeVisible();
    await expect(dialog.getByText('₹2,998')).toBeVisible();
    await expect(dialog.getByText('This is a reservation only. No payment will be collected.')).toBeVisible();
    expect(bookingRequests()).toBe(0);
  });

  test('Go back, close button and Escape close the dialog without booking (CHK-10, CHK-11, CHK-12)', async ({ page }) => {
    const bookingRequests = await mockApi(page);
    await page.goto('/events/concert-1');
    await page.getByRole('button', { name: /Continue to checkout/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const close = page.getByRole('button', { name: 'Close confirmation' });
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Confirm booking' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.getByRole('button', { name: 'Go back' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: /Continue to checkout/ }).click();
    await page.getByRole('button', { name: 'Close confirmation' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: /Continue to checkout/ }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(bookingRequests()).toBe(0);
  });

  test('books only after confirmation and displays success only after API success (CHK-13, CHK-14)', async ({ page }) => {
    const bookingRequests = await mockApi(page);
    await page.goto('/events/concert-1');
    await page.getByRole('button', { name: /Continue to checkout/ }).click();
    await page.getByRole('button', { name: 'Confirm booking' }).click();

    await expect(page.locator('.booking-success')).toContainText('Booking confirmed');
    await expect(page.getByText('Demo checkout only — no payment was taken.')).toBeVisible();
    expect(bookingRequests()).toBe(1);
  });

  test('displays booking API errors without showing success (CHK-15)', async ({ page }) => {
    await mockApi(page, 409);
    await page.goto('/events/concert-1');
    await page.getByRole('button', { name: /Continue to checkout/ }).click();
    await page.getByRole('button', { name: 'Confirm booking' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.booking-card .form-message')).toContainText('Not enough seats');
    await expect(page.locator('.booking-success')).toHaveCount(0);
  });
});
