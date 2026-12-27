import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');
const diagram = (source: string) => `\`\`\`mermaid\n${source}\n\`\`\`\n`;
const text = `# 題名

## 図

説明の段落

${diagram(`flowchart LR
  B[二番] --> C[三番]
  subgraph G[まとまり]
    A[一番] -->|はい| B
  end
  A --> C
  C --> G`)}
## 次

ここは次
`;

const open = async (page: Page, markdown: string) => {
  await page.goto('/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(markdown) });
  await expect(viewport(page)).toBeVisible();
};

/** いまのページの図で、濃く見えている部品の印 */
const lit = (page: Page, parts: string) =>
  page
    .locator(`.page[data-current] .diagram ${parts}`)
    .evaluateAll((els) =>
      els
        .filter((el) => !el.closest('[data-shade]'))
        .map((el) => el.getAttribute('data-ast') ?? el.textContent?.trim()),
    );
const blocks = (page: Page) => lit(page, '.nodes > .node');
const arrows = (page: Page) => lit(page, '.edgePaths > *');
const block = (page: Page, name: string) => page.locator(`.nodes > [data-ast="n:${name}"]`);
const all = ['n:B', 'n:C', 'n:A'];

// @verifies SPEC-POINT-014 SPEC-POINT-015
test('ST-DIAG-01 → でブロックを定義の順に強調し、終わると次の場面へ移る。← で逆にたどる', async ({
  page,
}) => {
  await open(page, text);
  await page.keyboard.press('ArrowRight');
  expect(await blocks(page)).toEqual(all);
  await page.keyboard.press('d');
  expect(await blocks(page)).toEqual(['n:B']);
  for (const expected of ['n:C', 'n:A']) {
    await page.keyboard.press('ArrowRight');
    expect(await blocks(page)).toEqual([expected]);
  }
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '2');
  for (const expected of ['n:A', 'n:C', 'n:B']) {
    await page.keyboard.press('ArrowLeft');
    expect(await blocks(page)).toEqual([expected]);
  }
  await page.keyboard.press('ArrowLeft');
  await expect(viewport(page)).toHaveAttribute('data-stop', '0');
});

// @verifies SPEC-POINT-016
test('ST-DIAG-02 いまのブロックへ入る矢印とその文字だけを残し、図の外の文章は薄くしない', async ({
  page,
}) => {
  await open(page, text);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('d');
  expect(await arrows(page)).toEqual(['e:A>B']);
  expect(await lit(page, '.edgeLabels > [data-id]')).toEqual(['はい']);
  await expect(block(page, 'B')).toHaveCSS('opacity', '1');
  await expect(block(page, 'C')).toHaveCSS('opacity', '0.2');
  await expect(page.locator('[data-ast="e:A>C"]')).toHaveCSS('opacity', '0.2');
  await expect(page.locator('.cluster')).toHaveCSS('opacity', '1');
  await expect(page.locator('p', { hasText: '説明の段落' })).toHaveCSS('opacity', '1');
  // 枠へ入る矢印は、元のブロックと一緒に見せる
  await page.keyboard.press('ArrowRight');
  expect((await arrows(page)).toSorted()).toEqual(['e:A>C', 'e:B>C', 'e:C>G']);
  expect(await lit(page, '.edgeLabels > [data-id]')).toEqual([]);
});

// @verifies SPEC-POINT-017
test('ST-DIAG-03 ブロックをクリックすると強調し、ドラッグでは変わらない', async ({ page }) => {
  await open(page, text);
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  await block(page, 'A').click();
  expect(await blocks(page)).toEqual(all);
  await page.keyboard.press('d');
  await block(page, 'A').click();
  expect(await blocks(page)).toEqual(['n:A']);
  await page.locator('p', { hasText: '説明の段落' }).click();
  expect(await blocks(page)).toEqual(['n:A']);
  // クリックした所から、続けてたどれる
  await page.keyboard.press('ArrowLeft');
  expect(await blocks(page)).toEqual(['n:C']);

  const box = await block(page, 'B').boundingBox();
  if (!box) throw new Error('ブロックが見えない');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 30, { steps: 4 });
  await page.mouse.up();
  expect(await blocks(page)).toEqual(all);
  await page.keyboard.press('Escape');
  expect(await blocks(page)).toEqual(['n:C']);
});

// @verifies SPEC-POINT-014 SPEC-POINT-008
test('ST-DIAG-04 文章の強調とは同時に使わず、全体の表示と自由な移動では、すべて濃く戻る', async ({
  page,
}) => {
  const shaded = page.locator('[data-shade]');
  await open(page, text);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('d');
  await page.keyboard.press('s');
  expect(await blocks(page)).toEqual([]);
  await expect(page.locator('.diagram')).toHaveAttribute('data-shade');
  await page.keyboard.press('d');
  await expect(page.locator('.diagram')).not.toHaveAttribute('data-shade');
  expect(await blocks(page)).toEqual(['n:B']);
  await page.keyboard.press('o');
  await expect(shaded).toHaveCount(0);
  await page.keyboard.press('o');
  await page.keyboard.press('+');
  await expect(shaded).toHaveCount(0);
  await page.keyboard.press('Escape');
  expect(await blocks(page)).toEqual(['n:B']);
  await page.keyboard.press('d');
  await expect(shaded).toHaveCount(0);
});

// @verifies SPEC-POINT-015 SPEC-POINT-016
test('ST-DIAG-05 状態遷移図・クラス図・ER 図でもたどれ、見分けられない図は全体で 1 つにする', async ({
  page,
}) => {
  await open(
    page,
    [
      `# 状態\n\n${diagram('stateDiagram-v2\n  X --> Y: 進む')}`,
      `# クラス\n\n${diagram('classDiagram\n  Animal <|-- Dog')}`,
      `# 表\n\n${diagram('erDiagram\n  USER ||--o{ POST : writes')}`,
      `# 割合\n\n${diagram('pie\n  "a" : 1\n  "b" : 2')}`,
    ].join('\n'),
  );
  await page.keyboard.press('d');
  for (const [first, second, arrow] of [
    ['X', 'Y', 'X>Y'],
    ['Animal', 'Dog', 'Animal>Dog'],
    ['USER', 'POST', 'USER>POST'],
  ]) {
    expect(await blocks(page)).toEqual([`n:${first}`]);
    expect(await arrows(page)).toEqual([]);
    await page.keyboard.press('ArrowRight');
    expect(await blocks(page)).toEqual([`n:${second}`]);
    expect(await arrows(page)).toEqual([`e:${arrow}`]);
    await page.keyboard.press('ArrowRight');
  }
  await expect(viewport(page)).toHaveAttribute('data-stop', '3');
  await expect(page.locator('[data-shade]')).toHaveCount(0);
});

// @verifies SPEC-POINT-014 SPEC-EXPORT-002
test('ST-DIAG-06 図の強調を、ボタンでも切り替えられ、書き出した HTML でも使える', async ({
  page,
  context,
}, info) => {
  await open(page, text);
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: '図の強調' }).click();
  expect(await blocks(page)).toEqual(['n:B']);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('talk.html');
  await file.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  await exported.keyboard.press('ArrowRight');
  await exported.keyboard.press('d');
  await exported.keyboard.press('ArrowRight');
  expect(await blocks(exported)).toEqual(['n:C']);
});

// @verifies SPEC-POINT-018 SPEC-POINT-017
test('ST-DIAG-07 シーケンス図では、メッセージとメモを上から順にたどり、クリックでも選べる', async ({
  page,
}) => {
  await open(
    page,
    `# 通信\n\n${diagram(`sequenceDiagram
  participant A
  participant B
  A->>B: 一回目
  Note over A,B: 待つ
  loop 繰り返す
    A->>B: 二回目
  end
  B-->>A: 返事`)}\n# 次\n\nここは次\n`,
  );
  const steps = () => lit(page, ':is(.messages, .notes) > *');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  expect(await steps()).toHaveLength(4);
  await page.keyboard.press('d');
  expect(await steps()).toEqual(['m:A>B']);
  for (const expected of ['note:1', 'm:A>B#2', 'm:B>A']) {
    await page.keyboard.press('ArrowRight');
    expect(await steps()).toEqual([expected]);
  }
  await expect(page.locator('[data-ast="m:A>B"]')).toHaveCSS('opacity', '0.2');
  await expect(page.locator('[data-ast="m:B>A"]')).toHaveCSS('opacity', '1');
  await expect(page.locator(':is(.participant, .fragment)[data-shade]')).toHaveCount(0);

  // 真ん中は、文字と線の間にあたる
  await page.locator('[data-ast="m:A>B#2"]').click();
  expect(await steps()).toEqual(['m:A>B#2']);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await page.keyboard.press('ArrowLeft');
  expect(await steps()).toEqual(['m:B>A']);
});

const nested = `# 状態

${diagram(`stateDiagram-v2
  [*] --> Idle
  Idle --> Run: 始める
  state Run {
    P --> In
    state In {
      Q --> R: 深い
    }
  }
  Run --> Idle: 戻る
  note right of Idle: メモ`)}
# 次

ここは次
`;
const frames = (page: Page) => lit(page, '.clusters > *');

// @verifies SPEC-POINT-019
test('ST-DIAG-08 状態遷移図では、入れ子の枠も中の状態の前にたどり、中も一緒に強調する', async ({
  page,
}) => {
  await open(page, nested);
  await page.keyboard.press('d');
  const seen: unknown[] = [];
  for (let i = 0; i < 7; i++) {
    seen.push([await blocks(page), await frames(page), (await arrows(page)).toSorted()]);
    await page.keyboard.press('ArrowRight');
  }
  expect(seen).toEqual([
    [['n:[*]start'], [], []],
    [['n:Idle'], [], ['e:Run>Idle', 'e:[*]start>Idle']],
    [
      ['n:P', 'n:Q', 'n:R'],
      ['s:Run', 's:In'],
      ['e:Idle>Run', 'e:P>In', 'e:Q>R'],
    ],
    [['n:P'], ['s:Run'], []],
    [
      ['n:Q', 'n:R'],
      ['s:Run', 's:In'],
      ['e:P>In', 'e:Q>R'],
    ],
    [['n:Q'], ['s:Run', 's:In'], []],
    [['n:R'], ['s:Run', 's:In'], ['e:Q>R']],
  ]);
  // 枠の空いた所をクリックしても選べる
  const label = page.locator('[data-ast="s:Run"] text');
  await label.click();
  expect(await blocks(page)).toEqual(['n:P', 'n:Q', 'n:R']);
});

// @verifies SPEC-POINT-020
test('ST-DIAG-09 矢印かその文字をクリックすると、両端と一緒に強調し、順番は変えない', async ({
  page,
}) => {
  await open(page, nested);
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  await page.keyboard.press('d');
  await page.locator('.edgeLabel', { hasText: '深い' }).click();
  expect(await arrows(page)).toEqual(['e:Q>R']);
  expect(await blocks(page)).toEqual(['n:Q', 'n:R']);
  expect(await lit(page, '.edgeLabels > *')).toEqual(['深い']);
  expect(await frames(page)).toEqual(['s:Run', 's:In']);
  await page.keyboard.press('ArrowRight');
  expect(await blocks(page)).toEqual(['n:Idle']);

  // 線から少し外れていても、近くの矢印を選ぶ
  const at = await page.locator('[data-ast="e:P>In"] > path:not(.marker)').evaluate((el) => {
    const path = el as SVGPathElement;
    const middle = path.getPointAtLength(path.getTotalLength() / 2);
    const { x, y } = middle.matrixTransform(path.getScreenCTM() ?? undefined);
    return { x, y };
  });
  await page.mouse.click(at.x + 6, at.y);
  expect(await arrows(page)).toEqual(['e:P>In']);
  expect(await blocks(page)).toEqual(['n:P']);
  expect(await frames(page)).toEqual(['s:Run', 's:In']);
});

// @verifies SPEC-POINT-021
test('ST-DIAG-10 状態遷移図のメモを強調すると、つなぐ線も濃くなる', async ({ page }) => {
  await open(page, nested);
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  const line = page.locator('.note-edge');
  await page.keyboard.press('d');
  await expect(line).toHaveCSS('opacity', '0.2');
  await page.locator('.statediagram-note').click();
  expect(await blocks(page)).toEqual(['note:1']);
  await expect(line).toHaveCSS('opacity', '1');
});
