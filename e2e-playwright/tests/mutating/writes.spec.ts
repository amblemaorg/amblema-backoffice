import { API_URL } from '../../playwright.config';
import { expect, test } from '../fixtures';
import { waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { RawWrite, expectStatuses, normalizeWrites, recordWrites } from './writes';

/**
 * Self-checks of the mutating infrastructure: write normalization and the session
 * created after a reseed. Nothing is written to amblema_qa.
 */

test('normalizeWrites numbers ids by first appearance', () => {
  const raw: RawWrite[] = [
    {
      method: 'POST',
      url: `${API_URL}/users/aaaaaaaaaaaaaaaaaaaaaaaa?userType=1`,
      body: JSON.stringify({ role: 'bbbbbbbbbbbbbbbbbbbbbbbb' }),
      status: 201,
    },
    { method: 'DELETE', url: `${API_URL}/projects/bbbbbbbbbbbbbbbbbbbbbbbb`, body: null, status: 200 },
  ];
  const [user, project] = normalizeWrites(raw);
  expect(user.path).toBe('/users/<id:1>?userType=1');
  expect((user.body as { role: string }).role).toBe('<id:2>');
  expect(project.path).toBe('/projects/<id:2>');
  expect(project.body).toBeNull();
});

test('normalizeWrites masks volatile values', () => {
  const body = {
    password: 'secret',
    createdAt: '2026-11-30T10:00:00Z',
    image: 'data:image/png;base64,AAA',
    photo: 'http://localhost:10505/resources/images/x.png',
  };
  const [write] = normalizeWrites([
    { method: 'PUT', url: `${API_URL}/users/1`, body: JSON.stringify(body), status: 200 },
  ]);
  expect(write.body).toEqual({
    password: '<masked>',
    createdAt: '<masked>',
    image: '<image>',
    photo: '<image-url>',
  });
});

test('normalizeWrites reads multipart/form-data fields and masks files', () => {
  const boundary = '----e2eBoundary';
  const body = [
    `--${boundary}`,
    'Content-Disposition: form-data; name="description"',
    '',
    'Texto',
    `--${boundary}`,
    'Content-Disposition: form-data; name="file"; filename="a.pdf"',
    'Content-Type: application/pdf',
    '',
    '%PDF-binary',
    `--${boundary}`,
    'Content-Disposition: form-data; name="date"',
    '',
    '2027-05-20T04:00:00.000Z',
    `--${boundary}--`,
    '',
  ].join('\r\n');
  const [write] = normalizeWrites([
    {
      method: 'PUT',
      url: `${API_URL}/lapseactivities/aaaaaaaaaaaaaaaaaaaaaaaa`,
      body,
      status: 200,
      contentType: `multipart/form-data; boundary=${boundary}`,
    },
  ]);
  expect(write.path).toBe('/lapseactivities/<id:1>');
  expect(write.body).toEqual({ description: 'Texto', file: '<file>', date: '2027-05-20T04:00:00.000Z' });
  expect(Object.keys(write.body as object)).toEqual(['description', 'file', 'date']);
});

test('recordWrites keeps send order when responses arrive out of order', async ({ page }) => {
  // Fake endpoint answered by the route: nothing reaches the backend.
  const fake = `${API_URL}/__e2e-record-order`;
  await page.route(`${fake}/**`, async (route) => {
    if (route.request().url().endsWith('/slow')) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    await route.fulfill({ status: route.request().url().endsWith('/slow') ? 201 : 200, body: '{}' });
  });
  const log = recordWrites(page);
  await page.evaluate(async (base) => {
    const slow = fetch(`${base}/slow`, { method: 'POST', body: '{}', mode: 'no-cors' });
    await new Promise((resolve) => setTimeout(resolve, 50));
    await fetch(`${base}/fast`, { method: 'POST', body: '{}', mode: 'no-cors' });
    await slow;
  }, fake);
  await expectStatuses(log, [201, 200]);
  // Responses arrive fast-then-slow; the log keeps the send order.
  expect(log.writes.map((w) => new URL(w.url).pathname)).toEqual([
    '/__e2e-record-order/slow',
    '/__e2e-record-order/fast',
  ]);
});

test.describe('session', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test('session after reseed is accepted for writes', async ({ page }) => {
    await page.goto('/pages/admin-users');
    expect(await waitForRows(page)).toBeGreaterThan(0);
    const token = await page.evaluate(() => localStorage.getItem('JWT_TOKEN'));
    expect(token).toBeTruthy();
    // An empty body fails validation (400) only when the token is accepted; a token
    // issued before the reseed gets 403. Nothing is created.
    const response = await page.request.post(`${API_URL}/users?userType=1`, {
      data: {},
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(400);
  });
});
