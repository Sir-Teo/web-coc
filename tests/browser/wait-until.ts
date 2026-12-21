import { expect, type Page } from '@playwright/test';

/**
 * Waits for an async page predicate. `page.waitForFunction` does not await one: the promise it
 * returns is already truthy, so the wait ends at once.
 */
export async function waitUntil<T>(
  page: Page,
  predicate: (arg: T) => Promise<unknown>,
  arg?: T,
  { timeout = 30_000 }: { timeout?: number } = {},
) {
  await expect
    .poll(async () => !!(await page.evaluate(predicate as (arg: unknown) => unknown, arg)), {
      timeout,
    })
    .toBe(true);
}
