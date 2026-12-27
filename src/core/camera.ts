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

export function fitRect(rect: Rect, viewport: Size): View {
  const w = Math.max(rect.w, (rect.h * viewport.w) / viewport.h) / (1 - MARGIN * 2);
  return { cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, w };
}

export function cameraTransform({ cx, cy, w }: View, viewport: Size) {
  const k = viewport.w / w;
  return { k, x: viewport.w / 2 - cx * k, y: viewport.h / 2 - cy * k };
}

/** 遠いほど大きく引いてから寄る移動。at には 0〜1 の進み具合を渡す */
export function flight(from: View, to: View): { duration: number; at: (t: number) => View } {
  const zoom = interpolateZoom([from.cx, from.cy, from.w], [to.cx, to.cy, to.w]);
  return {
    duration: Math.min(1800, Math.max(500, Math.abs(zoom.duration) * 0.7)),
    at: (t) => {
      if (t <= 0) return from;
      if (t >= 1) return to;
      const [cx, cy, w] = zoom(t);
      return { cx, cy, w };
    },
  };
}
