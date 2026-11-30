const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const screenshots = process.env.VIRTUAL_ECU_SCREENSHOT_DIR || path.resolve(__dirname, '..', '..', 'screenshots');
fs.mkdirSync(screenshots, { recursive: true });

test('VirtualECU boot, simulator, Tune, persistence, datalog and procedural audio', async ({ page }) => {
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  const externalRequests = [];
  const httpErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('requestfailed', request => failedRequests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText || ''}`));
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:')) externalRequests.push(request.url());
  });
  page.on('response', response => {
    if (response.status() >= 400) httpErrors.push(`${response.status()} ${response.url()}`);
  });

  await page.goto('lab.html', { waitUntil: 'networkidle' });
  const faviconResponse = await page.request.get(new URL('favicon.svg', page.url()).href);
  expect(faviconResponse.status(), 'the app favicon should be served locally').toBe(200);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', 'favicon.svg');
  await expect(page.locator('iframe[src="module.html"]')).toBeAttached();
  await expect(page.locator('iframe[src="simulator.html"]')).toBeAttached();
  await expect(page.locator('iframe[src="tune.html"]')).toBeAttached();
  await page.waitForTimeout(1200);

  const sim = page.frames().find(frame => frame.url().includes('simulator.html'));
  const module = page.frames().find(frame => frame.url().includes('module.html'));
  const tune = page.frames().find(frame => frame.url().includes('tune.html'));
  expect(sim, 'simulator iframe should load').toBeTruthy();
  expect(module, 'module iframe should load').toBeTruthy();
  expect(tune, 'Tune iframe should load').toBeTruthy();
  await expect(sim.locator('#rpm')).toHaveText('0000');
  await expect(tune.locator('#conn')).toContainText('simulador conectado');
  await page.screenshot({ path: path.join(screenshots, '01-integrated-lab.png'), fullPage: true });
  const tuneFrameBounds = await page.locator('iframe[src="tune.html"]').boundingBox();
  expect(tuneFrameBounds.width, 'the integrated Tune editor should have usable width on a 1600px viewport').toBeGreaterThan(1000);

  await sim.locator('#profile').selectOption('ap18turbo');
  await sim.locator('#ignition').click();
  await sim.locator('#starter').click();
  await expect(sim.locator('#engineState')).toHaveText('STREET', { timeout: 5000 });
  await page.screenshot({ path: path.join(screenshots, '02-engine-running-idle.png'), fullPage: true });

  await sim.locator('#throttle').fill('55');
  await expect(sim.locator('#throttleOut')).toHaveText('55%');
  await expect.poll(async () => Number(await sim.locator('#rpm').innerText()), { timeout: 6000 }).toBeGreaterThan(2000);
  await expect.poll(async () => Number((await sim.locator('#boost').innerText()).replace(' bar', '')), { timeout: 6000 }).toBeGreaterThan(-0.35);
  await expect.poll(async () => Number(await module.locator('#tps').innerText()), { timeout: 4000 }).toBe(55);
  await expect.poll(async () => Number(await module.locator('#inj').innerText()), { timeout: 4000 }).toBeGreaterThan(0);
  await expect.poll(async () => Number(await module.locator('#timing').innerText()), { timeout: 4000 }).toBeGreaterThan(0);
  await expect(tune.locator('#conn')).toContainText('simulador conectado');
  await expect.poll(async () => Number(await tune.locator('#t0').innerText()), { timeout: 4000 }).toBeGreaterThan(2000);
  await expect.poll(async () => Number(await module.locator('#s2').innerText()), { timeout: 4000 }).toBe(55);
  await sim.locator('#syncFault').check();
  await expect(module.locator('#sync')).toHaveText('FALHA');
  await expect(module.locator('#inj')).toHaveText('0.0');
  await sim.locator('#syncFault').uncheck();
  await expect(module.locator('#sync')).toHaveText('OK');
  await sim.locator('#oilFault').check();
  await expect.poll(async () => Number(await module.locator('#oil').innerText()), { timeout: 4000 }).toBeLessThan(1.2);
  await sim.locator('#oilFault').uncheck();
  await page.screenshot({ path: path.join(screenshots, '03-acceleration-telemetry.png'), fullPage: true });

  await tune.locator('.side-btn[data-page="fuel"]').click();
  await expect(tune.locator('#fuelGrid .cell')).toHaveCount(256);
  const selectedFuelCell = tune.locator('#fuelGrid .cell[data-x="8"][data-y="9"]');
  await selectedFuelCell.click();
  await tune.locator('#fuelValue').fill('120');
  await tune.locator('#fuelApply').click();
  await expect(selectedFuelCell).toHaveText('120.0');
  await tune.locator('#fuelSend').click();
  await expect(tune.locator('#status')).toContainText('enviados');
  await expect.poll(async () => Number((await sim.locator('#lambda').innerText()).replace(' λ', '')), { timeout: 5000 }).toBeLessThan(0.9);
  await page.screenshot({ path: path.join(screenshots, '04-tune-fuel-map.png'), fullPage: true });

  await tune.locator('.side-btn[data-page="ignition"]').click();
  await expect(tune.locator('#ignGrid .cell')).toHaveCount(256);
  const selectedIgnCell = tune.locator('#ignGrid .cell[data-x="8"][data-y="9"]');
  await selectedIgnCell.click();
  const timingBefore = Number(await module.locator('#timing').innerText());
  await tune.locator('#ignPlus').click();
  await tune.locator('#ignSend').click();
  await expect.poll(async () => Number(await module.locator('#timing').innerText()), { timeout: 5000 }).toBeGreaterThan(timingBefore);

  await tune.locator('#save').click();
  const savedMap = await page.evaluate(() => localStorage.getItem('pavi-tune-p03'));
  expect(savedMap).toBeTruthy();
  expect(JSON.parse(savedMap).fuelMap[9][8]).toBe(120);
  const expectedSavedIgnition = Number(JSON.parse(savedMap).ignMap[9][8]);
  await page.reload({ waitUntil: 'networkidle' });
  const tuneAfterReload = page.frames().find(frame => frame.url().includes('tune.html'));
  await tuneAfterReload.locator('.side-btn[data-page="fuel"]').click();
  await expect(tuneAfterReload.locator('#fuelGrid .cell[data-x="8"][data-y="9"]')).toHaveText('120.0');
  await tuneAfterReload.locator('.side-btn[data-page="ignition"]').click();
  await expect.poll(async () => Number(await tuneAfterReload.locator('#ignGrid .cell[data-x="8"][data-y="9"]').innerText())).toBe(expectedSavedIgnition);
  const simAfterReload = page.frames().find(frame => frame.url().includes('simulator.html'));
  await simAfterReload.locator('#profile').selectOption('ap18turbo');
  await simAfterReload.locator('#ignition').click();
  await simAfterReload.locator('#starter').click();
  await expect(simAfterReload.locator('#engineState')).toHaveText('STREET', { timeout: 5000 });
  await simAfterReload.locator('#throttle').fill('55');
  await expect.poll(async () => Number(await tuneAfterReload.locator('#t0').innerText()), { timeout: 5000 }).toBeGreaterThan(2000);
  await tuneAfterReload.locator('.side-btn[data-page="logs"]').click();
  await expect(tuneAfterReload.locator('#chart')).toBeVisible();
  await expect(tuneAfterReload.locator('#record')).toContainText('DATALOG');
  await page.waitForTimeout(700);
  const redLogPixels = await tuneAfterReload.locator('#chart').evaluate(canvas => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] === 239 && pixels[i + 1] === 51 && pixels[i + 2] === 64) count += 1;
    return count;
  });
  expect(redLogPixels, 'the datalog chart should contain a rendered RPM trace').toBeGreaterThan(0);
  await page.screenshot({ path: path.join(screenshots, '05-tune-datalog.png'), fullPage: true });
  await tuneAfterReload.locator('#restore').click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('pavi-tune-p03'))).toBeNull();

  const simAfterRestore = page.frames().find(frame => frame.url().includes('simulator.html'));
  await simAfterRestore.locator('#ignition').click();
  await expect(simAfterRestore.locator('#engineState')).toHaveText('OFF');
  await simAfterRestore.locator('#ignition').click();
  await simAfterRestore.locator('#starter').click();
  await expect(simAfterRestore.locator('#engineState')).toHaveText('STREET', { timeout: 5000 });
  await simAfterRestore.locator('#soundEnable').click();
  await expect(simAfterRestore.locator('#soundEnable')).toContainText('DESATIVAR SOM', { timeout: 5000 });
  await page.screenshot({ path: path.join(screenshots, '06-procedural-audio-enabled.png'), fullPage: true });
  await simAfterRestore.locator('#soundEnable').click();

  await simAfterRestore.locator('#ignition').click();
  await expect(simAfterRestore.locator('#engineState')).toHaveText('OFF');
  await simAfterRestore.locator('#ignition').click();
  await simAfterRestore.locator('#starter').click();
  await expect(simAfterRestore.locator('#engineState')).toHaveText('STREET', { timeout: 5000 });

  expect(externalRequests, 'the core local flow should not fetch external resources').toEqual([]);
  expect(failedRequests, 'browser requests should not fail').toEqual([]);
  expect(httpErrors, 'browser pages and assets should not return HTTP errors').toEqual([]);
  expect(pageErrors, 'uncaught JavaScript errors').toEqual([]);
  expect(consoleErrors, 'browser console errors').toEqual([]);
});

test('standalone Tune editor renders both calibration maps', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('tune.html', { waitUntil: 'networkidle' });
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', 'favicon.svg');
  await page.locator('.side-btn[data-page="fuel"]').click();
  await expect(page.locator('#fuelGrid .cell')).toHaveCount(256);
  await expect(page.locator('#fuelGrid .cell').first()).toBeInViewport();
  await page.screenshot({ path: path.join(screenshots, '07-tune-editor-fuel.png'), fullPage: true });
  await page.locator('.side-btn[data-page="ignition"]').click();
  await expect(page.locator('#ignGrid .cell')).toHaveCount(256);
  await expect(page.locator('#ignGrid .cell').first()).toBeInViewport();
  await page.screenshot({ path: path.join(screenshots, '08-tune-editor-ignition.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('simulator remains responsive for one minute', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('simulator.html', { waitUntil: 'networkidle' });
  await page.locator('#ignition').click();
  await page.locator('#starter').click();
  await expect(page.locator('#engineState')).toHaveText('STREET', { timeout: 5000 });
  await page.locator('#throttle').fill('45');
  await page.waitForTimeout(60000);
  await expect(page.locator('#engineState')).toHaveText('STREET');
  await expect.poll(async () => Number(await page.locator('#rpm').innerText())).toBeGreaterThan(2000);
  await page.screenshot({ path: path.join(screenshots, '09-stability-one-minute.png'), fullPage: true });
  expect(errors).toEqual([]);
});

