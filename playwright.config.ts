import { defineConfig, devices } from '@playwright/test'

// E2E_PORT lets the tests run when 4173 is already taken by something else.
const port = Number(process.env.E2E_PORT ?? 4173)

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  webServer: {
    command: `npm run build && npm run preview -- --host localhost --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    timeout: 30_000,
  },
  projects: [{ name: 'mobile-chromium', use: {
    ...devices['iPhone 13'],
    browserName: 'chromium',
    defaultBrowserType: 'chromium',
  } }],
})
