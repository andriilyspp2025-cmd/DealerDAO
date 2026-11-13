import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:4321',
    viewport: { width: 1440, height: 1000 },
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {},
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1',
    url: 'http://127.0.0.1:4321',
    env: {
      ASTRO_TELEMETRY_DISABLED: '1',
      PUBLIC_SUPABASE_URL: 'https://dealerdao-test.supabase.co',
      PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
      PUBLIC_ONRAMP_API_KEY: process.env.TEST_ONRAMP_API_KEY || '',
    },
  },
});
