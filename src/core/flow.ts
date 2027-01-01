import { type FlowPlacement, placeFlow } from './flow-layout.ts';
import { type PreferredRoute, routeFlow, routeLabelSize } from './flow-routes.ts';
import type { GameLayout, GameNode } from './game.ts';
import { conditionText, type ValueCondition } from './game-state.ts';
import {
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
  /** 選択肢に付いた条件 */
  choiceCondition?: ValueCondition;
  /** 配置上、前の箱へ戻るか */
  back: boolean;
  /** 原稿順にかかわらず、問いへの再挑戦だけを破線にする */
  retry?: boolean;
  condition?: number;
  fallback?: boolean;
}

// @trace SPEC-GAME-006
/** 左から右へ、選んだ順に並べる。進む道を真ん中に、代償と結末の場面をその上下に、失敗をさらに外に置く */
export function layoutFlow(
  scenes: SizedScene[],
  nodes: GameNode[],
  style: GameLayout = 'linear',
  labelSizes: ReadonlyMap<string, Size> = new Map(),
  defaultLabel?: string,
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

  const links = linksOf(nodes).map((link) =>
    link.fallback && defaultLabel ? { ...link, label: defaultLabel } : link,
  );
  const columns = columnsOf(nodes, links);
  const blocks = new Map(sized.map((scene) => [scene.id, nest(scene, scene === sized[0] ? 0 : 1)]));
  const labelSize = (label: string) => routeLabelSize(label, labelSizes);
  const placement: FlowPlacement =
    style === 'linear'
      ? {
          rects: placeLinear(nodes, columns, links, blocks, labelSize),
          turns: new Map(),
          runs: new Set(),
        }
      : placeFlow(style, nodes, columns, links, blocks, labelSize);
  const { rects } = placement;
  const preferred = style === 'linear' ? linearRoutes(rects, links, nodes) : undefined;
  const { routes, bounds } = routeFlow(placement, links, labelSizes, preferred);
  const placed = merge(
    [...blocks].map(([id, block]) => move(block, rects.get(id)?.x ?? 0, rects.get(id)?.y ?? 0, 1)),
  );
  return { ...placed, stops: stopsOf(sized, placed), bounds, routes };
}

function placeLinear(
  nodes: GameNode[],
  columns: GameNode[][],
  links: Link[],
  blocks: ReadonlyMap<string, Size>,
  labelSize: (label: string) => Size,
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
    const height = middle.reduce((sum, { h }) => sum + h + ROW_GAP, -ROW_GAP);
    let top = main ? -height / 2 : ROW_GAP / 2;
    let bottom = top;
    const put = ({ id, w, h }: (typeof items)[number], y: number) =>
      rects.set(id, { x: x + (width - w) / 2, y, w, h });
    for (const item of middle) {
      put(item, bottom);
      bottom += item.h + ROW_GAP;
    }
    for (const [i, item] of items.slice(main).entries()) {
      if (isAbove(item.id, i % 2 === 0)) {
        top -= item.h + ROW_GAP;
        put(item, top);
      } else {
        put(item, bottom);
        bottom += item.h + ROW_GAP;
      }
    }
    const labels = links.flatMap(({ from, label }) =>
      label && column.some(({ id }) => id === from) ? [label] : [],
    );
    x +=
      width +
      (labels.length
        ? Math.max(LABEL_GAP, ...labels.map((label) => labelSize(label).w + 108))
        : GAP);
  }

  const loops = loopsOf(nodes, links);
  const up = Math.min(...[...rects.values()].map((rect) => rect.y)) - loops.length * ROW_GAP;
  for (const rect of rects.values()) rect.y -= up;
  return rects;
}

function loopsOf(nodes: GameNode[], links: Link[]): Link[] {
  return links.filter(
    (link) =>
      link.back &&
      (!link.retry ||
        link.condition !== undefined ||
        nodes.some((node) => node.id === link.from && node.nextMode === 'retry')),
  );
}

function linearRoutes(rects: ReadonlyMap<string, Rect>, links: Link[], nodes: GameNode[]) {
  // next で遠くの問いに戻る線が途中の場面に隠れないよう、地図の上に通す。
  const loops = loopsOf(nodes, links);
  return new Map(
    links.flatMap((link) => {
      const [from, to] = [rects.get(link.from), rects.get(link.to)];
      if (!from || !to) return [];
      const lane = loops.indexOf(link);
      const route =
        lane < 0 ? draw(from, to, link.back) : drawLoop(from, to, (lane + 0.5) * ROW_GAP);
      return [[link, route] as const];
    }),
  );
}

// @trace SPEC-GAME-017 SPEC-GAME-018
/** 次の選択まで同じ問いが戻り先になる。複数の問いが同じヒントを使うこともある。 */
function retrySources(nodes: GameNode[]) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const sources = new Map<string, Set<string>>();
  for (const question of nodes) {
    const seen = new Set<string>();
    const pending = question.choices.map(({ to }) => to);
    for (const id of pending) {
      const node = byId.get(id);
      if (!node || seen.has(id) || node.choices.length) continue;
      seen.add(id);
      if (
        node.kind === 'alert' ||
        node.kind === 'warn' ||
        node.nextMode === 'retry' ||
        node.conditionalNext?.some(({ to }) => to === '@retry')
      ) {
        const questions = sources.get(id) ?? new Set<string>();
        questions.add(question.id);
        sources.set(id, questions);
      }
      for (const { to } of node.conditionalNext ?? []) if (to !== '@retry') pending.push(to);
      if (node.next && node.nextMode !== 'retry' && (node.kind !== 'alert' || node.nextMode))
        pending.push(node.next);
    }
  }
  return sources;
}

// @trace SPEC-GAME-014 SPEC-GAME-016 SPEC-GAME-018 SPEC-GAME-035
export function linksOf(nodes: GameNode[]): Link[] {
  const sources = retrySources(nodes);
  const order = new Map(nodes.map(({ id }, i) => [id, i]));
  const isBack = (from: string, to: string) => (order.get(to) ?? 0) <= (order.get(from) ?? 0);
  return nodes.flatMap((node): Link[] => {
    const from = node.id;
    if (node.choices.length > 0)
      return node.choices.map(({ label, to, condition }) => ({
        from,
        to,
        label,
        ...(condition && { choiceCondition: condition }),
        back: isBack(from, to),
      }));
    const retries = [...(sources.get(from) ?? [])].map((to) => ({
      from,
      to,
      back: true,
      retry: true,
    }));
    const conditions =
      node.conditionalNext?.flatMap((entry, condition): Link[] => {
        const label = conditionText(entry);
        if (entry.to === '@retry') return retries.map((link) => ({ ...link, condition, label }));
        return [{ from, to: entry.to, condition, label, back: isBack(from, entry.to) }];
      }) ?? [];
    if (node.conditionalNext?.length) {
      const fallback = node.next
        ? [{ from, to: node.next, back: isBack(from, node.next), fallback: true }]
        : [];
      const standardRetry = node.nextMode === 'retry' || (node.kind === 'alert' && !node.nextMode);
      const standardTargets = standardRetry
        ? retries.filter(
            ({ to }) =>
              node.nextMode === 'retry' ||
              nodes.some((q) => q.id === to && q.choices.some((c) => c.to === from)),
          )
        : [];
      const manual =
        node.kind === 'alert' || node.kind === 'warn'
          ? retries.filter((link) => !standardTargets.includes(link))
          : [];
      return [
        ...conditions,
        ...fallback,
        ...standardTargets.map((link) => ({ ...link, fallback: true })),
        ...manual,
      ];
    }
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

function drawLoop(from: Rect, to: Rect, y: number): PreferredRoute {
  const start = from.x + from.w / 2;
  const x = to.x + to.w / 2;
  return {
    kind: 'line',
    points: [
      { x: start, y: from.y },
      { x: start, y },
      { x, y },
      { x, y: to.y },
    ],
    tip: { x, y: to.y, angle: 90 },
  };
}

function draw(from: Rect, to: Rect, back: boolean): PreferredRoute {
  if (!back) {
    const [x1, y1, x2, y2] = [from.x + from.w, from.y + from.h / 2, to.x, to.y + to.h / 2];
    const x = (x1 + x2) / 2;
    return {
      kind: 'cubic',
      points: [
        { x: x1, y: y1 },
        { x, y: y1 },
        { x, y: y2 },
        { x: x2, y: y2 },
      ],
      tip: { x: x2, y: y2, angle: 0 },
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
    kind: 'quad',
    points: [
      { x: from.x, y },
      { x, y },
      { x, y: end },
    ],
    tip: { x, y: end, angle: below ? -90 : 90 },
  };
}
