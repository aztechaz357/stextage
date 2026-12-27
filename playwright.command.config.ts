import { defineConfig } from '@playwright/test';

/** 作ったコマンドを動かし、Chrome で開いて確かめる */
export default defineConfig({
  testDir: 'tests/command',
  timeout: 30_000,
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  outputDir: 'test-results/command',
  use: { channel: 'chrome', locale: 'ja-JP', trace: 'retain-on-failure' },
});
