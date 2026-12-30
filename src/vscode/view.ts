import indexHtml from '../../index.html?raw';
import '../app/app.css';
import { askInclude } from '../app/ask.ts';
import { exportHtml } from '../app/export.ts';
import { setFlowCheck } from '../app/flow-check.ts';
import { messagesFor, pickLanguage, translatePage } from '../app/messages.ts';
import { renderDeck } from '../app/render.ts';
import { onClick, setPressed, wakeToolbar } from '../app/toolbar.ts';
import { parseDeck } from '../core/parse.ts';
import { packInk } from '../core/saved.ts';
import type { RenderedDeck } from '../viewer/deck.ts';
import '../viewer/math.css';
import '../viewer/player.css';
import '../viewer/reference.css';
import { type Player, startPlayer, toggleFullscreen } from '../viewer/player.ts';
import type { FromView, ToView } from './protocol.ts';
import './view.css';

declare function acquireVsCodeApi(): { postMessage(message: FromView): void };

type Source = Extract<ToView, { type: 'document' }>;

const vscode = acquireVsCodeApi();
const message = document.getElementById('message') as HTMLElement;

let player: Player | undefined;
let stage: HTMLElement | undefined;
let deck: RenderedDeck | undefined;

// 操作の欄は、ブラウザ版と同じものを使う
const toolbar = new DOMParser()
  .parseFromString(indexHtml, 'text/html')
  .getElementById('toolbar') as HTMLElement;
// 閉じるのは、VS Code のタブで行う
for (const id of ['close', ...(document.fullscreenEnabled ? [] : ['fullscreen'])])
  toolbar.querySelector(`#${id}`)?.remove();
document.body.append(toolbar);
const pageLanguage = pickLanguage(document.documentElement.lang, null, '');
translatePage(pageLanguage);
const edit = document.createElement('button');
edit.id = 'edit';
edit.type = 'button';
edit.textContent = messagesFor(pageLanguage).edit;
const sync = document.createElement('button');
sync.id = 'sync';
sync.type = 'button';
sync.ariaPressed = 'false';
sync.textContent = messagesFor(pageLanguage).sync;
toolbar.querySelector('#export')?.before(sync, edit);
onClick('overview', () => player?.toggleOverview());
onClick('spotlight', () => player?.toggleSpotlight('text'));
onClick('diagram-spotlight', () => player?.toggleSpotlight('diagram'));
onClick('laser', () => player?.toggleLaser());
onClick('pen', () => player?.togglePen());
if (document.fullscreenEnabled) onClick('fullscreen', toggleFullscreen);
onClick('sync', toggleSync);
onClick('edit', editScene);
onClick('notes', toggleNotes);
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const action = { e: editScene, h: toggleSync, p: toggleNotes }[event.key.toLowerCase()];
  if (!action) return;
  // 移った先に、この文字を入れない
  event.preventDefault();
  action();
});
onClick('export', async () => {
  if (!deck || !player) return;
  const exported = deck;
  const { spotlight, pen, normal } = player.place();
  const include = pen.marks.length > 0 && (await askInclude(messagesFor(pageLanguage)));
  if (include === undefined) return;
  const ink = include ? packInk(pen.marks) : undefined;
  vscode.postMessage({ type: 'export', html: exportHtml(exported, { spotlight, ink, normal }) });
});

/** 保存が終わるのを待っている所。続けて頼んだら、前の分は最後の結果を待たない */
let saving: ((done: boolean) => void) | undefined;
// @trace SPEC-POINT-030
const saveInk = (ink: string) =>
  new Promise<boolean>((resolve) => {
    saving?.(false);
    saving = resolve;
    vscode.postMessage({ type: 'save', ink });
  });

// @trace SPEC-PLACE-008
function editScene(): void {
  if (player) vscode.postMessage({ type: 'edit', line: player.place().line });
}

// @trace SPEC-PLACE-017
function toggleSync(): void {
  if (player) vscode.postMessage({ type: 'sync' });
}

// @trace SPEC-PLACE-009
/** 発表の画面からは窓を開けないので、VS Code に頼む */
function toggleNotes(): void {
  if (player) vscode.postMessage({ type: 'notes' });
}

const reading = new Map<number, (image: Blob | undefined) => void>();
let count = 0;
/** 保存してあった、面の上に書いたもの */
let ink: string | undefined;
const readImage = (path: string) =>
  new Promise<Blob | undefined>((resolve) => {
    const id = count++;
    reading.set(id, resolve);
    vscode.postMessage({ type: 'read', id, path });
  });

// @trace SPEC-PLACE-002
/** 用意ができてから入れ替え、直している間も画面が消えないようにする */
async function show({ path, text, language, line }: Source): Promise<void> {
  const messages = messagesFor(language);
  try {
    const parsed = parseDeck(text);
    if (parsed.scenes.length === 0) {
      message.textContent = messages.empty;
      return;
    }
    const rendered = await renderDeck(parsed, {
      path,
      messages,
      readFile: readImage,
      markLines: true,
    });
    rendered.ink = ink;
    const next = document.createElement('div');
    toolbar.before(next);
    const started = await startPlayer(
      next,
      rendered,
      (position) => vscode.postMessage({ type: 'position', position }),
      setPressed,
      () => player?.place(),
      (marks) => saveInk(packInk(marks)),
    );
    player?.destroy();
    stage?.remove();
    player = started;
    stage = next;
    setFlowCheck(parsed.game, messages, rendered, (line) =>
      vscode.postMessage({ type: 'edit', line }),
    );
    if (line !== undefined) player.goToLine(line);
    deck = rendered;
    message.textContent = '';
    if (toolbar.hidden) {
      toolbar.hidden = false;
      wakeToolbar();
      vscode.postMessage({ type: 'shown', focused: document.hasFocus() });
    }
  } catch (error) {
    message.textContent = messages.openFailed(
      error instanceof Error ? error.message : String(error),
    );
  }
}

let waiting: Source | undefined;
let busy = false;
/** 用意の途中に届いたものは、いちばん新しいものだけを次に出す */
async function update(source: Source): Promise<void> {
  // 次に出すまでに直した内容が届いても、移る先は忘れない
  const line = source.line ?? waiting?.line;
  waiting = { ...source, ...(line !== undefined && { line }) };
  if (busy) return;
  busy = true;
  while (waiting) {
    const next = waiting;
    waiting = undefined;
    await show(next);
  }
  busy = false;
}

addEventListener('message', ({ data }: MessageEvent<ToView>) => {
  if (data.type === 'document') {
    ink ??= data.ink;
    void update(data);
  } else if (data.type === 'saved') saving?.(data.done);
  else if (data.type === 'focus') focus();
  else if (data.type === 'notes') setPressed('notes', data.open);
  else if (data.type === 'sync') setPressed('sync', data.on);
  else if (data.type === 'move') player?.advance(data.direction);
  else if (data.type === 'press') dispatchEvent(new KeyboardEvent('keydown', data.init));
  else if (data.type === 'image') {
    const { image } = data;
    reading.get(data.id)?.(image && new Blob([image.data], { type: image.type }));
    reading.delete(data.id);
  }
});
vscode.postMessage({ type: 'ready' });
