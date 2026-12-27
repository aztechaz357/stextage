import type { Language } from '../app/messages.ts';

/** VS Code から、発表の画面へ */
export type ToView =
  | { type: 'document'; path: string; text: string; language: Language; line?: number }
  /** キーで動かせるように、発表の画面がフォーカスを取る */
  | { type: 'focus' }
  | { type: 'image'; id: number; image?: { data: Uint8Array<ArrayBuffer>; type: string } };

/** 発表の画面から、VS Code へ */
export type FromView =
  | { type: 'ready' }
  /** 最初の場面が出た */
  | { type: 'shown' }
  /** その行を書いたエディタへ移る */
  | { type: 'edit'; line: number }
  | { type: 'read'; id: number; path: string }
  | { type: 'export'; html: string };
