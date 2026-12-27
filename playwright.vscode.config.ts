import { defineConfig } from '@playwright/test';

/** 本物の VS Code に、作った拡張機能を読み込んで確かめる */
export default defineConfig({
  testDir: 'tests/vscode',
  timeout: 120_000,
  // 同時に開くと、後ろの窓にはフォーカスが来ず、キーで操作できない
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  outputDir: 'test-results/vscode',
  use: { trace: 'retain-on-failure' },
  expect: { timeout: 15_000 },
});
