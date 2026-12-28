import type { Lines } from '../core/diagram-lines.ts';

/** 要素に付ける、元の文書での行。「最初-最後」と書く */
export const LINES = 'data-source-lines';

export const writeLines = ({ first, last }: Lines) => `${first}-${last}`;

export function readLines(text: string | null): Lines | undefined {
  const [, first, last] = /^(\d+)-(\d+)$/.exec(text ?? '') ?? [];
  return first && last ? { first: Number(first), last: Number(last) } : undefined;
}

// @trace SPEC-PLACE-017 SPEC-PLACE-018
/** 要素とその中身を書いた行。印がなければ、外側の要素の行 */
export function linesOf(element: Element): Lines | undefined {
  const marked = [element, ...element.querySelectorAll(`[${LINES}]`)];
  const found = marked.flatMap((el) => readLines(el.getAttribute(LINES)) ?? []);
  if (found.length === 0)
    return readLines(element.closest(`[${LINES}]`)?.getAttribute(LINES) ?? null);
  return {
    first: Math.min(...found.map(({ first }) => first)),
    last: Math.max(...found.map(({ last }) => last)),
  };
}
