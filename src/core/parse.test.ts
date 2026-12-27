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
