import type { Language } from '../app/messages.ts';
import type { Position } from '../viewer/player.ts';

/** VS Code から、発表の画面へ */
export type ToView =
  | {
      type: 'document';
      path: string;
      text: string;
      language: Language;
      line?: number;
      /** 保存してあった、面の上に書いたもの。最初だけ付ける */
      ink?: string;
    }
  /** 頼まれた保存が終わった */
  | { type: 'saved'; done: boolean }
  /** キーで動かせるように、発表の画面がフォーカスを取る */
  | { type: 'focus' }
  /** ノートの画面を開いた、閉じた */
  | { type: 'notes'; open: boolean }
  /** エディタとの同期を始めた、やめた */
  | { type: 'sync'; on: boolean }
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
  /** エディタとの同期を始める。使っていればやめる */
  | { type: 'sync' }
  /** 場面か、強調している項目が変わった */
  | { type: 'position'; position: Position }
  | { type: 'read'; id: number; path: string }
  /** 面の上に書いたものを保存する */
  | { type: 'save'; ink: string }
  | { type: 'export'; html: string };

/** ノートの画面で行い、発表の画面に伝える操作 */
export type Control =
  { type: 'move'; direction: 1 | -1 } | { type: 'press'; init: KeyboardEventInit };

/** VS Code から、ノートの画面へ */
export type ToNotes =
  { type: 'position'; position: Position; start: number; language: Language } | { type: 'focus' };

/** ノートの画面から、VS Code へ */
export type FromNotes = { type: 'ready' } | Control;
