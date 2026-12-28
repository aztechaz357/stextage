import { fitRect, type View } from '../core/camera.ts';
import type { Rect, Size } from '../core/layout.ts';

/** 小さな画像に寄りすぎないための、場面に対する倍率の上限 */
const FIGURE_ZOOM = 4;
/** 映す幅がこの割合より狭くならないなら、寄っても変わらないとみなす */
const WORTH = 0.95;

/** クリックした所の、画像・図・表。リンクの中なら undefined */
export const figureAt = (clicked: Element): Element | undefined =>
  clicked.closest('a')
    ? undefined
    : (clicked.closest('.page :is(img, .diagram, table)') ?? undefined);

/** 画面の上で、図表が描かれている範囲。図の左右にある余白は除く */
export function figureRect(figure: Element): Rect {
  const svg = figure.querySelector<SVGSVGElement>(':scope > svg');
  const { x, y, width: w, height: h } = (svg ?? figure).getBoundingClientRect();
  const box = svg?.viewBox.baseVal;
  if (!box?.width || !box.height) return { x, y, w, h };
  const scale = Math.min(w / box.width, h / box.height);
  const [dw, dh] = [box.width * scale, box.height * scale];
  return { x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh };
}

// @trace SPEC-CONTENT-014
/** 図表に寄ったときに映す範囲。もう十分に大きく見えていれば undefined */
export function viewOfFigure(figure: Rect, scene: Rect, viewport: Size): View | undefined {
  const whole = fitRect(scene, viewport).w;
  const view = fitRect(figure, viewport);
  if (view.w > whole * WORTH) return;
  return { ...view, w: Math.max(view.w, whole / FIGURE_ZOOM) };
}
