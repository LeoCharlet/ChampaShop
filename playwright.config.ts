import { defineConfig, devices } from '@playwright/test'

const PORT = 3200

/** Tests de bout en bout, lancés sur le build de production (npm run build avant) */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  // En CI, `test.only` oublié = échec ; une seule relance, car les produits viennent de l'API réelle
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT}`,
    locale: 'fr-FR',
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
    // PLAYWRIGHT_CHANNEL=msedge utilise un navigateur déjà installé
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command: 'node .output/server/index.mjs',
    env: { PORT: String(PORT) },
    port: PORT,
    reuseExistingServer: false,
  },
})
