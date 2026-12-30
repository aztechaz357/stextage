import { flowBounds, wrapFlow } from './flow-wrap.ts';
import type { GameNode } from './game.ts';
import {
  type Block,
  type Layout,
  merge,
  move,
  nest,
  type Rect,
  type Size,
  type SizedScene,
  stopsOf,
} from './layout.ts';

/** 箱と箱を結ぶ矢印。座標は面の上 */
export interface Route extends Link {
  /** SVG の path の d */
  path: string;
  /** 矢印の先。angle は、右を 0 とした時計回りの角度 */
  tip: { x: number; y: number; angle: number };
  middle: { x: number; y: number };
}

/** 列の間隔。選択肢の言葉を載せる所は広くする */
const GAP = 260;
const LABEL_GAP = 760;
/** 同じ列の、箱どうしの間隔 */
const ROW_GAP = 130;

export interface Link {
  from: string;
  to: string;
  label?: string;
  /** 配置上、前の箱へ戻るか */
  back: boolean;
  /** 原稿順にかかわらず、問いへの再挑戦だけを破線にする */
  retry?: boolean;
}

// @trace SPEC-GAME-006
/** 左から右へ、選んだ順に並べる。進む道を真ん中に、代償と結末の場面をその上下に、失敗をさらに外に置く */
export function layoutFlow(
  scenes: SizedScene[],
  nodes: GameNode[],
  labelSizes: ReadonlyMap<string, Size> = new Map(),
): Layout & { routes: Route[] } {
  const byId = new Map<string, SizedScene>();
  const visit = (scene: SizedScene): void => {
    byId.set(scene.id, scene);
    scene.children.forEach(visit);
  };
  scenes.forEach(visit);
  const sized = nodes.flatMap((node) => {
    const scene = byId.get(node.id);
    return scene ? [node.title ? { ...scene, children: [] } : scene] : [];
  });

  const links = linksOf(nodes);
  const columns = columnsOf(nodes, links);
  const blocks = new Map(sized.map((scene) => [scene.id, nest(scene, scene === sized[0] ? 0 : 1)]));
  const rects = placeColumns(columns, blocks, links);
  const all = [...rects.values()];
  // next で遠くの問いに戻る線が途中の場面に隠れないよう、地図の上に通す。
  const loops = links.filter(
    (link) =>
      link.back &&
      (!link.retry || nodes.some((node) => node.id === link.from && node.nextMode === 'retry')),
  );
  const up = Math.min(...all.map((rect) => rect.y)) - loops.length * ROW_GAP;
  for (const rect of all) rect.y -= up;
  const routes = links.flatMap((link) => {
    const [from, to] = [rects.get(link.from), rects.get(link.to)];
    if (!from || !to) return [];
    const lane = loops.indexOf(link);
    const route = lane < 0 ? draw(from, to, link.back) : drawLoop(from, to, (lane + 0.5) * ROW_GAP);
    return [{ ...link, ...route }];
  });
  const bounds = flowBounds(rects, routes, labelSizes);
  const result = wrapFlow(
    nodes,
    columns,
    links,
    (row) => placeColumns(row, blocks, links, 64),
    bounds,
    labelSizes,
  );
  const positions = result?.rects ?? rects;
  const placed = merge(
    [...blocks].map(([id, block]) =>
      move(block, positions.get(id)?.x ?? 0, positions.get(id)?.y ?? 0, 1),
    ),
  );
  return {
    ...placed,
    stops: stopsOf(sized, placed),
    bounds: result?.bounds ?? bounds,
    routes: result?.routes ?? routes,
  };
}

function placeColumns(
  columns: GameNode[][],
  blocks: ReadonlyMap<string, Block>,
  links: Link[],
  gap = ROW_GAP,
): Map<string, Rect> {
  const rects = new Map<string, Rect>();
  /** 上に置くか。戻る矢印が、問いと同じ列のほかの箱を横切らない側を選ぶ */
  const isAbove = (id: string, preferred: boolean): boolean => {
    const back = links.find((link) => link.back && link.from === id);
    const ask = back && rects.get(back.to);
    if (!ask) return preferred;
    const others = [...rects.values()].filter(
      (rect) => rect !== ask && rect.x < ask.x + ask.w && rect.x + rect.w > ask.x,
    );
    const blocked = (above: boolean) => others.some((rect) => rect.y < ask.y === above);
    return blocked(preferred) && !blocked(!preferred) ? !preferred : preferred;
  };
  let x = 0;
  for (const column of columns) {
    const items = column.flatMap(({ id }) => {
      const block = blocks.get(id);
      return block ? [{ id, w: block.w, h: block.h }] : [];
    });
    const width = Math.max(0, ...items.map(({ w }) => w));
    // 代償か結末の場面しかない列では、それを真ん中に置く
    const main =
      column.filter(({ kind }) => rank(kind) === 0).length ||
      column.filter(({ kind }) => rank(kind) === 1).length;
    const middle = items.slice(0, main);
    const height = middle.reduce((sum, { h }) => sum + h + gap, -gap);
    let top = main ? -height / 2 : gap / 2;
    let bottom = top;
    const put = ({ id, w, h }: (typeof items)[number], y: number) =>
      rects.set(id, { x: x + (width - w) / 2, y, w, h });
    for (const item of middle) {
      put(item, bottom);
      bottom += item.h + gap;
    }
    for (const [i, item] of items.slice(main).entries()) {
      if (isAbove(item.id, i % 2 === 0)) {
        top -= item.h + gap;
        put(item, top);
      } else {
        put(item, bottom);
        bottom += item.h + gap;
      }
    }
    const labelled = links.some(({ from, label }) => label && column.some(({ id }) => id === from));
    x += width + (labelled ? LABEL_GAP : GAP);
  }

  return rects;
}

// @trace SPEC-GAME-017 SPEC-GAME-018
/** 次の選択まで同じ問いが戻り先になる。複数の問いが同じヒントを使うこともある。 */
function retrySources(nodes: GameNode[]) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const sources = new Map<string, Set<string>>();
  for (const question of nodes) {
    const seen = new Set<string>();
    for (const choice of question.choices) {
      let node = byId.get(choice.to);
      while (node && !seen.has(node.id) && !node.choices.length) {
        seen.add(node.id);
        if (node.kind === 'alert' || node.kind === 'warn' || node.nextMode === 'retry') {
          const questions = sources.get(node.id) ?? new Set<string>();
          questions.add(question.id);
          sources.set(node.id, questions);
        }
        if (node.nextMode === 'retry' || (node.kind === 'alert' && !node.nextMode) || !node.next)
          break;
        node = byId.get(node.next);
      }
    }
  }
  return sources;
}

// @trace SPEC-GAME-014 SPEC-GAME-016 SPEC-GAME-018
export function linksOf(nodes: GameNode[]): Link[] {
  const sources = retrySources(nodes);
  const order = new Map(nodes.map(({ id }, i) => [id, i]));
  const isBack = (from: string, to: string) => (order.get(to) ?? 0) <= (order.get(from) ?? 0);
  return nodes.flatMap((node): Link[] => {
    const from = node.id;
    if (node.choices.length > 0)
      return node.choices.map(({ label, to }) => ({ from, to, label, back: isBack(from, to) }));
    const retries = [...(sources.get(from) ?? [])].map((to) => ({
      from,
      to,
      back: true,
      retry: true,
    }));
    if (retries.length && (node.nextMode === 'retry' || (node.kind === 'alert' && !node.nextMode)))
      return retries;
    if (node.next) return [{ from, to: node.next, back: isBack(from, node.next) }, ...retries];
    return retries;
  });
}

/** 前から進んでくる箱の、いちばん右の列の次に置く。列の中は、真ん中に置くものから順に並べる */
export function columnsOf(nodes: GameNode[], links: Link[]): GameNode[][] {
  const at = new Map<string, number>();
  let last = -1;
  for (const { id } of nodes) {
    const before = links.filter(({ to, back }) => to === id && !back);
    last = before.length ? Math.max(...before.map(({ from }) => at.get(from) ?? 0)) + 1 : last + 1;
    at.set(id, last);
  }
  const columns = Array.from({ length: Math.max(...at.values()) + 1 }, (): GameNode[] => []);
  for (const node of nodes) columns[at.get(node.id) ?? 0]?.push(node);
  return columns.map((column) => column.sort((a, b) => rank(a.kind) - rank(b.kind)));
}

/** 真ん中からの遠さの順 */
const rank = (kind: GameNode['kind']) =>
  kind === 'alert' ? 2 : kind === 'warn' || kind === 'ending' ? 1 : 0;

function drawLoop(from: Rect, to: Rect, y: number): Pick<Route, 'path' | 'tip' | 'middle'> {
  const start = from.x + from.w / 2;
  const x = to.x + to.w / 2;
  return {
    path: `M ${start} ${from.y} V ${y} H ${x} V ${to.y}`,
    tip: { x, y: to.y, angle: 90 },
    middle: { x: (start + x) / 2, y },
  };
}

function draw(from: Rect, to: Rect, back: boolean): Pick<Route, 'path' | 'tip' | 'middle'> {
  if (!back) {
    const [x1, y1, x2, y2] = [from.x + from.w, from.y + from.h / 2, to.x, to.y + to.h / 2];
    const x = (x1 + x2) / 2;
    return {
      path: `M ${x1} ${y1} C ${x} ${y1} ${x} ${y2} ${x2} ${y2}`,
      tip: { x: x2, y: y2, angle: 0 },
      middle: { x, y: (y1 + y2) / 2 },
    };
  }
  // 進む矢印と重ならないよう、外側を回って、上か下から入る
  const below = from.y + from.h / 2 > to.y + to.h / 2 + 1;
  const x = to.x + to.w / 2;
  const end = below ? to.y + to.h : to.y;
  const y = below
    ? Math.max(from.y + from.h * 0.75, end + 80)
    : Math.min(from.y + from.h * 0.25, end - 80);
  return {
    path: `M ${from.x} ${y} Q ${x} ${y} ${x} ${end}`,
    tip: { x, y: end, angle: below ? -90 : 90 },
    middle: { x: (from.x + x) / 2, y },
  };
}
