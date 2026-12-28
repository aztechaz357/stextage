import { describe, expect, it } from 'vitest';
import { markdown } from './markdown.ts';
import { parseDeck, type Scene } from './parse.ts';

const html = (scenes: Scene[]): string =>
  scenes.map((s) => markdown.parser(s.pages.flat()) + html(s.children)).join('');
/** 本文の番号が指す先と、その文字 */
const links = (source: string) =>
  [...html(parseDeck(source).scenes).matchAll(/data-reference="([^"]*)">([^<]*)</g)].map(
    ([, ids, text]) => `${text}:${ids}`,
  );
const texts = (source: string) =>
  parseDeck(source).references.map(({ id, tokens }) => [
    id,
    markdown
      .parser(tokens)
      .replace(/<[^>]+>/g, '')
      .trim(),
  ]);

const SOURCES = '\n\n## 参考文献\n\n1. Alpha\n2. Beta\n3. Gamma\n';

// @verifies SPEC-CONTENT-010 SPEC-CONTENT-013
describe('UT-FOOTNOTE 脚注を結び付ける', () => {
  it('出てくる順に数え、中身は面の上に置かない', () => {
    const source = '# A\n\n一[^b] 二[^a] 三[^b]\n\n[^a]: 甲\n[^b]: 乙 **太字**\n';
    expect(links(source)).toEqual(['1:f1', '2:f2', '1:f1']);
    expect(texts(source)).toEqual([
      ['f1', '乙 太字'],
      ['f2', '甲'],
    ]);
    expect(html(parseDeck(source).scenes)).not.toContain('甲');
  });

  it('何行も続く中身と、1 語だけの中身を読む', () => {
    const source = '# A\n\n[^1] [^2]\n\n[^1]: 一\n続き\n\n    次の段落\n\n[^2]: word\n\n後の文\n';
    expect(texts(source)).toEqual([
      ['f1', '一\n続き\n次の段落'],
      ['f2', 'word'],
    ]);
    expect(html(parseDeck(source).scenes)).toContain('後の文');
  });

  it('すぐ下の区切り線・見出し・一覧は、中身に含めない', () => {
    const source = '# A\n\n[^1]\n\n[^1]: 一\n---\n\n文\n\n[^2]: 二\n# B\n';
    const { scenes, references } = parseDeck(source);
    expect(scenes.map((s) => [s.title, s.pages.length, s.lines])).toEqual([
      ['A', 2, [0, 7]],
      ['B', 1, [10]],
    ]);
    expect(references).toHaveLength(1);
  });

  it('脚注の中の脚注も、続けて数える', () => {
    expect(texts('# A\n\n[^1]\n\n[^1]: 一[^2]\n[^2]: 二\n')).toEqual([
      ['f1', '一2'],
      ['f2', '二'],
    ]);
  });

  it('中身のない脚注とコードの中は、書いた文字のまま残す', () => {
    const source = '# A\n\n文[^x] `[^1]`\n\n[^1]: 一\n';
    expect(links(source)).toEqual([]);
    expect(html(parseDeck(source).scenes)).toContain('文[^x] <code>[^1]</code>');
  });

  it('見出しの脚注は、題名に入れない', () => {
    expect(parseDeck('# A[^1]\n\n[^1]: 一\n').title).toBe('A');
  });
});

// @verifies SPEC-CONTENT-011 SPEC-CONTENT-013
describe('UT-CITATION 文献を結び付ける', () => {
  it('1 つ・並べた番号・範囲を結び付ける', () => {
    expect(links(`# A\n\n[1] [1, 3] [1-3] [2][3]${SOURCES}`)).toEqual([
      '1:s1',
      '1:s1',
      '3:s3',
      '1-3:s1 s2 s3',
      '2:s2',
      '3:s3',
    ]);
  });

  it.each([
    ['番号付きの一覧', '1. Alpha\n2. Beta'],
    ['[1] で始まる段落', '[1] Alpha\n\n[2] Beta'],
    ['行を変えて並べたもの', '[1] Alpha\n[2] Beta'],
    ['[1] で始まる一覧', '- [1] Alpha\n- [2] Beta'],
  ])('文献の書き方: %s', (_, list) => {
    expect(texts(`# A\n\n## References\n\n${list}\n`)).toEqual([
      ['s1', 'Alpha'],
      ['s2', 'Beta'],
    ]);
  });

  it.each(['References', '参考文献', '7. References', '5 引用文献', 'BIBLIOGRAPHY', '文献:'])(
    '文献の見出し: %s',
    (title) => {
      expect(texts(`# A\n\n## ${title}\n\n1. Alpha\n`)).toHaveLength(1);
    },
  );

  it('ない番号・リンク・コード・一覧の中の番号は、結び付けない', () => {
    const source = `# A\n\n[9] [2020] [1](https://a.example) \`[1]\` [2]\n\n[2]: https://b.example${SOURCES}4. Delta [1]\n`;
    expect(links(source)).toEqual([]);
    expect(html(parseDeck(source).scenes)).toContain('[9] [2020] <a');
  });

  it('文献の見出しがなければ、番号は文字のまま残す', () => {
    expect(links('# A\n\n[1]\n\n## 手順\n\n1. Alpha\n')).toEqual([]);
  });
});
