import { Page, expect } from '@playwright/test';
import { API_URL } from '../../playwright.config';

/** A backend write as captured from the browser. */
export type RawWrite = { method: string; url: string; body: string | null; status: number };

/** A write with volatile values (ids, dates, images) replaced by stable placeholders. */
export type NormalizedWrite = { method: string; path: string; status: number; body: unknown };

/** Writes recorded on a page, in response order. */
export type WriteLog = { readonly writes: RawWrite[] };

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const OBJECT_ID = /\b[0-9a-f]{24}\b/g;
const MASKED_KEYS = new Set(['password', 'createdAt', 'updatedAt', 'coordinate']);

/**
 * Record every write the page sends to the backend (POST, PUT, PATCH, DELETE), except
 * the login.
 *
 * :param page: Page to observe; attach before triggering the flow.
 * :return: Live log, filled as responses arrive.
 */
export function recordWrites(page: Page): WriteLog {
  const log: WriteLog = { writes: [] };
  page.on('response', (response) => {
    const request = response.request();
    const url = response.url();
    if (!url.startsWith(API_URL) || !WRITE_METHODS.has(request.method())) {
      return;
    }
    if (new URL(url).pathname.endsWith('/auth/login')) {
      return;
    }
    log.writes.push({ method: request.method(), url, body: request.postData(), status: response.status() });
  });
  return log;
}

/**
 * Turn recorded writes into a stable form for snapshots:
 * 1. path relative to API_URL (pathname + search), body parsed as JSON (null if empty);
 * 2. 24-hex ids replaced by `<id:N>`, numbered by first appearance (writes in order,
 *    path before body, body depth-first in key insertion order);
 * 3. `password`, `createdAt`, `updatedAt` and `coordinate` values masked;
 * 4. data URIs replaced by `<image>` and uploaded image URLs by `<image-url>`.
 *
 * :param raw: Writes as recorded by `recordWrites`.
 * :return: Normalized writes, same order.
 */
export function normalizeWrites(raw: RawWrite[]): NormalizedWrite[] {
  const ids = new Map<string, string>();
  const replaceIds = (text: string): string =>
    text.replace(OBJECT_ID, (id) => {
      if (!ids.has(id)) {
        ids.set(id, `<id:${ids.size + 1}>`);
      }
      return ids.get(id)!;
    });
  return raw.map((write) => {
    const path = replaceIds(apiPath(write.url));
    const body = write.body ? JSON.parse(write.body) : null;
    const withIds = mapStrings(body, replaceIds);
    return { method: write.method, path, status: write.status, body: maskValues(withIds) };
  });
}

/**
 * Path of a backend URL relative to API_URL, with its query string.
 *
 * :param url: Absolute backend URL.
 */
function apiPath(url: string): string {
  const { pathname, search } = new URL(url);
  const base = new URL(API_URL).pathname.replace(/\/$/, '');
  return (pathname.startsWith(base) ? pathname.slice(base.length) : pathname) + search;
}

/**
 * Apply a function to every string of a JSON value, depth-first in key insertion order.
 *
 * :param value: Parsed JSON value.
 * :param fn: Replacement for each string.
 */
function mapStrings(value: unknown, fn: (text: string) => string): unknown {
  if (typeof value === 'string') {
    return fn(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => mapStrings(item, fn));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapStrings(item, fn)]));
  }
  return value;
}

/**
 * Mask volatile keys and replace images, at any depth.
 *
 * :param value: JSON value with ids already replaced.
 */
function maskValues(value: unknown): unknown {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/')) {
      return '<image>';
    }
    return value.includes('/resources/images/') ? '<image-url>' : value;
  }
  if (Array.isArray(value)) {
    return value.map(maskValues);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, MASKED_KEYS.has(key) ? '<masked>' : maskValues(item)]),
    );
  }
  return value;
}

/**
 * Assert the HTTP statuses of the recorded writes, in order.
 *
 * :param log: Log returned by `recordWrites`.
 * :param expected: Expected statuses, one per write.
 */
export function expectStatuses(log: WriteLog, expected: number[]): void {
  expect(log.writes.map((w) => w.status)).toEqual(expected);
}

/**
 * Compare the normalized writes with the `<name>.json` snapshot.
 *
 * :param log: Log returned by `recordWrites`.
 * :param name: Snapshot name, without extension.
 */
export function expectWrites(log: WriteLog, name: string): void {
  expect(JSON.stringify(normalizeWrites(log.writes), null, 2) + '\n').toMatchSnapshot(`${name}.json`);
}
