async (page) => {
  const cards = page.locator('#deckRail .deck-card');
  await cards.nth(0).click();
  await cards.nth(1).click();
  await cards.nth(2).click();
  const before = await page.locator('#pickStatus').textContent();
  const enabled = await page.locator('#flipTarot').isEnabled();
  await page.locator('#flipTarot').click();
  await page.waitForTimeout(1300);
  const result = await page.evaluate(() => Array.from(document.querySelectorAll('.tarot-card')).map((card) => {
    const inner = card.querySelector('.tarot-card-inner');
    const front = card.querySelector('.tarot-front');
    return {
      classes: card.className,
      transform: getComputedStyle(inner).transform,
      frontBackface: getComputedStyle(front).backfaceVisibility,
      frontTransform: getComputedStyle(front).transform,
      name: card.querySelector('.tarot-name')?.textContent || ''
    };
  }));
  return {
    before,
    enabled,
    result,
    drawingCount: await page.locator('.tarot-card.is-drawing').count(),
    revealedCount: await page.locator('.tarot-card.is-revealed').count(),
    nextEnabled: await page.locator('#next3').isEnabled(),
    dimmedDeck: await page.locator('#deckRail .deck-card.is-dimmed').count(),
    seedPanelHidden: await page.locator('#tarotSeedPanel').evaluate((node) => node.hidden)
  };
}
