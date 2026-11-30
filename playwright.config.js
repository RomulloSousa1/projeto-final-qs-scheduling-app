import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import os from 'os';

const E2E_DB = path.join(os.tmpdir(), `petshop-e2e-${Date.now()}.json`);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    timeout: 120 * 1000,
    reuseExistingServer: !process.env.CI,
    env: { DB_PATH: E2E_DB },
  },
});
