import { Marked, type Token, type Tokens } from 'marked';

/** 数式。text は TeX の元の文字 */
export interface MathToken extends Tokens.Generic {
  type: 'math' | 'mathBlock';
  text: string;
  /** 独立した行に置くか */
  display: boolean;
}

/** 脚注の番号。number は、中身が見つかったときに付ける */
export interface FootnoteToken extends Tokens.Generic {
  type: 'footnote';
  label: string;
  number?: number;
}

/** 脚注の中身 */
export interface FootnoteTextToken extends Tokens.Generic {
  type: 'footnoteText';
  label: string;
  tokens: Token[];
}

/** 文献の番号。known は、見つかった文献の番号 */
export interface CitationToken extends Tokens.Generic {
  type: 'citation';
  known?: ReadonlySet<number>;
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

const FOOTNOTE = /^\[\^([^\]\s]+)\]/;
/** すぐ下に続く行と、空の行の後の字下げした行も、中身に含める */
const FOOTNOTE_TEXT =
  /^ {0,3}\[\^([^\]\s]+)\]:[ \t]*([^\n]*(?:\n(?![ \t]*(?:\n|$)| {0,3}(?:\[\^[^\]\s]+\]:|[#>|]|```|~~~|[-*_+]{3}|[-*+] |\d+[.)] ))[^\n]+|(?:\n[ \t]*)+\n(?: {2,}|\t)[^\s][^\n]*)*)(?:\n|$)/;
const FOOTNOTE_TEXT_START = /^ {0,3}\[\^[^\]\s]+\]:/m;
/** [1] [1, 3] [2-4] */
const CITATION = /^\[(\d+(?:\s*[,、，–-]\s*\d+)*)\](?!\()/;

/** 押すと中身を出す番号。無害化した後でボタンに変える */
const reference = (ids: string[], text: string) =>
  `<span class="reference" data-reference="${ids.join(' ')}">${text}</span>`;

export const footnoteId = (number: number) => `f${number}`;
export const sourceId = (number: number) => `s${number}`;

function renderCitation({ raw, known }: CitationToken): string {
  if (!known) return raw;
  return raw.replace(/(\d+)(?:(\s*[–-]\s*)(\d+))?/g, (text, from: string, _, to?: string) => {
    const [first, last] = [Number(from), Number(to ?? from)];
    const ids = [...known].filter((n) => n >= first && n <= last).sort((a, b) => a - b);
    return ids.length ? reference(ids.map(sourceId), text) : text;
  });
}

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

const startAt = (mark: string) => (source: string) => {
  const index = source.indexOf(mark);
  return index < 0 ? undefined : index;
};

// @trace SPEC-CONTENT-006 SPEC-CONTENT-007 SPEC-CONTENT-010 SPEC-CONTENT-011 SPEC-CONTENT-013
/** Markdown の読み取り。数式・脚注・文献の番号の書き方を加えてある */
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
      start: startAt('$'),
      tokenizer: (source) =>
        toToken('math', INLINE_DISPLAY.exec(source), true) ??
        toToken('math', INLINE.exec(source), false),
      renderer,
    },
    {
      name: 'footnoteText',
      level: 'block',
      start: (source) => FOOTNOTE_TEXT_START.exec(source)?.index,
      tokenizer(source): FootnoteTextToken | undefined {
        const [raw, label, text] = FOOTNOTE_TEXT.exec(source) ?? [];
        if (!raw || !label) return;
        const content = (text ?? '').replace(/\n(?: {1,4}|\t)/g, '\n');
        const tokens = this.lexer.blockTokens(content, []);
        return { type: 'footnoteText', raw, label, tokens };
      },
      renderer: () => '',
    },
    {
      name: 'footnote',
      level: 'inline',
      start: startAt('[^'),
      tokenizer(source): FootnoteToken | undefined {
        const [raw, label] = FOOTNOTE.exec(source) ?? [];
        return raw && label ? { type: 'footnote', raw, label } : undefined;
      },
      renderer: ({ raw, number }) =>
        number ? `<sup>${reference([footnoteId(number)], String(number))}</sup>` : escapeHtml(raw),
    },
    {
      name: 'citation',
      level: 'inline',
      start: startAt('['),
      tokenizer(source): CitationToken | undefined {
        const [raw, label] = CITATION.exec(source) ?? [];
        if (!raw || !label) return;
        // 同じ名前のリンク先があれば、ふつうのリンクとして読む
        const next = /^\[([^\]]+)\]/.exec(source.slice(raw.length))?.[1];
        const { links } = this.lexer.tokens;
        if (links[label] || (next && links[next.toLowerCase()])) return;
        return { type: 'citation', raw };
      },
      renderer: (token) => renderCitation(token as CitationToken),
    },
  ],
});
