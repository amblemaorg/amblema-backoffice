import { API_URL } from './playwright.config';
import { SUPERADMIN } from './tests/data';

/**
 * Abort the run unless the local backend answers with the QA seed.
 *
 * The QA superadmin only exists in amblema_qa (scripts/seed_qa.py in the backend),
 * so a successful login proves the backend is not pointing to another database.
 */
export default async function globalSetup(): Promise<void> {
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
