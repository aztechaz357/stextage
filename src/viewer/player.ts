import { cameraTransform, fitRect, flight, type View } from '../core/camera.ts';
import { type Layout, layoutDeck, type Rect, type SizedScene } from '../core/layout.ts';
import { paginate } from '../core/paginate.ts';
import type { RenderedDeck, RenderedScene } from './deck.ts';

/** 1 ページの高さの上限（player.css の .page の幅と合わせて、およそ 16:9） */
const PAGE_HEIGHT = 540;

export interface Player {
  toggleOverview(): void;
  destroy(): void;
}

export async function startPlayer(host: HTMLElement, deck: RenderedDeck): Promise<Player> {
  const viewport = element('div', 'viewport');
  if (deck.lang) viewport.lang = deck.lang;
  const world = element('div', 'world');
  const counter = element('output', 'counter');
  viewport.append(world, counter);
  // 大きさを測って並べ終わるまでは、見せない
  viewport.style.visibility = 'hidden';
  host.replaceChildren(viewport);

  const pageElements = new Map<string, HTMLElement[]>();
  const sized = await buildPages(deck.scenes, world, pageElements);
  const layout = layoutDeck(sized);
  drawWorld(world, layout, sized, pageElements);

  const size = () => ({ w: viewport.clientWidth, h: viewport.clientHeight });
  let index = 0;
  let overview = false;
  let animation = 0;
  let view = fitRect(target(), size());

  function target(): Rect {
    return overview ? layout.bounds : (layout.stops[index]?.rect ?? layout.bounds);
  }

  function show(next: View): void {
    view = next;
    const { k, x, y } = cameraTransform(view, size());
    world.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
  }

  function updateState(): void {
    viewport.dataset.mode = overview ? 'overview' : 'scene';
    viewport.dataset.stop = String(index);
    counter.textContent = `${index + 1} / ${layout.stops.length}`;
    const stop = layout.stops[index];
    for (const [id, pages] of pageElements)
      for (const [i, page] of pages.entries()) {
        const current = id === stop?.id && i === stop.page;
        page.toggleAttribute('data-current', current);
        // 同じ場面のほかのページは薄くして、いまのページに目が行くようにする
        page.toggleAttribute('data-dim', !overview && id === stop?.id && !current);
      }
  }

  function moveCamera(): void {
    cancelAnimationFrame(animation);
    updateState();
    const to = fitRect(target(), size());
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(to);
      return;
    }
    const { duration, at } = flight(view, to);
    const start = performance.now();
    viewport.dataset.moving = '';
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      show(at(t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2));
      if (t < 1) animation = requestAnimationFrame(step);
      else delete viewport.dataset.moving;
    };
    animation = requestAnimationFrame(step);
  }

  function go(next: number): void {
    const clamped = Math.max(0, Math.min(layout.stops.length - 1, next));
    if (clamped === index && !overview) return;
    index = clamped;
    overview = false;
    moveCamera();
  }

  function toggleOverview(): void {
    overview = !overview;
    moveCamera();
  }

  function onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    const onControl = (event.target as Element | null)?.closest?.('button, a, input, summary');
    if (onControl && (event.key === ' ' || event.key === 'Enter')) return;
    const actions: Record<string, () => void> = {
      ArrowRight: () => go(index + 1),
      ArrowDown: () => go(index + 1),
      PageDown: () => go(index + 1),
      Enter: () => go(index + 1),
      ' ': () => go(index + (event.shiftKey ? -1 : 1)),
      ArrowLeft: () => go(index - 1),
      ArrowUp: () => go(index - 1),
      PageUp: () => go(index - 1),
      Home: () => go(0),
      End: () => go(layout.stops.length - 1),
      o: toggleOverview,
      Escape: toggleOverview,
      f: toggleFullscreen,
    };
    const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat || event.key.startsWith('Arrow')) action();
  }

  function onClick(event: MouseEvent): void {
    if (!overview) return;
    event.preventDefault();
    const hit = (event.target as Element).closest<HTMLElement>('[data-scene]');
    if (!hit) return;
    const { scene, page = '0' } = hit.dataset;
    go(layout.stops.findIndex((s) => s.id === scene && s.page === Number(page)));
  }

  const resize = new ResizeObserver(() => {
    cancelAnimationFrame(animation);
    delete viewport.dataset.moving;
    show(fitRect(target(), size()));
  });
  addEventListener('keydown', onKey);
  viewport.addEventListener('click', onClick);
  resize.observe(viewport);
  updateState();
  show(view);
  viewport.style.visibility = '';

  return {
    toggleOverview,
    destroy() {
      cancelAnimationFrame(animation);
      resize.disconnect();
      removeEventListener('keydown', onKey);
      viewport.remove();
    },
  };
}

export function toggleFullscreen(): void {
  const done = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  // 全画面を許さない環境では、そのままの大きさで続ける
  done.catch(() => {});
}

/** 中身を実際に描いて高さを測り、長い場面をページに分ける */
async function buildPages(
  scenes: RenderedScene[],
  world: HTMLElement,
  pageElements: Map<string, HTMLElement[]>,
): Promise<SizedScene[]> {
  const drafts: { id: string; sections: HTMLElement[] }[] = [];
  const visit = (scene: RenderedScene): SizedScene => {
    const id = String(drafts.length);
    const sections = scene.pages.map((html) => {
      const section = element('section', 'page');
      section.innerHTML = html;
      return section;
    });
    drafts.push({ id, sections });
    world.append(...sections);
    return { id, pages: [], children: scene.children.map(visit) };
  };
  const sized = scenes.map(visit);

  await document.fonts.ready;
  // 読めない画像があっても、残りは表示する
  await Promise.all([...world.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));

  for (const { id, sections } of drafts) pageElements.set(id, sections.flatMap(splitPage));
  const fill = (scene: SizedScene) => {
    scene.pages = (pageElements.get(scene.id) ?? []).map((page) => ({
      w: page.offsetWidth,
      h: page.offsetHeight,
    }));
    scene.children.forEach(fill);
  };
  sized.forEach(fill);
  return sized;
}

function splitPage(section: HTMLElement): HTMLElement[] {
  const blocks = [...section.children];
  const extents = blocks.map((block) => block.getBoundingClientRect());
  const groups = paginate(extents, PAGE_HEIGHT, blocks[0]?.matches('h1,h2,h3,h4,h5,h6') ? 1 : 0);
  const pages = groups.slice(1).map((group) => {
    const page = element('section', 'page');
    page.append(...group.map((i) => blocks[i] as Element));
    return page;
  });
  section.after(...pages);
  return [section, ...pages];
}

function drawWorld(
  world: HTMLElement,
  layout: Layout,
  scenes: SizedScene[],
  pageElements: Map<string, HTMLElement[]>,
): void {
  const frameById = new Map(layout.frames.map((f) => [f.id, f]));
  const hubs = scenes.filter((scene) => scene.children.length > 0);
  const hubIds = new Set(hubs.map((hub) => hub.id));
  const place = (el: HTMLElement, rect: Rect, scale: number) => {
    el.style.transform = `translate(${rect.x}px, ${rect.y}px) scale(${scale})`;
  };

  const frames = layout.frames.map(({ id, depth, rect, scale }) => {
    const frame = element('div', 'frame');
    frame.dataset.scene = id;
    frame.dataset.depth = String(depth % 4);
    frame.classList.toggle('hub', hubIds.has(id));
    frame.style.width = `${rect.w / scale}px`;
    frame.style.height = `${rect.h / scale}px`;
    place(frame, rect, scale);
    return frame;
  });

  for (const { id, page, rect, scale } of layout.pages) {
    const el = pageElements.get(id)?.[page];
    if (!el) continue;
    el.dataset.scene = id;
    el.dataset.page = String(page);
    el.classList.toggle('on-hub', hubIds.has(id));
    place(el, rect, scale);
  }

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('spokes');
  svg.setAttribute('width', String(layout.bounds.w));
  svg.setAttribute('height', String(layout.bounds.h));
  for (const hub of hubs) {
    const from = frameById.get(hub.id)?.rect;
    for (const child of hub.children) {
      const to = frameById.get(child.id)?.rect;
      if (!from || !to) continue;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(from.x + from.w / 2));
      line.setAttribute('y1', String(from.y + from.h / 2));
      line.setAttribute('x2', String(to.x + to.w / 2));
      line.setAttribute('y2', String(to.y + to.h / 2));
      svg.append(line);
    }
  }
  // 線、枠、文字の順に重ねる
  world.prepend(svg, ...frames);
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const el = document.createElement(tag);
  el.className = className;
  return el;
}
