import type { FullConfig, Reporter, Suite } from '@playwright/test/reporter';

/**
 * Environment variable through which the runner tells the workers whether the mutating
 * project runs alone. Workers are forked after `onBegin`, so they inherit it.
 */
export const RUN_GUARD_ENV = 'E2E_MUTATING_RUN';

/** Value of RUN_GUARD_ENV when no other project has tests scheduled in the run. */
export const RUN_ISOLATED = 'isolated';

/** Name of the project that writes to amblema_qa. */
const MUTATING_PROJECT = 'mutating';

/**
 * Reporter (registered in playwright.config.ts) that inspects the scheduled tests before
 * any worker starts and records in RUN_GUARD_ENV whether the "mutating" project shares the
 * run with other projects. `reseedAndLogin` refuses to reseed unless it runs alone: a
 * reseed in the middle of the readonly suite would change the data it compares and
 * invalidate its session.
 *
 * A reporter is used because only `onBegin` sees the tests after the `--project`, file
 * and `-g` filters; global setup and the workers do not.
 */
export default class MutatingRunGuard implements Reporter {
  /**
   * Record the projects that have tests in this run.
   *
   * :param _config: Resolved configuration (unused).
   * :param suite: Root suite, one child suite per project.
   */
  onBegin(_config: FullConfig, suite: Suite): void {
    const scheduled = suite.suites.filter((project) => project.allTests().length > 0).map((project) => project.title);
    const others = scheduled.filter((name) => name !== MUTATING_PROJECT);
    process.env[RUN_GUARD_ENV] = others.length === 0 ? RUN_ISOLATED : `mixed: ${scheduled.join(', ')}`;
  }

  /** Print nothing: the configured reporters keep the console output. */
  printsToStdio(): boolean {
    return false;
  }
}
