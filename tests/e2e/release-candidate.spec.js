const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test('public candidate uses VirtualECU identity and excludes optional dataset/audio banks', async ({ page, request }) => {
  const external = [];
  page.on('request', req => {
    if (!req.url().startsWith('http://127.0.0.1:')) external.push(req.url());
  });
  await page.goto('./', { waitUntil: 'networkidle' });
  expect(await page.title()).toBe('VirtualECU | Beyond Systems');
  await expect(page.locator('a[href="lab.html"]')).toHaveCount(1);

  await page.goto('lab.html', { waitUntil: 'networkidle' });
  expect(await page.title()).toBe('VirtualECU | Beyond Systems');
  expect(await page.locator('body').innerText()).toMatch(/Beyond Systems/i);
  expect(await page.locator('body').innerText()).not.toMatch(/P0\.3|P0\.5|Pavi Tune|HF Dataset|Audio Bank/i);

  const simulator = page.frames().find(frame => frame.url().includes('simulator.html'));
  expect(simulator).toBeTruthy();
  await expect(simulator.locator('#audioMode')).toHaveCount(0);
  await expect(simulator.locator('#audioProfile')).toHaveCount(0);
  await expect(simulator.locator('#hfFamily')).toHaveCount(0);

  expect(await simulator.locator('script[src*="dataset"], script[src*="sample"]').count()).toBe(0);
  expect(fs.existsSync(path.resolve(__dirname, '..', '..', 'hf_dataset_engine.js'))).toBe(false);
  const profileNames = await simulator.locator('#profile option').allTextContents();
  expect(profileNames).toEqual(expect.arrayContaining(['Hatchback 1.6L 16V NA', 'Compact 1.8L Turbo', 'Compact Pickup 1.6L Turbo Diesel', 'Sport Sedan 2.0L Turbo AWD', 'Sport Coupe 2.0L Turbo RWD', 'Track Prototype 1.0L Turbo']));
  const audioEngine = await request.get(new URL('audio_engine.js', page.url()).href);
  expect(audioEngine.status()).toBe(200);
  expect(external).toEqual([]);
});

