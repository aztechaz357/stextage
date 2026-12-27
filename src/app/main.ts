import japaneseDemo from '../../examples/demo.ja.md?raw';
import englishDemo from '../../examples/demo.md?raw';
import { parseDeck } from '../core/parse.ts';
import type { RenderedDeck } from '../viewer/deck.ts';
import '../viewer/player.css';
import {
  type Mode,
  type Player,
  type Position,
  startPlayer,
  toggleFullscreen,
} from '../viewer/player.ts';
import { load, save } from '../viewer/storage.ts';
import './app.css';
import { download, exportHtml } from './export.ts';
import { type FileSet, fromDrop, fromInput, markdownPaths } from './files.ts';
import { japanesePage, messagesFor, pickLanguage } from './messages.ts';
import { type NotesWindow, openNotes } from './notes.ts';
import { renderDeck } from './render.ts';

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
if (language === 'ja') {
  document.documentElement.lang = 'ja';
  find<HTMLAnchorElement>('documents').href = 'docs/ja/index.html';
  for (const el of document.querySelectorAll<HTMLElement>('[data-text]'))
    el.textContent = japanesePage[el.dataset.text ?? ''] ?? el.textContent;
  for (const el of document.querySelectorAll<HTMLElement>('[data-label]'))
    el.ariaLabel = japanesePage[el.dataset.label ?? ''] ?? el.ariaLabel;
}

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

async function present(path: string, files: FileSet): Promise<void> {
  message.textContent = messages.preparing;
  try {
    const deck = parseDeck((await files.get(path)?.text()) ?? '');
    if (deck.scenes.length === 0) {
      message.textContent = messages.empty;
      return;
    }
    const rendered = await renderDeck(deck, { path, files, messages });
    player?.destroy();
    home.hidden = true;
    stage.hidden = false;
    // レーザーポインターは、文書を開くたびに消えた状態から始まる
    setPressed('laser', false);
    player = await startPlayer(
      stage,
      rendered,
      (next) => {
        position = next;
        notes?.show(next);
      },
      setPressed,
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

// @trace SPEC-MOVE-014
/** 使っている機能のボタンを、押し込んだ見た目にする */
function setPressed(id: Mode | 'notes' | 'fullscreen', on: boolean): void {
  find(id).ariaPressed = String(on);
}
addEventListener('fullscreenchange', () =>
  setPressed('fullscreen', document.fullscreenElement !== null),
);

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

/** 発表の邪魔にならないよう、マウスが止まったら操作の欄を隠す */
let idle: ReturnType<typeof setTimeout> | undefined;
// @trace SPEC-MOVE-013
function wakeToolbar(): void {
  document.body.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => document.body.classList.add('idle'), 2500);
}
addEventListener('mousemove', (event) => {
  // レーザーポインターで指している間は、上の端へ行ったときだけ出す
  const pointing = stage.querySelector('[data-laser]') && event.clientY > 80;
  if (pointing) document.body.classList.add('idle');
  else wakeToolbar();
});

function onClick(id: string, action: () => void): void {
  const button = find<HTMLButtonElement>(id);
  button.onclick = () => {
    // 続けてスペースキーを押したときに、次の場面へ進めるようにする
    button.blur();
    action();
  };
}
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
onClick('notes', toggleNotes);
onClick('fullscreen', toggleFullscreen);
onClick('export', () => {
  if (current) download(`${current.name}.html`, exportHtml(current.deck));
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
