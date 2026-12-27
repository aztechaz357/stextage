import type { Memo } from '../core/ink.ts';

// @trace SPEC-POINT-028 SPEC-POINT-029
/** 面の上の文字 1 つ。大きさと位置は、ページの中での長さ */
export function drawMemo(
  memo: Memo,
  page: { rect: { x: number; y: number }; scale: number } | undefined,
): HTMLElement {
  const element = document.createElement('div');
  element.className = 'memo';
  element.append(document.createElement('span'));
  setText(element, memo.text);
  styleMemo(element, memo);
  if (page) {
    const { rect, scale } = page;
    const [x, y] = [rect.x + memo.x * scale, rect.y + memo.y * scale];
    element.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }
  return element;
}

export function styleMemo(element: HTMLElement, { color, size }: Memo): void {
  element.dataset.color = color;
  element.style.fontSize = `${size}px`;
}

function setText(element: HTMLElement, text: string): void {
  const span = element.querySelector('span');
  if (span) span.textContent = text;
}

export interface MemoEditor {
  text(): string;
  close(): void;
}

/** 文字を打てるようにする。入力欄は文字の上に重ね、打った分だけ札を広げる */
export function editMemo(element: HTMLElement, done: () => void): MemoEditor {
  const area = document.createElement('textarea');
  area.value = element.querySelector('span')?.textContent ?? '';
  area.spellcheck = false;
  // 最後が改行でも、その行の高さを取る
  const fit = () => setText(element, `${area.value}\u200b`);
  fit();
  area.addEventListener('input', fit);
  area.addEventListener('keydown', (event) => {
    // 発表のキーの操作に渡さない
    event.stopPropagation();
    // 変換をやめる Esc では、終わりにしない
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    done();
  });
  // 欄の中のクリックは、文字の位置を選ぶのに使う
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'click'])
    area.addEventListener(type, (event) => event.stopPropagation());
  area.addEventListener('blur', done);
  element.append(area);
  area.focus({ preventScroll: true });
  return {
    text: () => area.value.trimEnd(),
    close() {
      area.removeEventListener('blur', done);
      area.remove();
    },
  };
}
