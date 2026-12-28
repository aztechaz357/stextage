import type { Rect } from '../core/layout.ts';
import { figureRect } from './figure.ts';

/** 囲む印。元の文書で `<!-- box -->` を直前に書いたブロックに付く */
export const BOX = 'data-box';
/** 中身と線の間。ページの上の長さ */
const GAP = 12;

const SVG = 'http://www.w3.org/2000/svg';

export interface BoxLayer {
  /** ブロックを囲む。undefined なら消す。もう囲んでいるブロックなら、描き直さない */
  show(block: Element | undefined): void;
  /** 描いている途中なら、描き終えた形にする */
  finish(): void;
}

// @trace SPEC-POINT-035 SPEC-POINT-036
/** 話している所を囲む四角。文章の位置を変えないよう、ページの外に重ねる */
export function createBox(world: HTMLElement): BoxLayer {
  const svg = document.createElementNS(SVG, 'svg');
  svg.classList.add('box');
  world.append(svg);
  let shown: Element | undefined;
  return {
    show(block) {
      if (block === shown) return;
      shown = block;
      svg.replaceChildren();
      const page = block?.closest<HTMLElement>('.page');
      if (!block || !page) return;
      const { x, y, w, h } = contentRect(block);
      const origin = page.getBoundingClientRect();
      // 画面の上の長さを、ページの上の長さに直す
      const k = origin.width / page.offsetWidth;
      const line = document.createElementNS(SVG, 'rect');
      line.setAttribute('x', String((x - origin.x) / k - GAP));
      line.setAttribute('y', String((y - origin.y) / k - GAP));
      line.setAttribute('width', String(w / k + GAP * 2));
      line.setAttribute('height', String(h / k + GAP * 2));
      line.setAttribute('rx', '10');
      // 大きさによらず、同じ時間で 1 周描く
      line.setAttribute('pathLength', '1');
      svg.style.transform = page.style.transform;
      svg.append(line);
    },
    finish() {
      for (const animation of svg.getAnimations({ subtree: true })) animation.finish();
    },
  };
}

/** 画面の上で、中身が描かれている範囲。ブロックの幅いっぱいにある余白は除く */
function contentRect(block: Element): Rect {
  if (block.matches('.diagram')) return figureRect(block);
  const { left: start, x, y, width: w, height: h } = block.getBoundingClientRect();
  const whole = { x, y, w, h };
  if (block.matches('img, table, pre')) return whole;
  const rects = [...block.querySelectorAll('img, svg, math > *')].map((el) =>
    el.getBoundingClientRect(),
  );
  const texts = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const { currentNode: text } = texts;
    if (!text.textContent?.trim() || text.parentElement?.closest('math')) continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    rects.push(...range.getClientRects());
  }
  const drawn = rects.filter(({ width, height }) => width > 0 && height > 0);
  if (drawn.length === 0) return whole;
  // 一覧の記号や引用の線は、中身より左にある
  const marked = block.matches('ul, ol, blockquote');
  const left = marked ? start : Math.min(...drawn.map((rect) => rect.left));
  const top = Math.min(...drawn.map((rect) => rect.top));
  const right = Math.max(...drawn.map((rect) => rect.right));
  const bottom = Math.max(...drawn.map((rect) => rect.bottom));
  return { x: left, y: top, w: right - left, h: bottom - top };
}
