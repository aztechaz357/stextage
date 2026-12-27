import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

for (const { name, options, expected } of [
  { name: '日本語', options: { locale: 'ja-JP' }, expected: /S: 強調.*D: 図の強調/ },
  { name: '英語', options: { locale: 'fr-FR' }, expected: /S: spotlight.*D: diagram spotlight/ },
  {
    name: 'タッチ画面',
    options: {
      locale: 'ja-JP',
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
    },
    expected: /^左右に払う: 次へ \/ 前へ$/,
  },
]) {
  test.describe(name, () => {
    test.use(options);

    // @verifies SPEC-EXPORT-004
    test('ST-GUIDE-01 書き出した HTML を開くと、操作の案内を少しの間だけ出す', async ({
      page,
    }, info) => {
      await page.goto('/');
      await page.locator('#file-input').setInputFiles({
        name: 'a.md',
        mimeType: 'text/markdown',
        buffer: Buffer.from('# 題名\n\n本文\n'),
      });
      await expect(page.locator('.viewport')).toBeVisible();
      await expect(page.locator('.guide')).toHaveCount(0);
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('#export').click(),
      ]);
      const path = info.outputPath('a.html');
      await file.saveAs(path);
      // 確かめている間に消えないよう、始まった所で止めておく
      await page.addInitScript(() => {
        const { animate } = Element.prototype;
        Element.prototype.animate = function (...args) {
          const animation = animate.apply(this, args);
          animation.pause();
          return animation;
        };
      });
      await page.goto(pathToFileURL(path).href);
      const guide = page.locator('.guide');
      await expect(guide).toHaveText(expected);
      await expect(guide).toBeInViewport({ ratio: 1 });
      // 終わりの近くまで進めて、待つ時間を省く
      await guide.evaluate((el) => {
        const [animation] = el.getAnimations();
        if (!animation) throw new Error('案内が動いていない');
        animation.currentTime = 7900;
        animation.play();
      });
      await expect(guide).toHaveCount(0);
    });
  });
}
