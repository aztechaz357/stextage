import type { GameLayout, GameNode } from '../core/game.ts';

/** 画面に出せる形にした発表。HTML は無害化済みで、画像も埋め込んである */
export interface RenderedScene {
  title: string;
  pages: string[];
  /** ページごとの発表者ノート。書き出すときは付けない */
  notes?: string[];
  /** ページごとの、元の文書での最初の行（0 から）。書き出すときは付けない */
  lines?: number[];
  children: RenderedScene[];
}
/** 強調の種類。文章の項目をたどるか、図のブロックをたどるか */
export type Spotlight = 'text' | 'diagram';

export interface RenderedDeck {
  title: string;
  /** 文書の言語。分からなければ付けない */
  lang?: string;
  scenes: RenderedScene[];
  /** 選んで進む発表なら、場面のつながり */
  game?: GameNode[];
  gameLayout?: GameLayout;
  gameLayoutLabels?: { label: string; options: Record<GameLayout, string> };
  defaultRouteLabel?: string;
  gameStateLabel?: string;
  modeLabels?: { toNormal: string; toGame: string };
  /** ゲーム対応の原稿を通常モードで開く */
  normal?: boolean | undefined;
  /** 番号を押すと出す、脚注と文献。ボタンの data-reference で選ぶ */
  references?: Record<string, { label: string; html: string }>;
  /** 最初から使う強調。書き出すときに、使っていれば付ける */
  spotlight?: Spotlight | undefined;
  /** 最初から出しておく、面の上に書いたもの（packInk の形） */
  ink?: string | undefined;
}
