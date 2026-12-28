/** 最初と最後の行（0 から、最後も含む） */
export interface Lines {
  first: number;
  last: number;
}

/** 線の種類によらず、つなぐ記号に一致する。o と x は、名前の終わりと区別するため、空白で離れたものだけ */
const LINK =
  /(?:(?<=\s)[ox])?[<|}*]*(?:--|==|-\.|\.\.|~~|->|-\)|-x(?=\s))[-=.<>|{}*)~]*(?:[ox](?=\s))?/;
/** 見た目や動きだけを決める行。ブロックを書いた行とはみなさない */
const STYLE = /^\s*(?:classDef|style|linkStyle|click|cssClass|direction)\b/;

/** 名前と間違えないよう、表示する文字とコメントを除く */
const withoutLabels = (line: string) =>
  line
    .replace(/%%.*$/, '')
    .replace(/"[^"]*"/g, ' ')
    .replace(/\|[^|]*[^|\s-][^|]*\|/g, ' ')
    .replace(/\[(?!\*\])[^\]]*\]+|\([^)]*\)+|\{[^{}]*\}+/g, ' ')
    .replace(/(?<!:):(?!:).*$/, '');

const escapeName = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');

/** 名前だけに一致する式。ほかの名前の一部には一致しない */
function nameOf(name: string): RegExp {
  const terminal = /^\[\*\](start|end)/.exec(name)?.[1];
  if (terminal) return terminal === 'start' ? /\[\*\]\s*-/ : />\s*\[\*\]/;
  return new RegExp(`(?<![\\p{L}\\p{N}_]-?)${escapeName(name)}(?!-?[\\p{L}\\p{N}_])`, 'u');
}

// @trace SPEC-PLACE-018
/** Mermaid のコードの中で、部品（SVG の data-ast の値）を書いた行。見分けられなければ undefined */
export function findInDiagram(code: string, ast: string): Lines | undefined {
  const source = code.split('\n');
  const lines = source.map(withoutLabels);
  const [, kind, name = ''] = /^(n|s|e|m|note):(.+)$/.exec(ast) ?? [];
  if (kind === 'note') return findNote(source, Number(name));
  if (kind === 'e' || kind === 'm') return findLink(lines, name);
  return kind ? findBlock(source, lines, name) : undefined;
}

function findBlock(source: string[], lines: string[], name: string): Lines | undefined {
  const pattern = nameOf(name);
  const flowchart = /^\s*(?:flowchart|graph)\b/m.test(source.join('\n'));
  const found = lines.flatMap((line, i) => {
    const styled = STYLE.test(line) || (flowchart && /^\s*class\s/.test(line));
    return pattern.test(line) && !styled ? [i] : [];
  });
  // 中身を { } で囲んで書いていれば、閉じる所まで
  const opened = found.find((i) => /\{\s*$/.test(lines[i] ?? '') && !LINK.test(lines[i] ?? ''));
  if (opened !== undefined) return { first: opened, last: closing(lines, opened) };
  const declared = found.find((i) => /^\s*(?:class|state)\s/.test(lines[i] ?? ''));
  const shape = new RegExp(`${pattern.source}\\s*(?:[[({>]|@\\{)`, 'u');
  const shaped = flowchart ? found.find((i) => shape.test(source[i] ?? '')) : undefined;
  const first = declared ?? shaped ?? found[0];
  return first === undefined ? undefined : { first, last: first };
}

/** 開いた { を閉じる行。閉じていなければ、開いた行 */
function closing(lines: string[], opened: number): number {
  let depth = 0;
  for (let i = opened; i < lines.length; i++) {
    for (const mark of lines[i]?.match(/[{}]/g) ?? []) depth += mark === '{' ? 1 : -1;
    if (depth <= 0) return i;
  }
  return opened;
}

/** link は「元>先」。同じ組の 2 本目からは「#2」が続く */
function findLink(lines: string[], link: string): Lines | undefined {
  const [, from, to, count = '1'] = /^(.+)>(.+?)(?:#(\d+))?$/.exec(link) ?? [];
  if (!from || !to) return;
  const [start, end] = [from, to].map((name) =>
    // 線の記号で分けた後なので、[*] は前後の記号を見ずに探す
    name.startsWith('[*]') ? /\[\*\]/ : nameOf(name),
  ) as [RegExp, RegExp];
  const matches = (near: boolean) =>
    lines.flatMap((line, i) => {
      const parts = line.split(new RegExp(LINK, 'g'));
      const hit = parts.some(
        (part, at) =>
          start.test(part) &&
          parts.slice(at + 1, near ? at + 2 : undefined).some((next) => end.test(next)),
      );
      return hit ? [i] : [];
    });
  // 「A -- 文字 --> B」のように、間に文字があるものは、隣どうしにならない
  const index = Number(count) - 1;
  const first = matches(true)[index] ?? matches(false)[index];
  return first === undefined ? undefined : { first, last: first };
}

function findNote(source: string[], count: number): Lines | undefined {
  const starts = source.flatMap((line, i) => (/^\s*note\s/i.test(line) ? [i] : []));
  const first = starts[count - 1];
  if (first === undefined) return;
  // 状態遷移図のメモは、end note まで何行も書ける
  const end = source.findIndex((line, i) => i > first && /^\s*end note\b/i.test(line));
  const long = !/[:"]/.test(source[first] ?? '') && end > 0;
  return { first, last: long ? end : first };
}
