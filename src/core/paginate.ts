export interface Extent {
  top: number;
  bottom: number;
  /** ここから新しいページを始めるときに、上に繰り返すものの高さ */
  lead?: number;
}

// @trace SPEC-SCENE-004
/**
 * 縦に並んだブロックを、高さ max に収まるページへ分け、番号の組で返す。
 * 先頭の keepWithNext 個（見出し）は、次のブロックと同じページに置く。
 */
export function paginate(blocks: Extent[], max: number, keepWithNext = 0): number[][] {
  const pages: number[][] = [[]];
  let start = blocks[0]?.top ?? 0;
  for (const [i, block] of blocks.entries()) {
    const page = pages.at(-1);
    if (page?.length && i > keepWithNext && block.bottom - start > max) {
      pages.push([i]);
      start = block.top - (block.lead ?? 0);
    } else {
      page?.push(i);
    }
  }
  return pages;
}
