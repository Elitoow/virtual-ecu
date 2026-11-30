const { defineConfig } = require('@playwright/test');
const externalBaseUrl = process.env.VIRTUAL_ECU_BASE_URL;
module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 90000,
  expect: { timeout: 7000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['json', { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT || './test-results/results.json' }]],
  use: {
    baseURL: externalBaseUrl || 'http://127.0.0.1:18765/',
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    headless: true,
    viewport: { width: 1600, height: 1000 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR || './test-results/playwright-artifacts',
  webServer: externalBaseUrl ? undefined : {
    command: 'python -m http.server 18765 --bind 127.0.0.1',
    url: 'http://127.0.0.1:18765',
    reuseExistingServer: false,
    timeout: 30000
  }
});

