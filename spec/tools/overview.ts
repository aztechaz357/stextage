/** 文書の入口になる、概要のページ。ファイルの読み書きはしない。 */
import { COVERAGE, layout, type Page, pathFrom, REPOSITORY } from './pages.ts';
import type { Language } from './text.ts';

// @trace SPEC-ARCH-006
/** `coverage` は、行と分岐を通った割合（%）。 */
export function overview(
  language: Language,
  pages: readonly Page[],
  coverage: { readonly lines: number; readonly branches: number },
): string {
  const t = (en: string, ja: string) => (language === 'en' ? en : ja);
  const path = t('index.html', 'ja/index.html');
  const entry = (href: string, title: string, summary: string) =>
    `<div><dt><a href="${href}">${title}</a></dt><dd>${summary}</dd></div>`;
  const body = `<div class="overview">
<h1>${t('Documents of Stextage', 'Stextage の文書')}</h1>
<p class="lead">${t(
    'Stextage turns Markdown into a presentation that zooms across one big canvas. These documents describe what it does, why, how it is built and how it is tested.',
    'Stextage は、Markdown を、広い 1 枚の面をズームと移動でたどる発表にします。何ができるか、なぜそうしたか、どう作り、どう確かめているかを、ここにまとめます。',
  )}</p>
<p class="actions"><a class="primary" href="${pathFrom(path, '../index.html')}?lang=${language}">${t('Open Stextage', 'Stextage を開く')}</a><a href="${REPOSITORY}">GitHub</a></p>
<dl>
${pages
  .filter((p) => p.path.startsWith('ja/') === (language === 'ja'))
  .map((p) => entry(pathFrom(path, p.path), p.title, p.summary))
  .join('\n')}
${entry(
  pathFrom(path, COVERAGE.path),
  COVERAGE.title[language],
  t(
    `How much of the calculation code the tests without a screen run through: ${coverage.lines}% of lines and ${coverage.branches}% of branches. The screen is tested in Chrome and is not counted here.`,
    `画面を使わないテストが通った、計算のコードの割合。行 ${coverage.lines}%、分岐 ${coverage.branches}%。画面の部分は Chrome で確かめていて、この数字には入らない。`,
  ),
)}
</dl>
</div>`;
  return layout(t('Documents — Stextage', '文書 — Stextage'), body, pages, path);
}
