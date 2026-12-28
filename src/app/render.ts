import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import type { Token } from 'marked';
import { markdown } from '../core/markdown.ts';
import type { Deck, Scene } from '../core/parse.ts';
import { resolveLocalPath } from '../core/paths.ts';
import type { RenderedDeck, RenderedScene } from '../viewer/deck.ts';
import type { Messages } from './messages.ts';

/** 1 つの文書を HTML にする間、共通で使うもの */
interface Context {
  path: string;
  /** 文書から参照しているファイルを読む。なければ undefined */
  readFile: (path: string) => Promise<Blob | undefined>;
  messages: Messages;
}

export async function renderDeck(deck: Deck, context: Context): Promise<RenderedDeck> {
  const renderScene = async (scene: Scene): Promise<RenderedScene> => ({
    title: scene.title,
    notes: scene.notes,
    lines: scene.lines,
    pages: await Promise.all(scene.pages.map((tokens) => renderPage(tokens, context))),
    children: await Promise.all(scene.children.map(renderScene)),
  });
  return {
    title: deck.title || context.path.replace(/^.*\//, ''),
    ...(deck.lang && { lang: deck.lang }),
    scenes: await Promise.all(deck.scenes.map(renderScene)),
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

// @trace SPEC-CONTENT-004 SPEC-CONTENT-005
async function renderPage(tokens: Token[], context: Context): Promise<string> {
  const html = DOMPurify.sanitize(markdown.parser(tokens), {
    FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select'],
    FORBID_ATTR: ['style', 'id', 'srcset'],
  });
  // 画面とは別の文書で組み立て、途中で画像を読みに行かせない
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  wrapText(body);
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
