import type { Link, Route } from './flow.ts';
import type { GameNode } from './game.ts';
import type { Rect, Size } from './layout.ts';

const ROW_SPACE = 168;
const CLEARANCE = 52;
const STROKE = 8;
const REFERENCE_W = 1600;
const REFERENCE_H = 900;

type Point = Pick<Rect, 'x' | 'y'>;
type LabelSizes = ReadonlyMap<string, Size>;
type Row = { bounds: Rect; columns: Map<string, Rect> };
type PlacedFlow = { rects: Map<string, Rect>; routes: Route[]; bounds: Rect };
type Routed = { route: Route; points: Point[]; arrowhead: Rect; label?: Rect };

const right = ({ x, w }: Rect) => x + w;
const bottom = ({ y, h }: Rect) => y + h;
const fit = ({ w, h }: Rect) => Math.min(REFERENCE_W / w, REFERENCE_H / h);
const center = ({ x, y, w, h }: Rect): Point => ({ x: x + w / 2, y: y + h / 2 });

function envelope(rects: Iterable<Rect>): Rect {
  const boxes = [...rects];
  if (!boxes.length) return { x: 0, y: 0, w: 0, h: 0 };
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map(right)) - x,
    h: Math.max(...boxes.map(bottom)) - y,
  };
}

function labelAt(label: string, point: Point, sizes: LabelSizes): Rect {
  // DOM を使わない呼び出しでは、描画時の最大幅と文字数から高さを見積もる。
  const textWidth = Array.from(label).reduce(
    (w, char) => w + (char.charCodeAt(0) > 255 ? 44 : 26),
    0,
  );
  const { w, h } = sizes.get(label) ?? {
    w: Math.min(600, textWidth + 66),
    h: 30 + Math.max(1, Math.ceil(textWidth / 534)) * 58,
  };
  return { x: point.x - w / 2, y: point.y - h / 2, w, h };
}

export function flowBounds(
  rects: ReadonlyMap<string, Rect>,
  routes: Route[],
  labelSizes: LabelSizes,
): Rect {
  return envelope([
    { x: 0, y: 0, w: 0, h: 0 },
    ...rects.values(),
    ...routes.flatMap(({ label, middle }) => (label ? [labelAt(label, middle, labelSizes)] : [])),
  ]);
}

function groupsOf(nodes: GameNode[], links: Link[]) {
  const questions = nodes.filter(({ choices }) => choices.length);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const groups = new Map<string, number>();
  let current = 0;
  for (const node of nodes) {
    const question = questions.indexOf(node);
    if (question >= 0) current = question;
    groups.set(node.id, current);
  }
  const onward = new Map<string, string[]>();
  for (const { from, to, retry } of links) {
    if (!retry) onward.set(from, [...(onward.get(from) ?? []), to]);
  }
  const owners = new Map<string, Set<number>>();
  for (const [i, question] of questions.entries()) {
    const pending = [...(onward.get(question.id) ?? [])];
    const seen = new Set<string>();
    for (const id of pending) {
      const node = byId.get(id);
      if (!node || node.choices.length || node.title || seen.has(id)) continue;
      seen.add(id);
      const used = owners.get(id) ?? new Set<number>();
      used.add(i);
      owners.set(id, used);
      pending.push(...(onward.get(id) ?? []));
    }
  }
  // 複数の問いで使う場面は、原稿に現れる所に一度だけ置く。
  for (const [id, used] of owners) {
    if (used.size === 1) groups.set(id, [...used][0] as number);
  }
  return { groups, count: questions.length };
}

function breaksOf(count: number, groupWidths: number[]): number[][] {
  const partitions = new Map<string, number[]>();
  const add = (breaks: number[]) => {
    if (breaks.length > 1) partitions.set(breaks.join(), breaks);
  };
  for (let at = 1; at < count; at++) add([at, count]);
  // 均等な問い数と、実際の場面の幅を目安にした区切りを比べる。
  for (let rows = 2; rows <= count; rows++) {
    add(Array.from({ length: rows }, (_, i) => Math.round(((i + 1) * count) / rows)));
  }
  const total = groupWidths.reduce((sum, width) => sum + width, 0);
  for (let rows = 2; rows <= count; rows++) {
    const limit = total / rows;
    let span = 0;
    const cuts: number[] = [];
    for (const [i, width] of groupWidths.entries()) {
      if (span > 0 && span + width / 2 > limit) {
        cuts.push(i);
        span = 0;
      }
      span += width;
    }
    add([...cuts, count]);
  }
  return [...partitions.values()];
}

// @trace SPEC-GAME-025
export function wrapFlow(
  nodes: GameNode[],
  columns: GameNode[][],
  links: Link[],
  place: (columns: GameNode[][]) => Map<string, Rect>,
  original: Rect,
  sizes: LabelSizes,
): PlacedFlow | undefined {
  const { groups, count } = groupsOf(nodes, links);
  if (count < 2 || original.w / REFERENCE_W <= original.h / REFERENCE_H) return;
  const columnsBetween = (first: number, end: number) =>
    columns
      .map((column) =>
        column.filter(({ id }) => {
          const group = groups.get(id) ?? 0;
          return group >= first && group < end;
        }),
      )
      .filter((column) => column.length);
  const spans = new Map<
    string,
    { rects: Map<string, Rect>; columns: GameNode[][]; bounds: Rect }
  >();
  const rowOf = (from: number, to: number) => {
    const key = `${from}:${to}`;
    const previous = spans.get(key);
    if (previous) return previous;
    const row = columnsBetween(from, to);
    const rects = place(row);
    const value = { rects, columns: row, bounds: envelope(rects.values()) };
    spans.set(key, value);
    return value;
  };

  let best: PlacedFlow | undefined;
  const widths = Array.from({ length: count }, (_, i) => rowOf(i, i + 1).bounds.w);
  for (const partition of breaksOf(count, widths)) {
    let first = 0;
    let y = 0;
    const rects = new Map<string, Rect>();
    const rows = new Map<string, Row>();
    for (const end of partition) {
      const span = rowOf(first, end);
      first = end;
      if (!span.rects.size) continue;
      const bounds = { ...span.bounds, y };
      const row: Row = { bounds, columns: new Map() };
      for (const column of span.columns) {
        const placed = column.flatMap(({ id }) => {
          const rect = span.rects.get(id);
          if (!rect) return [];
          const box = { ...rect, y: y + rect.y - span.bounds.y };
          rects.set(id, box);
          rows.set(id, row);
          return [box];
        });
        const box = envelope(placed);
        for (const { id } of column) row.columns.set(id, box);
      }
      y += bounds.h + ROW_SPACE;
    }
    const minimum = fit(best?.bounds ?? original);
    if (fit(envelope(rects.values())) <= minimum) continue;
    const routed = routeFlow(links, rects, rows, sizes);
    if (!routed) continue;
    const bounds = envelope([
      ...rects.values(),
      ...routed.flatMap(({ points, arrowhead, label }) => [
        arrowhead,
        ...points.map(({ x, y }) => ({
          x: x - STROKE,
          y: y - STROKE,
          w: STROKE * 2,
          h: STROKE * 2,
        })),
        ...(label ? [label] : []),
      ]),
    ]);
    if (fit(bounds) > minimum) best = { rects, routes: routed.map(({ route }) => route), bounds };
  }
  return best;
}

const overlap = (a: Rect, b: Rect, clearance = 0) =>
  a.x < right(b) + clearance &&
  right(a) + clearance > b.x &&
  a.y < bottom(b) + clearance &&
  bottom(a) + clearance > b.y;

function crosses(points: Point[], box: Rect) {
  return points.slice(1).some((end, i) => {
    const start = points[i] as Point;
    return overlap(
      {
        x: Math.min(start.x, end.x),
        y: Math.min(start.y, end.y),
        w: Math.abs(start.x - end.x),
        h: Math.abs(start.y - end.y),
      },
      box,
      STROKE,
    );
  });
}

function pathsBetween(
  from: Rect,
  to: Rect,
  a: Rect,
  b: Rect,
  first: Row,
  last: Row,
  world: Rect,
  back: boolean,
): Point[][] {
  const paths: Point[][] = [];
  // 同じ段の通常の矢印は列のすき間を使い、失敗から戻る線は上下にずらす。
  const goRight = first !== last ? first.bounds.y < last.bounds.y : from.x < to.x;
  for (const east of [goRight, !goRight]) {
    const start = { x: east ? right(from) : from.x, y: from.y + from.h * (back ? 0.25 : 0.5) };
    const end = { x: east ? to.x : right(to), y: to.y + to.h * (back ? 0.25 : 0.5) };
    const leave = east ? right(a) + CLEARANCE : a.x - CLEARANCE;
    const enter = east ? b.x - CLEARANCE : right(b) + CLEARANCE;
    if (first === last && (east ? leave <= enter : enter <= leave)) {
      const x = (leave + enter) / 2;
      paths.push([start, { x, y: start.y }, { x, y: end.y }, end]);
    }
    const top = (row: Row, gap: number) => row.bounds.y - gap;
    const low = (row: Row, gap: number) => bottom(row.bounds) + gap;
    const down = first.bounds.y < last.bounds.y;
    const earlier = down ? first : last;
    const later = down ? last : first;
    for (const fraction of [0.5, 0.25, 0.75, 0.125, 0.875]) {
      const gap = ROW_SPACE * fraction;
      const mid = bottom(earlier.bounds) + gap;
      const via = (y: number) => [
        start,
        { x: leave, y: start.y },
        { x: leave, y },
        { x: enter, y },
        { x: enter, y: end.y },
        end,
      ];
      if (first === last) paths.push(via(top(first, gap)), via(low(first, gap)));
      else if (later.bounds.y - bottom(earlier.bounds) === ROW_SPACE) paths.push(via(mid));
      else {
        const sourceY = down ? low(first, gap) : top(first, gap);
        const targetY = down ? top(last, gap) : low(last, gap);
        for (const x of [right(world) + gap, world.x - gap]) {
          paths.push([
            start,
            { x: leave, y: start.y },
            { x: leave, y: sourceY },
            { x, y: sourceY },
            { x, y: targetY },
            { x: enter, y: targetY },
            { x: enter, y: end.y },
            end,
          ]);
        }
      }
    }
  }
  return paths;
}

function labelPoints(points: Point[]): Point[] {
  const edges = points.slice(1).map((end, i) => {
    const start = points[i] as Point;
    return { start, dx: end.x - start.x, dy: end.y - start.y };
  });
  edges.sort((a, b) => Math.abs(b.dx + b.dy) - Math.abs(a.dx + a.dy));
  return edges.flatMap(({ start, dx, dy }) =>
    [0.5, 0.25, 0.75].map((part) => ({ x: start.x + dx * part, y: start.y + dy * part })),
  );
}

// @trace SPEC-GAME-026
function routeFlow(
  links: Link[],
  rects: ReadonlyMap<string, Rect>,
  rows: ReadonlyMap<string, Row>,
  sizes: LabelSizes,
): Routed[] | undefined {
  const world = envelope(rects.values());
  const routed = new Map<Link, Routed>();
  const boxes = [...rects.values()];
  const labels: Rect[] = [];
  // ラベルを先に確保し、後から引く線もラベルを避ける。
  for (const link of [...links].sort((a, b) => Number(!!b.label) - Number(!!a.label))) {
    const from = rects.get(link.from);
    const to = rects.get(link.to);
    const first = rows.get(link.from);
    const last = rows.get(link.to);
    const a = first?.columns.get(link.from);
    const b = last?.columns.get(link.to);
    if (!from || !to || !first || !last || !a || !b) continue;
    const obstacles = boxes.filter((box) => box !== from && box !== to);
    for (const points of pathsBetween(from, to, a, b, first, last, world, link.back)) {
      if (
        obstacles.some((box) => crosses(points, box)) ||
        labels.some((label) => crosses(points, label))
      )
        continue;
      // 中央が別の矢印に重なるときは、同じ線の上でラベルをずらす。
      const middles = labelPoints(points);
      const middle = link.label
        ? middles.find((point) => {
            const label = labelAt(link.label as string, point, sizes);
            return (
              !boxes.some((box) => overlap(box, label, STROKE)) &&
              !labels.some((other) => overlap(other, label, STROKE)) &&
              ![...routed.values()].some(
                (other) => crosses(other.points, label) || overlap(other.arrowhead, label),
              )
            );
          })
        : (middles[0] ?? center(from));
      if (!middle) continue;
      const tip = points[points.length - 1] as Point;
      const prior = points[points.length - 2] as Point;
      // 矢印の先は線より太いため、先の三角形の分も空ける。
      const arrowhead = { x: tip.x > prior.x ? tip.x - 44 : tip.x, y: tip.y - 26, w: 44, h: 52 };
      if ([...obstacles, ...labels].some((box) => overlap(box, arrowhead))) continue;
      const path = points.map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
      const route = {
        ...link,
        path,
        tip: { ...tip, angle: tip.x > prior.x ? 0 : 180 },
        middle: { x: middle.x, y: middle.y },
      };
      if (link.label) {
        const label = labelAt(link.label, middle, sizes);
        labels.push(label);
        routed.set(link, { route, points, arrowhead, label });
      } else routed.set(link, { route, points, arrowhead });
      break;
    }
    if (!routed.has(link)) return;
  }
  return links.flatMap((link) => {
    const result = routed.get(link);
    return result ? [result] : [];
  });
}
