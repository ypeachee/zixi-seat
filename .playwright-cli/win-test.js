async (page) => {
  await page.evaluate(() => document.body.dataset.step = '1');
  await page.locator('#step1').evaluate((node) => { node.hidden = false; });
  await page.locator('[data-win="北"]').click();
  return {
    pressed: await page.locator('[data-win="北"]').getAttribute('aria-pressed'),
    classes: await page.locator('[data-win="北"]').getAttribute('class')
  };
}
