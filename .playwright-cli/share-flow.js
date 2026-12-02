async (page) => {
  await page.locator('#next3').click();
  await page.waitForSelector('#step4:not([hidden])');
  const result = {
    step: await page.evaluate(() => document.body.dataset.step),
    conclusion: (await page.locator('#conclusionTitle').innerText()).replace(/\s+/g, ' '),
    windows: await page.locator('#roomSvgWrap .window-line').count(),
    roomCells: await page.locator('#roomSvgWrap .room-cell').count(),
    tarotSummary: await page.locator('#tarotSummaryWrap').evaluate((node) => !node.hidden)
  };
  const popupPromise = page.context().waitForEvent('page');
  await page.locator('#generateShareButton').click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await popup.waitForTimeout(300);
  const share = {
    url: popup.url(),
    heading: await popup.locator('#shareSiteTitle').textContent(),
    room: await popup.locator('#posterRoom').textContent(),
    conclusion: (await popup.locator('#posterConclusion').innerText()).replace(/\s+/g, ' '),
    actions: await popup.locator('#posterActions li').count(),
    windows: await popup.locator('#shareRoomSvg .window-line').count(),
    qrSvg: await popup.locator('#siteQr svg').count(),
    urlText: await popup.locator('#siteUrl').textContent(),
    tarotRows: await popup.locator('#posterTarotRows .poster-tarot-row').count(),
    hashUnchangedBefore: popup.url().includes('#s=')
  };
  return { result, share };
}
