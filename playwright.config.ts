import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: /.*\.spec\.ts/,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4352',
    channel: process.env.CI ? 'chromium' : 'chrome',
    trace: 'retain-on-failure',
  },
  webServer: { command: 'node scripts/serve.mjs', port: 4352 },
})
