const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  // One retry separates a flaky test (fails, then passes) from a real failure.
  retries: 1,
  timeout: 15_000,
  expect: { timeout: 3_000 },
  reporter: [
    ['list'],
    // The pipeline reads this file.
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  use: {
    baseURL: 'http://localhost:4173',
    screenshot: 'only-on-failure',
    // Optional: use a Chrome that is already installed.
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: {
    command: 'node demo-app/server.js',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
