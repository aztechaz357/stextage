/** 使い方: `npm run site`。文書とカバレッジを、アプリを作った `dist` の中の `docs` にまとめる。 */
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import mermaid from 'mermaid';
import { overview } from './overview.ts';
import { type Facts, type Page, readResults, renderPage } from './pages.ts';
import { read, readImplementations, root } from './sources.ts';
import { LANGUAGES, type Language, type Text, text } from './text.ts';

const out = join(root, 'dist/docs');

/** 拡張子を除いた元の文書、サイトでの名前、題、説明。 */
const documents: readonly (readonly [string, string, Text, Text])[] = [
  [
    'spec/generated/requirements-spec',
    'requirements-spec',
    text('Requirements', '要求仕様書'),
    text(
      'What you can do and why. Written as requirement → reason → specifications (USDM).',
      '何のために、何ができるのか。要求 → 理由 → 仕様の順に書く（USDM）。',
    ),
  ],
  [
    'spec/generated/specification',
    'specification',
    text('Specification', '仕様書'),
    text(
      'Constants, the kind of each specification, and how it is verified.',
      '仕様ごとの定数・種別・検証の方法。',
    ),
  ],
  [
    'docs/design/architecture-design',
    'architecture-design',
    text('Architecture', 'アーキテクチャ設計書'),
    text('The structure, and why it was chosen.', '構造と、そう決めた理由。'),
  ],
  [
    'docs/design/test-design',
    'test-design',
    text('Test design', 'テスト設計書'),
    text(
      'What is checked where and how, and what cannot be checked automatically.',
      'どこで何をどう確かめるか。自動で確かめられないことも書く。',
    ),
  ],
  [
    'spec/generated/test-spec',
    'test-spec',
    text('Test cases', 'テスト仕様書'),
    text(
      'Every test, and the specifications it checks.',
      'テストの一覧と、それぞれが確かめる仕様。',
    ),
  ],
  [
    'spec/generated/traceability-matrix',
    'traceability-matrix',
    text('Traceability matrix', 'トレーサビリティマトリクス'),
    text(
      'Links from requirements to specifications, code and tests. Shows what a code change affects.',
      '要求から仕様、実装、テストまでのつながり。コードを変えるときの影響も調べられる。',
    ),
  ],
  [
    'docs/release',
    'release',
    text('Releasing', '公開のしかた'),
    text('How a change reaches the public page.', '変更を、公開のページに出す手順。'),
  ],
  [
    'docs/branch-protection',
    'branch-protection',
    text('Protecting main', 'main の保護と鍵の管理'),
    text(
      'How main is protected, where keys are kept, and how to recover.',
      'main を守る設定と、鍵の置き場所、困ったときの戻し方。',
    ),
  ],
  [
    'GLOSSARY',
    'glossary',
    text('Glossary', '用語集'),
    text('The terms used in the documents.', '文書で使う用語の意味。'),
  ],
];

/** サイトの中の、その言語の場所。英語はいちばん上に置く。 */
const placeOf = (file: string, language: Language) => (language === 'en' ? file : `ja/${file}`);
const pages = LANGUAGES.flatMap((language) =>
  documents.map(
    ([source, name, title, summary]): Page => ({
      source: `${source}${language === 'en' ? '' : '.ja'}.md`,
      path: placeOf(`${name}.html`, language),
      title: title[language],
      summary: summary[language],
    }),
  ),
);

const write = (file: string, content: string) => writeFileSync(join(out, file), content);

type Ratio = { readonly covered: number; readonly total: number; readonly pct: number };
const { total }: { total: { lines: Ratio; branches: Ratio } } = JSON.parse(
  read('coverage/coverage-summary.json'),
);

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'ja'), { recursive: true });
cpSync(join(root, 'coverage'), join(out, 'coverage'), { recursive: true });
cpSync(join(root, 'site/style.css'), join(out, 'style.css'));
cpSync(join(root, 'src/app/icon.svg'), join(out, 'icon.svg'));

const facts: Facts = {
  lines: new Map(readImplementations().map((c) => [`${c.file} ${c.symbol}`, c.line])),
  results: readResults(JSON.parse(read('node_modules/.cache/vitest.json'))),
};

let count = 0;
const draw = async (source: string) => {
  // 1 つのページに並べるので、図ごとに ID を変える
  const { svg } = await mermaid.render(`diagram-${++count}`, source);
  // 幅が 100% のままだと、小さな図まで広がる
  return svg.replace(' width="100%"', '');
};
for (const page of pages) {
  write(page.path, await renderPage(read(page.source), page, pages, draw, facts));
}

const coverage = { lines: total.lines.pct, branches: total.branches.pct };
for (const language of LANGUAGES) {
  write(placeOf('index.html', language), overview(language, pages, coverage));
}
console.log(`${out} に ${pages.length} 件の文書をまとめた`);
