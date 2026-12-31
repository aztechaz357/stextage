import type { Token, Tokens } from 'marked';
import {
  type BrokenChoice,
  DEFAULT_GAME_LAYOUT,
  findBrokenChoices,
  GAME_LAYOUTS,
  type Game,
  type GameLayout,
  hasChoices,
  readGame,
  SCENE_KINDS,
  type SceneKind,
} from './game.ts';
import { markdown } from './markdown.ts';
import { linkReferences, type Reference } from './references.ts';

export interface Scene {
  title: string;
  /** 区切り線で分けたページごとの、Markdown のブロック */
  pages: Token[][];
  /** ページごとの発表者ノート。なければ空の文字列 */
  notes: string[];
  /** ページごとの、元の文書での最初の行（0 から） */
  lines: number[];
  /** `<!-- scene: … -->` で付けた、選んだ結果の種類 */
  kind?: SceneKind;
  nextTarget?: string;
  nextConditions?: string[];
  /** `<!-- scene: … -->` に書いてあった、知らない種類の名前 */
  unknownKind?: string;
  children: Scene[];
}

export interface Deck {
  title: string;
  /** 文書の言語（ja など）。分からなければ undefined */
  lang: string | undefined;
  scenes: Scene[];
  /** 番号を押すと出す、脚注と文献 */
  references: Reference[];
  /** ブロックごとの、元の文書での最初の行（0 から） */
  lines: ReadonlyMap<Token, number>;
  /** 囲む印を付けたブロック */
  boxes: ReadonlySet<Token>;
  /** 選んで進む発表なら、場面のつながり */
  game: Game | undefined;
  /** 行き先のない項目があるために、選択肢にならない一覧 */
  brokenChoices: ReadonlyMap<Token, BrokenChoice[]>;
}

// @trace SPEC-SCENE-001 SPEC-SCENE-002 SPEC-SCENE-003 SPEC-SCENE-006 SPEC-LANG-006 SPEC-GAME-017 SPEC-GAME-014 SPEC-GAME-033
export function parseDeck(source: string): Deck {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const { title, lang, body } = splitFrontMatter(text);
  const scenes: Scene[] = [];
  /** いまの場面までの、見出しの階層 */
  const path: { level: number; scene: Scene }[] = [];
  let current: Scene | undefined;
  /** 最初の場面ができる前に書かれたノート */
  let early = '';
  /** 次に読むものの行 */
  let next = countLines(text) - countLines(body);

  const lines = new Map<Token, number>();
  const boxes = new Set<Token>();
  /** 印を読んで、囲むブロックを待っているか */
  let boxNext = false;
  /** わざと同じ結果にしたと書いてあるブロック */
  const meantSame = new Set<Token>();
  let sameNext = false;
  let nextTarget: string | undefined;
  let nextConditions: string[] = [];
  /** 次の見出しの場面の種類 */
  let kindNext: string | undefined;
  const declarations: string[] = [];
  const effectsByScene = new Map<Scene, string[]>();
  let effects: string[] = [];
  let atStart = true;
  const tokens = markdown.lexer(body);
  for (const token of tokens) {
    const line = next;
    lines.set(token, line);
    next += countLines(token.raw);
    const note = noteOf(token);
    if (note && current) current.notes.push(joinNotes(current.notes.pop(), note));
    else early = joinNotes(early, note);
    if (hasMark(token, 'box')) boxNext = true;
    if (hasMark(token, 'same')) sameNext = true;
    kindNext = kindOf(token) ?? kindNext;
    if (isComment(token)) {
      nextTarget = /<!--\s*next:\s*(#[^\r\n]*?|@retry)\s*-->/i.exec(token.raw)?.[1] ?? nextTarget;
      for (const [comment] of token.raw.matchAll(/<!--[\s\S]*?-->/g)) {
        const condition = /^<!--\s*next-if:([\s\S]*)-->$/i.exec(comment);
        if (condition) nextConditions.push(condition[1]?.trim() ?? '');
        const match = /^<!--\s*(state|effect):([^\n]*)-->$/.exec(comment);
        if (match?.[1] === 'state' && atStart) declarations.push(match[2] ?? '');
        if (match?.[1] === 'effect') effects.push(match[2] ?? '');
      }
      continue;
    }
    if (token.type === 'space') continue;
    atStart = false;
    if (token.type !== 'heading') {
      effects = [];
      nextConditions = [];
    }
    if (['def', 'footnoteText'].includes(token.type)) continue;
    if (token.type !== 'heading') nextTarget = undefined;
    const boxed = boxNext;
    boxNext = false;
    if (sameNext) meantSame.add(token);
    sameNext = false;
    if (token.type === 'heading') {
      const heading = token as Tokens.Heading;
      while ((path.at(-1)?.level ?? 0) >= heading.depth) path.pop();
      current = {
        title: plainText(heading.tokens),
        pages: [[token]],
        notes: [early],
        lines: [line],
        ...kindField(kindNext),
        ...(nextTarget !== undefined && { nextTarget }),
        ...(nextConditions.length > 0 && { nextConditions }),
        children: [],
      };
      if (effects.length) effectsByScene.set(current, effects);
      effects = [];
      nextTarget = undefined;
      nextConditions = [];
      kindNext = undefined;
      early = '';
      (path.at(-1)?.scene.children ?? scenes).push(current);
      path.push({ level: heading.depth, scene: current });
    } else if (token.type === 'hr') {
      current?.pages.push([]);
      current?.notes.push('');
      current?.lines.push(line);
    } else {
      if (!current) {
        current = { title: '', pages: [[]], notes: [early], lines: [line], children: [] };
        early = '';
        scenes.push(current);
      }
      const page = current.pages.at(-1) ?? [];
      if (page.length === 0) current.lines[current.lines.length - 1] = line;
      page.push(token);
      if (boxed) boxes.add(token);
    }
  }
  dropEmptyPages(scenes);
  const references = linkReferences(tokens, scenes);
  const game = readGame(scenes, meantSame, initialGameLayout(tokens), declarations, effectsByScene);
  const brokenChoices = findBrokenChoices(scenes);
  // ふつうの発表では、書いた人だけのメモかもしれないので、知らせない
  if (!game && !hasChoices(scenes) && brokenChoices.size === 0) dropUnknownKinds(scenes);
  return {
    title: title ?? firstTitle(scenes),
    // かながあれば日本語とみなす
    lang: lang ?? (/[\u3041-\u30ff]/.test(body) ? 'ja' : undefined),
    scenes,
    references,
    lines,
    boxes,
    game,
    brokenChoices,
  };
}

/** 改行の数 */
export const countLines = (text: string) => text.split('\n').length - 1;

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

// @trace SPEC-GAME-027
function initialGameLayout(tokens: Token[]): GameLayout {
  for (const token of tokens) {
    if (token.type === 'space') continue;
    if (!isComment(token)) break;
    for (const [comment] of token.raw.matchAll(/<!--[\s\S]*?-->/g)) {
      const value = /^<!--\s*game-layout:\s*([\s\S]*?)\s*-->$/i.exec(comment)?.[1];
      if (value !== undefined)
        return GAME_LAYOUTS.find((layout) => layout === value) ?? DEFAULT_GAME_LAYOUT;
    }
  }
  return DEFAULT_GAME_LAYOUT;
}

// @trace SPEC-POINT-034 SPEC-GAME-011
/** `<!-- box -->` のような印で始まるか。前にほかのコメントがあってもよい */
const hasMark = (token: Token, name: 'box' | 'same') =>
  token.type === 'html' &&
  new RegExp(`^(?:\\s*<!--(?:(?!-->)[\\s\\S])*-->)*?\\s*<!--\\s*${name}\\s*-->`, 'i').test(
    token.raw,
  );

/** `<!-- scene: alert -->` のように書いた、種類の名前 */
function kindOf(token: Token): string | undefined {
  if (token.type !== 'html') return;
  return /<!--\s*scene:\s*([\w-]+)\s*-->/i.exec(token.raw)?.[1]?.toLowerCase();
}

// @trace SPEC-GAME-008
function kindField(name: string | undefined): Pick<Scene, 'kind' | 'unknownKind'> {
  if (!name) return {};
  const kind = SCENE_KINDS.find((known) => known === name);
  return kind ? { kind } : { unknownKind: name };
}

function dropUnknownKinds(scenes: Scene[]): void {
  for (const scene of scenes) {
    delete scene.unknownKind;
    dropUnknownKinds(scene.children);
  }
}

// @trace SPEC-POINT-009
/** `<!-- note: 話す内容 -->` の中身。ほかのコメントは、作業のメモかもしれないので使わない */
function noteOf(token: Token): string {
  const notes: string[] = [];
  // 渡す処理は同期なので、戻り値を待つ必要はない
  void markdown.walkTokens([token], ({ type, raw }) => {
    if (type !== 'html') return;
    for (const [, text] of raw.matchAll(/<!--\s*note:([\s\S]*?)-->/gi))
      notes.push(text?.trim() ?? '');
  });
  return joinNotes(...notes);
}

const joinNotes = (...notes: (string | undefined)[]) => notes.filter(Boolean).join('\n\n');

function plainText(tokens: Token[]): string {
  return tokens
    .map((token) => {
      if (token.type === 'html') return '';
      if (token.type === 'math') return String(token.text);
      if (token.type === 'citation') return token.raw;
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
    const notes: string[] = [];
    let lost = '';
    for (const [i, page] of scene.pages.entries()) {
      const note = scene.notes[i];
      if (page.length > 0) notes.push(joinNotes(lost, note));
      // 消すページのノートは、前のページに付ける。前がなければ次に付ける
      else if (notes.length > 0) notes.push(joinNotes(notes.pop(), note));
      else {
        lost = joinNotes(lost, note);
        continue;
      }
      lost = '';
    }
    scene.notes = notes;
    scene.lines = scene.lines.filter((_, i) => scene.pages[i]?.length);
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
