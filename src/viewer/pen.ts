import {
  hits,
  type Ink,
  type InkPoint,
  type Mark,
  type Memo,
  moveInk,
  outline,
  type Stroke,
} from '../core/ink.ts';
import type { Rect } from '../core/layout.ts';
import { drawMemo, editMemo, type MemoEditor, styleMemo } from './memo.ts';
import { load, save } from './storage.ts';

// @trace SPEC-POINT-024
/** C キーで切り替える順。白い場面でも、濃い緑の場面でも、どれかは見える */
const COLORS = [
  { name: 'red', value: '#e5342b', en: 'Red', ja: '赤' },
  { name: 'blue', value: '#1e6fe0', en: 'Blue', ja: '青' },
  { name: 'green', value: '#1a9c4b', en: 'Green', ja: '緑' },
  { name: 'yellow', value: '#ffc400', en: 'Yellow', ja: '黄' },
] as const;
// @trace SPEC-POINT-029
/** 書いたときの、画面の上での線の太さと、文字の大きさ */
const SIZES = [
  {
    name: 'thin',
    line: 3,
    text: 18,
    pen: { en: 'Thin', ja: '細い' },
    memo: { en: 'Small', ja: '小さい' },
  },
  {
    name: 'medium',
    line: 6,
    text: 28,
    pen: { en: 'Medium', ja: 'ふつう' },
    memo: { en: 'Medium', ja: 'ふつう' },
  },
  {
    name: 'thick',
    line: 14,
    text: 44,
    pen: { en: 'Thick', ja: '太い' },
    memo: { en: 'Large', ja: '大きい' },
  },
] as const;
/** 消しゴムの半径（画面の上の長さ） */
const ERASER = 8;
/** 元に戻せる回数 */
const MAX_UNDO = 100;
/** ペンの消しゴム側を当てたときの、pointerdown の button */
const ERASER_BUTTON = 5;

/** 線を付ける先のページ。順番は、発表でたどる順 */
export interface InkPage {
  title: string;
  rect: Rect;
  scale: number;
}

/** 使う道具。線・消しゴム・文字 */
type Tool = 'pen' | 'eraser' | 'text';

/** 文書を直して作り直すときに、引き継ぐもの */
export interface PenState extends Ink {
  /** いま書いてあるものを、保存してあるか */
  saved: boolean;
  on: boolean;
  tool: Tool;
}

export interface Pen {
  isOn(): boolean;
  toggle(): void;
  toggleEraser(): void;
  /** 文字を書く道具にする。使っていれば、線に戻す */
  toggleText(): void;
  nextColor(): void;
  undo(): void;
  state(): PenState;
  resume(state: PenState): void;
  place(pages: InkPage[]): void;
  /** 保存してあったものを出す */
  open(marks: Mark[]): void;
}

interface Point {
  x: number;
  y: number;
}

// @trace SPEC-POINT-022
/**
 * 面の上に線と文字を書く。使っている間は、押す・動かす・クリックを先に受け取り、発表の操作に渡さない。
 * そのため、発表の操作より前に作る
 */
export function createPen(
  viewport: HTMLElement,
  world: HTMLElement,
  pages: InkPage[],
  /** 画面の上の点を、面の上の位置と、いまの倍率にする */
  locate: (event: MouseEvent) => Point & { k: number },
  onToggle: (on: boolean) => void,
  /** 書いたものを保存し、できたかを返す。なければ、保存ボタンを出さない */
  onSave?: (marks: Mark[]) => Promise<boolean>,
): Pen {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('ink');
  world.append(svg);

  let on = false;
  let tool: Tool = 'pen';
  let color = Math.max(
    0,
    COLORS.findIndex(({ name }) => name === load('pen.color')),
  );
  let width = SIZES.findIndex(({ name }) => name === load('pen.width'));
  if (width < 0) width = 1;
  let ink: Ink = { marks: [], past: [] };
  /** 最後に保存したもの。ink.marks と同じなら、保存しなくてよい */
  let saved: Mark[] | undefined = ink.marks;
  const drawn = new Map<Mark, SVGPathElement | HTMLElement>();
  /** 押している間の操作。書いている線か、消しゴムの前の位置と消す前の状態 */
  let action:
    | { id: number; stroke: Stroke }
    | { id: number; at: Point; before: Mark[] }
    | undefined;
  /** 打っている文字。before は、直す前の文字 */
  let editing:
    | { memo: Memo; before: Memo | undefined; element: HTMLElement; editor: MemoEditor }
    | undefined;
  /** 打ち終えるためのクリックで、次の文字を作らない */
  let closing = false;
  let penUsed = false;

  const tools = createTools();
  viewport.append(tools.element);

  function draw(mark: Mark): SVGPathElement | HTMLElement {
    return 'text' in mark ? drawMemo(mark, pages[mark.index]) : drawStroke(mark);
  }

  function drawStroke(stroke: Stroke): SVGPathElement {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const page = pages[stroke.index];
    if (page)
      path.setAttribute(
        'transform',
        `translate(${page.rect.x} ${page.rect.y}) scale(${page.scale})`,
      );
    path.style.fill = COLORS.find(({ name }) => name === stroke.color)?.value ?? '';
    path.setAttribute('d', outline(stroke.points, stroke.width));
    return path;
  }

  /** ink に合わせて、線と文字を足し引きする */
  function render(): void {
    const kept = new Set(ink.marks);
    for (const [mark, element] of drawn)
      if (!kept.has(mark)) {
        element.remove();
        drawn.delete(mark);
      }
    for (const mark of ink.marks) {
      const element = drawn.get(mark) ?? draw(mark);
      drawn.set(mark, element);
      ('text' in mark ? world : svg).append(element);
    }
    tools.update();
  }

  function change(marks: Mark[], before = ink.marks): void {
    ink = { marks, past: [...ink.past, before].slice(-MAX_UNDO) };
    render();
  }

  function update(): void {
    if (on) viewport.dataset.pen = tool === 'pen' ? (COLORS[color]?.name ?? '') : tool;
    else delete viewport.dataset.pen;
    tools.update();
  }

  // @trace SPEC-POINT-026
  /** いちばん近いページ。枠の外に書いた線も、近くの場面に付ける */
  function pageAt({ x, y }: Point): number {
    const distances = pages.map(({ rect }) =>
      Math.hypot(
        Math.max(rect.x - x, 0, x - rect.x - rect.w),
        Math.max(rect.y - y, 0, y - rect.y - rect.h),
      ),
    );
    return distances.indexOf(Math.min(...distances));
  }

  function toPage({ x, y }: Point, index: number): Point {
    const { rect, scale } = pages[index] as InkPage;
    return { x: (x - rect.x) / scale, y: (y - rect.y) / scale };
  }

  /** 消しゴムが、線か文字の札に触れるか */
  function touches(mark: Mark, at: Point, radius: number): boolean {
    if (!('text' in mark)) return hits(mark, at, radius);
    const element = drawn.get(mark) as HTMLElement;
    const dx = Math.max(mark.x - at.x, 0, at.x - mark.x - element.offsetWidth);
    const dy = Math.max(mark.y - at.y, 0, at.y - mark.y - element.offsetHeight);
    return Math.hypot(dx, dy) <= radius;
  }

  function inkPoint(event: PointerEvent, index: number): InkPoint {
    // 筆圧を測れない機器の値は使わない
    const pressure = event.pointerType === 'pen' ? event.pressure : 0.5;
    return { ...toPage(locate(event), index), pressure };
  }

  // @trace SPEC-POINT-025
  /** from から to まで動かした消しゴムに触れたものを消す */
  function erase(from: Point, to: Point, radius: number): void {
    const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / radius));
    const left = ink.marks.filter((mark) => {
      const scale = pages[mark.index]?.scale ?? 1;
      for (let i = 0; i <= count; i++) {
        const at = {
          x: from.x + ((to.x - from.x) * i) / count,
          y: from.y + ((to.y - from.y) * i) / count,
        };
        if (touches(mark, toPage(at, mark.index), radius / scale)) return false;
      }
      return true;
    });
    if (left.length === ink.marks.length) return;
    ink = { ...ink, marks: left };
    render();
  }

  function onDown(event: PointerEvent): void {
    if (!on) return;
    if (event.pointerType === 'pen') penUsed = true;
    // ペンを使う人の指や手のひらでは書かない。指では、画面を動かせる
    else if (event.pointerType === 'touch' && penUsed) return;
    const eraserEnd = event.button === ERASER_BUTTON;
    if (event.button !== 0 && !eraserEnd) return;
    event.stopImmediatePropagation();
    if (!event.isPrimary || action) return;
    closing = commit();
    // 文字は、クリックで書く
    if (tool === 'text' && !eraserEnd) return;
    viewport.setPointerCapture(event.pointerId);
    const { x, y, k } = locate(event);
    if (tool === 'eraser' || eraserEnd) {
      action = { id: event.pointerId, at: { x, y }, before: ink.marks };
      erase({ x, y }, { x, y }, ERASER / k);
      return;
    }
    const index = pageAt({ x, y });
    const page = pages[index];
    if (!page) return;
    const stroke: Stroke = {
      index,
      title: page.title,
      color: COLORS[color]?.name ?? '',
      width: (SIZES[width]?.line ?? 0) / k / page.scale,
      points: [inkPoint(event, index)],
    };
    action = { id: event.pointerId, stroke };
    const path = draw(stroke);
    drawn.set(stroke, path);
    svg.append(path);
  }

  function onMove(event: PointerEvent): void {
    if (action?.id !== event.pointerId) return;
    event.stopImmediatePropagation();
    // 画面の描き直しより細かい動きも使い、速く書いても角ばらないようにする
    const events = event.getCoalescedEvents();
    for (const each of events.length ? events : [event]) {
      if ('stroke' in action) action.stroke.points.push(inkPoint(each, action.stroke.index));
      else {
        const { x, y, k } = locate(each);
        erase(action.at, { x, y }, ERASER / k);
        action.at = { x, y };
      }
    }
    if ('stroke' in action) {
      const { points, width } = action.stroke;
      drawn.get(action.stroke)?.setAttribute('d', outline(points, width));
    }
  }

  function onEnd(event: PointerEvent): void {
    if (action?.id !== event.pointerId) return;
    event.stopImmediatePropagation();
    finish(event.type === 'pointerup');
  }

  /** 2 本目の指で拡大を始めたときなど、取り消された線は残さない */
  function finish(keep: boolean): void {
    const done = action;
    action = undefined;
    if (!done) return;
    if ('before' in done) {
      if (done.before !== ink.marks) change(ink.marks, done.before);
    } else if (keep) change([...ink.marks, done.stroke]);
    else render();
  }

  function onClick(event: MouseEvent): void {
    if (!on) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // detail が 0 なら、キーボードでリンクを開いた操作
    if (tool !== 'text' || closing || event.detail === 0) return;
    if (penUsed && event instanceof PointerEvent && event.pointerType === 'touch') return;
    const element = (event.target as Element).closest<HTMLElement>('.memo');
    const [clicked] = [...drawn].find(([, each]) => each === element) ?? [];
    if (clicked && 'text' in clicked) edit(clicked, clicked);
    else writeAt(event);
  }

  // @trace SPEC-POINT-028
  function writeAt(event: MouseEvent): void {
    const { x, y, k } = locate(event);
    const index = pageAt({ x, y });
    const page = pages[index];
    if (!page) return;
    const size = sizeOf(k, page);
    // クリックした所が、1 行目の始まりになるようにする
    const at = toPage({ x, y }, index);
    edit({
      index,
      title: page.title,
      color: COLORS[color]?.name ?? '',
      size,
      text: '',
      x: at.x - size * 0.4,
      y: at.y - size * 0.9,
    });
  }

  const sizeOf = (k: number, page: InkPage) => (SIZES[width]?.text ?? 0) / k / page.scale;

  function edit(memo: Memo, before?: Memo): void {
    const element =
      (before && (drawn.get(before) as HTMLElement)) ?? drawMemo(memo, pages[memo.index]);
    world.append(element);
    editing = { memo: { ...memo }, before, element, editor: editMemo(element, commit) };
    tools.update();
  }

  /** 打っている文字を決める。打っていなければ false */
  function commit(): boolean {
    if (!editing) return false;
    const { memo, before, element, editor } = editing;
    // 入力欄を外すと、もう一度ここへ来る
    editing = undefined;
    const text = editor.text();
    editor.close();
    element.remove();
    if (before) drawn.delete(before);
    const after = text ? [{ ...memo, text }] : [];
    const same =
      before && text === before.text && memo.color === before.color && memo.size === before.size;
    if (same || (!before && !text)) render();
    else if (before) change(ink.marks.flatMap((mark) => (mark === before ? after : [mark])));
    else change([...ink.marks, ...after]);
    return true;
  }

  function onMouseDown(event: MouseEvent): void {
    // Shift を押していても、続けて押しても、文字を選び始めない
    if (on && event.button === 0) event.preventDefault();
  }

  viewport.addEventListener('pointerdown', onDown);
  viewport.addEventListener('pointermove', onMove);
  viewport.addEventListener('pointerup', onEnd);
  viewport.addEventListener('pointercancel', onEnd);
  viewport.addEventListener('click', onClick);
  viewport.addEventListener('mousedown', onMouseDown);

  function setColor(next: number): void {
    color = next;
    if (tool === 'eraser') tool = 'pen';
    save('pen.color', COLORS[color]?.name ?? '');
    // 打っている途中なら、その文字の色も変える
    if (editing) {
      editing.memo.color = COLORS[color]?.name ?? '';
      styleMemo(editing.element, editing.memo);
    }
    update();
  }

  function setWidth(next: number): void {
    width = next;
    if (tool === 'eraser') tool = 'pen';
    save('pen.width', SIZES[width]?.name ?? '');
    const page = editing && pages[editing.memo.index];
    if (editing && page) {
      editing.memo.size = sizeOf(locate(new MouseEvent('click')).k, page);
      styleMemo(editing.element, editing.memo);
    }
    update();
  }

  function choose(next: Tool): void {
    commit();
    tool = tool === next ? 'pen' : next;
    update();
  }

  function toggleEraser(): void {
    if (on) choose('eraser');
  }

  function undo(): void {
    commit();
    const before = ink.past.at(-1);
    if (!on || action || !before) return;
    ink = { marks: before, past: ink.past.slice(0, -1) };
    render();
  }

  function clear(): void {
    commit();
    if (!action && ink.marks.length) change([]);
  }

  // @trace SPEC-POINT-030
  async function keep(): Promise<void> {
    commit();
    const { marks } = ink;
    if (marks === saved || !(await onSave?.(marks))) return;
    saved = marks;
    tools.update();
  }

  // @trace SPEC-POINT-027
  // 書き出したファイルでも使うので、ボタンはここで作る
  function createTools() {
    const language = document.documentElement.lang.startsWith('ja') ? 'ja' : 'en';
    const element = document.createElement('div');
    element.className = 'pen-tools';
    element.role = 'toolbar';
    element.ariaLabel = { en: 'Pen', ja: 'ペン' }[language];
    // ボタンの上では、書いたり動かしたりしない
    for (const type of ['pointerdown', 'mousedown', 'click'])
      element.addEventListener(type, (event) => event.stopPropagation());
    // 色や大きさを選んでも、続けて打てるようにする
    element.addEventListener('mousedown', (event) => {
      if (editing) event.preventDefault();
    });

    const add = (label: { en: string; ja: string }, className: string, action: () => void) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.ariaLabel = label[language];
      button.title = label[language];
      button.onclick = () => {
        // 続けてスペースキーを押したときに、次の場面へ進めるようにする
        button.blur();
        action();
      };
      element.append(button);
      return button;
    };
    const colors = COLORS.map((item, i) => {
      const button = add(item, 'color', () => setColor(i));
      button.style.setProperty('--ink', item.value);
      return button;
    });
    const widths = SIZES.map((item, i) => {
      const button = add(item.pen, 'width', () => setWidth(i));
      button.style.setProperty('--size', `${item.line + 2}px`);
      return button;
    });
    const words = [
      [{ en: 'Text', ja: '文字' }, () => choose('text')],
      [{ en: 'Eraser', ja: '消しゴム' }, toggleEraser],
      [{ en: 'Undo', ja: '元に戻す' }, undo],
      [{ en: 'Clear all', ja: '全部消す' }, clear],
    ] as const;
    const [text, eraser, back, all] = words.map(([label, run]) => {
      const button = add(label, 'word', run);
      button.textContent = label[language];
      return button;
    }) as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
    const store = onSave && add({ en: 'Save', ja: '保存' }, 'word', () => void keep());
    return {
      element,
      update() {
        for (const [i, button] of colors.entries())
          button.ariaPressed = String(tool !== 'eraser' && i === color);
        for (const [i, button] of widths.entries()) {
          const label = SIZES[i]?.[tool === 'text' ? 'memo' : 'pen'][language] ?? '';
          button.ariaLabel = label;
          button.title = label;
          button.ariaPressed = String(tool !== 'eraser' && i === width);
        }
        text.ariaPressed = String(tool === 'text');
        eraser.ariaPressed = String(tool === 'eraser');
        back.disabled = ink.past.length === 0;
        all.disabled = ink.marks.length === 0;
        if (!store) return;
        // 打っている途中の文字も、保存できる
        const done = saved === ink.marks && !editing;
        const label =
          done && ink.marks.length
            ? { en: 'Saved', ja: '保存しました' }
            : { en: 'Save', ja: '保存' };
        store.textContent = label[language];
        store.ariaLabel = label[language];
        store.title = label[language];
        store.disabled = done;
      },
    };
  }

  tools.update();
  return {
    isOn: () => on,
    toggle() {
      finish(true);
      commit();
      on = !on;
      tool = 'pen';
      update();
      onToggle(on);
    },
    toggleEraser,
    toggleText: () => choose('text'),
    nextColor: () => setColor((color + 1) % COLORS.length),
    undo,
    state() {
      // 作り直しても、打っている文字を失わない
      commit();
      return { ...ink, saved: saved === ink.marks, on, tool };
    },
    resume(state) {
      ink = moveInk(
        state,
        pages.map(({ title }) => title),
      );
      saved = state.saved ? ink.marks : undefined;
      on = state.on;
      tool = state.tool;
      render();
      update();
      if (on) onToggle(on);
    },
    place(next) {
      finish(true);
      commit();
      pages = next;
      for (const element of drawn.values()) element.remove();
      drawn.clear();
      render();
    },
    open(marks) {
      const titles = pages.map(({ title }) => title);
      ink = moveInk({ marks, past: [] }, titles);
      saved = ink.marks;
      render();
    },
  };
}
