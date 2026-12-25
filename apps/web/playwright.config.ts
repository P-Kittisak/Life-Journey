import { defineConfig, devices } from '@playwright/test';

const port = 4111, url = process.env.E2E_URL, gpu = process.env.E2E_CHANNEL; // for example msedge or chrome, to test with the real graphics card
/** Tests run against the built app: `npm run build` first. E2E_URL tests a running copy instead, for example http://localhost:8080/. */
export default defineConfig({
  testDir: 'e2e', timeout: gpu ? 150_000 : 300_000, expect: { timeout: 10_000 }, fullyParallel: true, workers: process.env.CI ? 1 : 4, retries: process.env.CI ? 1 : 0, reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url ?? `http://localhost:${port}/`, actionTimeout: 12_000, trace: 'retain-on-failure', screenshot: 'only-on-failure', locale: 'en-US', ...(gpu && { channel: gpu }), launchOptions: { args: gpu ? ['--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } },
  ...(!url && { webServer: { command: 'npx vite preview', port, reuseExistingServer: !process.env.CI } }),
  projects: [
    { name: 'desktop', grepInvert: /@touch/, use: { viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', grep: /@layout/, use: { ...touch(820, 1180) } },
    { name: 'phone', grep: /@layout|@touch/, use: { ...touch(390, 844) } },
    { name: 'phone-land', grep: /@layout/, use: { ...touch(844, 390) } },
  ],
});
function touch(width: number, height: number) { const { defaultBrowserType: _b, ...d } = devices['Pixel 7']; return { ...d, viewport: { width, height }, deviceScaleFactor: 1 }; }
