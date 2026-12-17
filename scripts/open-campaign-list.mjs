/** Follow Battle to the village list. The first-raid guide opens Payback directly. */
export async function openCampaignList(page, input = 'click') {
  await page.locator('.attack-btn')[input]();
  const list = page.locator('#campaign-section');
  const shortcut = page.locator('[data-action="campaign-view:list"]');
  await list.or(shortcut).first().waitFor({ state: 'visible' });
  if (!(await list.count())) await shortcut[input]();
  await list.waitFor({ state: 'visible' });
}
