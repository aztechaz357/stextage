import type { Mark, Memo, Stroke } from './ink.ts';

const VERSION = 1;

const round = (value: number) => Math.round(value * 100) / 100;

// @trace SPEC-POINT-030
/** 面の上に書いたものを、ファイルに残す形にする。1 行に 1 つずつ並べ、差分を見やすくする */
export function packInk(marks: Mark[]): string {
  const lines = marks.map((mark) =>
    JSON.stringify(
      'text' in mark
        ? mark
        : {
            ...mark,
            points: mark.points.map(({ x, y, pressure }) => [round(x), round(y), round(pressure)]),
          },
    ),
  );
  return `{"version":${VERSION},"marks":[${lines.map((line) => `\n${line}`).join(',')}${lines.length ? '\n' : ''}]}\n`;
}

// @trace SPEC-POINT-031
export const parseInk = (text: string): Mark[] => unpackInk(JSON.parse(text));

/** 人からもらったファイルかもしれないので、形を確かめ、知らない項目は受け取らない */
export function unpackInk(value: unknown): Mark[] {
  const { version, marks } = record(value);
  if (version !== VERSION) throw new Error(`Unknown version: ${String(version)}`);
  return list(marks).map((each) => {
    const mark = record(each);
    const place = { index: number(mark.index), title: string(mark.title) };
    const color = string(mark.color);
    if (mark.text !== undefined) {
      const at = { x: number(mark.x), y: number(mark.y) };
      return {
        ...place,
        color,
        size: length(mark.size),
        text: string(mark.text),
        ...at,
      } satisfies Memo;
    }
    const points = list(mark.points).map((point) => {
      const [x, y, pressure] = list(point);
      return { x: number(x), y: number(y), pressure: number(pressure) };
    });
    if (points.length === 0) throw new Error('A line has no points');
    return { ...place, color, width: length(mark.width), points } satisfies Stroke;
  });
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) throw new Error('Expected an object');
  return value as Record<string, unknown>;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('Expected a list');
  return value;
}

function number(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Expected a number');
  return value;
}

function length(value: unknown): number {
  const size = number(value);
  if (size <= 0) throw new Error('Expected a size above 0');
  return size;
}

function string(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Expected a text');
  return value;
}
