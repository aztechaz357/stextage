// @trace SPEC-CONTENT-002
/** Markdown から見た画像の場所を、選んだファイルの一覧の中のパスにする。手元のファイルでなければ null */
export function resolveLocalPath(markdownPath: string, src: string): string | null {
  if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(src)) return null;
  const path = decode(src.replace(/[?#].*$/, '')).replaceAll('\\', '/');
  // 先頭の / は、選んだフォルダのいちばん上とみなす
  const base = markdownPath.split('/').slice(0, path.startsWith('/') ? 1 : -1);
  if (path.startsWith('/') && !markdownPath.includes('/')) base.length = 0;
  for (const part of path.split('/')) {
    if (part === '..') base.pop();
    else if (part !== '' && part !== '.') base.push(part);
  }
  return base.join('/');
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

// @trace SPEC-POINT-030
/** 文書の面の上に書いたものを、残すファイル。文書の隣に置く */
export const inkPath = (path: string): string => `${path.replace(/\.\w+$/, '')}.ink.json`;
