import { lexer, type Token, type Tokens } from 'marked';

export interface Scene {
  title: string;
  /** 区切り線で分けたページごとの、Markdown のブロック */
  pages: Token[][];
  children: Scene[];
}

export interface Deck {
  title: string;
  scenes: Scene[];
}

export function parseDeck(source: string): Deck {
  const { title, body } = splitFrontMatter(source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
  const scenes: Scene[] = [];
  /** いまの場面までの、見出しの階層 */
  const path: { level: number; scene: Scene }[] = [];
  let current: Scene | undefined;

  for (const token of lexer(body)) {
    if (token.type === 'space' || token.type === 'def' || isComment(token)) continue;
    if (token.type === 'heading') {
      const heading = token as Tokens.Heading;
      while ((path.at(-1)?.level ?? 0) >= heading.depth) path.pop();
      current = { title: plainText(heading.tokens), pages: [[token]], children: [] };
      (path.at(-1)?.scene.children ?? scenes).push(current);
      path.push({ level: heading.depth, scene: current });
    } else if (token.type === 'hr') {
      current?.pages.push([]);
    } else {
      if (!current) {
        current = { title: '', pages: [[]], children: [] };
        scenes.push(current);
      }
      current.pages.at(-1)?.push(token);
    }
  }
  dropEmptyPages(scenes);
  return { title: title ?? firstTitle(scenes), scenes };
}

function splitFrontMatter(text: string): { title: string | undefined; body: string } {
  const match = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  // 「キー: 値」がなければ、front matter ではなく区切り線
  if (!match?.[1] || !/^[\w-]+:/m.test(match[1])) return { title: undefined, body: text };
  const title = /^title:[ \t]*(.+)$/m.exec(match[1])?.[1]?.trim();
  return { title: title?.replace(/^(["'])(.*)\1$/, '$2'), body: text.slice(match[0].length) };
}

const isComment = (token: Token) =>
  token.type === 'html' && token.raw.replace(/<!--[\s\S]*?-->/g, '').trim() === '';

function plainText(tokens: Token[]): string {
  return tokens
    .map((token) => {
      if (token.type === 'html') return '';
      if ('tokens' in token && token.tokens) return plainText(token.tokens);
      return 'text' in token ? decodeEntities(String(token.text)) : '';
    })
    .join('');
}

const decodeEntities = (text: string) =>
  text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');

function dropEmptyPages(scenes: Scene[]): void {
  for (const scene of scenes) {
    scene.pages = scene.pages.filter((page) => page.length > 0);
    dropEmptyPages(scene.children);
  }
}

function firstTitle(scenes: Scene[]): string {
  for (const scene of scenes) {
    const title = scene.title || firstTitle(scene.children);
    if (title) return title;
  }
  return '';
}
