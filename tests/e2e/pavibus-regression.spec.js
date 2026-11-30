const { test, expect } = require('@playwright/test');

test('PaviBus does not deliver the same cross-tab message twice', async ({ browser, baseURL }) => {
  const context = await browser.newContext();
  try {
    const sender = await context.newPage();
    const receiver = await context.newPage();
    const fixture = new URL('tests/fixtures/pavibus.html', baseURL).href;
    await Promise.all([sender.goto(fixture), receiver.goto(fixture)]);
    await sender.evaluate(() => PaviBus.publish('regression.probe', { sequence: 1 }));
    await expect.poll(() => receiver.evaluate(() => window.__received.length)).toBe(1);
    expect(await receiver.evaluate(() => window.__received[0].payload.sequence)).toBe(1);
  } finally {
    await context.close();
  }
});
