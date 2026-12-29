import playerScript from 'virtual:player';
import license from '../../node_modules/d3-interpolate/LICENSE?raw';
import mathLicense from '../../node_modules/temml/LICENSE?raw';
import type { RenderedDeck } from '../viewer/deck.ts';
import { LINES } from '../viewer/lines.ts';
import mathCss from '../viewer/math.css?inline';
import playerCss from '../viewer/player.css?inline';
import referenceCss from '../viewer/reference.css?inline';
import icon from './icon.svg?raw';

// @trace SPEC-EXPORT-001 SPEC-EXPORT-002 SPEC-EXPORT-003 SPEC-EXPORT-005 SPEC-LANG-006 SPEC-OPEN-006
/** 発表を、ネットワークなしで開ける 1 つの HTML にする（Web 上の画像だけは、開くときに読む） */
export function exportHtml(
  deck: RenderedDeck,
  /** ink は、含めると選んだときだけ渡す。deck にあっても使わない */
  { spotlight, ink, normal }: Pick<RenderedDeck, 'spotlight' | 'ink' | 'normal'>,
): string {
  // </script> で途切れないように、< を JSON の書き方で逃がす
  const data = JSON.stringify({ ...deck, spotlight, ink, normal }, withoutNotes).replaceAll(
    '<',
    '\\u003c',
  );
  // 数式の見た目とフォントは、使う発表にだけ入れる
  const math = data.includes('\\u003cmath');
  const script = playerScript.replaceAll('</script', '<\\/script');
  return `<!doctype html>
<html${deck.lang ? ` lang="${escapeHtml(deck.lang)}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(deck.title)}</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<style>${math ? mathCss : ''}${playerCss}${referenceCss}</style>
</head>
<body>
<script type="application/json" id="deck">${data}</script>
<!--
Stextage. Includes d3-interpolate and d3-color, under this license:

${license.trim()}
${
  math
    ? `
The styles and the font for formulas are from Temml, under this license:

${mathLicense.trim()}
`
    : ''
}-->
<script>${script}</script>
</body>
</html>
`;
}

// @trace SPEC-POINT-012
/** 渡した相手に、話す人だけのメモを見せない。再生に使わない行の番号も除く */
function withoutNotes(key: string, value: unknown): unknown {
  if (key === 'notes' || key === 'lines') return undefined;
  return key === 'pages' ? (value as string[]).map(withoutLines) : value;
}

function withoutLines(html: string): string {
  if (!html.includes(LINES)) return html;
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  for (const el of body.querySelectorAll(`[${LINES}]`)) el.removeAttribute(LINES);
  return body.innerHTML;
}

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function download(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
