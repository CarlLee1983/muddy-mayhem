import { defineConfig } from '@playwright/test'
export default defineConfig({
  workers: 2,
  testDir: './e2e',
  use: { channel: 'chrome', baseURL: 'http://127.0.0.1:5194', locale: 'zh-TW' },
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 5194 --strictPort',
    url: 'http://127.0.0.1:5194',
    reuseExistingServer: true,
  },
})
