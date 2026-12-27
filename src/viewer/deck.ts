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
export interface RenderedDeck {
  title: string;
  /** 文書の言語。分からなければ付けない */
  lang?: string;
  scenes: RenderedScene[];
}
