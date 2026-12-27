import { findPlace, type Place } from './place.ts';

/** 線の通る点。位置はページの左上から、筆圧は 0〜1（マウスでは 0.5） */
export interface InkPoint {
  x: number;
  y: number;
  pressure: number;
}

/** ペンで書いた 1 本の線。書いたページ（Place）に付ける */
export interface Stroke extends Place {
  color: string;
  width: number;
  points: InkPoint[];
}

/** 面の上に書いた文字。位置はページの左上から */
export interface Memo extends Place {
  color: string;
  size: number;
  text: string;
  x: number;
  y: number;
}

export type Mark = Stroke | Memo;

export interface Ink {
  marks: Mark[];
  /** 元に戻すための、前の状態 */
  past: Mark[][];
}

/** 筆圧が 0.5 のときに、選んだ太さになる */
const radiusOf = ({ pressure }: InkPoint, width: number) => (width / 2) * (0.3 + 1.4 * pressure);

const round = (value: number) => Math.round(value * 100) / 100;

// @trace SPEC-POINT-023
/** 線の形（SVG の path の d）。点ごとの円と、その間をつなぐ帯を重ねる */
export function outline(points: InkPoint[], width: number): string {
  return points
    .map((point, i) => {
      const r = round(radiusOf(point, width));
      const { x, y } = point;
      const circle = `M${round(x - r)} ${round(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
      const from = points[i - 1];
      const length = from ? Math.hypot(x - from.x, y - from.y) : 0;
      if (!from || length === 0) return circle;
      const before = radiusOf(from, width);
      const [nx, ny] = [(y - from.y) / length, (from.x - x) / length];
      // 円と同じ向きに回し、重なった所が抜けないようにする
      const corners = [
        [from.x + nx * before, from.y + ny * before],
        [x + nx * r, y + ny * r],
        [x - nx * r, y - ny * r],
        [from.x - nx * before, from.y - ny * before],
      ].map(([cx = 0, cy = 0]) => `${round(cx)} ${round(cy)}`);
      return `${circle}M${corners.join('L')}z`;
    })
    .join('');
}

// @trace SPEC-POINT-025
/** 半径 radius の消しゴムを at に置いたとき、線に触れるか */
export function hits(
  { points, width }: Stroke,
  at: { x: number; y: number },
  radius: number,
): boolean {
  return points.some((to, i) => {
    const from = points[i - 1] ?? to;
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const along = ((at.x - from.x) * dx + (at.y - from.y) * dy) / (dx * dx + dy * dy || 1);
    const t = Math.max(0, Math.min(1, along));
    const distance = Math.hypot(at.x - from.x - dx * t, at.y - from.y - dy * t);
    return distance <= radius + radiusOf(to, width);
  });
}

// @trace SPEC-POINT-026
/** 文書を直した後の、同じ場面に付け直す。titles は、ページごとの題名を順に並べたもの */
export function moveInk({ marks, past }: Ink, titles: string[]): Ink {
  // 元に戻すための状態にも同じものがあるので、1 つにつき 1 回だけ作る
  const moved = new Map<Mark, Mark>();
  const move = (mark: Mark): Mark => {
    const index = findPlace(titles, mark);
    const next = moved.get(mark) ?? { ...mark, index, title: titles[index] ?? '' };
    moved.set(mark, next);
    return next;
  };
  return { marks: marks.map(move), past: past.map((state) => state.map(move)) };
}
