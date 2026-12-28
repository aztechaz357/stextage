import type { Token, Tokens } from 'marked';
import {
  type CitationToken,
  type FootnoteTextToken,
  type FootnoteToken,
  footnoteId,
  markdown,
  sourceId,
} from './markdown.ts';
import type { Scene } from './parse.ts';

/** 番号を押すと出す、脚注か文献 */
export interface Reference {
  id: string;
  /** 中身の前に出す番号 */
  label: string;
  tokens: Token[];
}

const TITLE =
  /^(?:(?:\d+|[ivx]+|[a-z])(?:\.\d+)*\.?\s+)?(?:(?:参考|引用|参照)?文献(?:一覧|リスト)?|references?|bibliography|works cited|literature(?: cited)?)\s*[:：]?$/i;
const NUMBER = /^\s*\[(\d+)\][.:]?\s*/;

// @trace SPEC-CONTENT-010 SPEC-CONTENT-011 SPEC-CONTENT-013
/** 脚注と文献を集め、本文の番号に、結び付く先を付ける */
export function linkReferences(tokens: Token[], scenes: Scene[]): Reference[] {
  const sources = new Map<number, Token[]>();
  const lists = new Set<Token>();
  collectSources(scenes, sources, lists);

  const texts = new Map<string, FootnoteTextToken>();
  walk(tokens, (token) => {
    if (token.type !== 'footnoteText') return;
    const text = token as FootnoteTextToken;
    if (!texts.has(text.label)) texts.set(text.label, text);
  });

  const known: ReadonlySet<number> = new Set(sources.keys());
  const numbers = new Map<string, number>();
  const link = (token: Token) => {
    if (token.type === 'citation') (token as CitationToken).known = known;
    if (token.type !== 'footnote') return;
    const footnote = token as FootnoteToken;
    if (!texts.has(footnote.label)) return;
    if (!numbers.has(footnote.label)) numbers.set(footnote.label, numbers.size + 1);
    footnote.number = numbers.get(footnote.label) ?? 0;
  };
  // 文献の一覧の中の番号は、結び付けない
  walk(
    tokens.filter((token) => token.type !== 'footnoteText' && !lists.has(token)),
    link,
  );
  const footnotes: Reference[] = [];
  // 脚注の中で初めて出てくる脚注も、続けて数える
  for (const [label, number] of numbers) {
    const text = texts.get(label)?.tokens ?? [];
    walk(text, link);
    footnotes.push({ id: footnoteId(number), label: String(number), tokens: text });
  }
  return [
    ...footnotes,
    ...[...sources].map(([number, text]) => ({
      id: sourceId(number),
      label: `[${number}]`,
      tokens: text,
    })),
  ];
}

// 渡す処理は同期なので、戻り値を待つ必要はない
const walk = (tokens: Token[], visit: (token: Token) => void) =>
  void markdown.walkTokens(tokens, visit);

function collectSources(scenes: Scene[], sources: Map<number, Token[]>, lists: Set<Token>): void {
  const add = (number: number, tokens: Token[]) => {
    if (!sources.has(number)) sources.set(number, tokens);
  };
  for (const scene of scenes) {
    collectSources(scene.children, sources, lists);
    if (!TITLE.test(scene.title.trim())) continue;
    for (const token of scene.pages.flat()) {
      lists.add(token);
      if (token.type === 'list') {
        const { items, ordered, start } = token as Tokens.List;
        for (const [i, item] of items.entries()) {
          const written = NUMBER.exec(item.text);
          if (written) add(Number(written[1]), withoutNumber(item.text));
          else if (ordered) add(Number(start || 1) + i, item.tokens);
        }
      } else if (token.type === 'paragraph') {
        // 1 つの段落に、行を変えて並べた文献も分ける
        for (const text of (token as Tokens.Paragraph).text.split(/\n(?=\s*\[\d+\])/)) {
          const written = NUMBER.exec(text);
          if (written) add(Number(written[1]), withoutNumber(text));
        }
      }
    }
  }
}

const withoutNumber = (text: string): Token[] => markdown.lexer(text.replace(NUMBER, ''));
