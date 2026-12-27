import { describe, expect, it } from 'vitest';
import { paginate } from './paginate.ts';

const stack = (...heights: number[]) => {
  let top = 0;
  return heights.map((h) => {
    const extent = { top, bottom: top + h };
    top += h;
    return extent;
  });
};

// @verifies SPEC-SCENE-004
describe('UT-PAGINATE 高さでのページ分け', () => {
  it('収まる内容は 1 ページのままにする', () => {
    expect(paginate(stack(100, 200), 540)).toEqual([[0, 1]]);
  });
  it('高さを超えたら、ブロックの切れ目で次のページへ送る', () => {
    expect(paginate(stack(300, 200, 100, 400), 540)).toEqual([
      [0, 1],
      [2, 3],
    ]);
  });
  it('1 つで高さを超えるブロックは、途中で切らない', () => {
    expect(paginate(stack(900, 100), 540)).toEqual([[0], [1]]);
  });
  it('先頭の見出しだけをページに残さない', () => {
    expect(paginate(stack(80, 500, 100), 540, 1)).toEqual([[0, 1], [2]]);
  });
  it('ブロックがなければ、空の 1 ページにする', () => {
    expect(paginate([], 540)).toEqual([[]]);
  });
});
