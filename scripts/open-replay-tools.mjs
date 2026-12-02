// A short recording can finish and open its tools between the log tap and the next input.
/** @param {import('@playwright/test').Page} page */
export async function openReplayTools(page) {
  await page.locator('.replay-controls').waitFor();
  await page.getByRole('button', { name: 'Replay tools', exact: true })
    .evaluateAll(([toggle]) => toggle?.click());
}
