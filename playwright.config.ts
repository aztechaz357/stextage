import { defineConfig } from '@playwright/test';

const port = 5211;
const outDir = 'node_modules/.cache/e2e';

export default defineConfig({
  timeout: 15_000,
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    // 入っている Chrome を使う（GitHub の ubuntu-24.04 にも入っている）
    channel: 'chrome',
    actionTimeout: 5_000,
    viewport: { width: 1280, height: 720 },
    locale: 'ja-JP',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite build --outDir ${outDir} && npx vite preview --outDir ${outDir} --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    // パソコンが混み合うと、ビルドに時間がかかる
    timeout: 120_000,
  },
});
