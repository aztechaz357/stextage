/**
 * 図の強調。Mermaid が SVG の要素に付ける印（data-ast）で、部品を見分ける。
 * ブロックは「n:名前」、枠は「s:名前」、矢印は「e:元>先」（同じ組の 2 本目からは「#2」が続く）
 */
const BLOCKS = '.nodes > .node[data-ast]';
/** 入れ子の状態の枠。ほかの図の枠は、まとまりを示すだけなのでたどらない */
const STATE_FRAMES = '.mermaid-state .clusters > [data-ast^="s:"]';
/** シーケンス図では、メッセージとメモをブロックとする */
const STEPS = '.mermaid-sequence > :is(.messages, .notes) > [data-ast]';
const ARROWS = '.edgePaths > [data-ast]';
/** 矢印からこの長さまでなら、矢印をクリックしたとみなす（画面の上の長さ） */
const ARROW_REACH = 10;

const astOf = (part: Element) => part.getAttribute('data-ast') ?? '';
const isFrame = (part: Element) => part.matches('.clusters > *');

function isInside(part: Element, frame: Element): boolean {
  const a = part.getBoundingClientRect();
  const b = frame.getBoundingClientRect();
  return (
    part !== frame &&
    a.left >= b.left - 1 &&
    a.top >= b.top - 1 &&
    a.right <= b.right + 1 &&
    a.bottom <= b.bottom + 1
  );
}

// @trace SPEC-POINT-015 SPEC-POINT-018 SPEC-POINT-019
function blocksOf(diagram: Element): Element[] {
  const steps = [...diagram.querySelectorAll(STEPS)];
  if (steps.length > 0) {
    // メモはメッセージと別にまとめて描かれているので、時間の順、つまり上からの順に混ぜる
    const top = new Map(steps.map((step) => [step, step.getBoundingClientRect().top]));
    return steps.sort((a, b) => (top.get(a) ?? 0) - (top.get(b) ?? 0));
  }
  const blocks = [...diagram.querySelectorAll(BLOCKS)];
  // 枠は、中の最初の状態の前に入れる。外の枠から順に描かれているので、内の枠から入れる
  for (const frame of [...diagram.querySelectorAll(STATE_FRAMES)].reverse()) {
    const first = blocks.findIndex((block) => isInside(block, frame));
    blocks.splice(first < 0 ? blocks.length : first, 0, frame);
  }
  return blocks;
}

// @trace SPEC-POINT-015
/** ページの中の図のブロックを、順に並べる。ブロックを見分けられない図は、全体で 1 つにする */
export function diagramItems(page: Element): Element[] {
  return [...page.querySelectorAll('.diagram')].flatMap((diagram) => {
    const blocks = blocksOf(diagram);
    return blocks.length > 0 ? blocks : [diagram];
  });
}

/** 矢印の両端のブロック。たどらない枠につながる端は undefined */
function endsOf(arrow: Element, blocks: Element[]) {
  const [, from, to] = /^e:(.+)>(.+?)(?:#\d+)?$/.exec(astOf(arrow)) ?? [];
  const find = (name: string | undefined) =>
    blocks.find((block) => astOf(block) === `n:${name}` || astOf(block) === `s:${name}`);
  return { from: find(from), to: find(to) };
}

/** current と一緒に濃く残す部品 */
function litWith(current: Element, diagram: Element, blocks: Element[]): Set<Element> {
  const lit = new Set([current]);
  if (isFrame(current)) for (const block of blocks) if (isInside(block, current)) lit.add(block);

  for (const arrow of diagram.querySelectorAll(ARROWS)) {
    const { from, to } = endsOf(arrow, blocks);
    if (arrow === current) {
      if (from) lit.add(from);
      if (to) lit.add(to);
      // たどらない枠へ入る矢印は、元のブロックと一緒に見せる
    } else if ((to ?? from) === current) lit.add(arrow);
    else if (isFrame(current) && from && to && isInside(from, current) && isInside(to, current))
      lit.add(arrow);
  }
  // メモと状態をつなぐ線には data-ast がなく、data-id が「状態-メモ」か「メモ-状態」になる
  for (const line of diagram.querySelectorAll('.edgePaths > .note-edge')) {
    const note = /note:\d+/.exec(line.getAttribute('data-id') ?? '')?.[0];
    if ([...lit].some((part) => astOf(part) === note)) lit.add(line);
  }
  // 矢印の文字は、矢印と同じ data-id を持つ
  const ids = new Set(
    [...lit].filter((part) => part.matches(ARROWS)).map((arrow) => arrow.getAttribute('data-id')),
  );
  for (const label of diagram.querySelectorAll('.edgeLabels > [data-id]'))
    if (ids.has(label.getAttribute('data-id'))) lit.add(label);

  // どの状態の中の話か分かるよう、外側の枠も残す
  const shown = [...lit].filter((part) => blocks.includes(part));
  for (const frame of diagram.querySelectorAll('.mermaid-state .clusters > *'))
    if (shown.some((block) => isInside(block, frame)) || isInside(frame, current)) lit.add(frame);
  return lit;
}

// @trace SPEC-POINT-016 SPEC-POINT-019 SPEC-POINT-020 SPEC-POINT-021
/** 図の中で、いまのブロックか矢印と、それに関わる部品だけを濃く残す */
export function shadeDiagrams(page: Element, current: Element | undefined): void {
  for (const diagram of page.querySelectorAll('.diagram')) {
    const blocks = blocksOf(diagram);
    if (blocks.length === 0) {
      diagram.toggleAttribute('data-shade', diagram !== current);
      continue;
    }
    const lit =
      current && diagram.contains(current) ? litWith(current, diagram, blocks) : new Set<Element>();
    const parts = diagram.querySelectorAll(
      ':is(.edgePaths, .edgeLabels) > [data-id], .mermaid-state .clusters > *',
    );
    for (const part of [...blocks, ...parts]) part.toggleAttribute('data-shade', !lit.has(part));
  }
}

/** 矢印の線までの、画面の上でのいちばん短い長さ */
function distanceTo(arrow: Element, x: number, y: number): number {
  const path = arrow.querySelector<SVGPathElement>('path:not(.marker)');
  const matrix = path?.getScreenCTM();
  if (!path || !matrix) return Number.POSITIVE_INFINITY;
  const length = path.getTotalLength();
  const count = Math.min(400, Math.ceil(length / 4)) || 1;
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= count; i++) {
    const point = path.getPointAtLength((length * i) / count).matrixTransform(matrix);
    nearest = Math.min(nearest, Math.hypot(point.x - x, point.y - y));
  }
  return nearest;
}

// @trace SPEC-POINT-017 SPEC-POINT-020
/** クリックした所のブロックか矢印。枠は広いので、中のものを先に探す */
export function partAt(page: Element, clicked: Element, x: number, y: number): Element | undefined {
  const hits = diagramItems(page).filter((item) => item.contains(clicked));
  const block = hits.find((item) => !isFrame(item));
  if (block) return block;

  const arrows = [...page.querySelectorAll(`.diagram ${ARROWS}`)];
  const label = clicked.closest('.edgeLabels > .edgeLabel');
  if (label) {
    const id = label.getAttribute('data-id');
    const diagram = label.closest('.diagram');
    return arrows.find((a) => a.getAttribute('data-id') === id && diagram?.contains(a));
  }
  let nearest: Element | undefined;
  let reach = ARROW_REACH;
  for (const arrow of arrows) {
    const distance = distanceTo(arrow, x, y);
    if (distance > reach) continue;
    nearest = arrow;
    reach = distance;
  }
  return nearest ?? hits[0];
}
