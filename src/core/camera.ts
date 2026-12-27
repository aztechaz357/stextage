import { interpolateZoom } from 'd3-interpolate';
import type { Rect, Size } from './layout.ts';

/** 映している範囲の、中心と幅（面の上での長さ） */
export interface View {
  cx: number;
  cy: number;
  w: number;
}

/** 画面の端に残す余白の割合 */
const MARGIN = 0.04;
/** 中心が同じとみなす差の、映す幅に対する割合 */
const NEAR = 1e-4;

// @trace SPEC-MOVE-001
export function fitRect(rect: Rect, viewport: Size): View {
  const w = Math.max(rect.w, (rect.h * viewport.w) / viewport.h) / (1 - MARGIN * 2);
  return { cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, w };
}

export function cameraTransform({ cx, cy, w }: View, viewport: Size) {
  const k = viewport.w / w;
  return { k, x: viewport.w / 2 - cx * k, y: viewport.h / 2 - cy * k };
}

// @trace SPEC-MOVE-002
/** 遠いほど大きく引いてから寄る移動。at には 0〜1 の進み具合を渡す */
export function flight(from: View, to: View): { duration: number; at: (t: number) => View } {
  const [dx, dy] = [from.cx - to.cx, from.cy - to.cy];
  // 中心の差がごくわずかだと、d3 の計算が桁落ちして NaN になる。大きさだけを d3 で変え、差は少しずつ詰める
  const near = Math.hypot(dx, dy) < NEAR * Math.max(from.w, to.w);
  const start = near ? to : from;
  const zoom = interpolateZoom([start.cx, start.cy, from.w], [to.cx, to.cy, to.w]);
  return {
    duration: Math.min(1800, Math.max(500, Math.abs(zoom.duration) * 0.7)),
    at: (t) => {
      if (t <= 0) return from;
      if (t >= 1) return to;
      const [cx, cy, w] = zoom(t);
      return near ? { cx: cx + dx * (1 - t), cy: cy + dy * (1 - t), w } : { cx, cy, w };
    },
  };
}

/** 自由に動かすときに、内容を見失わないための範囲 */
export interface Limits {
  bounds: Rect;
  minW: number;
  maxW: number;
}

// @trace SPEC-MOVE-010
/** いちばん小さな場面の 8 倍まで寄れ、全体が 1.5 倍の広さに収まるまで引ける */
export function limitsFor(bounds: Rect, scenes: Rect[], viewport: Size): Limits {
  const smallest = Math.min(...scenes.map((scene) => fitRect(scene, viewport).w));
  return { bounds, minW: smallest / 8, maxW: fitRect(bounds, viewport).w * 1.5 };
}

// @trace SPEC-MOVE-008
/** 画面の上の点 at の下にある場所を動かさずに、factor 倍に拡大する */
export function zoomAt(
  view: View,
  factor: number,
  at: { x: number; y: number },
  viewport: Size,
  limits: Limits,
): View {
  const w = clamp(view.w / factor, limits.minW, limits.maxW);
  // 画面の中心から点までの、面の上での長さの変化を打ち消す
  const shift = (view.w - w) / viewport.w;
  return keepInside(
    {
      cx: view.cx + (at.x - viewport.w / 2) * shift,
      cy: view.cy + (at.y - viewport.h / 2) * shift,
      w,
    },
    limits.bounds,
  );
}

// @trace SPEC-MOVE-007
/** 中身を、画面の上で (dx, dy) だけ動かす */
export function panBy(view: View, dx: number, dy: number, viewport: Size, limits: Limits): View {
  const unit = view.w / viewport.w;
  return keepInside({ ...view, cx: view.cx - dx * unit, cy: view.cy - dy * unit }, limits.bounds);
}

const keepInside = (view: View, { x, y, w, h }: Rect): View => ({
  ...view,
  cx: clamp(view.cx, x, x + w),
  cy: clamp(view.cy, y, y + h),
});

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
