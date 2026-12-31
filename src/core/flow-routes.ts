import type { Link, Route } from './flow.ts';
import { envelope, type FlowPlacement } from './flow-layout.ts';
import type { Rect, Size } from './layout.ts';

type Point = Pick<Rect, 'x' | 'y'>;
type Side = 'left' | 'right' | 'top' | 'bottom';
type Port = Point & { dx: number; dy: number };
type Path = { path: string; points: Point[] };
type Drawing = Path & { tip: Route['tip']; head: Rect };
export type PreferredRoute = { tip: Route['tip'] } & (
  | { kind: 'line'; points: Point[] }
  | { kind: 'quad'; points: [Point, Point, Point] }
  | { kind: 'cubic'; points: [Point, Point, Point, Point] }
);

const STROKE = 8;
const CORNER = 38;
const CLEAR = CORNER + STROKE + 6;
const OUTSIDE_CLEAR = 26;
const SIDES: Side[] = ['left', 'right', 'top', 'bottom'];
const OPPOSITE = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' } as const;

const right = ({ x, w }: Rect) => x + w;
const bottom = ({ y, h }: Rect) => y + h;
const center = ({ x, y, w, h }: Rect): Point => ({ x: x + w / 2, y: y + h / 2 });
const at = ({ x, y }: Point, { w, h }: Size): Rect => ({ x: x - w / 2, y: y - h / 2, w, h });
const inflate = ({ x, y, w, h }: Rect, n: number): Rect => ({
  x: x - n,
  y: y - n,
  w: w + n * 2,
  h: h + n * 2,
});
const overlap = (a: Rect, b: Rect) =>
  a.x < right(b) && right(a) > b.x && a.y < bottom(b) && bottom(a) > b.y;
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const lerp = (a: Point, b: Point, part: number): Point => ({
  x: a.x + (b.x - a.x) * part,
  y: a.y + (b.y - a.y) * part,
});
const xy = ({ x, y }: Point) => `${x} ${y}`;
const shift = ({ x, y, dx, dy }: Port, n: number): Point => ({ x: x + dx * n, y: y + dy * n });

export function routeLabelSize(label: string, sizes: ReadonlyMap<string, Size>): Size {
  const width = [...label].reduce((sum, char) => sum + (char.charCodeAt(0) > 255 ? 44 : 26), 0);
  return (
    sizes.get(label) ?? {
      w: Math.min(width + 66, 600),
      h: 30 + 58 * Math.max(1, Math.ceil(width / 530)),
    }
  );
}

/** 線分が矩形の内側を通るか。経路探索では、余白を足した矩形の境界を通ってよい。 */
function hits(a: Point, b: Point, box: Rect): boolean {
  let enter = 0;
  let leave = 1;
  for (const [start, end, min, max] of [
    [a.x, b.x, box.x, right(box)],
    [a.y, b.y, box.y, bottom(box)],
  ] as const) {
    if (start === end) {
      if (start <= min || start >= max) return false;
    } else {
      const p = (min - start) / (end - start);
      const q = (max - start) / (end - start);
      enter = Math.max(enter, Math.min(p, q));
      leave = Math.min(leave, Math.max(p, q));
      if (enter >= leave) return false;
    }
  }
  return true;
}

function crosses(points: Point[], box: Rect): boolean {
  // 曲線を折れ線にしたときの誤差と、通過済みの線の太さを含めて確かめる。
  const padded = inflate(box, STROKE + 2);
  return points.some((point, i) => i > 0 && hits(points[i - 1] as Point, point, padded));
}

function port(box: Rect, side: Side, part = 0.5): Port {
  const vertical = side === 'top' || side === 'bottom';
  const dx = vertical ? 0 : side === 'right' ? 1 : -1;
  const dy = vertical ? (side === 'bottom' ? 1 : -1) : 0;
  return {
    x: box.x + box.w * (vertical ? part : Number(dx > 0)),
    y: box.y + box.h * (vertical ? Number(dy > 0) : part),
    dx,
    dy,
  };
}

function nearer(from: Rect, to: Rect): Side[] {
  const a = center(from);
  const b = center(to);
  const x = b.x > a.x ? 'right' : 'left';
  const y = b.y > a.y ? 'bottom' : 'top';
  const side: Side[] =
    Math.abs(b.x - a.x) / (from.w + to.w) >= Math.abs(b.y - a.y) / (from.h + to.h)
      ? [x, y]
      : [y, x];
  return [...side, ...side.map((at) => OPPOSITE[at])];
}

function addBezier(points: Point[], a: Point, b: Point, c: Point, d: Point): void {
  // 制御点を結んだ線と弦との長さの差が小さくなるまで分割する。
  if (
    distance(a, b) + distance(b, c) + distance(c, d) - distance(a, d) <= 0.01 &&
    Math.max(distance(a, b), distance(b, c), distance(c, d)) <= 56
  ) {
    points.push(d);
    return;
  }
  const ab = lerp(a, b, 0.5);
  const bc = lerp(b, c, 0.5);
  const cd = lerp(c, d, 0.5);
  const left = lerp(ab, bc, 0.5);
  const right = lerp(bc, cd, 0.5);
  const middle = lerp(left, right, 0.5);
  addBezier(points, a, ab, left, middle);
  addBezier(points, middle, right, cd, d);
}

function cubic(start: Port, end: Port, reach: number): Path {
  const b = shift(start, reach);
  const c = shift(end, reach);
  const points: Point[] = [start];
  addBezier(points, start, b, c, end);
  return { points, path: `M ${xy(start)} C ${xy(b)} ${xy(c)} ${xy(end)}` };
}

function smooth(polyline: Point[], corner = CORNER): Path {
  const trimmed: Point[] = [];
  for (const point of polyline) {
    const previous = trimmed.at(-1);
    const before = trimmed.at(-2);
    if (previous && !distance(previous, point)) continue;
    if (
      previous &&
      before &&
      ((before.x === previous.x && previous.x === point.x) ||
        (before.y === previous.y && previous.y === point.y))
    )
      trimmed.pop();
    trimmed.push(point);
  }
  const first = trimmed[0] as Point;
  const points = [first];
  let path = `M ${xy(first)}`;
  for (let i = 1; i < trimmed.length - 1; i++) {
    const a = trimmed[i - 1] as Point;
    const b = trimmed[i] as Point;
    const c = trimmed[i + 1] as Point;
    const radius = Math.min(corner, distance(a, b) / 2, distance(b, c) / 2);
    const start = lerp(b, a, radius / distance(a, b));
    const end = lerp(b, c, radius / distance(b, c));
    points.push(start);
    addBezier(points, start, lerp(start, b, 2 / 3), lerp(end, b, 2 / 3), end);
    path += ` L ${xy(start)} Q ${xy(b)} ${xy(end)}`;
  }
  const end = trimmed.at(-1) as Point;
  points.push(end);
  return { points, path: `${path} L ${xy(end)}` };
}

function drawing(shape: Path, end: Port): Drawing {
  const { x, y, dx, dy } = end;
  const angle = (Math.atan2(-dy, -dx) * 180) / Math.PI;
  const head = envelope([
    { x, y, w: 0, h: 0 },
    { x: x + 44 * dx - 26 * dy, y: y + 44 * dy + 26 * dx, w: 0, h: 0 },
    { x: x + 44 * dx + 26 * dy, y: y + 44 * dy - 26 * dx, w: 0, h: 0 },
  ]);
  return { ...shape, tip: { x, y, angle }, head };
}

/** 横一列では、従来の経路が他の場面や文字に触れないときは使い続ける。 */
function legacyDrawing(route: PreferredRoute): Drawing {
  const degrees = (route.tip.angle * Math.PI) / 180;
  const end = {
    ...route.tip,
    dx: Math.round(-Math.cos(degrees)),
    dy: Math.round(-Math.sin(degrees)),
  };
  if (route.kind === 'line') return drawing(smooth(route.points), end);
  if (route.kind === 'cubic') {
    const [a, b, c, d] = route.points;
    const points = [a];
    addBezier(points, a, b, c, d);
    return drawing({ path: `M ${xy(a)} C ${xy(b)} ${xy(c)} ${xy(d)}`, points }, end);
  }
  const [a, b, c] = route.points;
  const points = [a];
  addBezier(points, a, lerp(a, b, 2 / 3), lerp(c, b, 2 / 3), c);
  return drawing({ path: `M ${xy(a)} Q ${xy(b)} ${xy(c)}`, points }, end);
}

function clearDistance(port: Port, obstacles: Rect[]): number {
  for (const n of [CLEAR, 44, 28, 14]) {
    if (!obstacles.some((box) => hits(port, shift(port, n), inflate(box, STROKE)))) return n;
  }
  return 0;
}

/** 空いている通路を、矩形の端で作る格子から探す。 */
function detour(start: Point, end: Point, boxes: Rect[]): Point[] | undefined {
  const xs = [...new Set([start.x, end.x, ...boxes.flatMap((box) => [box.x, right(box)])])].sort(
    (a, b) => a - b,
  );
  const ys = [...new Set([start.y, end.y, ...boxes.flatMap((box) => [box.y, bottom(box)])])].sort(
    (a, b) => a - b,
  );
  const indexOf = ({ x, y }: Point) => ys.indexOf(y) * xs.length + xs.indexOf(x);
  const pointOf = (key: number): Point => ({
    x: xs[key % xs.length] as number,
    y: ys[Math.floor(key / xs.length)] as number,
  });
  const first = indexOf(start);
  const last = indexOf(end);
  const queue = [{ key: first, cost: 0, score: 0 }];
  const distances = new Map([[first, 0]]);
  const previous = new Map<number, number>();
  while (queue.length) {
    const current = queue.pop();
    if (!current) break;
    const { key, cost } = current;
    if (key === last) {
      const points = [end];
      for (let at = previous.get(key); at !== undefined; at = previous.get(at))
        points.push(pointOf(at));
      return points.reverse();
    }
    if (cost !== distances.get(key)) continue;
    const point = pointOf(key);
    const col = key % xs.length;
    const row = Math.floor(key / xs.length);
    const neighbors = [
      col > 0 ? key - 1 : -1,
      col + 1 < xs.length ? key + 1 : -1,
      row > 0 ? key - xs.length : -1,
      row + 1 < ys.length ? key + xs.length : -1,
    ];
    for (const next of neighbors) {
      if (next < 0) continue;
      const neighbor = pointOf(next);
      const nextCost = cost + distance(point, neighbor);
      if (
        nextCost >= (distances.get(next) ?? Infinity) ||
        boxes.some((box) => hits(point, neighbor, box))
      )
        continue;
      distances.set(next, nextCost);
      previous.set(next, key);
      const score = nextCost + Math.abs(neighbor.x - end.x) + Math.abs(neighbor.y - end.y);
      const at = queue.findIndex((item) => item.score < score);
      queue.splice(at < 0 ? queue.length : at, 0, { key: next, cost: nextCost, score });
    }
  }
  return undefined;
}

function around(from: Rect, to: Rect, start: Port, end: Port, boxes: Rect[]): Drawing | undefined {
  const a = clearDistance(start, boxes);
  const b = clearDistance(end, boxes);
  if (!a || !b) return;
  const ends = [from, to].map((box) => inflate(box, Math.min(a, b)));
  const path = detour(shift(start, a), shift(end, b), [
    ...ends,
    ...boxes.map((box) => inflate(box, CLEAR)),
  ]);
  if (path) return drawing(smooth([start, ...path, end]), end);
}

function labelAnchors(points: Point[]): Point[] {
  const lengths = points.slice(1).map((point, i) => distance(points[i] as Point, point));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  return [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9].map((part) => {
    let remaining = total * part;
    for (const [i, length] of lengths.entries()) {
      if (remaining <= length && length > 0)
        return lerp(points[i] as Point, points[i + 1] as Point, remaining / length);
      remaining -= length;
    }
    return points[0] as Point;
  });
}

// @trace SPEC-GAME-026
export function routeFlow(
  { rects, turns, runs }: FlowPlacement,
  links: Link[],
  sizes: ReadonlyMap<string, Size>,
  preferred?: ReadonlyMap<Link, PreferredRoute>,
): { routes: Route[]; bounds: Rect } {
  const frames = [...rects.values()];
  const labels: Rect[] = [];
  const paths = new Map<Link, Drawing & { middle: Point }>();
  const labelOf = (size: Size, points: Point[], head: Rect) =>
    labelAnchors(points).find((point) => {
      const box = at(point, size);
      return (
        !overlap(inflate(box, STROKE), head) &&
        !frames.some((other) => overlap(inflate(box, OUTSIDE_CLEAR * 2 + 2), other)) &&
        !labels.some((other) => overlap(inflate(box, OUTSIDE_CLEAR * 2 + 2), other)) &&
        ![...paths.values()].some((other) => crosses(other.points, box) || overlap(other.head, box))
      );
    });

  // 文字を持つ線を先に引くと、後から引く線が文字の場所を避けられる。
  for (const link of links.toSorted(
    (a, b) => Number(!!b.label) - Number(!!a.label) || Number(runs.has(b)) - Number(runs.has(a)),
  )) {
    const from = rects.get(link.from);
    const to = rects.get(link.to);
    if (!from || !to) continue;
    const obstacles = [...frames.filter((box) => box !== from && box !== to), ...labels];
    const size = link.label ? routeLabelSize(link.label, sizes) : undefined;
    const tryPath = (shape: Drawing | undefined, middle?: Point): boolean => {
      if (!shape || obstacles.some((box) => crosses(shape.points, box) || overlap(shape.head, box)))
        return false;
      const anchor =
        middle ?? (size ? labelOf(size, shape.points, shape.head) : labelAnchors(shape.points)[0]);
      if (!anchor) return false;
      if (size) labels.push(at(anchor, size));
      paths.set(link, { ...shape, middle: anchor });
      return true;
    };
    const legacy = preferred?.get(link);
    if (legacy && tryPath(legacyDrawing(legacy))) continue;
    const first = nearer(from, to);
    const last = nearer(to, from);
    const turn = turns.get(link);
    const onward = center(from).x < center(to).x ? 'right' : 'left';
    const position = link.back ? 0.25 : 0.5;
    const ports = (a: Side, b: Side, i = position, j = i) =>
      [port(from, a, i), port(to, b, j)] as const;
    const offset = center(to).y > center(from).y ? 0.72 : 0.28;
    const outside = center(to).y > center(from).y ? 'top' : 'bottom';
    const pairs = [
      ...(turn ? [ports(turn, turn)] : []),
      ...(runs.has(link) ? [ports(onward, OPPOSITE[onward])] : []),
      ...(link.retry ? [ports(outside, outside, 0.5), ports(outside, outside)] : []),
      ...(link.label && !link.back
        ? [
            ports(onward, OPPOSITE[onward], offset, 0.5),
            ports(onward, OPPOSITE[onward]),
            ports(onward, OPPOSITE[onward], offset, 1 - offset),
          ]
        : []),
      ...first.flatMap((a) => last.map((b) => ports(a, b))),
    ];
    const direct =
      from !== to &&
      pairs.some(([a, b]) => {
        const gap = distance(a, b);
        const reach =
          a.dx === b.dx && a.dy === b.dy
            ? Math.max(105, link.retry ? Math.min(gap * 0.42, 280) : gap * 0.5)
            : Math.max(64, Math.min(gap * 0.48, 340));
        const shape = drawing(cubic(a, b, reach), b);
        // 大きく逆戻りする曲線は、始点や行き先自身に潜り込むことがある。
        const inner = shape.points.slice(1, -1);
        if (
          [from, to].some((box) =>
            inner.some((p, i) => i > 0 && hits(inner[i - 1] as Point, p, box)),
          )
        )
          return false;
        return tryPath(shape);
      });
    if (direct) continue;
    if (pairs.some(([a, b]) => tryPath(around(from, to, a, b, obstacles)))) continue;

    // 密集した箇所では、地図の外側に文字が収まる幅の通路を取る。
    const world = envelope([
      ...frames,
      ...labels,
      ...[...paths.values()].flatMap(({ points }) =>
        points.map(({ x, y }) => ({ x, y, w: 0, h: 0 })),
      ),
    ]);
    const middle = { x: center(world).x, y: world.y - CLEAR * 3 - (size?.h ?? 0) };
    const reserved = size ? at(middle, size) : at(middle, { w: 80, h: 80 });
    const gap = reserved.w / 2 + CLEAR * 2;
    const ends = [
      [
        { x: middle.x - gap, y: middle.y },
        { x: middle.x + gap, y: middle.y },
      ],
      [
        { x: middle.x + gap, y: middle.y },
        { x: middle.x - gap, y: middle.y },
      ],
    ] as const;
    const occupied = [...frames, ...labels, reserved].map((box) => inflate(box, OUTSIDE_CLEAR));
    const exits = (box: Rect, sides: Side[], goal: Point) => {
      for (const side of sides) {
        for (const part of [position, 0.5, 0.75, 0.15, 0.85]) {
          const outlet = port(box, side, part);
          const line = detour(
            shift(outlet, OUTSIDE_CLEAR + 1),
            { ...goal, y: goal.y + CLEAR },
            occupied,
          );
          if (line) return { outlet, line };
        }
      }
      return undefined;
    };
    for (const [a, b] of ends) {
      const start = exits(from, SIDES, a);
      const end = exits(to, SIDES, b);
      if (!start || !end) continue;
      const shape = drawing(
        smooth([start.outlet, ...start.line, a, b, ...end.line.toReversed(), end.outlet], 14),
        end.outlet,
      );
      if (tryPath(shape, middle)) break;
    }
    if (!paths.has(link)) {
      // 寸法の欠けた原稿でも、行き先を示し、再生を続けられるようにする。
      const [a, b] = ports(onward, OPPOSITE[onward]);
      const shape = drawing(cubic(a, b, 64), b);
      const anchor = labelAnchors(shape.points)[0] ?? middle;
      if (size) labels.push(at(anchor, size));
      paths.set(link, { ...shape, middle: anchor });
    }
  }

  const bounds = envelope([
    ...frames,
    ...labels,
    ...[...paths.values()].flatMap(({ head, points }) => [
      head,
      ...points.map((point) => at(point, { w: STROKE * 2, h: STROKE * 2 })),
    ]),
  ]);
  const routes = links
    .filter(({ from, to }) => rects.has(from) && rects.has(to))
    .map((link) => {
      const result = paths.get(link) as Drawing & { middle: Point };
      return { ...link, path: result.path, tip: result.tip, middle: result.middle };
    });
  return { bounds, routes };
}
