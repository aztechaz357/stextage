import { hits, type Ink, type InkPoint, moveInk, outline, type Stroke } from '../core/ink.ts';
import type { Rect } from '../core/layout.ts';
import { load, save } from './storage.ts';

// @trace SPEC-POINT-024
/** C キーで切り替える順。白い場面でも、濃い緑の場面でも、どれかは見える */
const COLORS = [
  { name: 'red', value: '#e5342b', en: 'Red', ja: '赤' },
  { name: 'blue', value: '#1e6fe0', en: 'Blue', ja: '青' },
  { name: 'green', value: '#1a9c4b', en: 'Green', ja: '緑' },
  { name: 'yellow', value: '#ffc400', en: 'Yellow', ja: '黄' },
] as const;
/** 引いたときの、画面の上での太さ */
const WIDTHS = [
  { name: 'thin', value: 3, en: 'Thin', ja: '細い' },
  { name: 'medium', value: 6, en: 'Medium', ja: 'ふつう' },
  { name: 'thick', value: 14, en: 'Thick', ja: '太い' },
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

/** 文書を直して作り直すときに、引き継ぐもの */
export interface PenState extends Ink {
  on: boolean;
  erasing: boolean;
}

export interface Pen {
  isOn(): boolean;
  toggle(): void;
  toggleEraser(): void;
  nextColor(): void;
  undo(): void;
  state(): PenState;
  resume(state: PenState): void;
}

interface Point {
  x: number;
  y: number;
}

// @trace SPEC-POINT-022
/**
 * 面の上に線を書く。使っている間は、押す・動かす・クリックを先に受け取り、発表の操作に渡さない。
 * そのため、発表の操作より前に作る
 */
export function createPen(
  viewport: HTMLElement,
  world: HTMLElement,
  pages: InkPage[],
  /** 画面の上の点を、面の上の位置と、いまの倍率にする */
  locate: (event: PointerEvent) => Point & { k: number },
  onToggle: (on: boolean) => void,
): Pen {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('ink');
  world.append(svg);

  let on = false;
  let erasing = false;
  let color = Math.max(
    0,
    COLORS.findIndex(({ name }) => name === load('pen.color')),
  );
  let width = WIDTHS.findIndex(({ name }) => name === load('pen.width'));
  if (width < 0) width = 1;
  let ink: Ink = { strokes: [], past: [] };
  const paths = new Map<Stroke, SVGPathElement>();
  /** 押している間の操作。書いている線か、消しゴムの前の位置と消す前の状態 */
  let action:
    | { id: number; stroke: Stroke }
    | { id: number; at: Point; before: Stroke[] }
    | undefined;
  let penUsed = false;

  const tools = createTools();
  viewport.append(tools.element);

  function draw(stroke: Stroke): SVGPathElement {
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

  /** ink に合わせて、線を足し引きする */
  function render(): void {
    const kept = new Set(ink.strokes);
    for (const [stroke, path] of paths)
      if (!kept.has(stroke)) {
        path.remove();
        paths.delete(stroke);
      }
    for (const stroke of ink.strokes) {
      const path = paths.get(stroke) ?? draw(stroke);
      paths.set(stroke, path);
      svg.append(path);
    }
    tools.update();
  }

  function change(strokes: Stroke[], before = ink.strokes): void {
    ink = { strokes, past: [...ink.past, before].slice(-MAX_UNDO) };
    render();
  }

  function update(): void {
    if (on) viewport.dataset.pen = erasing ? 'eraser' : (COLORS[color]?.name ?? '');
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

  function inkPoint(event: PointerEvent, index: number): InkPoint {
    // 筆圧を測れない機器の値は使わない
    const pressure = event.pointerType === 'pen' ? event.pressure : 0.5;
    return { ...toPage(locate(event), index), pressure };
  }

  // @trace SPEC-POINT-025
  /** from から to まで動かした消しゴムに触れた線を消す */
  function erase(from: Point, to: Point, radius: number): void {
    const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / radius));
    const left = ink.strokes.filter((stroke) => {
      const scale = pages[stroke.index]?.scale ?? 1;
      for (let i = 0; i <= count; i++) {
        const at = {
          x: from.x + ((to.x - from.x) * i) / count,
          y: from.y + ((to.y - from.y) * i) / count,
        };
        if (hits(stroke, toPage(at, stroke.index), radius / scale)) return false;
      }
      return true;
    });
    if (left.length === ink.strokes.length) return;
    ink = { ...ink, strokes: left };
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
    viewport.setPointerCapture(event.pointerId);
    const { x, y, k } = locate(event);
    if (erasing || eraserEnd) {
      action = { id: event.pointerId, at: { x, y }, before: ink.strokes };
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
      width: (WIDTHS[width]?.value ?? 0) / k / page.scale,
      points: [inkPoint(event, index)],
    };
    action = { id: event.pointerId, stroke };
    const path = draw(stroke);
    paths.set(stroke, path);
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
      paths.get(action.stroke)?.setAttribute('d', outline(points, width));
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
      if (done.before !== ink.strokes) change(ink.strokes, done.before);
    } else if (keep) change([...ink.strokes, done.stroke]);
    else render();
  }

  function onClick(event: MouseEvent): void {
    if (!on) return;
    event.preventDefault();
    event.stopImmediatePropagation();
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
    erasing = false;
    save('pen.color', COLORS[color]?.name ?? '');
    update();
  }

  function setWidth(next: number): void {
    width = next;
    erasing = false;
    save('pen.width', WIDTHS[width]?.name ?? '');
    update();
  }

  function toggleEraser(): void {
    if (!on) return;
    erasing = !erasing;
    update();
  }

  function undo(): void {
    const before = ink.past.at(-1);
    if (!on || action || !before) return;
    ink = { strokes: before, past: ink.past.slice(0, -1) };
    render();
  }

  function clear(): void {
    if (!action && ink.strokes.length) change([]);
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
    const widths = WIDTHS.map((item, i) => {
      const button = add(item, 'width', () => setWidth(i));
      button.style.setProperty('--size', `${item.value + 2}px`);
      return button;
    });
    const words = [
      [{ en: 'Eraser', ja: '消しゴム' }, toggleEraser],
      [{ en: 'Undo', ja: '元に戻す' }, undo],
      [{ en: 'Clear all', ja: '全部消す' }, clear],
    ] as const;
    const [eraser, back, all] = words.map(([label, run]) => {
      const button = add(label, 'word', run);
      button.textContent = label[language];
      return button;
    }) as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
    return {
      element,
      update() {
        for (const [i, button] of colors.entries())
          button.ariaPressed = String(!erasing && i === color);
        for (const [i, button] of widths.entries())
          button.ariaPressed = String(!erasing && i === width);
        eraser.ariaPressed = String(erasing);
        back.disabled = ink.past.length === 0;
        all.disabled = ink.strokes.length === 0;
      },
    };
  }

  tools.update();
  return {
    isOn: () => on,
    toggle() {
      finish(true);
      on = !on;
      erasing = false;
      update();
      onToggle(on);
    },
    toggleEraser,
    nextColor: () => setColor((color + 1) % COLORS.length),
    undo,
    state: () => ({ ...ink, on, erasing }),
    resume(state) {
      ink = moveInk(
        state,
        pages.map(({ title }) => title),
      );
      on = state.on;
      erasing = state.erasing;
      render();
      update();
      if (on) onToggle(on);
    },
  };
}
