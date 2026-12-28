import { describe, expect, it } from 'vitest';
import { viewOfFigure } from './figure.ts';

const screen = { w: 1600, h: 900 };
const scene = { x: 0, y: 0, w: 1600, h: 900 };
const whole = 1600 / 0.92;

// @verifies SPEC-CONTENT-014
describe('UT-FIGURE 図表に寄る範囲', () => {
  it('図表の中心を、画面いっぱいに映す', () => {
    const view = viewOfFigure({ x: 100, y: 200, w: 800, h: 300 }, scene, screen);
    expect(view).toMatchObject({ cx: 500, cy: 350 });
    expect(view?.w).toBeCloseTo(800 / 0.92);
  });

  it('縦に長い図表は、高さに合わせる', () => {
    const view = viewOfFigure({ x: 0, y: 0, w: 100, h: 450 }, scene, screen);
    expect(view?.w).toBeCloseTo(whole / 2);
  });

  it('小さな画像には、上限までしか寄らない', () => {
    expect(viewOfFigure({ x: 0, y: 0, w: 20, h: 20 }, scene, screen)?.w).toBeCloseTo(whole / 4);
  });

  it('もう十分に大きければ、寄らない', () => {
    expect(viewOfFigure({ x: 0, y: 0, w: 1580, h: 300 }, scene, screen)).toBeUndefined();
  });
});
