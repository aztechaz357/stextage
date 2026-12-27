import type { Language } from '../app/messages.ts';
import type { Position } from '../viewer/player.ts';

/** VS Code から、発表の画面へ */
export type ToView =
  | { type: 'document'; path: string; text: string; language: Language; line?: number }
  /** キーで動かせるように、発表の画面がフォーカスを取る */
  | { type: 'focus' }
  /** ノートの画面を開いた、閉じた */
  | { type: 'notes'; open: boolean }
  | Control
  | { type: 'image'; id: number; image?: { data: Uint8Array<ArrayBuffer>; type: string } };

/** 発表の画面から、VS Code へ */
export type FromView =
  | { type: 'ready' }
  /** 最初の場面が出た。focused は、キーが発表に届くか */
  | { type: 'shown'; focused: boolean }
  /** その行を書いたエディタへ移る */
  | { type: 'edit'; line: number }
  /** ノートの画面を開く。開いていれば閉じる */
  | { type: 'notes' }
  /** 場面が変わった */
  | { type: 'position'; position: Position }
  | { type: 'read'; id: number; path: string }
  | { type: 'export'; html: string };

/** ノートの画面で行い、発表の画面に伝える操作 */
export type Control =
  { type: 'move'; direction: 1 | -1 } | { type: 'press'; init: KeyboardEventInit };

/** VS Code から、ノートの画面へ */
export type ToNotes =
  { type: 'position'; position: Position; start: number; language: Language } | { type: 'focus' };

/** ノートの画面から、VS Code へ */
export type FromNotes = { type: 'ready' } | Control;
