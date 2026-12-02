async (page) => {
  await page.locator('#roomNameInput').fill('图书馆三楼东侧');
  await page.locator('#citySelect').selectOption('北京');
  await page.locator('#doorSelect').selectOption('北');
  await page.locator('[data-win="北"]').click();
  await page.locator('[data-win="东北"]').click();
  await page.locator('label').filter({ hasText: '大厅型（百人以上）' }).click();
  await page.locator('#next1').click();
  await page.locator('[data-shichen="巳"]').click();
  await page.locator('#next2').click();
  await page.waitForSelector('#deckRail .deck-card');
  return {
    step: await page.evaluate(() => document.body.dataset.step),
    deckCount: await page.locator('#deckRail .deck-card').count(),
    status: await page.locator('#pickStatus').textContent(),
    hallChecked: await page.locator('input[name="roomType"][value="hall"]').isChecked(),
    wins: await page.evaluate(() => Array.from(document.querySelectorAll('[data-win][aria-pressed="true"]')).map((node) => node.dataset.win))
  };
}
