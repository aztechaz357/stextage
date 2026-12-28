import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');

async function open(page: Page, text: string): Promise<void> {
  await page.goto('/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(text) });
  await expect(viewport(page)).toBeVisible();
}

// @verifies SPEC-CONTENT-006 SPEC-CONTENT-007
test('ST-MATH-01 行の中と独立した行の数式を表示し、金額は文字のまま残す', async ({ page }) => {
  await open(
    page,
    '# 式 $x^2$\n\n値は $\\frac{a}{b}$ で、$5 と $10。\n\n$$\n\\sum_{i=1}^n i\n$$\n',
  );
  await expect(page.locator('h1 math msup')).toBeVisible();
  await expect(page.locator('p math mfrac')).toBeVisible();
  await expect(page.locator('.page p')).toContainText('$5 と $10');
  const display = page.locator('.page > .formula.display');
  await expect(display.locator('munderover')).toBeVisible();
  // 分子は分母の上にある
  const [top, bottom] = await page
    .locator('mfrac > *')
    .evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect().top));
  expect(top).toBeLessThan(bottom ?? 0);
});

// @verifies SPEC-CONTENT-008 SPEC-CONTENT-005
test('ST-MATH-02 読み取れない数式は、理由と元の文字を見せ、危険な命令は動かさない', async ({
  page,
}) => {
  await open(
    page,
    '# A\n\n文 $\\frac{a$ 続き $x$\n\n$$\n\\href{javascript:alert(1)}{y}\n$$\n\n$\\text{<img src=x onerror=alert(1)>}$\n',
  );
  await expect(page.locator('p .notice').first()).toContainText('数式を表示できません');
  await expect(page.locator('p code').first()).toHaveText('\\frac{a');
  await expect(page.locator('p math').first()).toBeVisible();
  await expect(page.locator('.page :is(img, [href])')).toHaveCount(0);
});

// @verifies SPEC-CONTENT-009
test('ST-MATH-03 ページより広い数式は、番号が付いていても、収まるまで縮める', async ({ page }) => {
  const long = Array.from({ length: 40 }, (_, i) => `x_{${i}}`).join(' + ');
  const aligned = '\\begin{align}a &= b \\\\ c &= d\\end{align}';
  const formulas = [long, `${long} \\tag{3}`, 'x', 'x \\tag{4}', aligned];
  await open(page, `# A\n\n${formulas.map((tex) => `$$\n${tex}\n$$\n`).join('\n')}`);
  const sizes = await page.locator('.formula.display').evaluateAll((formulas) =>
    formulas.map((formula) => {
      const box = formula.getBoundingClientRect();
      const parts = [...formula.querySelectorAll('mi, mtext')].map((el) =>
        el.getBoundingClientRect(),
      );
      return {
        fits: parts.every((part) => part.left >= box.left - 1 && part.right <= box.right + 1),
        size: Number.parseFloat(getComputedStyle(formula).fontSize),
      };
    }),
  );
  expect(sizes.map(({ fits }) => fits)).toEqual([true, true, true, true, true]);
  for (const { size } of sizes.slice(0, 2)) {
    expect(size).toBeGreaterThan(8);
    expect(size).toBeLessThan(26);
  }
  expect(sizes.slice(2).map(({ size }) => size)).toEqual([26, 26, 26]);
});

// @verifies SPEC-EXPORT-001 SPEC-EXPORT-005
test('ST-MATH-04 書き出した HTML でも、ネットワークなしで同じ数式を表示する', async ({
  page,
  context,
}, info) => {
  const save = async (name: string) => {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#export').click(),
    ]);
    const path = info.outputPath(name);
    await file.saveAs(path);
    return path;
  };
  await open(page, '# A\n\n文\n');
  expect(await readFile(await save('plain.html'), 'utf8')).not.toContain('Temml');

  await open(page, "# A\n\n$$\nf'(x) = \\mathscr{L}\n$$\n");
  const box = () => page.locator('math').evaluate((el) => (el as HTMLElement).offsetHeight);
  const height = await box();
  const path = await save('math.html');
  const html = await readFile(path, 'utf8');
  expect(html).toContain('Copyright (c) 2020 Ron Kok');
  expect(html).toMatch(/url\(["']?data:font\/woff2/);

  await context.setOffline(true);
  await page.goto(`file:///${path.replaceAll('\\', '/')}`);
  await expect(page.locator('math')).toBeVisible();
  expect(await box()).toBe(height);
  expect(await page.evaluate(() => document.fonts.check('20px Temml'))).toBe(true);
});
