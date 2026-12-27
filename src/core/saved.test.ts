import { describe, expect, test } from 'vitest';
import type { Mark } from './ink.ts';
import { packInk, parseInk, unpackInk } from './saved.ts';

const marks: Mark[] = [
  {
    index: 1,
    title: 'B',
    color: 'red',
    width: 3.5,
    points: [
      { x: 0.123456, y: -2, pressure: 0.5 },
      { x: 10, y: 20.5, pressure: 0.123456 },
    ],
  },
  { index: 0, title: 'A', color: 'blue', size: 28, text: '1 行目\n2 行目', x: 5, y: 6 },
];

// @verifies SPEC-POINT-030 SPEC-POINT-031
describe('UT-SAVED 書いたものの保存', () => {
  test('保存した形から、同じ線と文字に戻る', () => {
    const [line, memo] = parseInk(packInk(marks));
    // 見て分からない細かさは落として、ファイルを小さくする
    expect(line).toEqual({
      ...marks[0],
      points: [
        { x: 0.12, y: -2, pressure: 0.5 },
        { x: 10, y: 20.5, pressure: 0.12 },
      ],
    });
    expect(memo).toEqual(marks[1]);
    expect(parseInk(packInk([]))).toEqual([]);
  });

  const stroke = { index: 0, title: 'A', color: 'red', width: 3, points: [[0, 0, 0.5]] };
  const memo = { index: 0, title: 'A', color: 'red', size: 3, text: 'a', x: 0, y: 0 };
  test.each([
    ['番号がない', { marks: [] }],
    ['新しい形', { version: 2, marks: [] }],
    ['並びでない', { version: 1, marks: {} }],
    ['空', null],
    ['場面がない', { version: 1, marks: [{ ...stroke, index: '0' }] }],
    ['点が文字', { version: 1, marks: [{ ...stroke, points: [['0', 0, 0.5]] }] }],
    ['点が足りない', { version: 1, marks: [{ ...stroke, points: [[0, 0]] }] }],
    ['点がない', { version: 1, marks: [{ ...stroke, points: [] }] }],
    ['太さがない', { version: 1, marks: [{ ...stroke, width: 0 }] }],
    ['文字でない', { version: 1, marks: [{ ...memo, text: 1 }] }],
    ['位置がない', { version: 1, marks: [{ ...memo, x: null }] }],
  ])('形の違うものは、受け取らない（%s）', (_, value) => {
    expect(() => unpackInk(value)).toThrow();
  });
});
