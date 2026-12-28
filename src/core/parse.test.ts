import { describe, expect, it } from 'vitest';
import { parseDeck, type Scene } from './parse.ts';

const outline = (scenes: Scene[]): unknown[] =>
  scenes.map((s) => (s.children.length ? [s.title, outline(s.children)] : s.title));

const pageTypes = (scene: Scene | undefined) =>
  scene?.pages.map((page) => page.map((token) => token.type));

// @verifies SPEC-SCENE-001 SPEC-SCENE-002 SPEC-SCENE-003 SPEC-SCENE-005 SPEC-SCENE-006 SPEC-LANG-006
describe('UT-PARSE 見出しから場面を作る', () => {
  it('見出し 1 つを 1 場面にし、階層を入れ子にする', () => {
    const deck = parseDeck('# A\n\n## B\n\n### C\n\n## D\n\n# E\n');
    expect(outline(deck.scenes)).toEqual([['A', [['B', ['C']], 'D']], 'E']);
  });

  it('見出しの段が飛んでいても、直前の浅い見出しの中に入れる', () => {
    expect(outline(parseDeck('# A\n\n### B\n\n## C\n').scenes)).toEqual([['A', ['B', 'C']]]);
  });

  it('最初の見出しより前の内容も、場面として残す', () => {
    const deck = parseDeck('前書き\n\n# A\n');
    expect(outline(deck.scenes)).toEqual(['', 'A']);
  });

  it('見出しのない文書も、1 つの場面にする', () => {
    expect(parseDeck('本文だけ').scenes).toHaveLength(1);
  });

  it('コードの中の # は見出しとして扱わない', () => {
    expect(outline(parseDeck('# A\n\n```sh\n# comment\n```\n').scenes)).toEqual(['A']);
  });

  it('区切り線で、同じ場面の中のページを分ける', () => {
    const [scene] = parseDeck('# A\n\n一\n\n---\n\n二\n').scenes;
    expect(pageTypes(scene)).toEqual([['heading', 'paragraph'], ['paragraph']]);
  });

  it('見出しの直前の区切り線で、空のページを作らない', () => {
    const [a, b] = parseDeck('# A\n\n一\n\n---\n\n# B\n\n---\n').scenes;
    expect(pageTypes(a)).toEqual([['heading', 'paragraph']]);
    expect(pageTypes(b)).toEqual([['heading']]);
  });

  it('先頭の front matter は表示せず、title を文書の題名に使う', () => {
    const deck = parseDeck('---\ntitle: "発表"\nlayout: radial\n---\n\n# A\n');
    expect(deck.title).toBe('発表');
    expect(outline(deck.scenes)).toEqual(['A']);
  });

  it('front matter がなければ、最初の見出しを題名に使い、飾りは外す', () => {
    const deck = parseDeck('# **太字** と `code` & [リンク](https://example.com)\n');
    expect(deck.title).toBe('太字 と code & リンク');
  });

  it('改行が CRLF でも、BOM が付いていても読める', () => {
    const deck = parseDeck('\uFEFF---\r\ntitle: T\r\n---\r\n# A\r\n\r\n## B\r\n');
    expect(deck.title).toBe('T');
    expect(outline(deck.scenes)).toEqual([['A', ['B']]]);
  });

  it('表示する内容がなければ、場面は 0 になる', () => {
    expect(parseDeck('\n<!-- メモ -->\n\n---\n').scenes).toEqual([]);
  });

  it('文書の後ろで定義したリンク先も使える', () => {
    const deck = parseDeck('# A\n\n[x][ref]\n\n# B\n\n[ref]: https://example.com\n');
    expect(JSON.stringify(deck.scenes[0])).toContain('https://example.com');
  });

  it.each([
    ['# こんにちは', 'ja'],
    ['# Hello', undefined],
    ['---\nlang: fr\n---\n# Bonjour', 'fr'],
    ['---\nlang: "en"\n---\n# Hello ひらがな', 'en'],
  ])('文書の言語を、front matter か、かなの有無から決める: %j', (source, expected) => {
    expect(parseDeck(source).lang).toBe(expected);
  });
});

// @verifies SPEC-POINT-009
describe('UT-NOTE 発表者ノートを読み取る', () => {
  const notesOf = (source: string) => {
    const visit = (scenes: ReturnType<typeof parseDeck>['scenes']): string[][] =>
      scenes.flatMap((scene) => [scene.notes, ...visit(scene.children)]);
    return visit(parseDeck(source).scenes);
  };

  it('note: で始まるコメントを、書いた場面とページのノートにする', () => {
    const source =
      '# A\n\n<!-- note: はじめ -->\n\n文\n\n---\n\n<!-- Note: 二ページ目\n\n続き -->\n\n文\n\n## B\n\n文\n';
    expect(notesOf(source)).toEqual([['はじめ', '二ページ目\n\n続き'], ['']]);
  });

  it('1 つのページに書いた複数のノートは、順につなぐ', () => {
    expect(
      notesOf('# A\n\n<!-- note: 一 -->\n<!-- note: 二 -->\n\n文\n\n<!-- note: 三 -->\n'),
    ).toEqual([['一\n\n二\n\n三']]);
  });

  it('最初の見出しより前のノートは、最初の場面に付ける', () => {
    expect(notesOf('<!-- note: 前 -->\n\n# A\n')).toEqual([['前']]);
  });

  it('ノートしかないページは作らず、前のページに付ける', () => {
    expect(notesOf('# A\n\n---\n\n<!-- note: 後 -->\n')).toEqual([['後']]);
  });

  it('段落や箇条書きの中に書いたノートも拾い、コードの中は拾わない', () => {
    const source =
      '# A\n\n文 <!-- note: 一 --> 続き\n\n- 項目\n  <!-- note: 二 -->\n\n`<!-- note: 例 -->`\n\n```html\n<!-- note: 例 -->\n```\n';
    expect(notesOf(source)).toEqual([['一\n\n二']]);
  });

  it('ほかのコメントは、ノートにしない', () => {
    expect(notesOf('# A\n\n<!-- TODO: 直す -->\n<!-- notes -->\n')).toEqual([['']]);
  });
});

// @verifies SPEC-PLACE-007 SPEC-PLACE-008
describe('UT-LINE 場面を書いた行を覚える', () => {
  const linesOf = (source: string) => {
    const visit = (scenes: Scene[]): number[][] =>
      scenes.flatMap((scene) => [scene.lines, ...visit(scene.children)]);
    return visit(parseDeck(source).scenes);
  };

  it('見出しの行と、区切り線で分けたページの最初の行を、0 から数える', () => {
    expect(linesOf('# A\n\n文\n\n---\n\n次\n\n## B\n\n- 一\n- 二\n\n# C\n')).toEqual([
      [0, 6],
      [8],
      [13],
    ]);
  });

  it('front matter・改行の種類・コードの中の見出しがあっても、ずれない', () => {
    const source = '---\ntitle: 題\n---\n\n# A\n\n```md\n# 例\n```\n\n\n題\n===\n';
    expect(linesOf(source)).toEqual([[4], [11]]);
    expect(linesOf(source.replaceAll('\n', '\r\n'))).toEqual([[4], [11]]);
  });

  it('見出しの前の文と、空のページを消した後も、合っている', () => {
    expect(linesOf('\n\n前の文\n\n# A\n\n---\n\n---\n\n文\n')).toEqual([[2], [4, 10]]);
  });
});

// @verifies SPEC-POINT-034
describe('UT-BOX 囲む印', () => {
  const boxed = (source: string) => [...parseDeck(source).boxes].map((token) => token.raw.trim());

  it('印のすぐ後のブロックだけを、囲む対象にする', () => {
    expect(boxed('# A\n\n<!-- box -->\n一\n\n二\n\n<!-- BOX -->\n\n$$\nx\n$$\n')).toEqual([
      '一',
      '$$\nx\n$$',
    ]);
  });

  it('間や前にほかのコメントがあってもよい', () => {
    expect(boxed('# A\n\n<!-- box -->\n<!-- note: 話 -->\n\n一\n')).toEqual(['一']);
    expect(boxed('# A\n\n<!-- note: 話 --> <!-- box -->\n\n一\n')).toEqual(['一']);
  });

  it('見出しと区切り線をまたがず、コードの中の例やほかのコメントは使わない', () => {
    expect(boxed('# A\n\n<!-- box -->\n\n## B\n\n一\n\n<!-- box -->\n\n---\n\n二\n')).toEqual([]);
    expect(boxed('# A\n\n```html\n<!-- box -->\n```\n\n<!-- boxes -->\n\n一\n')).toEqual([]);
  });
});
