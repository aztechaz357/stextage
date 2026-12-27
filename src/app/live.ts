/** コマンドで開いたときに、サーバーから届く文書 */
export interface LiveDocument {
  path: string;
  text: string;
  /** 文書の隣に保存してあった、面の上に書いたもの */
  ink?: string;
}

/** コマンドで開いたページかどうか。コマンド用に作るときだけ、この印を付ける */
export const isLive = (): boolean => document.querySelector('meta[name="zoomd-live"]') !== null;

// @trace SPEC-PLACE-011
/** 保存されるたびに show を呼ぶ。用意の途中に届いたものは、いちばん新しいものだけを次に見せる */
export function followDocument(show: (document: LiveDocument) => Promise<void>): () => void {
  const events = new EventSource('events');
  let waiting: LiveDocument | undefined;
  let busy = false;
  events.onmessage = async ({ data }) => {
    waiting = JSON.parse(data) as LiveDocument;
    if (busy) return;
    busy = true;
    while (waiting) {
      const next: LiveDocument = waiting;
      waiting = undefined;
      await show(next);
    }
    busy = false;
  };
  return () => events.close();
}

/** 文書から参照している画像を、サーバーから読む */
export async function fetchFile(path: string): Promise<Blob | undefined> {
  const response = await fetch(`files/${path.split('/').map(encodeURIComponent).join('/')}`);
  return response.ok ? response.blob() : undefined;
}
