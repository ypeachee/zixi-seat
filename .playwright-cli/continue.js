async (page) => {
  await page.locator('[data-win="东北"]').click();
  await page.locator('label').filter({ hasText: '大厅型（百人以上）' }).click();
  await page.locator('#next1').click();
  await page.locator('[data-shichen="巳"]').click();
  await page.locator('#next2').click();
  await page.waitForSelector('#deckRail .deck-card');
  return {
    step: await page.evaluate(() => document.body.dataset.step),
    wins: await page.evaluate(() => Array.from(document.querySelectorAll('[data-win][aria-pressed="true"]')).map((node) => node.dataset.win)),
    deckCount: await page.locator('#deckRail .deck-card').count()
  };
}
