import type { Link } from './flow.ts';
import type { GameNode } from './game.ts';
import type { Rect, Size } from './layout.ts';

const GAP = 260;
const BRANCH_GAP = 150;
const TURN_GAP = 200;

export interface FlowPlacement {
  rects: Map<string, Rect>;
  turns: Map<Link, 'left' | 'right'>;
  runs: Set<Link>;
}

export function envelope(rects: Iterable<Rect>): Rect {
  const all = [...rects];
  if (!all.length) return { x: 0, y: 0, w: 0, h: 0 };
  const x = Math.min(...all.map((box) => box.x));
  const y = Math.min(...all.map((box) => box.y));
  return {
    x,
    y,
    w: Math.max(...all.map(({ x, w }) => x + w)) - x,
    h: Math.max(...all.map(({ y, h }) => y + h)) - y,
  };
}

const screenCost = ({ w, h }: Size) => Math.max(w / 16, h / 9);

/** 問いを多く通る進行を優先し、同じなら失敗や代償を通らない道を選ぶ。 */
function spineOf(nodes: GameNode[], links: Link[]): Set<string> {
  const outgoing = Map.groupBy(
    links.filter(({ back }) => !back),
    ({ from }) => from,
  );
  const trail = new Map<string, { score: number; next?: string }>();
  for (const { id, kind, choices } of nodes.toReversed()) {
    const best = (outgoing.get(id) ?? []).reduce<{ score: number; next?: string }>(
      (best, link) => {
        const score = trail.get(link.to)?.score ?? 0;
        return score > best.score ? { score, next: link.to } : best;
      },
      { score: 0 },
    );
    const value =
      (choices.length ? 100 : 0) +
      (kind === 'clear' || kind === 'event' ? 5 : kind === 'alert' || kind === 'warn' ? -5 : 0);
    trail.set(id, { ...best, score: best.score + value + 1 });
  }
  const spine = new Set<string>();
  for (let id = nodes[0]?.id; id !== undefined; id = trail.get(id)?.next) spine.add(id);
  return spine;
}

function groupsOf(nodes: GameNode[], links: Link[]): GameNode[][] {
  const questions = new Set(nodes.filter(({ choices }) => choices.length).map(({ id }) => id));
  const outgoing = Map.groupBy(
    links.filter(({ retry }) => !retry),
    ({ from }) => from,
  );
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const owners = new Map<string, Set<number>>();
  for (const [index, question] of [...questions].entries()) {
    const queue = (outgoing.get(question) ?? []).map(({ to }) => to);
    const seen = new Set<string>();
    for (const id of queue) {
      if (questions.has(id) || byId.get(id)?.title || seen.has(id)) continue;
      seen.add(id);
      const group = owners.get(id) ?? new Set<number>();
      group.add(index);
      owners.set(id, group);
      queue.push(...(outgoing.get(id) ?? []).map(({ to }) => to));
    }
  }
  const groups = Array.from({ length: Math.max(1, questions.size) }, (): GameNode[] => []);
  let current = -1;
  for (const node of nodes) {
    if (questions.has(node.id)) current++;
    const group = owners.get(node.id);
    // 共有する結果は、関係した問いごとに複製せず、原稿にある位置を目安に置く。
    const [owner] = group?.size === 1 ? group : [];
    groups[owner ?? Math.max(0, current)]?.push(node);
  }
  return groups;
}

function labelSpace(links: Link[], labelSize: (label: string) => Size): number {
  return Math.max(GAP, ...links.map(({ label }) => (label ? labelSize(label).w + 155 : 0)));
}

function placeRibbon(
  columns: GameNode[][],
  sizes: ReadonlyMap<string, Size>,
  links: Link[],
  spine: Set<string>,
  sloping: boolean,
  labelSize: (label: string) => Size,
): Map<string, Rect> {
  const rects = new Map<string, Rect>();
  const outgoing = Map.groupBy(links, ({ from }) => from);
  let x = 0;
  for (const [index, column] of columns.entries()) {
    const items = column.flatMap((node) => {
      const size = sizes.get(node.id);
      return size ? [{ ...size, node }] : [];
    });
    const main = items.find(({ node }) => spine.has(node.id)) ?? items[0];
    if (!main) continue;
    const width = Math.max(...items.map(({ w }) => w));
    const progress = index / Math.max(1, columns.length - 1);
    const fall = Math.min(420, columns.length * 72);
    const center = sloping
      ? fall * (0.55 * progress + (0.45 * (1 - Math.cos(progress * Math.PI))) / 2)
      : 0;
    const put = ({ node, w, h }: typeof main, y: number) =>
      rects.set(node.id, { x: x + (width - w) / 2, y, w, h });
    put(main, center - main.h / 2);
    let top = center - main.h / 2 - BRANCH_GAP;
    let bottom = center + main.h / 2 + BRANCH_GAP;
    for (const [i, item] of items.filter((item) => item !== main).entries()) {
      if ((i + Math.floor(index / 2)) % 2 === 0) {
        put(item, top - item.h);
        top -= item.h + BRANCH_GAP;
      } else {
        put(item, bottom);
        bottom += item.h + BRANCH_GAP;
      }
    }
    x +=
      width +
      labelSpace(
        column.flatMap(({ id }) => outgoing.get(id) ?? []),
        labelSize,
      );
  }
  return rects;
}

function partitionsOf(count: number, widths: number[]): number[][] {
  const partitions = new Map<string, number[]>();
  const add = (ends: number[]) => partitions.set(ends.join(), ends);
  add([count]);
  // 問いの数と、実寸で並べた幅の両方を目安に、折り返す位置を探す。
  const total = widths.reduce((sum, width) => sum + width, 0);
  for (let rows = 2; rows <= count; rows++) {
    add(Array.from({ length: rows }, (_, i) => Math.round(((i + 1) * count) / rows)));
    add(Array.from({ length: rows }, (_, i) => Math.ceil(((i + 1) * count) / rows)));
    const ends: number[] = [];
    let width = 0;
    let previous = 0;
    for (const [index, next] of widths.entries()) {
      if (width + next / 2 >= (total * (ends.length + 1)) / rows && index > previous) {
        ends.push(index);
        previous = index;
      }
      width += next;
    }
    add([...ends, count]);
  }
  return [...partitions.values()];
}

function placeRows(
  rows: Map<string, Rect>[],
  links: Link[],
  spine: Set<string>,
  sloping: boolean,
): FlowPlacement {
  const bounds = rows.map((row) => envelope(row.values()));
  const rects = new Map<string, Rect>();
  const rowOf = new Map<string, number>();
  let y = 0;
  let x = 0;
  for (const [index, row] of rows.entries()) {
    const bound = bounds[index] as Rect;
    const reversed = index % 2 > 0;
    for (const [id, rect] of row) {
      const distance = rect.x - bound.x;
      rects.set(id, {
        ...rect,
        x: x + (reversed ? -distance - rect.w : distance),
        y: y + rect.y - bound.y,
      });
      rowOf.set(id, index);
    }
    y += bound.h + TURN_GAP;
    // 次の段は前の端から始める。短い段でも反対側まで戻る必要がない。
    x += (reversed ? -1 : 1) * (bound.w - (sloping ? TURN_GAP / 4 : 0));
  }
  const turns: FlowPlacement['turns'] = new Map();
  const runs: FlowPlacement['runs'] = new Set();
  for (const link of links) {
    const from = rowOf.get(link.from);
    const to = rowOf.get(link.to);
    if (link.back || from === undefined || !spine.has(link.from) || !spine.has(link.to)) continue;
    if (to === from + 1) turns.set(link, from % 2 ? 'left' : 'right');
    if (to === from) runs.add(link);
  }
  return { rects, turns, runs };
}

function placeBranches(
  groups: GameNode[][],
  sizes: ReadonlyMap<string, Size>,
  links: Link[],
  labelSize: (label: string) => Size,
): FlowPlacement {
  const rects = new Map<string, Rect>();
  const outgoing = Map.groupBy(links, ({ from }) => from);
  let y = 0;
  for (const group of groups) {
    const question = group.find(({ choices }) => choices.length);
    const branches = new Map<string, boolean>();
    const memberById = new Map(group.map((node) => [node.id, node]));
    for (const [index, { to }] of (question?.choices ?? []).entries()) {
      const queue = [to];
      for (const id of queue) {
        const member = memberById.get(id);
        if (
          !member ||
          member.choices.length ||
          member.title ||
          member.kind === 'event' ||
          branches.has(id)
        )
          continue;
        branches.set(id, index % 2 === 0);
        queue.push(...(outgoing.get(id) ?? []).filter(({ back }) => !back).map(({ to }) => to));
      }
    }
    const place = (id: string, x: number, top: number) => {
      const size = sizes.get(id);
      if (size) rects.set(id, { ...size, x, y: top });
    };
    const questionIndex = question ? group.indexOf(question) : group.length;
    // 題名と問いより前のイベントは中央にそろえ、それぞれの結果をひと続きの列にする。
    for (const { id } of group
      .slice(0, questionIndex)
      .filter(({ id, title, kind }) => (title || kind === 'event') && id !== question?.id)) {
      const size = sizes.get(id);
      if (!size) continue;
      place(id, -size.w / 2, y);
      y += size.h + GAP;
    }
    const questionSize = sizes.get(question?.id ?? '');
    if (question && questionSize) place(question.id, -questionSize.w / 2, y);
    const edge =
      (questionSize?.w ?? 0) / 2 + labelSpace(outgoing.get(question?.id ?? '') ?? [], labelSize);
    const nextY = [y, y];
    let extra = 0;
    for (const { id, kind } of group) {
      const size = sizes.get(id);
      if (!size || rects.has(id) || kind === 'event') continue;
      const left = branches.get(id) ?? extra++ % 2 === 0;
      const side = Number(!left);
      const top = nextY[side] as number;
      place(id, left ? -edge - size.w : edge, top);
      nextY[side] = top + size.h + BRANCH_GAP;
    }
    y = Math.max(y + (questionSize?.h ?? 0), ...nextY) + GAP;
    for (const { id, kind } of group) {
      const size = sizes.get(id);
      if (!size || rects.has(id) || kind !== 'event') continue;
      place(id, -size.w / 2, y);
      y += size.h + GAP;
    }
  }
  return { rects, turns: new Map(), runs: new Set() };
}

// @trace SPEC-GAME-025 SPEC-GAME-048
export function placeFlow(
  style: 'river' | 'snake' | 'branch',
  nodes: GameNode[],
  columns: GameNode[][],
  links: Link[],
  sizes: ReadonlyMap<string, Size>,
  labelSize: (label: string) => Size,
): FlowPlacement {
  const groups = groupsOf(nodes, links);
  if (style === 'branch') return placeBranches(groups, sizes, links, labelSize);
  const spine = spineOf(nodes, links);
  const sloping = style === 'river';
  const groupOf = new Map(groups.flatMap((group, i) => group.map(({ id }) => [id, i] as const)));
  const spans = new Map<string, Map<string, Rect>>();
  const spanOf = (first: number, end: number) => {
    const key = `${first}:${end}`;
    const previous = spans.get(key);
    if (previous) return previous;
    const rects = placeRibbon(
      columns
        .map((column) =>
          column.filter(({ id }) => {
            const at = groupOf.get(id) ?? 0;
            return at >= first && at < end;
          }),
        )
        .filter((column) => column.length),
      sizes,
      links,
      spine,
      sloping,
      labelSize,
    );
    spans.set(key, rects);
    return rects;
  };
  const widths = groups.map((_, i) => envelope(spanOf(i, i + 1).values()).w);
  if (groups.length <= 2) return placeRows([spanOf(0, groups.length)], links, spine, sloping);
  let best: FlowPlacement | undefined;
  let cost = Infinity;
  for (const ends of partitionsOf(groups.length, widths)) {
    const rows = ends.map((end, index) => spanOf(ends[index - 1] ?? 0, end));
    const placed = placeRows(rows, links, spine, sloping);
    const bounds = envelope(placed.rects.values());
    const counts = ends.map((end, i) => end - (ends[i - 1] ?? 0));
    // 同じくらいの大きさに収まるなら、題名がある最初の段を長めにし、最後を短めにする。
    const grows = counts.slice(1).some((count, i) => count > (counts[i] ?? count));
    const score =
      screenCost({ ...bounds, w: bounds.w + (ends.length > 1 ? TURN_GAP * 2 : 0) }) *
      (grows ? 1.1 : 1);
    if (score < cost) {
      best = placed;
      cost = score;
    }
  }
  return best ?? { rects: new Map(), turns: new Map(), runs: new Set() };
}
