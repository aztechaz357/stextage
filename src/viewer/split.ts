import { type Extent, paginate } from '../core/paginate.ts';

/** 途中で分けられるブロック。slice は、from から to の手前までの部分を持つ要素を作る */
interface Parts {
  extents: Extent[];
  slice(from: number, to: number): Element;
}

/** ページに順に置いていくもの。分けないブロックか、分けたブロックの 1 つの部分 */
interface Piece {
  block: Element;
  extent: Extent;
  part: number;
  parts: Parts | undefined;
}

// @trace SPEC-SCENE-004 SPEC-SCENE-011
/** 高さが max を超える中身を、ページごとの要素の組に分ける。中身は、画面に置いて測れる状態で渡す */
export function splitBlocks(blocks: Element[], max: number): Element[][] {
  const pieces = blocks.flatMap((block): Piece[] => {
    const { top, bottom } = block.getBoundingClientRect();
    const parts = bottom - top > max ? partsOf(block) : undefined;
    if (!parts) return [{ block, extent: { top, bottom }, part: 0, parts }];
    return parts.extents.map((extent, part) => ({ block, extent, part, parts }));
  });
  const heading = blocks[0]?.matches('h1,h2,h3,h4,h5,h6') ? 1 : 0;
  const groups = paginate(
    pieces.map(({ extent }) => extent),
    max,
    heading,
  );
  if (groups.length === 1) return [blocks];
  return groups.map((group) => {
    const page = group.map((i) => pieces[i] as Piece);
    // 同じブロックの続きの部分は、1 つの要素にまとめる
    return page.flatMap(({ block, part, parts }, i) => {
      if (!parts) return [block];
      if (page[i - 1]?.block === block) return [];
      const count = page.filter((piece) => piece.block === block).length;
      return [parts.slice(part, part + count)];
    });
  });
}

function partsOf(block: Element): Parts | undefined {
  if (block instanceof HTMLTableElement) return tableParts(block);
  if (block instanceof HTMLOListElement || block instanceof HTMLUListElement)
    return listParts(block);
  return block instanceof HTMLPreElement ? codeParts(block) : undefined;
}

/** 部分の上端と下端。最初と最後の部分には、ブロックの端までの余白を含める */
function extentsOf(block: Element, rects: Extent[], lead: number, tail: number): Extent[] {
  const { top, bottom } = block.getBoundingClientRect();
  return rects.map((rect, i) => ({
    top: i ? rect.top : top,
    bottom: i === rects.length - 1 ? bottom : rect.bottom + tail,
    lead: i ? lead : 0,
  }));
}

// @trace SPEC-SCENE-012
function tableParts(table: HTMLTableElement): Parts | undefined {
  const [body, ...others] = table.tBodies;
  const rows = [...(body?.rows ?? [])];
  // HTML で書いた、つながったセルのある表などは、分けると形が崩れる
  if (!body || others.length || table.tFoot || rows.length < 2) return;
  if (table.querySelector('[rowspan], [colspan], colgroup, table table')) return;
  const { tHead } = table;
  const lead = tHead?.getBoundingClientRect().height ?? 0;
  const extents = extentsOf(
    table,
    rows.map((row) => row.getBoundingClientRect()),
    lead,
    0,
  );
  // 分けた後も列がそろうよう、分ける前の幅に決めておく
  const width = `${table.getBoundingClientRect().width}px`;
  const columns = document.createElement('colgroup');
  for (const cell of table.rows[0]?.cells ?? []) {
    const column = document.createElement('col');
    column.style.width = `${cell.getBoundingClientRect().width}px`;
    columns.append(column);
  }
  return {
    extents,
    slice(from, to) {
      const part = table.cloneNode() as HTMLTableElement;
      part.style.tableLayout = 'fixed';
      part.style.width = width;
      if (from === 0 && table.caption) part.append(table.caption.cloneNode(true));
      part.append(columns.cloneNode(true));
      if (tHead) part.append(tHead.cloneNode(true));
      const rest = body.cloneNode() as HTMLElement;
      rest.append(...rows.slice(from, to));
      part.append(rest);
      return part;
    },
  };
}

// @trace SPEC-SCENE-013
function listParts(list: HTMLOListElement | HTMLUListElement): Parts | undefined {
  const items = [...list.children];
  if (items.length < 2 || list.hasAttribute('reversed')) return;
  // 項目に番号が書いてあれば、そこから数え直す
  let next = list instanceof HTMLOListElement ? list.start : 1;
  const numbers = items.map((item) => {
    const number = item instanceof HTMLLIElement && item.value ? item.value : next;
    next = number + 1;
    return number;
  });
  return {
    extents: extentsOf(
      list,
      items.map((item) => item.getBoundingClientRect()),
      0,
      0,
    ),
    slice(from, to) {
      const part = list.cloneNode() as typeof list;
      if (part instanceof HTMLOListElement) part.start = numbers[from] ?? 1;
      part.append(...items.slice(from, to));
      return part;
    },
  };
}

// @trace SPEC-SCENE-014
function codeParts(pre: HTMLPreElement): Parts | undefined {
  const [code, ...others] = pre.children;
  if (!code?.matches('code') || others.length) return;
  const text = code.textContent ?? '';
  const lines = text.replace(/\n$/, '').split('\n');
  if (lines.length < 2) return;
  const starts = [0];
  for (const line of lines) starts.push((starts.at(-1) ?? 0) + line.length + 1);
  starts[lines.length] = text.length;
  const rects = lineRects(pre, code, lines);
  const { top, bottom } = pre.getBoundingClientRect();
  return {
    extents: extentsOf(
      pre,
      rects,
      (rects[0]?.top ?? top) - top,
      bottom - (rects.at(-1)?.bottom ?? bottom),
    ),
    slice(from, to) {
      const range = document.createRange();
      range.setStart(...positionAt(code, starts[from] ?? 0));
      range.setEnd(...positionAt(code, starts[to] ?? text.length));
      const content = code.cloneNode() as Element;
      content.append(colored(range, code));
      const part = pre.cloneNode() as Element;
      part.append(content);
      return part;
    },
  };
}

/** 範囲の写し。色付けの要素の途中で分けても、同じ色が付くように、外側の要素も写す */
function colored(range: Range, code: Element): Node {
  let content: Node = range.cloneContents();
  const { commonAncestorContainer: common } = range;
  let outer = common instanceof Element ? common : common.parentElement;
  while (outer && outer !== code) {
    const wrapper = outer.cloneNode() as Element;
    wrapper.append(content);
    content = wrapper;
    outer = outer.parentElement;
  }
  return content;
}

/** 折り返した行も数えられるよう、1 行ずつ別の要素に入れた写しで測る */
function lineRects(pre: Element, code: Element, lines: string[]): Extent[] {
  const probe = pre.cloneNode() as HTMLElement;
  probe.append(
    ...lines.map((line) => {
      const row = document.createElement('div');
      const content = code.cloneNode() as Element;
      content.textContent = line || '\u200b';
      row.append(content);
      return row;
    }),
  );
  pre.after(probe);
  const offset = pre.getBoundingClientRect().top - probe.getBoundingClientRect().top;
  const rects = [...probe.children].map((row) => {
    const { top, bottom } = row.getBoundingClientRect();
    return { top: top + offset, bottom: bottom + offset };
  });
  probe.remove();
  return rects;
}

/** 文字の番号を、その文字のある場所にする */
function positionAt(root: Element, index: number): [Node, number] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let left = index;
  while (walker.nextNode()) {
    const { length } = walker.currentNode as Text;
    if (left < length) return [walker.currentNode, left];
    left -= length;
  }
  return [root, root.childNodes.length];
}
