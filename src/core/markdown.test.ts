import { describe, expect, it } from 'vitest';
import { type MathToken, markdown } from './markdown.ts';
import { parseDeck } from './parse.ts';

/** 見つけた数式。独立した行の数式は、$$ で囲んで返す */
function formulas(source: string): string[] {
  const found: string[] = [];
  void markdown.walkTokens(markdown.lexer(source), (token) => {
    if (token.type !== 'math' && token.type !== 'mathBlock') return;
    const { text, display } = token as MathToken;
    found.push(display ? `$$${text}$$` : text);
  });
  return found;
}

// @verifies SPEC-CONTENT-006 SPEC-CONTENT-007
describe('UT-MATH 数式を見分ける', () => {
  it.each([
    ['行の中', '式 $x^2$ と、$a_1$ と $b_1$。', ['x^2', 'a_1', 'b_1']],
    ['文字の直後', '第$n$項、$n$th', ['n', 'n']],
    ['独立した行', '$$\nx = 1\n$$', ['$$x = 1$$']],
    ['1 行に書いた独立した行', '$$x = 1$$', ['$$x = 1$$']],
    ['文のすぐ下', '文\n$$\nx\n$$\n続き', ['$$x$$']],
    ['文の途中', '文 $$x$$ 続き', ['$$x$$']],
    ['一覧の中', '- $x$\n- 項目\n\n  $$\n  y\n  $$', ['x', '$$y$$']],
    ['記号', '$a*b*c$ と $a < b \\\\ \\{c\\}$', ['a*b*c', 'a < b \\\\ \\{c\\}']],
    ['\\$ を含む式', '$\\$5 + x$', ['\\$5 + x']],
  ])('数式にする: %s', (_, source, expected) => {
    expect(formulas(source)).toEqual(expected);
  });

  it.each([
    ['金額', '$5 と $10、$5 and $10、$5/$10'],
    ['\\$', '\\$x$ と \\$y\\$'],
    ['コードの中', '`$x$`\n\n```sh\necho $A $B\n$$\nx\n$$\n```'],
    ['環境変数', '$HOME と $PATH'],
    ['コードをまたぐ', '$a `b$`'],
    ['閉じていない', '$x\n\n$$\ny\n\nz\n$$'],
    ['空', '$$ $$'],
    ['空の独立した行', '$$\n$$'],
  ])('数式にしない: %s', (_, source) => {
    expect(formulas(source)).toEqual([]);
  });

  it('見出しの数式は、題名に TeX で残す', () => {
    expect(parseDeck('# 式 $x^2$ の話\n').scenes[0]?.title).toBe('式 x^2 の話');
  });

  it('数式の後の場面も、書いた行がずれない', () => {
    const { scenes } = parseDeck('# A\n文\n$$\nx\n\\\\\ny\n$$\n\n# B\n');
    expect(scenes.map((scene) => scene.lines)).toEqual([[0], [8]]);
  });

  it('数式の中の記号を、HTML として出さない', () => {
    expect(markdown.parser(markdown.lexer('$a<b>c$'))).toContain('a&lt;b&gt;c');
  });
});
