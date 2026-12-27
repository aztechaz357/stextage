import type { Position } from '../viewer/player.ts';
import { load, save } from '../viewer/storage.ts';
import icon from './icon.svg?raw';
import type { Messages } from './messages.ts';

export interface NotesWindow {
  show(position: Position): void;
  close(): void;
}

const CSS = `
  * { box-sizing: border-box; }
  body { display: flex; flex-direction: column; height: 100vh; margin: 0; padding: 20px 24px; gap: 16px;
    background: #12262b; color: #eef4f3; font-family: system-ui, 'Segoe UI', 'Yu Gothic UI', 'Hiragino Sans', sans-serif; }
  header, footer { display: flex; align-items: center; gap: 16px; }
  #now { flex: 1; margin: 0; font-size: 22px; }
  #count, #elapsed { font-size: 22px; font-variant-numeric: tabular-nums; }
  #elapsed { color: #f0b84a; }
  #note { flex: 1; overflow-y: auto; margin: 0; padding: 20px 24px; border-radius: 12px; background: #1b353b;
    line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
  #note.none { color: #9db4b5; }
  #next { flex: 1; margin: 0; color: #b9cbcb; font-size: 17px; }
  button { padding: 8px 16px; border: 1px solid #6f8d90; border-radius: 8px; background: none; color: inherit;
    font: inherit; cursor: pointer; }
  button:hover { background: #28474e; }
`;
/** 文字の大きさ（px）。ボタンで 1 段ずつ変える */
const SIZES = [18, 22, 27, 33, 40, 48];
const SIZE_KEY = 'notes-size';

// @trace SPEC-POINT-010 SPEC-POINT-011 SPEC-OPEN-006
/** 話す人だけが見る窓を開く。ブラウザが開くのを止めたら undefined */
export function openNotes(
  messages: Messages,
  lang: string,
  move: (direction: 1 | -1) => void,
  onClose: () => void,
): NotesWindow | undefined {
  const popup = window.open('', 'stextage-notes', 'popup,width=900,height=600');
  if (!popup) return;
  const show = drawNotes(popup, messages, lang, Date.now(), {
    move,
    press: (init) => dispatchEvent(new KeyboardEvent('keydown', { ...init, cancelable: true })),
    onClose,
  });
  // 空のページ（about:blank）なので、ロゴは中身ごと入れる
  const link = popup.document.createElement('link');
  link.rel = 'icon';
  link.href = `data:image/svg+xml,${encodeURIComponent(icon)}`;
  popup.document.head.append(link);
  return { show, close: () => popup.close() };
}

export interface NotesActions {
  move(direction: 1 | -1): void;
  /** この窓で押したキーを、発表の画面で押したことにする。標準の動きを止めるなら false を返す */
  press(init: KeyboardEventInit): boolean;
  onClose(): void;
}

// @trace SPEC-POINT-010 SPEC-POINT-011 SPEC-POINT-013
/** ノートの画面を作り、いまの場面を出す処理を返す。start は、話し始めた時刻 */
export function drawNotes(
  target: Window,
  messages: Messages,
  lang: string,
  start: number,
  { move, press, onClose }: NotesActions,
): (position: Position) => void {
  const doc = target.document;
  const add = <K extends keyof HTMLElementTagNameMap>(
    parent: Element,
    tag: K,
    id = '',
    text = '',
  ) => {
    const el = doc.createElement(tag);
    if (id) el.id = id;
    el.textContent = text;
    parent.append(el);
    return el;
  };
  const button = (parent: Element, text: string, label: string, action: () => void) => {
    const el = add(parent, 'button', '', text);
    el.ariaLabel = label;
    el.onclick = () => {
      // 続けてスペースキーを押したときに、同じボタンを押さないようにする
      el.blur();
      action();
    };
  };

  doc.documentElement.lang = lang;
  doc.head.replaceChildren();
  doc.title = `${messages.notes} - Stextage`;
  doc.body.replaceChildren();
  add(doc.head, 'style', '', CSS);
  const header = add(doc.body, 'header');
  const now = add(header, 'h1', 'now');
  const count = add(header, 'span', 'count');
  const elapsed = add(header, 'span', 'elapsed', '0:00');
  const note = add(doc.body, 'p', 'note');
  const footer = add(doc.body, 'footer');
  const next = add(footer, 'p', 'next', messages.nextScene);
  const nextTitle = add(next, 'b', 'next-title');

  let size = Math.max(0, SIZES.indexOf(Number(load(SIZE_KEY) ?? 27)));
  const resize = (step: number) => {
    size = Math.max(0, Math.min(SIZES.length - 1, size + step));
    note.style.fontSize = `${SIZES[size]}px`;
    save(SIZE_KEY, String(SIZES[size]));
  };
  resize(0);
  button(footer, 'A−', messages.smaller, () => resize(-1));
  button(footer, 'A+', messages.larger, () => resize(1));
  button(footer, '←', messages.previous, () => move(-1));
  button(footer, '→', messages.next, () => move(1));

  const timer = setInterval(() => {
    const seconds = Math.floor((Date.now() - start) / 1000);
    elapsed.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }, 250);

  target.onkeydown = ({ key, shiftKey, ctrlKey, metaKey, altKey, repeat, target: pressed }) => {
    const onButton = (pressed as Element | null)?.closest?.('button');
    if (onButton && (key === ' ' || key === 'Enter')) return;
    return press({ key, shiftKey, ctrlKey, metaKey, altKey, repeat });
  };
  target.onpagehide = () => {
    clearInterval(timer);
    onClose();
  };

  return ({ index, total, title, note: text, next: upcoming }) => {
    now.textContent = title;
    count.textContent = `${index + 1} / ${total}`;
    note.textContent = text || messages.noNote;
    note.className = text ? '' : 'none';
    note.scrollTop = 0;
    nextTitle.textContent = upcoming ?? messages.lastScene;
  };
}
