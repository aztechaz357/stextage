import type { Route } from '../core/flow.ts';
import type { GameNode } from '../core/game.ts';
import { conditionText } from '../core/game-state.ts';
import type { Size } from '../core/layout.ts';

const SVG = 'http://www.w3.org/2000/svg';
const COLORS = ['#ffc400', '#e5342b', '#1e6fe0', '#157f3d', '#ff7ab6'];

/** 選んで進む発表で、通った道を覚え、地図に出す */
export interface Journey {
  nodeOf(scene: string): GameNode | undefined;
  /** 同じ順番の道を並べ直す。通った印は残す */
  place(routes: Route[]): void;
  /** 箱から箱へ進んだ */
  travel(from: string, to: string, retry: boolean, condition?: number, fallback?: boolean): void;
  /** 着いた箱を、見たことにする。演出は、着くたびに出す */
  arrive(scene: string): void;
  /** 箱を離れる */
  leave(): void;
}

function routeLabel(text: string): HTMLElement {
  const label = document.createElement('div');
  label.className = 'route-label';
  label.textContent = text;
  return label;
}

// @trace SPEC-GAME-026
/** フォントに応じて折り返すので、表示と同じ面で測る */
export function measureRouteLabels(
  world: HTMLElement,
  nodes: GameNode[],
  defaultLabel?: string,
): Map<string, Size> {
  const text = new Set(
    nodes.flatMap(({ choices, conditionalNext }) => [
      ...choices.map(({ label }) => label),
      ...(conditionalNext?.map(conditionText) ?? []),
    ]),
  );
  if (defaultLabel && nodes.some((node) => node.conditionalNext?.length)) text.add(defaultLabel);
  text.delete('');
  const labels = [...text].map((label) => [label, routeLabel(label)] as const);
  world.append(...labels.map(([, el]) => el));
  const sizes = new Map(
    labels.map(([label, el]) => [label, { w: el.offsetWidth, h: el.offsetHeight }]),
  );
  for (const [, el] of labels) el.remove();
  return sizes;
}

// @trace SPEC-GAME-005 SPEC-GAME-007 SPEC-GAME-018 SPEC-GAME-035 SPEC-GAME-047
export function createJourney(
  viewport: HTMLElement,
  world: HTMLElement,
  nodes: GameNode[],
  routes: Route[],
  /** 場面と、それを入れている箱 */
  owners: ReadonlyMap<string, string>,
): Journey {
  viewport.dataset.game = '';
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const nodeOf = (scene: string) => byId.get(owners.get(scene) ?? '');
  const parts = (id: string) =>
    [...world.querySelectorAll<HTMLElement>('[data-scene]')].filter(
      (el) => owners.get(el.dataset.scene ?? '') === id,
    );
  for (const { id, kind } of nodes) for (const el of parts(id)) if (kind) el.dataset.kind = kind;

  const lines = document.createElementNS(SVG, 'svg');
  lines.classList.add('routes');
  const drawn = routes.map((route) => {
    const group = document.createElementNS(SVG, 'g');
    group.toggleAttribute('data-back', !!route.retry);
    group.toggleAttribute('data-default', !!route.fallback);
    if (route.condition !== undefined) group.dataset.condition = String(route.condition);
    const path = document.createElementNS(SVG, 'path');
    const tip = document.createElementNS(SVG, 'path');
    tip.classList.add('tip');
    tip.setAttribute('d', 'M 0 0 L -44 -26 L -44 26 Z');
    group.append(path, tip);
    lines.append(group);
    const label = route.label ? routeLabel(route.label) : undefined;
    return { route, group, path, tip, label };
  });
  world.prepend(lines, ...drawn.flatMap(({ label }) => label ?? []));
  place(routes);

  function place(routes: Route[]): void {
    for (const [i, { path, tip, label }] of drawn.entries()) {
      const route = routes[i];
      if (!route) continue;
      path.setAttribute('d', route.path);
      const { x, y, angle } = route.tip;
      tip.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`);
      if (label)
        label.style.transform = `translate(${route.middle.x}px, ${route.middle.y}px) translate(-50%, -50%)`;
    }
  }

  let arrived: string | undefined;
  return {
    nodeOf,
    place,
    travel(from, to, retry, condition, fallback) {
      // 着ききる前に次を選んでも、通った場面として残す
      for (const el of parts(from)) el.setAttribute('data-seen', '');
      const matching = drawn.filter(
        ({ route }) =>
          route.from === from &&
          route.to === to &&
          !!route.retry === retry &&
          route.condition === condition,
      );
      const taken = matching.filter(({ route }) => !!route.fallback === !!fallback);
      // 標準の進行と選び直しが同じ問いへ戻る場合は、矢印を共有する。
      for (const { group, label } of taken.length || !retry || fallback !== undefined
        ? taken
        : matching) {
        group.setAttribute('data-taken', '');
        label?.setAttribute('data-taken', '');
        // 通った道を、通っていない道の上に重ねる
        lines.append(group);
      }
      for (const el of world.querySelectorAll<HTMLElement>('[data-choice]')) {
        const page = el.closest<HTMLElement>('.page')?.dataset.scene ?? '';
        const target = owners.get(el.dataset.choice ?? '');
        if (owners.get(page) === from && target === to) el.setAttribute('data-tried', '');
      }
    },
    arrive(scene) {
      const node = nodeOf(scene);
      if (!node || arrived === node.id) return;
      arrived = node.id;
      for (const el of parts(node.id)) el.setAttribute('data-seen', '');
      if (!node.kind) return;
      viewport.dataset.kind = node.kind;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (node.kind === 'alert') shake(viewport);
      else if (node.kind === 'warn') tilt(viewport);
      else if (node.kind === 'event') announce(viewport);
      else if (node.kind === 'clear') celebrate(viewport);
    },
    leave() {
      arrived = undefined;
      delete viewport.dataset.kind;
    },
  };
}

function shake(viewport: HTMLElement): void {
  viewport.animate(
    { translate: ['0', '-14px 6px', '12px -8px', '-8px -4px', '5px 3px', '0'] },
    { duration: 420, easing: 'ease-out' },
  );
}

/** 傾いてから、少しずつ落ち着く */
function tilt(viewport: HTMLElement): void {
  viewport.animate(
    { rotate: ['0deg', '-1.2deg', '0.8deg', '-0.4deg', '0deg'] },
    { duration: 900, easing: 'ease-in-out' },
  );
}

/** 状況の変化を控えめに知らせる */
function announce(viewport: HTMLElement): void {
  viewport.animate({ translate: ['0', '0 -8px', '0'] }, { duration: 420, easing: 'ease-out' });
}

function celebrate(viewport: HTMLElement): void {
  const layer = document.createElement('div');
  layer.className = 'confetti';
  viewport.append(layer);
  const { clientWidth: w, clientHeight: h } = viewport;
  const falls = Array.from({ length: 70 }, (_, i) => {
    const piece = document.createElement('i');
    piece.style.background = COLORS[i % COLORS.length] ?? '';
    layer.append(piece);
    const x = Math.random() * w;
    const end = `${x + (Math.random() - 0.5) * 240}px ${h + 40}px`;
    return piece.animate(
      { translate: [`${x}px -40px`, end], rotate: ['0deg', `${360 + Math.random() * 720}deg`] },
      {
        duration: 1400 + Math.random() * 1400,
        delay: Math.random() * 400,
        easing: 'cubic-bezier(0.3, 0.2, 0.7, 1)',
        fill: 'both',
      },
    ).finished;
  });
  // 途中で発表を閉じると、動きが取り消される
  void Promise.allSettled(falls).then(() => layer.remove());
}
