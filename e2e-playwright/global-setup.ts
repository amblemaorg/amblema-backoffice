import { API_URL, BASE_URL } from './playwright.config';
import { SUPERADMIN } from './tests/data';

/**
 * Abort the run unless the frontend talks to the local API and the local backend
 * answers with the QA seed.
 */
export default async function globalSetup(): Promise<void> {
  await assertFrontendUsesLocalApi();
  await assertBackendHasQaSeed();
}

/**
 * The served bundle must embed the local API and never the production one
 * (environment.prod.ts points to https://amblema.org/api/). Protects against
 * serving a production build or an edited environment.ts.
 */
async function assertFrontendUsesLocalApi(): Promise<void> {
  const index = await (await fetch(BASE_URL)).text();
  const scripts = [...index.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map((m) => m[1]);
  if (!scripts.length) {
    throw new Error(`No scripts found in ${BASE_URL}: is the backoffice running?`);
  }
  const bundles = await fetchWithStaticImports(scripts.map((src) => new URL(src, BASE_URL).href));
  // Dev bundles keep comments: environment.ts has a commented-out production `api` line.
  const code = bundles
    .join('\n')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
  if (code.includes('amblema.org/api')) {
    throw new Error(`${BASE_URL} serves a bundle pointing to the production API. Aborting.`);
  }
  if (!code.includes(new URL(API_URL).host)) {
    throw new Error(`${BASE_URL} does not use the local API ${API_URL}. Aborting.`);
  }
}

/**
 * Fetch the entry scripts and every module they import statically, transitively. The
 * application builder (esbuild) moves shared code such as environment.ts into chunks that
 * main imports, so the entry scripts alone may not contain the API URL. Dynamic imports
 * (lazy routes) are not followed.
 *
 * :param entries: Absolute URLs of the scripts listed in index.html.
 * :return: Source of every fetched module.
 */
async function fetchWithStaticImports(entries: string[]): Promise<string[]> {
  // Relative (`./chunk.js`, build output) or root-absolute (`/chunk.js`, Angular 21 dev server).
  const staticImport = /(?:\bfrom|\bimport)\s*["']((?:\.{1,2}\/|\/(?!\/))[^"']+\.js)["']/g;
  const seen = new Set<string>(entries);
  const queue = [...entries];
  const sources: string[] = [];
  while (queue.length) {
    const url = queue.shift() as string;
    const source = await (await fetch(url)).text();
    sources.push(source);
    for (const match of source.matchAll(staticImport)) {
      const next = new URL(match[1], url).href;
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return sources;
}

/**
 * The QA superadmin only exists in amblema_qa (scripts/seed_qa.py in the backend),
 * so a successful login proves the backend is not pointing to another database.
 */
async function assertBackendHasQaSeed(): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: SUPERADMIN.email, password: SUPERADMIN.password }),
    });
  } catch (error) {
    throw new Error(`Backend not reachable at ${API_URL}: ${error}`);
  }
  if (response.status !== 200) {
    throw new Error(
      `QA superadmin login failed (${response.status}). Start the backend with ` +
        'docker-compose.e2e.yml and run scripts/seed_qa.py --reset.',
    );
  }
}
