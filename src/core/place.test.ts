import { describe, expect, it } from 'vitest';
import { findPlace, findStop } from './place.ts';

// @verifies SPEC-PLACE-002
describe('UT-PLACE 直した後も、いまの場面にとどまる', () => {
  it('前に場面が増えても減っても、同じ題名の場面を選ぶ', () => {
    expect(findPlace(['A', '新', 'B', 'C'], { index: 1, title: 'B' })).toBe(2);
    expect(findPlace(['B', 'C'], { index: 1, title: 'B' })).toBe(0);
  });

  it('同じ題名がいくつもあれば、いちばん近い場面を選ぶ', () => {
    expect(findPlace(['例', 'A', 'B', '例', '例'], { index: 3, title: '例' })).toBe(3);
  });

  it('題名を直したときは、同じ順番の場面を選び、最後を越えない', () => {
    expect(findPlace(['A', 'B2', 'C'], { index: 1, title: 'B' })).toBe(1);
    expect(findPlace(['A'], { index: 4, title: 'B' })).toBe(0);
  });
});

// @verifies SPEC-PLACE-007
describe('UT-STOP カーソルのある行の場面を選ぶ', () => {
  it.each([
    [0, 0],
    [4, 0],
    [5, 1],
    [8, 1],
    [9, 3],
    [99, 3],
  ])('%i 行目なら %i 番目', (line, expected) => {
    // 長いページは、高さで分けても同じ行を持つ。その最初を選ぶ
    expect(findStop([0, 5, 5, 9], line)).toBe(expected);
  });

  it('最初の場面より前の行なら、最初の場面を選ぶ', () => {
    expect(findStop([3, 5], 0)).toBe(0);
  });
});
