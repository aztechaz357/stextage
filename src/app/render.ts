import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import type { Token, Tokens } from 'marked';
import { findInDiagram } from '../core/diagram-lines.ts';
import { type ChoiceRenderItem, SCENE_KINDS } from '../core/game.ts';
import { isTerminalNode } from '../core/game-review.ts';
import { formattedConditionText } from '../core/game-state.ts';
import { markdown } from '../core/markdown.ts';
import { countLines, type Deck, type Scene } from '../core/parse.ts';
import { resolveLocalPath } from '../core/paths.ts';
import { BOX } from '../viewer/box.ts';
import type { RenderedDeck, RenderedScene } from '../viewer/deck.ts';
import { LINES, readLines, writeLines } from '../viewer/lines.ts';
import type { Messages } from './messages.ts';

/** 1 つの文書を HTML にする間、共通で使うもの */
interface Context {
  path: string;
  /** 文書から参照しているファイルを読む。なければ undefined */
  readFile: (path: string) => Promise<Blob | undefined>;
  messages: Messages;
  /** 元の文書での行を、要素に付けるか */
  markLines?: boolean;
}

export async function renderDeck(deck: Deck, context: Context): Promise<RenderedDeck> {
  const renderScene = async (scene: Scene): Promise<RenderedScene> => ({
    title: scene.title,
    notes: scene.notes,
    lines: scene.lines,
    pages: withGameParts(
      scene,
      await Promise.all(scene.pages.map((tokens) => renderPage(tokens, context, deck))),
      context,
      deck.game,
    ),
    children: await Promise.all(scene.children.map(renderScene)),
  });
  return {
    title: deck.title || context.path.replace(/^.*\//, ''),
    ...(deck.lang && { lang: deck.lang }),
    scenes: await Promise.all(deck.scenes.map(renderScene)),
    ...(deck.game && {
      game: deck.game.nodes,
      gameLayout: deck.game.layout,
      gameLayoutLabels: context.messages.gameLayout,
      defaultRouteLabel: context.messages.defaultRoute,
      ...(deck.game.nodes[0]?.initialState && { gameStateLabel: context.messages.gameState }),
      reviewLabels: context.messages.gameReview,
      modeLabels: { toNormal: context.messages.toNormal, toGame: context.messages.toGame },
    }),
    references: Object.fromEntries(
      await Promise.all(
        deck.references.map(async ({ id, label, tokens }) => [
          id,
          { label, html: await renderPage(tokens, context) },
        ]),
      ),
    ),
  };
}

// @trace SPEC-GAME-003 SPEC-GAME-008 SPEC-GAME-009 SPEC-GAME-011 SPEC-GAME-015 SPEC-GAME-016 SPEC-GAME-017 SPEC-GAME-030 SPEC-GAME-033 SPEC-GAME-034 SPEC-GAME-039 SPEC-GAME-042 SPEC-GAME-045 SPEC-GAME-046 SPEC-GAME-047
/** 失敗・代償・結末の場面の最後に、選び直すボタンを付ける。知らない種類か、理由のない失敗なら、見出しの下で知らせる */
function withGameParts(
  scene: Scene,
  pages: string[],
  { messages }: Context,
  game: Deck['game'],
): string[] {
  const { kind, unknownKind } = scene;
  const button = (name: string, text: string, conditional = false) =>
    `<button type="button" class="${name}"${conditional ? ' data-conditional-proceed' : ''}>${text}</button>`;
  const node = game?.nodeByScene.get(scene);
  const mode = node?.nextMode;
  const proceed = kind === 'warn' || (kind === 'alert' && (mode || node?.conditionalNext?.length));
  const review = isTerminalNode(node);
  const eventProceed = kind === 'event' && !node?.choices.length && !review;
  const buttons =
    (proceed ? button('proceed', messages.proceed, kind === 'alert' && !mode) : '') +
    (eventProceed ? button('proceed', messages.eventProceed) : '') +
    (kind === 'warn' || kind === 'alert' ? button('retry', messages.retry) : '') +
    (kind === 'ending' ? button('retry', messages.anotherWay) : '') +
    (review ? button('review', messages.gameReview.open) : '');
  const eventTag =
    kind === 'event'
      ? `<div class="scene-tag game-notice" data-kind="event">◆ ${messages.eventScene}</div>`
      : '';
  const allConditional = !!node?.choices.length && node.choices.every((choice) => choice.condition);
  const blocked = allConditional
    ? `<div class="choice-blocked game-notice"><div class="notice">${messages.noAvailableChoices}</div><div class="moves">${button('back', messages.backToPrevious)}${button('open-map', messages.openMap)}</div></div>`
    : '';
  // 名前は英数字だけなので、そのまま HTML に入れてよい
  const text = unknownKind
    ? messages.sceneUnknown(unknownKind, SCENE_KINDS.join(', '))
    : game?.unexplained.has(scene) && messages.reasonMissing;
  const issue = game?.nextWarnings.get(scene);
  const warning = [text, issue && messages.nextWarning[issue]]
    .filter(Boolean)
    .map((message) => `<div class="notice game-notice">${message}</div>`)
    .join('');
  const stateNotices = (game?.stateWarnings.get(scene) ?? [])
    .map((issue) => {
      const element = notice(document, messages.stateWarning(issue));
      element.classList.add('game-notice');
      return element.outerHTML;
    })
    .join('');
  const conditionNotices = (game?.conditionWarnings.get(scene) ?? [])
    .map(({ reason, item }) => {
      const element = notice(document, messages.conditionWarning(reason, item));
      element.classList.add('game-notice');
      return element.outerHTML;
    })
    .join('');
  const retryNotice =
    mode === 'retry' || node?.conditionalNext?.some(({ to }) => to === '@retry')
      ? `<div class="notice game-notice retry-notice">${messages.nextWarning.noHistory}</div>`
      : '';
  const notices = warning + stateNotices + conditionNotices + retryNotice;
  const headingEnd = /<\/h[1-6]>/;
  return pages.map((page, i) => {
    let noticed = page;
    if (i === 0 && eventTag) noticed = eventTag + noticed;
    if (i === 0 && notices)
      noticed = headingEnd.test(noticed)
        ? noticed.replace(headingEnd, (end) => end + notices)
        : notices + noticed;
    if (i === pages.length - 1) {
      if (buttons) noticed = `${noticed}<div class="moves">${buttons}</div>`;
      if (blocked) noticed = `${noticed}${blocked}`;
    }
    return noticed;
  });
}

// @trace SPEC-CONTENT-004 SPEC-CONTENT-005 SPEC-GAME-037 SPEC-GAME-038
async function renderPage(
  tokens: Token[],
  context: Context,
  marks?: Pick<Deck, 'lines' | 'boxes' | 'game' | 'brokenChoices'>,
): Promise<string> {
  /** 一覧ごとの知らせ。文を印に載せると、--> などを含むときに無害化で消えるので、番号だけを載せる */
  const warnings = new Map<Token, string[]>();
  const choiceGroups: ChoiceRenderItem[][] = [];
  const choiceIndex = new Map<Token, number>();
  for (const token of tokens) {
    const items = marks?.game?.choices.get(token);
    if (items) {
      choiceIndex.set(token, choiceGroups.length);
      choiceGroups.push(items);
    }
    const messages: string[] = [];
    const broken = marks?.brokenChoices.get(token);
    if (broken) messages.push(context.messages.choicesBroken(broken));
    else if (marks?.game?.sameWay.has(token)) messages.push(context.messages.choicesSame);
    for (const { reason, item } of marks?.game?.choiceConditionWarnings.get(token) ?? [])
      messages.push(context.messages.choiceConditionWarning(reason, item));
    if (messages.length) warnings.set(token, messages);
  }
  const markOf = (token: Token) =>
    blockMark(
      context.markLines ? linesFor(token, marks?.lines.get(token)) : '',
      marks?.boxes.has(token) ?? false,
      choiceIndex.get(token) ?? -1,
      [...warnings.keys()].indexOf(token),
    );
  const source = tokens.some(markOf)
    ? tokens.map((token) => markOf(token) + markdown.parser([token])).join('')
    : markdown.parser(tokens);
  const html = DOMPurify.sanitize(source, {
    FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select'],
    FORBID_ATTR: ['style', 'id', 'srcset'],
  });
  // 画面とは別の文書で組み立て、途中で画像を読みに行かせない
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  wrapText(body);
  attachMarks(body, choiceGroups, [...warnings.values()], context.messages);
  for (const link of body.querySelectorAll('a')) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  for (const mark of body.querySelectorAll<HTMLElement>('span.reference')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'reference';
    button.dataset.reference = mark.dataset.reference;
    button.append(...mark.childNodes);
    mark.replaceWith(button);
  }
  for (const code of body.querySelectorAll('pre > code:not(.language-mermaid)')) highlight(code);
  await Promise.all([
    ...[...body.querySelectorAll('img')].map((img) => embedImage(img, context)),
    ...[...body.querySelectorAll('code.language-mermaid')].map((code) =>
      drawDiagram(code, context),
    ),
    ...[...body.querySelectorAll('code.math')].map((code) => drawFormula(code, context)),
  ]);
  return body.innerHTML;
}

// @trace SPEC-PLACE-017
/** ブロックの行。一覧では、項目ごとの行を続ける */
function linesFor(token: Token, start: number | undefined): string {
  if (start === undefined) return '';
  const linesFrom = (first: number, { raw }: { raw: string }) =>
    writeLines({ first, last: first + countLines(raw.trimEnd()) });
  const marks = [linesFrom(start, token)];
  let next = start;
  for (const item of token.type === 'list' ? (token as Tokens.List).items : []) {
    marks.push(linesFrom(next, item));
    next += countLines(item.raw);
  }
  return marks.join(' ');
}

/** 一覧の前に出す知らせの番号を、印に載せる属性 */
const WARNING = 'data-warning';

/**
 * ブロックの直前に置く、行と囲みと選択肢の印。どちらもなければ、空の文字列。
 * label なら、HTML で書いた SVG の途中に入っても、SVG を終わらせない
 */
function blockMark(lines: string, box: boolean, choices: number, warning: number): string {
  if (!lines && !box && choices < 0 && warning < 0) return '';
  return `<label${lines && ` ${LINES}="${lines}"`}${box ? ` ${BOX}=""` : ''}${choices < 0 ? '' : ` data-choices="${choices}"`}${warning < 0 ? '' : ` ${WARNING}="${warning}"`}></label>`;
}

/** 印を外し、次の要素に行と囲みを付ける。一覧なら、行は項目に付ける */
function attachMarks(
  body: HTMLElement,
  choiceGroups: ChoiceRenderItem[][],
  warnings: string[][],
  messages: Messages,
): void {
  for (const mark of body.querySelectorAll(
    `label:is([${LINES}], [${BOX}], [data-choices], [${WARNING}])`,
  )) {
    const [whole = '', ...items] = (mark.getAttribute(LINES) ?? '').split(' ');
    const block = mark.nextElementSibling;
    mark.remove();
    if (!block) continue;
    const choiceGroup = mark.getAttribute('data-choices');
    if (choiceGroup !== null) {
      const group = choiceGroups[Number(choiceGroup)];
      if (group) markChoices(block, group, messages);
    }
    for (const warning of warnings[Number(mark.getAttribute(WARNING) ?? -1)] ?? []) {
      const message = notice(body.ownerDocument, warning);
      message.classList.add('game-notice');
      block.before(message);
    }
    if (mark.hasAttribute(BOX)) block.setAttribute(BOX, '');
    if (!whole) continue;
    if (block.matches('ul, ol') && block.children.length === items.length)
      for (const [i, item] of [...block.children].entries())
        item.setAttribute(LINES, items[i] ?? whole);
    else block.setAttribute(LINES, whole);
  }
}

/** 一覧の項目を、押して選ぶカードにする */
function markChoices(list: Element, items: ChoiceRenderItem[], messages: Messages): void {
  list.classList.add('choices');
  for (const [i, item] of [...list.children].entries()) {
    const entry = items[i];
    item.setAttribute('data-choice', entry?.to ?? '');
    if (entry) item.setAttribute('data-choice-index', String(entry.index));
    const link = item.querySelector('a');
    if (link) {
      const button = list.ownerDocument.createElement('button');
      button.type = 'button';
      button.append(...link.childNodes);
      link.replaceWith(button);
    }
    if (entry?.choice.condition) {
      const badge = list.ownerDocument.createElement('div');
      badge.className = 'choice-condition';
      const locked = list.ownerDocument.createElement('span');
      locked.className = 'choice-locked';
      locked.textContent = `✕ ${messages.choiceLocked}`;
      const open = list.ownerDocument.createElement('span');
      open.className = 'choice-open';
      open.textContent = `✓ ${messages.choiceCondition}`;
      const rule = list.ownerDocument.createElement('span');
      rule.className = 'choice-rule';
      rule.textContent = formattedConditionText(entry.choice.condition);
      badge.append(locked, open, rule);
      item.append(badge);
    }
  }
}

/** 描いたものに置き換えるとき、行と囲みを引き継ぐ */
function keepMarks(from: Element, to: Element): void {
  to.toggleAttribute(BOX, from.hasAttribute(BOX));
  const lines = from.getAttribute(LINES);
  if (lines) to.setAttribute(LINES, lines);
}

// @trace SPEC-PLACE-018
/** 図の部品にも、それを書いた行を付ける */
function markParts(figure: Element, code: string): void {
  const block = readLines(figure.getAttribute(LINES));
  if (!block) return;
  // コードは、``` の次の行から始まる
  const start = block.first + 1;
  for (const part of figure.querySelectorAll('[data-ast]')) {
    const found = findInDiagram(code, part.getAttribute('data-ast') ?? '');
    if (found)
      part.setAttribute(
        LINES,
        writeLines({ first: start + found.first, last: start + found.last }),
      );
  }
}

/** ページを分けるときに失わないよう、裸の文字を段落に入れる */
function wrapText(body: HTMLElement): void {
  for (const node of [...body.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
    const p = body.ownerDocument.createElement('p');
    node.replaceWith(p);
    p.append(node);
  }
}

// @trace SPEC-CONTENT-003
function highlight(code: Element): void {
  const language = /language-(\S+)/.exec(code.className)?.[1];
  if (language && hljs.getLanguage(language))
    code.innerHTML = hljs.highlight(code.textContent ?? '', { language }).value;
}

// @trace SPEC-CONTENT-002
async function embedImage(
  img: HTMLImageElement,
  { path, readFile, messages }: Context,
): Promise<void> {
  const src = img.getAttribute('src') ?? '';
  const local = resolveLocalPath(path, src);
  if (local === null) return;
  const file = await readFile(local);
  if (file) img.src = await toDataUrl(file);
  else img.replaceWith(notice(img.ownerDocument, messages.imageMissing(src)));
}

const toDataUrl = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

let diagramCount = 0;

// @trace SPEC-CONTENT-001
async function drawDiagram(code: Element, { messages }: Context): Promise<void> {
  const block = code.parentElement ?? code;
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'neutral' });
  try {
    const { svg } = await mermaid.render(`diagram-${diagramCount++}`, code.textContent ?? '');
    const figure = code.ownerDocument.createElement('div');
    figure.className = 'diagram';
    figure.innerHTML = svg;
    keepMarks(block, figure);
    markParts(figure, code.textContent ?? '');
    block.replaceWith(figure);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    block.before(notice(code.ownerDocument, messages.diagramFailed(reason)));
  }
}

// @trace SPEC-CONTENT-006 SPEC-CONTENT-008
async function drawFormula(code: Element, { messages }: Context): Promise<void> {
  const { default: temml } = await import('temml');
  const doc = code.ownerDocument;
  const displayMode = code.classList.contains('display');
  // 段落の中にも置くので、段落を途中で終わらせる div は使わない
  const formula = doc.createElement('span');
  try {
    formula.innerHTML = temml.renderToString(code.textContent ?? '', {
      displayMode,
      throwOnError: true,
      // 長い式は、行の終わりで折り返せるようにする
      wrap: 'tex',
    });
    formula.className = displayMode ? 'formula display' : 'formula';
    keepMarks(code, formula);
    code.replaceWith(formula);
  } catch (error) {
    formula.className = 'notice';
    formula.textContent = messages.formulaFailed(
      error instanceof Error ? error.message : String(error),
    );
    code.before(formula);
  }
}

function notice(doc: Document, text: string): HTMLElement {
  const span = doc.createElement('div');
  span.className = 'notice';
  span.textContent = text;
  return span;
}
