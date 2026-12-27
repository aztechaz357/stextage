import { lexer, type Token, type Tokens } from 'marked';

export interface Scene {
  title: string;
  /** 区切り線で分けたページごとの、Markdown のブロック */
  pages: Token[][];
  children: Scene[];
}

export interface Deck {
  title: string;
  /** 文書の言語（ja など）。分からなければ undefined */
  lang: string | undefined;
  scenes: Scene[];
}

// @trace SPEC-SCENE-001 SPEC-SCENE-002 SPEC-SCENE-003 SPEC-SCENE-006 SPEC-LANG-006
export function parseDeck(source: string): Deck {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const { title, lang, body } = splitFrontMatter(text);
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
  return {
    title: title ?? firstTitle(scenes),
    // かながあれば日本語とみなす
    lang: lang ?? (/[\u3041-\u30ff]/.test(body) ? 'ja' : undefined),
    scenes,
  };
}

interface FrontMatter {
  title: string | undefined;
  lang: string | undefined;
  body: string;
}

// @trace SPEC-SCENE-005
function splitFrontMatter(text: string): FrontMatter {
  const match = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  const head = match?.[1] ?? '';
  // 「キー: 値」がなければ、front matter ではなく区切り線
  if (!match || !/^[\w-]+:/m.test(head)) return { title: undefined, lang: undefined, body: text };
  const value = (key: string) =>
    new RegExp(`^${key}:[ \\t]*(.+)$`, 'm')
      .exec(head)?.[1]
      ?.trim()
      .replace(/^(["'])(.*)\1$/, '$2');
  const lang = value('lang');
  return {
    title: value('title'),
    lang: lang && /^[a-z]{2,3}(-[a-z\d]{2,8})*$/i.test(lang) ? lang : undefined,
    body: text.slice(match[0].length),
  };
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
