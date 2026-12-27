import japaneseDemo from '../../examples/demo.ja.md?raw';
import englishDemo from '../../examples/demo.md?raw';
import { parseDeck } from '../core/parse.ts';
import { inkPath } from '../core/paths.ts';
import { packInk, parseInk } from '../core/saved.ts';
import type { RenderedDeck } from '../viewer/deck.ts';
import '../viewer/player.css';
import { type Player, type Position, startPlayer, toggleFullscreen } from '../viewer/player.ts';
import { load, save } from '../viewer/storage.ts';
import './app.css';
import { askInclude } from './ask.ts';
import { download, exportHtml } from './export.ts';
import { type FileSet, fromDrop, fromInput, markdownPaths } from './files.ts';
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

// @trace SPEC-OPEN-001 SPEC-OPEN-003 SPEC-OPEN-004
function openFiles(files: FileSet): void {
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

// @trace SPEC-POINT-031
/** 文書の隣に保存してあった、面の上に書いたもの */
async function readInk(path: string, files: FileSet): Promise<string | undefined> {
  const name = inkPath(path);
  const text = await files.get(name)?.text();
  if (text === undefined) return;
  try {
    parseInk(text);
    return text;
  } catch {
    alert(messages.inkUnreadable(name));
    return;
  }
}

async function present(path: string, files: FileSet): Promise<void> {
  message.textContent = messages.preparing;
  try {
    const deck = parseDeck((await files.get(path)?.text()) ?? '');
    if (deck.scenes.length === 0) {
      message.textContent = messages.empty;
      return;
    }
    const rendered = await renderDeck(deck, {
      path,
      messages,
      readFile: async (file) => files.get(file),
    });
    rendered.ink = await readInk(path, files);
    player?.destroy();
    home.hidden = true;
    stage.hidden = false;
    // レーザーポインターとペンは、文書を開くたびに使わない状態から始まる
    setPressed('laser', false);
    setPressed('pen', false);
    player = await startPlayer(
      stage,
      rendered,
      (next) => {
        position = next;
        notes?.show(next);
      },
      setPressed,
      undefined,
      // ブラウザからは文書の隣に書けないので、ダウンロードで渡す
      async (marks) => {
        download(inkPath(path.replace(/^.*\//, '')), packInk(marks), 'application/json');
        return true;
      },
    );
    current = { deck: rendered, name: path.replace(/^.*\//, '').replace(/\.\w+$/, '') };
    toolbar.hidden = false;
    document.title = `${rendered.title} - zoomd`;
    message.textContent = '';
    wakeToolbar();
  } catch (error) {
    close();
    message.textContent = messages.openFailed(
      error instanceof Error ? error.message : String(error),
    );
  }
}

function close(): void {
  notes?.close();
  position = undefined;
  player?.destroy();
  player = undefined;
  current = undefined;
  stage.hidden = true;
  toolbar.hidden = true;
  home.hidden = false;
  document.title = 'zoomd';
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

onClick('open-file', () => fileInput.click());
onClick('open-folder', () => folderInput.click());
onClick('open-demo', () => {
  const demo = language === 'ja' ? japaneseDemo : englishDemo;
  openFiles(new Map([['demo.md', new File([demo], 'demo.md')]]));
});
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
  const { spotlight, pen } = player.place();
  const include = pen.marks.length > 0 && (await askInclude(messages));
  if (include === undefined) return;
  const ink = include ? packInk(pen.marks) : undefined;
  download(`${name}.html`, exportHtml(deck, { spotlight, ink }), 'text/html');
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
