/** 発表の画面に渡す、文書のパスの先頭。フォルダの中のパスだと見分けるために付ける */
export const ROOT = 'root/';

const TYPES: Record<string, string> = {
  apng: 'image/apng',
  avif: 'image/avif',
  bmp: 'image/bmp',
  gif: 'image/gif',
  ico: 'image/x-icon',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
};

// @trace SPEC-PLACE-003 SPEC-PLACE-012
/** 人からもらった文書で手元のファイルを読まれないよう、フォルダの中の画像だけを通す */
export function imageIn(path: string): { path: string; type: string } | undefined {
  const inside = path.slice(ROOT.length);
  const type = TYPES[/\.(\w+)$/.exec(path)?.[1]?.toLowerCase() ?? ''];
  if (!path.startsWith(ROOT) || path.includes('\\') || !type) return;
  if (inside.split('/').some((part) => part === '' || part === '.' || part === '..')) return;
  return { path: inside, type };
}
