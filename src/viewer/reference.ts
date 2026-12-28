import type { RenderedDeck } from './deck.ts';

/** 番号と札の間と、画面の端からの間 */
const GAP = 12;

export interface ReferenceCard {
  /** 押した番号の中身を出す。同じ番号をもう一度押したら閉じる */
  toggle(button: HTMLElement): void;
  isOpen(): boolean;
  close(): void;
}

// @trace SPEC-CONTENT-012
/** 脚注か文献を、押した番号のそばに出す札 */
export function createReferenceCard(
  viewport: HTMLElement,
  references: RenderedDeck['references'] = {},
): ReferenceCard {
  const card = document.createElement('aside');
  card.className = 'reference-card';
  card.hidden = true;
  card.setAttribute('role', 'status');
  viewport.append(card);
  let opened: HTMLElement | undefined;

  function close(): void {
    if (!opened) return;
    opened.removeAttribute('aria-expanded');
    opened = undefined;
    card.hidden = true;
  }

  function fill(button: HTMLElement): boolean {
    const ids = button.dataset.reference?.split(' ') ?? [];
    const entries = ids.flatMap((id) => {
      const reference = Object.hasOwn(references, id) ? references[id] : undefined;
      if (!reference) return [];
      const entry = document.createElement('div');
      const label = document.createElement('b');
      const content = document.createElement('div');
      label.textContent = reference.label;
      content.innerHTML = reference.html;
      entry.append(label, content);
      return [entry];
    });
    card.replaceChildren(...entries);
    card.scrollTop = 0;
    return entries.length > 0;
  }

  /** 番号の下に置く。入らなければ上に置く */
  function place(button: HTMLElement): void {
    const at = button.getBoundingClientRect();
    const screen = viewport.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = card;
    const left = at.left - screen.left + at.width / 2 - w / 2;
    // 上付きの番号は行の上の方にあるので、同じ行の文字に重ならない所まで下げる
    const drop = button.closest('sup') ? at.height * 0.7 : 0;
    const below = at.bottom - screen.top + drop + GAP;
    const above = at.top - screen.top - GAP - h;
    const top = below + h + GAP <= screen.height ? below : above;
    card.style.left = `${Math.max(GAP, Math.min(left, screen.width - w - GAP))}px`;
    card.style.top = `${Math.max(GAP, Math.min(top, screen.height - h - GAP))}px`;
  }

  function toggle(button: HTMLElement): void {
    const again = opened === button;
    close();
    if (again || !fill(button)) return;
    card.hidden = false;
    opened = button;
    button.setAttribute('aria-expanded', 'true');
    place(button);
  }

  // 札の中では、文字を選んだりスクロールしたりできるようにし、発表は動かさない
  for (const type of ['pointerdown', 'mousedown', 'wheel', 'touchmove'])
    card.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
  card.addEventListener('click', (event) => {
    event.stopPropagation();
    // 脚注の中の番号は、同じ札の中身を入れ替える
    const inner = (event.target as Element).closest<HTMLElement>('button.reference');
    if (inner && opened && fill(inner)) place(opened);
  });

  return { toggle, isOpen: () => opened !== undefined, close };
}
