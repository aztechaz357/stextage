import { Marked, type Tokens } from 'marked';

/** 数式。text は TeX の元の文字 */
export interface MathToken extends Tokens.Generic {
  type: 'math' | 'mathBlock';
  text: string;
  /** 独立した行に置くか */
  display: boolean;
}

/** `\$` で終わらせず、空の行もまたがない中身 */
const DISPLAY = String.raw`\$\$((?:\\[^\n]|(?!\$\$)[^\\\n]|\\?\n(?![ \t]*\n))+?)\$\$`;
const BLOCK = new RegExp(`^ {0,3}${DISPLAY}[ \\t]*(?:\\n|$)`);
const BLOCK_START = new RegExp(`^ {0,3}${DISPLAY}[ \\t]*$`, 'm');
const INLINE_DISPLAY = new RegExp(`^${DISPLAY}`);
/** 金額と間違えないよう、$ の内側の空白と、閉じる $ の直後の数字は認めない */
const INLINE = /^\$(?![\s$])((?:\\[^\n]|[^\\$`])+?)(?<!\s)\$(?![\d$])/;

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** ここでは印を付けるだけにし、無害化した後で数式に変える */
const renderer = (token: Tokens.Generic) =>
  `<code class="math${token.display ? ' display' : ''}">${escapeHtml(token.text)}</code>`;

const toToken = (
  type: MathToken['type'],
  match: RegExpExecArray | null,
  display: boolean,
): MathToken | undefined => {
  const text = match?.[1]?.trim();
  return match && text ? { type, raw: match[0], text, display } : undefined;
};

// @trace SPEC-CONTENT-006 SPEC-CONTENT-007
/** Markdown の読み取り。数式の書き方を加えてある */
export const markdown = new Marked({
  extensions: [
    {
      name: 'mathBlock',
      level: 'block',
      start: (source) => BLOCK_START.exec(source)?.index,
      tokenizer: (source) => toToken('mathBlock', BLOCK.exec(source), true),
      renderer,
    },
    {
      name: 'math',
      level: 'inline',
      start: (source) => {
        const index = source.indexOf('$');
        return index < 0 ? undefined : index;
      },
      tokenizer: (source) =>
        toToken('math', INLINE_DISPLAY.exec(source), true) ??
        toToken('math', INLINE.exec(source), false),
      renderer,
    },
  ],
});
