export interface Size {
  w: number;
  h: number;
}
export interface Rect extends Size {
  x: number;
  y: number;
}
export interface SizedScene {
  id: string;
  pages: Size[];
  children: SizedScene[];
}
/** 面の上に置いたもの。rect は面の上での大きさ、scale は中身の文字にかける倍率 */
export interface Frame {
  id: string;
  depth: number;
  rect: Rect;
  scale: number;
}
export interface Page {
  id: string;
  page: number;
  rect: Rect;
  scale: number;
}
export interface Layout {
  frames: Frame[];
  pages: Page[];
  /** 発表でたどる順の、カメラが映す範囲 */
  stops: { id: string; page: number; rect: Rect }[];
  bounds: Rect;
}

/** 枠の内側の余白 */
const PAD = 48;
/** 枠の中の、ものとものの間隔 */
const GAP = 40;
/** 周りに置く枠どうしの間隔 */
const RING_GAP = 160;
/** # どうしの間隔 */
const ROOT_GAP = 500;
/** 枠の中に置く子の縮小率 */
const CHILD_SCALE = 0.32;
/** 中央の題名の倍率。最低でも MIN の場所を空け、余りがあれば MAX まで大きくする */
const MIN_TITLE_SCALE = 1.6;
const MAX_TITLE_SCALE = 4;

export type Placed = Omit<Layout, 'stops' | 'bounds'>;
/** 左上を (0, 0) とした、配置済みのまとまり */
export interface Block extends Size, Placed {}

// @trace SPEC-SCENE-007 SPEC-SCENE-010
export function layoutDeck(scenes: SizedScene[]): Layout {
  const blocks = scenes.map((scene) => (scene.children.length ? ring(scene) : nest(scene, 0)));
  const all = place(blocks, bestGrid(blocks, ROOT_GAP), 1);
  return { ...all, stops: stopsOf(scenes, all), bounds: { x: 0, y: 0, w: all.w, h: all.h } };
}

// @trace SPEC-SCENE-007
/** # を中央に、## をその周りに置く */
function ring(scene: SizedScene): Block {
  const title = nest({ ...scene, children: [] }, 0);
  const children = scene.children.map((child) => nest(child, 1));
  const count = children.length;
  // 1 つなら右、2 つなら左右、3 つ以上は上から時計回り
  const start = count === 1 ? 0 : count === 2 ? Math.PI : -Math.PI / 2;
  const place = (radius: number) =>
    children.map(({ w, h }, i): Rect => {
      const angle = start + (i / count) * Math.PI * 2;
      const x = Math.cos(angle) * radius * 16 - w / 2;
      return { x, y: Math.sin(angle) * radius * 9 - h / 2, w, h };
    });
  const center = (k: number): Rect => ({
    x: (-title.w * k) / 2,
    y: (-title.h * k) / 2,
    w: title.w * k,
    h: title.h * k,
  });

  let radius = 20;
  let rects = place(radius);
  while (!separate([center(MIN_TITLE_SCALE), ...rects], RING_GAP)) {
    radius *= 1.04;
    rects = place(radius);
  }
  let titleScale = MIN_TITLE_SCALE;
  while (
    titleScale + 0.1 <= MAX_TITLE_SCALE &&
    separate([center(titleScale + 0.1), ...rects], RING_GAP)
  )
    titleScale += 0.1;

  const placed = [center(titleScale), ...rects];
  const left = Math.min(...placed.map((r) => r.x));
  const top = Math.min(...placed.map((r) => r.y));
  return {
    w: Math.max(...placed.map((r) => r.x + r.w)) - left,
    h: Math.max(...placed.map((r) => r.y + r.h)) - top,
    ...merge(
      [title, ...children].map((block, i) => {
        const { x, y } = placed[i] as Rect;
        return move(block, x - left, y - top, i === 0 ? titleScale : 1);
      }),
    ),
  };
}

// @trace SPEC-SCENE-008
/** ページを並べ、その下か右に、縮めた子を並べて、1 つの枠にする */
export function nest(scene: SizedScene, depth: number): Block {
  const children = scene.children.map((child) => nest(child, depth + 1));
  const pageBlocks = scene.pages.map(
    (size, page): Block => ({
      ...size,
      frames: [],
      pages: [{ id: scene.id, page, rect: { x: 0, y: 0, ...size }, scale: 1 }],
    }),
  );
  const pages = place(pageBlocks, bestGrid(pageBlocks, GAP), 1);
  const parts: Placed[] = [move(pages, PAD, PAD, 1)];
  let { w, h } = pages;

  if (children.length) {
    const scaled = children.map((c) => ({ w: c.w * CHILD_SCALE, h: c.h * CHILD_SCALE }));
    const options = scaled.flatMap((_, i) => {
      const cells = grid(scaled, i + 1, GAP);
      return [
        { cells, x: 0, y: h + GAP, w: Math.max(w, cells.w), h: h + GAP + cells.h },
        { cells, x: w + GAP, y: 0, w: w + GAP + cells.w, h: Math.max(h, cells.h) },
      ];
    });
    const best = options.reduce((a, b) => (screenCost(b) < screenCost(a) ? b : a));
    parts.push(move(place(children, best.cells, CHILD_SCALE), PAD + best.x, PAD + best.y, 1));
    ({ w, h } = best);
  }
  const rect = { x: 0, y: 0, w: w + PAD * 2, h: h + PAD * 2 };
  const inner = merge(parts);
  return {
    w: rect.w,
    h: rect.h,
    frames: [{ id: scene.id, depth, rect, scale: 1 }, ...inner.frames],
    pages: inner.pages,
  };
}

interface Grid extends Size {
  cells: { x: number; y: number }[];
}

function grid(sizes: Size[], columns: number, gap: number): Grid {
  const cellW = Math.max(...sizes.map((s) => s.w));
  const cells: Grid['cells'] = [];
  let y = 0;
  for (let i = 0; i < sizes.length; i += columns) {
    const row = sizes.slice(i, i + columns);
    for (const c of row.keys()) cells.push({ x: c * (cellW + gap), y });
    y += Math.max(...row.map((s) => s.h)) + gap;
  }
  return { cells, w: columns * (cellW + gap) - gap, h: y - gap };
}

const bestGrid = (sizes: Size[], gap: number): Grid =>
  sizes
    .map((_, i) => grid(sizes, i + 1, gap))
    .reduce((a, b) => (screenCost(b) < screenCost(a) ? b : a), { cells: [], w: 1e9, h: 1e9 });

/** 16:9 の画面に収めるときに、どれだけ引く必要があるか。同じなら、小さくまとまるほうを選ぶ */
const screenCost = ({ w, h }: Size) => Math.max(w / 16, h / 9) + (w / 16 + h / 9) / 100;

const place = (blocks: Block[], { cells, w, h }: Grid, scale: number): Block => ({
  w,
  h,
  ...merge(blocks.map((b, i) => move(b, cells[i]?.x ?? 0, cells[i]?.y ?? 0, scale))),
});

export const merge = (parts: Placed[]): Placed => ({
  frames: parts.flatMap((p) => p.frames),
  pages: parts.flatMap((p) => p.pages),
});

export function move({ frames, pages }: Placed, dx: number, dy: number, k: number): Placed {
  const moved = <T extends { rect: Rect; scale: number }>(item: T): T => ({
    ...item,
    scale: item.scale * k,
    rect: {
      x: item.rect.x * k + dx,
      y: item.rect.y * k + dy,
      w: item.rect.w * k,
      h: item.rect.h * k,
    },
  });
  return { frames: frames.map(moved), pages: pages.map(moved) };
}

function separate(rects: Rect[], gap: number): boolean {
  return rects.every((a, i) =>
    rects
      .slice(i + 1)
      .every(
        (b) =>
          a.x + a.w + gap <= b.x ||
          b.x + b.w + gap <= a.x ||
          a.y + a.h + gap <= b.y ||
          b.y + b.h + gap <= a.y,
      ),
  );
}

// @trace SPEC-SCENE-009
export function stopsOf(scenes: SizedScene[], { frames, pages }: Placed): Layout['stops'] {
  const frameById = new Map(frames.map((f) => [f.id, f.rect]));
  const pagesById = Map.groupBy(pages, (p) => p.id);
  const visit = (scene: SizedScene): Layout['stops'] => {
    const own = pagesById.get(scene.id) ?? [];
    const frame = frameById.get(scene.id);
    return [
      ...own.map(({ id, page, rect }) => ({
        id,
        page,
        rect: own.length === 1 && frame ? frame : rect,
      })),
      ...scene.children.flatMap(visit),
    ];
  };
  return scenes.flatMap(visit);
}
