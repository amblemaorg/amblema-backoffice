import { Page, Request, expect } from '@playwright/test';
import { API_URL } from '../../playwright.config';

/**
 * A backend write as captured from the browser. `status` is 0 while the response is
 * pending and -1 if the request failed without a response. `contentType` is the request
 * Content-Type header (absent in hand-built writes, which are then read as JSON).
 */
export type RawWrite = { method: string; url: string; body: string | null; status: number; contentType?: string };

export type NormalizedWrite = { method: string; path: string; status: number; body: unknown };

/** Writes recorded on a page, in send order. */
export type WriteLog = { readonly writes: RawWrite[] };

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const OBJECT_ID = /\b[0-9a-f]{24}\b/g;
const MASKED_KEYS = new Set(['password', 'createdAt', 'updatedAt', 'coordinate']);

/**
 * Record every write the page sends to the backend (POST, PUT, PATCH, DELETE), except
 * the login.
 *
 * Entries are added in send order (on 'request'), so concurrent writes finishing out of
 * order keep a stable `<id:N>` numbering; the status is filled in when the request ends.
 *
 * :param page: Page to observe; attach before triggering the flow.
 * :return: Live log, filled as requests are sent and answered.
 */
export function recordWrites(page: Page): WriteLog {
  const log: WriteLog = { writes: [] };
  const pending = new Map<Request, RawWrite>();
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(API_URL) || !WRITE_METHODS.has(request.method())) {
      return;
    }
    if (new URL(url).pathname.endsWith('/auth/login')) {
      return;
    }
    const write: RawWrite = {
      method: request.method(),
      url,
      body: request.postData(),
      status: 0,
      contentType: request.headers()['content-type'],
    };
    pending.set(request, write);
    log.writes.push(write);
  });
  const settle = async (request: Request): Promise<void> => {
    const write = pending.get(request);
    if (!write) {
      return;
    }
    pending.delete(request);
    const response = await request.response();
    write.status = response ? response.status() : -1;
  };
  page.on('requestfinished', settle);
  page.on('requestfailed', settle);
  return log;
}

/**
 * Turn recorded writes into a stable form for snapshots:
 * 1. path relative to API_URL (pathname + search), body parsed as JSON (null if empty);
 *    a multipart/form-data body becomes an object of its fields in send order, with file
 *    parts as `<file>`;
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
    const body = parseBody(write);
    const withIds = mapStrings(body, replaceIds);
    return { method: write.method, path, status: write.status, body: maskValues(withIds) };
  });
}

/**
 * Parse a recorded body: JSON, or the fields of a multipart/form-data body.
 *
 * :param write: Recorded write.
 * :return: Parsed body; null if the request had no body.
 */
function parseBody(write: RawWrite): unknown {
  if (!write.body) {
    return null;
  }
  const boundary = /^multipart\/form-data;.*boundary=("?)([^";]+)\1/i.exec(write.contentType ?? '')?.[2];
  return boundary ? parseMultipart(write.body, boundary) : JSON.parse(write.body);
}

/**
 * Fields of a multipart/form-data body, in send order. File parts (with a `filename`)
 * become `<file>`; text parts keep their value.
 *
 * :param body: Raw body as sent.
 * :param boundary: Boundary from the Content-Type header.
 * :return: Object mapping each field name to its value.
 */
function parseMultipart(body: string, boundary: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const part of body.split(`--${boundary}`)) {
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) {
      continue; // preamble or the closing "--"
    }
    const headers = part.slice(0, headerEnd);
    const name = /name="([^"]*)"/i.exec(headers)?.[1];
    if (name === undefined) {
      continue;
    }
    const value = part.slice(headerEnd + 4).replace(/\r\n$/, '');
    fields[name] = /filename="/i.test(headers) ? '<file>' : value;
  }
  return fields;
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
 * Wait until the recorded writes have exactly the expected statuses, in order. Responses
 * can arrive after the UI step that triggered them, so this polls (default expect
 * timeout). Await it before `expectWrites`, which compares the log as it is.
 *
 * :param log: Log returned by `recordWrites`.
 * :param expected: Expected statuses, one per write.
 */
export async function expectStatuses(log: WriteLog, expected: number[]): Promise<void> {
  await expect.poll(() => log.writes.map((w) => w.status)).toEqual(expected);
}

/**
 * Compare the normalized writes with the `<name>.json` snapshot. Call it after awaiting
 * `expectStatuses`, so the log is complete before a missing reference is written.
 *
 * :param log: Log returned by `recordWrites`.
 * :param name: Snapshot name, without extension.
 */
export function expectWrites(log: WriteLog, name: string): void {
  expect(JSON.stringify(normalizeWrites(log.writes), null, 2) + '\n').toMatchSnapshot(`${name}.json`);
}
