import japaneseDemo from '../../examples/demo.ja.md?raw';
import englishDemo from '../../examples/demo.md?raw';
import japaneseFive from '../../examples/five-questions.ja.md?raw';
import englishFive from '../../examples/five-questions.md?raw';
import japaneseGame from '../../examples/game.ja.md?raw';
import englishGame from '../../examples/game.md?raw';
import japaneseState from '../../examples/game-state.ja.md?raw';
import englishState from '../../examples/game-state.md?raw';
import japaneseNext from '../../examples/next.ja.md?raw';
import englishNext from '../../examples/next.md?raw';
import { parseDeck } from '../core/parse.ts';
import { inkPath } from '../core/paths.ts';
import { packInk, parseInk } from '../core/saved.ts';
import type { RenderedDeck } from '../viewer/deck.ts';
import '../viewer/math.css';
import '../viewer/player.css';
import '../viewer/reference.css';
import { type Player, type Position, startPlayer, toggleFullscreen } from '../viewer/player.ts';
import { load, save } from '../viewer/storage.ts';
import './app.css';
import { askInclude } from './ask.ts';
import { download, exportHtml } from './export.ts';
import { type FileSet, fromDrop, fromInput, markdownPaths } from './files.ts';
import { setFlowCheck } from './flow-check.ts';
import {
  type ExportResult,
  fetchFile,
  followDocument,
  isLive,
  type LiveDocument,
  sendExport,
} from './live.ts';
import { messagesFor, pickLanguage, translatePage } from './messages.ts';
import { type NotesWindow, openNotes } from './notes.ts';
import { renderDeck } from './render.ts';
import { onClick, setPressed, wakeToolbar } from './toolbar.ts';

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const home = find('home');
const stage = find('stage');
const toolbar = find('toolbar');
const message = find('message');
const choices = find('choices');
const fileInput = find<HTMLInputElement>('file-input');
const folderInput = find<HTMLInputElement>('folder-input');

// @trace SPEC-LANG-002 SPEC-LANG-004 SPEC-OPEN-005
const language = pickLanguage(
  new URLSearchParams(location.search).get('lang'),
  load('language'),
  navigator.language,
);
const messages = messagesFor(language);
translatePage(language);
if (language === 'ja') find<HTMLAnchorElement>('documents').href = 'docs/ja/index.html';

for (const link of document.querySelectorAll<HTMLAnchorElement>('#language a')) {
  if (link.lang === language) link.setAttribute('aria-current', 'true');
  // 人からもらった URL の指定は覚えず、自分で選んだときだけ覚える
  link.addEventListener('click', () => save('language', link.lang));
}

let player: Player | undefined;
let position: Position | undefined;
let notes: NotesWindow | undefined;
let current: { deck: RenderedDeck; name: string } | undefined;
/** コマンドで開いた文書を見るのをやめる */
let unfollow: (() => void) | undefined;

// @trace SPEC-OPEN-001 SPEC-OPEN-003 SPEC-OPEN-004
function openFiles(files: FileSet): void {
  unfollow?.();
  const paths = markdownPaths(files);
  choices.replaceChildren();
  message.textContent = '';
  if (paths.length === 0) {
    message.textContent = messages.noMarkdown;
  } else if (paths.length === 1) {
    void present(paths[0] as string, files);
  } else {
    message.textContent = messages.choose;
    choices.append(
      ...paths.map((path) => {
        const button = document.createElement('button');
        button.textContent = path;
        button.onclick = () => void present(path, files);
        return button;
      }),
    );
  }
}

interface Source {
  path: string;
  text: string;
  /** 文書の隣に保存してあった、面の上に書いたもの */
  ink: string | undefined;
  /** 文書から参照しているファイルを読む */
  readFile: (path: string) => Promise<Blob | undefined>;
}

// @trace SPEC-POINT-031
function checkInk({ path, ink }: Source): string | undefined {
  if (ink === undefined) return;
  try {
    parseInk(ink);
    return ink;
  } catch {
    alert(messages.inkUnreadable(inkPath(path)));
    return;
  }
}

async function present(path: string, files: FileSet): Promise<void> {
  message.textContent = messages.preparing;
  try {
    const text = (await files.get(path)?.text()) ?? '';
    const ink = await files.get(inkPath(path))?.text();
    await show({ path, text, ink, readFile: async (file) => files.get(file) });
  } catch (error) {
    close();
    showError(error);
  }
}

function showError(error: unknown): void {
  message.textContent = messages.openFailed(error instanceof Error ? error.message : String(error));
}

/** keep なら、いまの発表の場面と、使っている機能を引き継ぐ */
async function show(source: Source, keep = false): Promise<void> {
  const { path } = source;
  const deck = parseDeck(source.text);
  if (deck.scenes.length === 0) {
    message.textContent = messages.empty;
    return;
  }
  const rendered = await renderDeck(deck, { path, messages, readFile: source.readFile });
  const old = keep ? player : undefined;
  if (!old) {
    player?.destroy();
    rendered.ink = checkInk(source);
    // レーザーポインターとペンは、文書を開くたびに使わない状態から始まる
    setPressed('laser', false);
    setPressed('pen', false);
  }
  home.hidden = true;
  stage.hidden = false;
  // 用意ができてから入れ替え、直している間も画面が消えないようにする
  const host = document.createElement('div');
  stage.append(host);
  try {
    player = await startPlayer(
      host,
      rendered,
      (next) => {
        position = next;
        notes?.show(next);
      },
      setPressed,
      () => old?.place(),
      // ブラウザからは文書の隣に書けないので、ダウンロードで渡す
      async (marks) => {
        download(inkPath(path.replace(/^.*\//, '')), packInk(marks), 'application/json');
        return true;
      },
    );
  } catch (error) {
    host.remove();
    throw error;
  }
  old?.destroy();
  stage.replaceChildren(host);
  setFlowCheck(deck.game, messages, rendered);
  current = { deck: rendered, name: path.replace(/^.*\//, '').replace(/\.\w+$/, '') };
  document.title = `${rendered.title} - Stextage`;
  message.textContent = '';
  if (toolbar.hidden) {
    toolbar.hidden = false;
    wakeToolbar();
  }
}

function close(): void {
  notes?.close();
  position = undefined;
  player?.destroy();
  player = undefined;
  current = undefined;
  setFlowCheck(undefined, messages);
  stage.hidden = true;
  toolbar.hidden = true;
  home.hidden = false;
  document.title = 'Stextage';
}

function toggleNotes(): void {
  if (!position) return;
  if (notes) {
    notes.close();
    return;
  }
  const move = (direction: 1 | -1) => player?.advance(direction);
  notes = openNotes(messages, language, move, () => {
    notes = undefined;
    setPressed('notes', false);
  });
  setPressed('notes', notes !== undefined);
  if (notes) notes.show(position);
  else alert(messages.notesBlocked);
}
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.key.toLowerCase() === 'p') toggleNotes();
});
// 発表のページを離れたら、動かせなくなる窓を残さない
addEventListener('pagehide', () => notes?.close());

/** アプリに入っている見本。名前は、URL の demo と examples のファイル名に使う。demo のほかは、選んで進む発表 */
const demos = {
  demo: { en: englishDemo, ja: japaneseDemo },
  game: { en: englishGame, ja: japaneseGame },
  next: { en: englishNext, ja: japaneseNext },
  'game-state': { en: englishState, ja: japaneseState },
  'five-questions': { en: englishFive, ja: japaneseFive },
};
type Demo = keyof typeof demos;
const isDemo = (name: string): name is Demo => Object.hasOwn(demos, name);

// @trace SPEC-OPEN-007
/** アプリに入っている見本を、選んでいる言語で開く */
function openDemo(kind: Demo): void {
  const name = `${kind}.md`;
  openFiles(new Map([[name, new File([demos[kind][language]], name)]]));
}

// @trace SPEC-OPEN-008
function connectSamples(): void {
  for (const button of document.querySelectorAll<HTMLElement>('[data-play]'))
    button.onclick = () => openDemo(button.dataset.play as Demo);
  if (language !== 'ja') return;
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-source]'))
    link.href = link.href.replace('.md?', '.ja.md?');
}
connectSamples();

onClick('open-file', () => fileInput.click());
onClick('open-folder', () => folderInput.click());
onClick('open-demo', () => openDemo('demo'));
onClick('close', close);
onClick('overview', () => player?.toggleOverview());
onClick('spotlight', () => player?.toggleSpotlight('text'));
onClick('diagram-spotlight', () => player?.toggleSpotlight('diagram'));
onClick('laser', () => player?.toggleLaser());
onClick('pen', () => player?.togglePen());
onClick('notes', toggleNotes);
onClick('fullscreen', toggleFullscreen);
onClick('export', async () => {
  if (!current || !player) return;
  const { deck, name } = current;
  const { spotlight, pen, normal } = player.place();
  const include = pen.marks.length > 0 && (await askInclude(messages));
  if (include === undefined) return;
  const ink = include ? packInk(pen.marks) : undefined;
  download(`${name}.html`, exportHtml(deck, { spotlight, ink, normal }), 'text/html');
});

for (const input of [fileInput, folderInput]) {
  input.onchange = () => {
    const files = fromInput(input.files ?? []);
    // 同じファイルを直して、もう一度選べるようにする
    input.value = '';
    openFiles(files);
  };
}

addEventListener('dragover', (event) => {
  event.preventDefault();
  document.body.classList.add('dropping');
});
addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) document.body.classList.remove('dropping');
});
addEventListener('drop', (event) => {
  event.preventDefault();
  document.body.classList.remove('dropping');
  if (!event.dataTransfer) return;
  close();
  fromDrop(event.dataTransfer).then(openFiles, () => {
    message.textContent = messages.readFailed;
  });
});

// @trace SPEC-PLACE-014 SPEC-PLACE-015 SPEC-PLACE-016
/** コマンドでの書き出し。画面には出さない */
async function exportLive(source: LiveDocument, withInk: boolean): Promise<ExportResult> {
  const { path } = source;
  const deck = parseDeck(source.text);
  if (deck.scenes.length === 0) return { error: messages.empty };
  const ink = withInk ? source.ink : undefined;
  try {
    if (ink !== undefined) parseInk(ink);
  } catch {
    return { error: messages.inkUnreadable(inkPath(path.replace(/^.*\//, ''))) };
  }
  const rendered = await renderDeck(deck, { path, messages, readFile: fetchFile });
  return {
    html: exportHtml(rendered, { spotlight: undefined, ink }),
    warnings: noticesIn(rendered),
  };
}

function noticesIn({ scenes }: Pick<RenderedDeck, 'scenes'>): string[] {
  return scenes.flatMap(({ pages, children }) => [
    ...pages.flatMap((page) => {
      const { body } = new DOMParser().parseFromString(page, 'text/html');
      return Array.from(body.querySelectorAll('.notice'), (notice) => notice.textContent ?? '');
    }),
    ...noticesIn({ scenes: children }),
  ]);
}

const exporting = new URLSearchParams(location.search).get('export');
// @trace SPEC-PLACE-011
if (isLive() && exporting !== null) {
  sendExport((source) => exportLive(source, exporting === 'ink'));
} else if (isLive()) {
  // 閉じるのは、ブラウザのタブで行う
  find('close').remove();
  unfollow = followDocument(async ({ path, text, ink }) => {
    try {
      await show({ path, text, ink, readFile: fetchFile }, true);
    } catch (error) {
      // 直している途中かもしれないので、前の発表は残す
      showError(error);
    }
  });
} else {
  // 人に URL を送るだけで、見てもらえるようにする
  // @trace SPEC-OPEN-009
  const demo = new URLSearchParams(location.search).get('demo');
  if (demo && isDemo(demo)) openDemo(demo);
}
