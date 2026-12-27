/** 画面に出せる形にした発表。HTML は無害化済みで、画像も埋め込んである */
export interface RenderedScene {
  title: string;
  pages: string[];
  children: RenderedScene[];
}
export interface RenderedDeck {
  title: string;
  /** 文書の言語。分からなければ付けない */
  lang?: string;
  scenes: RenderedScene[];
}
