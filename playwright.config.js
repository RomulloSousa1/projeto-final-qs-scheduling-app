import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import os from 'os';

const E2E_DB = path.join(os.tmpdir(), `petshop-e2e-${Date.now()}.json`);

export default defineConfig({
  testDir: './e2e',
  // Evidências automáticas de execução (vídeo + screenshot em falha + trace) ficam aqui:
  outputDir: './test-artifacts',
  // Banco compartilhado entre os testes -> execução serial evita flakiness
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    video: 'on',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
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
