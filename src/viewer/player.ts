import {
  cameraTransform,
  fitRect,
  flight,
  limitsFor,
  panBy,
  type View,
  zoomAt,
} from '../core/camera.ts';
import type { Lines } from '../core/diagram-lines.ts';
import { layoutFlow } from '../core/flow.ts';
import { DEFAULT_GAME_LAYOUT, GAME_LAYOUTS, type GameNode } from '../core/game.ts';
import {
  diffGameValues,
  isTerminalNode,
  type RetriedAttempt,
  type ReviewDelta,
  type ReviewScene,
  summarizeGameReview,
  type TrailStep,
} from '../core/game-review.ts';
import { matchesCondition, matchingCondition } from '../core/game-state.ts';
import type { Mark } from '../core/ink.ts';
import { type Layout, layoutDeck, type Rect, type SizedScene } from '../core/layout.ts';
import { findPlace, findStop, type Place } from '../core/place.ts';
import { parseInk } from '../core/saved.ts';
import { BOX, createBox } from './box.ts';
import type { RenderedDeck, RenderedScene, Spotlight } from './deck.ts';
import { diagramItems, partAt, shadeDiagrams } from './diagram.ts';
import { figureAt, figureRect, viewOfFigure } from './figure.ts';
import { openGameReview } from './game-review.ts';
import { applyEffects, type GameValues } from './game-values.ts';
import { createJourney, measureRouteLabels } from './journey.ts';
import { createLaser } from './laser.ts';
import { linesOf } from './lines.ts';
import { createPen, type PenState } from './pen.ts';
import { createReferenceCard } from './reference.ts';
import { splitBlocks } from './split.ts';

/** 1 ページの高さの上限（player.css の .page の幅と合わせて、およそ 16:9） */
const PAGE_HEIGHT = 540;
/** これより短い動きは、ドラッグではなくクリックとみなす（画面の上の長さ） */
const DRAG_START = 4;
/** 指をこの時間より短く、この長さより長く横へ払ったら、スワイプとみなす */
const SWIPE_TIME = 300;
const SWIPE_DISTANCE = 50;
/** + と - のキーで、1 回に変える倍率 */
const KEY_ZOOM = 1.4;

/** いまの場所。発表者用の窓に出す */
export interface Position {
  index: number;
  total: number;
  title: string;
  note: string;
  /** 次に映すものの題名。最後なら undefined */
  next: string | undefined;
  /** いま話している所の、元の文書での行。全体の表示では undefined */
  lines: Lines | undefined;
}

/** ページの要素とは別に持つもの */
interface Detail {
  title: string;
  note: string;
  line: number;
}

/** 切り替えて使う機能。操作の欄に、使っているかどうかを出す */
export type Mode = 'overview' | 'spotlight' | 'diagram-spotlight' | 'laser' | 'pen';

/** 文書を直して作り直すときに、引き継ぐもの */
export interface PlayerState extends Place {
  normal: boolean | undefined;
  overview: boolean;
  spotlight: Spotlight | undefined;
  step: number;
  laser: boolean;
  pen: PenState;
  /** 同じ進行経路のまま発表を作り直すときだけ引き継ぐ */
  gameProgress?: {
    key: string;
    values: GameValues;
    past: readonly GameVisit[];
    trail: readonly TrailStep[];
    attempts: readonly RetriedAttempt[];
    openingDeltas: readonly ReviewDelta[];
  };
  /** いまのページの、元の文書での最初の行 */
  line: number;
}

interface GameVisit {
  stop: number;
  chosen: boolean;
  values: GameValues;
  trail: readonly TrailStep[];
  attempts: readonly RetriedAttempt[];
  /** この移動自体が選び直しだったか。← で戻すと試行記録も巻き戻す */
  fromRetry?: boolean;
}

export interface Player {
  place(): PlayerState;
  /** 元の文書のその行を含む場面へ移る */
  goToLine(line: number): void;
  advance(direction: 1 | -1): void;
  toggleOverview(): void;
  toggleLaser(): void;
  togglePen(): void;
  toggleSpotlight(kind: Spotlight): void;
  destroy(): void;
}

// @trace SPEC-GAME-012 SPEC-GAME-013
export async function startPlayer(
  host: HTMLElement,
  deck: RenderedDeck,
  onChange?: (position: Position) => void,
  onMode?: (mode: Mode, on: boolean) => void,
  /** 前の発表から引き継ぐもの。用意している間も動かせるので、できてから聞く */
  previous?: () => PlayerState | undefined,
  /** 面の上に書いたものを保存する */
  onSave?: (marks: Mark[]) => Promise<boolean>,
): Promise<Player> {
  const labels = deck.modeLabels;
  let normal = deck.game ? (previous?.()?.normal ?? deck.normal ?? false) : undefined;
  const mount = (state?: () => PlayerState | undefined) =>
    mountPlayer(host, deck, normal, onChange, onMode, state, onSave);
  host.replaceChildren();
  let active = await mount(previous);
  if (!labels || !deck.game) return active;

  // 画面を作り直しても、操作の欄や発表者ノートからは同じ窓を操作できるようにする
  const button = element('button', 'presentation-mode');
  button.type = 'button';
  button.textContent = normal ? labels.toGame : labels.toNormal;
  host.append(button);
  let closed = false;
  button.onclick = async () => {
    button.blur();
    button.disabled = true;
    normal = !normal;
    try {
      const next = await mount(() => active.place());
      if (closed) {
        next.destroy();
        return;
      }
      active.destroy();
      active = next;
      button.textContent = normal ? labels.toGame : labels.toNormal;
    } finally {
      button.disabled = false;
    }
  };
  return {
    place: () => active.place(),
    goToLine: (line) => active.goToLine(line),
    advance: (direction) => active.advance(direction),
    toggleOverview: () => active.toggleOverview(),
    toggleLaser: () => active.toggleLaser(),
    togglePen: () => active.togglePen(),
    toggleSpotlight: (kind) => active.toggleSpotlight(kind),
    destroy() {
      closed = true;
      button.remove();
      active.destroy();
    },
  };
}

// @trace SPEC-GAME-012 SPEC-GAME-013
async function mountPlayer(
  host: HTMLElement,
  deck: RenderedDeck,
  normal: boolean | undefined,
  onChange?: (position: Position) => void,
  onMode?: (mode: Mode, on: boolean) => void,
  previous?: () => PlayerState | undefined,
  onSave?: (marks: Mark[]) => Promise<boolean>,
): Promise<Player> {
  const viewport = element('div', 'viewport');
  if (deck.lang) viewport.lang = deck.lang;
  const world = element('div', 'world');
  const counter = element('output', 'counter');
  viewport.append(world, counter);
  const game = normal ? undefined : deck.game;
  const initial = game?.[0]?.initialState;
  const panel = initial?.length
    ? createGameState(initial, deck.gameStateLabel, deck.lang)
    : undefined;
  const stage = panel ? element('div', 'game-stage') : viewport;
  if (panel) stage.append(viewport, panel.root);
  // 大きさを測って並べ終わるまでは、見せない
  stage.style.visibility = 'hidden';
  host.append(stage);

  const pageElements = new Map<string, HTMLElement[]>();
  /** ノートは聞く人の画面に入れないよう、要素とは別に持つ */
  const details = new Map<HTMLElement, Detail>();
  const sized = await buildPages(deck.scenes, world, pageElements, details, normal);
  let gameLayout = deck.gameLayout ?? DEFAULT_GAME_LAYOUT;
  const defaultRouteLabel = deck.defaultRouteLabel;
  const labelSizes = game && measureRouteLabels(world, game, defaultRouteLabel);
  const flow = game && layoutFlow(sized, game, gameLayout, labelSizes, defaultRouteLabel);
  let layout: Layout = flow ?? layoutDeck(sized);
  const placeWorld = drawWorld(world, layout, sized, pageElements, flow !== undefined);
  const journey =
    game && flow && createJourney(viewport, world, game, flow.routes, ownersOf(sized, game));
  const nodeAt = (stop: number) => journey?.nodeOf(layout.stops[stop]?.id ?? '');
  const progressKey =
    journey && JSON.stringify([game, layout.stops.map(({ id, page }) => [id, page])]);
  let values: GameValues = new Map(initial?.map(({ name, value }) => [name, value]));
  let activeTrail: TrailStep[] = [];
  let attempts: RetriedAttempt[] = [];
  let openingDeltas: ReviewDelta[] = [];
  const overviewControls =
    journey && (deck.gameLayoutLabels || deck.reviewLabels)
      ? element('div', 'game-overview-controls')
      : undefined;
  const reviewButton =
    journey && deck.reviewLabels ? element('button', 'game-review-open') : undefined;
  if (reviewButton && deck.reviewLabels) {
    reviewButton.type = 'button';
    reviewButton.textContent = deck.reviewLabels.open;
    reviewButton.hidden = true;
    reviewButton.addEventListener('click', () => {
      reviewButton.blur();
      openReview();
    });
  }
  const layoutMenu = journey && deck.gameLayoutLabels && createLayoutMenu(deck.gameLayoutLabels);
  if (layoutMenu) {
    layoutMenu.value = gameLayout;
    layoutMenu.addEventListener('change', changeGameLayout);
  }
  if (overviewControls) {
    overviewControls.hidden = true;
    if (reviewButton) overviewControls.append(reviewButton);
    if (layoutMenu) overviewControls.append(layoutMenu);
    host.append(overviewControls);
  }
  /** 選んで進む発表で、前に見ていた場面。← で戻る */
  // 地図から問いを開いただけでは、@retry の戻り先にしない。
  let past: GameVisit[] = [];
  const lastChoice = () => past.findLast((entry) => entry.chosen)?.stop;
  /** キーで選びかけている選択肢 */
  let picked: number | undefined;

  const box = createBox(world);
  const card = createReferenceCard(viewport, deck.references);
  const laser = createLaser(viewport, (on) => onMode?.('laser', on));
  const size = () => ({ w: viewport.clientWidth, h: viewport.clientHeight });
  const inkPages = () =>
    layout.stops.map(({ id, page, rect }, stop) => ({
      title: detailOf(stop)?.title ?? '',
      rect,
      scale: layout.pages.find((p) => p.id === id && p.page === page)?.scale ?? 1,
    }));
  const pen = createPen(
    viewport,
    world,
    inkPages(),
    (event) => {
      const { k, x, y } = cameraTransform(view, size());
      return { x: (event.clientX - x) / k, y: (event.clientY - y) / k, k };
    },
    (on) => onMode?.('pen', on),
    onSave,
  );
  let index = 0;
  let overview = false;
  /**
   * 使っている強調。使う間は、ページの中の項目 step を濃く見せる。
   * 使わない間の step は、いくつ目の囲みを出しているか。0 なら、まだ出していない
   */
  let spotlight = deck.spotlight;
  let step = 0;
  /** クリックで選んだ矢印。順番には入れず、次に進むと外れる */
  let arrow: Element | undefined;
  /** 順番から外れて、自由に動かしているか */
  let free = false;
  /** クリックして寄っている図表 */
  let figure: Element | undefined;
  /** 図表に寄ったときに映す範囲。画面の大きさで変わる */
  let figureView = (): View | undefined => undefined;
  resume(previous?.());
  panel?.show(values);
  let animation = 0;
  let view = fitRect(target(), size());
  /** 動いている途中なら、その行き先 */
  let goal = view;

  // @trace SPEC-PLACE-002
  function resume(state: PlayerState | undefined): void {
    const progress = state?.gameProgress;
    if (progress && progress.key === progressKey) {
      values = progress.values;
      past = [...progress.past];
      activeTrail = [...progress.trail];
      attempts = [...progress.attempts];
      openingDeltas = [...progress.openingDeltas];
    } else {
      const before = values;
      values = applyEffects(values, nodeAt(0)?.effects);
      openingDeltas = diffGameValues(initial, before, values);
    }
    if (!state) {
      if (deck.ink) pen.open(parseInk(deck.ink));
      return;
    }
    spotlight = state.spotlight;
    // モードの切り替えでは場所と進行だけをリセットし、ペンや強調は引き継ぐ
    if (normal === undefined || state.normal === undefined || normal === state.normal) {
      const titles = layout.stops.map((_, stop) => detailOf(stop)?.title ?? '');
      index = findPlace(titles, state);
      overview = state.overview;
      step = Math.max(0, Math.min(state.step, stepsOf(index) - 1));
    }
    if (state.laser) laser.toggle();
    pen.resume(state.pen);
  }

  function target(): Rect {
    return overview ? layout.bounds : (layout.stops[index]?.rect ?? layout.bounds);
  }

  function show(next: View): void {
    card.close();
    view = next;
    const { k, x, y } = cameraTransform(view, size());
    world.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
  }

  function pageOf(stop: number): HTMLElement | undefined {
    const { id, page } = layout.stops[stop] ?? {};
    return pageElements.get(id ?? '')?.[page ?? 0];
  }

  function detailOf(stop: number) {
    const page = pageOf(stop);
    return page && details.get(page);
  }

  function sceneRefOf(stop: number): ReviewScene {
    const sceneId = layout.stops[stop]?.id ?? '';
    const node = nodeAt(stop);
    const firstPage = pageElements.get(sceneId)?.[0];
    const title = (firstPage && details.get(firstPage)?.title) ?? detailOf(stop)?.title ?? '';
    return {
      id: node?.id ?? sceneId,
      title,
      ...(node?.kind && { kind: node.kind }),
    };
  }

  // @trace SPEC-GAME-042 SPEC-GAME-043 SPEC-GAME-044
  function openReview(): void {
    if (!journey || !deck.reviewLabels) return;
    const summary = summarizeGameReview(
      sceneRefOf(index),
      initial,
      openingDeltas,
      values,
      activeTrail,
      attempts,
    );
    openGameReview(host, summary, deck.reviewLabels, deck.lang);
  }

  function notify(): void {
    onChange?.({
      index,
      total: layout.stops.length,
      title: detailOf(index)?.title ?? '',
      note: detailOf(index)?.note ?? '',
      next: journey ? nextTitle() : detailOf(index + 1)?.title,
      lines: linesNow(),
    });
  }

  // @trace SPEC-PLACE-017 SPEC-PLACE-018
  /** 寄っている図表か、強調している項目か、囲んでいる所の行。どちらもなければ、いまのページの行 */
  function linesNow(): Lines | undefined {
    const page = pageOf(index);
    if (overview || !page) return;
    const item = free ? undefined : (arrow ?? itemsOf(index)[step] ?? boxNow());
    return linesOf(figure ?? item ?? page) ?? linesOf(page);
  }

  /** ページの中の、強調する単位 */
  function itemsOf(stop: number): Element[] {
    const element = pageOf(stop);
    if (!element || !spotlight) return [];
    return spotlight === 'text' ? textItems(element) : diagramItems(element);
  }

  function boxesOf(stop: number): Element[] {
    return [...(pageOf(stop)?.querySelectorAll(`:scope > [${BOX}]`) ?? [])];
  }

  // @trace SPEC-POINT-035 SPEC-POINT-037
  /** ページの中で進める数。強調する項目がなければ、何も囲まない所から、囲みを順にたどる */
  function stepsOf(stop: number): number {
    return itemsOf(stop).length || boxesOf(stop).length + 1;
  }

  // @trace SPEC-POINT-035 SPEC-POINT-037 SPEC-POINT-038
  /** いま囲む所。強調を使っていれば、いまの項目に印があるときだけ囲む */
  function boxNow(): Element | undefined {
    if (overview || free) return;
    const items = itemsOf(index);
    if (items.length > 0) return items[step]?.closest(`[${BOX}]`) ?? undefined;
    return boxesOf(index)[step - 1];
  }

  // @trace SPEC-POINT-007 SPEC-POINT-008
  function shade(): void {
    for (const el of world.querySelectorAll('[data-shade]')) el.removeAttribute('data-shade');
    if (!spotlight || overview || free) return;
    const items = itemsOf(index);
    const page = pageOf(index);
    if (spotlight === 'diagram' && page) shadeDiagrams(page, arrow ?? items[step]);
    else for (const [i, item] of items.entries()) item.toggleAttribute('data-shade', i !== step);
  }

  // @trace SPEC-MOVE-004 SPEC-GAME-038 SPEC-GAME-039
  function updateState(): void {
    card.close();
    if (overview || free) journey?.leave();
    updateChoices();
    showPicked();
    viewport.dataset.mode = overview ? 'overview' : 'scene';
    if (overviewControls) overviewControls.hidden = !overview;
    if (layoutMenu) layoutMenu.hidden = !overview;
    if (reviewButton) reviewButton.hidden = !overview || !isTerminalNode(nodeAt(index));
    viewport.toggleAttribute('data-free', free);
    viewport.dataset.stop = String(index);
    const node = nodeAt(index);
    const condition = matchingCondition(node?.conditionalNext, values);
    const destination = node?.conditionalNext?.[condition]?.to;
    const hasHistory = lastChoice() !== undefined;
    const retry = destination === '@retry' || (!destination && node?.nextMode === 'retry');
    const choices = choicesOf(index);
    viewport.toggleAttribute('data-no-question', !!journey && retry && !hasHistory);
    viewport.toggleAttribute('data-conditional-proceed', !!destination && (!retry || hasHistory));
    viewport.toggleAttribute(
      'data-no-choices',
      !!journey && !overview && choices.length > 0 && !choices.some(isChoiceAvailable),
    );
    viewport.toggleAttribute('data-has-back', !!journey && past.length > 0);
    viewport.dataset.spotlight = spotlight ?? '';
    shade();
    box.show(boxNow());
    notify();
    onMode?.('overview', overview);
    onMode?.('spotlight', spotlight === 'text');
    onMode?.('diagram-spotlight', spotlight === 'diagram');
    counter.textContent = `${index + 1} / ${layout.stops.length}`;
    panel?.show(values);
    const stop = layout.stops[index];
    for (const [id, pages] of pageElements)
      for (const [i, page] of pages.entries()) {
        const current = id === stop?.id && i === stop.page;
        page.toggleAttribute('data-current', current);
        // 同じ場面のほかのページは薄くして、いまのページに目が行くようにする
        page.toggleAttribute('data-dim', !overview && !free && id === stop?.id && !current);
      }
  }

  function stopMoving(): void {
    cancelAnimationFrame(animation);
    delete viewport.dataset.moving;
  }

  // @trace SPEC-MOVE-002 SPEC-MOVE-005
  function animate(to: View, duration: number, at: (t: number) => View): void {
    stopMoving();
    goal = to;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(to);
      arrive();
      return;
    }
    const start = performance.now();
    viewport.dataset.moving = '';
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      show(at(t));
      if (t < 1) animation = requestAnimationFrame(step);
      else {
        delete viewport.dataset.moving;
        arrive();
      }
    };
    animation = requestAnimationFrame(step);
  }

  // @trace SPEC-MOVE-001 SPEC-MOVE-009
  /** いまの場面（か全体）へ移る */
  function moveCamera(): void {
    free = false;
    leaveFigure();
    updateState();
    const to = fitRect(target(), size());
    const { duration, at } = flight(view, to);
    animate(to, duration, (t) => at(ease(t)));
  }

  function leaveFigure(): void {
    figure?.removeAttribute('data-zoomed');
    figure = undefined;
  }

  // @trace SPEC-CONTENT-014 SPEC-CONTENT-015
  /** 図表に寄る。寄っている図表なら、場面に戻る */
  function toggleFigure(next: Element): void {
    if (next === figure) {
      moveCamera();
      return;
    }
    // 自由に動かしている間は、ほかの場面の図表にも寄れる
    const { scene, page = '0' } = next.closest<HTMLElement>('.page')?.dataset ?? {};
    const stop = layout.stops.findIndex((s) => s.id === scene && s.page === Number(page));
    const rect = layout.stops[stop]?.rect;
    if (!rect || (stop !== index && !free)) return;
    const { k, x, y } = cameraTransform(view, size());
    const screen = viewport.getBoundingClientRect();
    const at = figureRect(next);
    const area = {
      x: (at.x - screen.x - x) / k,
      y: (at.y - screen.y - y) / k,
      w: at.w / k,
      h: at.h / k,
    };
    const fit = () => viewOfFigure(area, rect, size());
    const to = fit();
    if (!to) return;
    if (stop !== index) {
      index = stop;
      step = 0;
      arrow = undefined;
    }
    leaveFigure();
    figure = next;
    figureView = fit;
    figure.setAttribute('data-zoomed', '');
    free = true;
    updateState();
    const { duration, at: viewAt } = flight(view, to);
    animate(to, duration, (t) => viewAt(ease(t)));
  }

  function leaveOrder(): void {
    // 場面へ移っている途中なら、そこで止めて、いま見えている所から始める
    if (free) return;
    goal = view;
    free = true;
    updateState();
  }

  const limits = () =>
    limitsFor(
      layout.bounds,
      layout.stops.map((stop) => stop.rect),
      size(),
    );

  // @trace SPEC-MOVE-008
  function zoom(factor: number, at?: { x: number; y: number }): void {
    leaveOrder();
    const { w, h } = size();
    const from = view;
    const to = zoomAt(goal, factor, at ?? { x: w / 2, y: h / 2 }, { w, h }, limits());
    // 行き先まで直線で変えれば、途中でもマウスの下の場所は動かない
    animate(to, 140, (t) => ({
      cx: from.cx + (to.cx - from.cx) * t,
      cy: from.cy + (to.cy - from.cy) * t,
      w: from.w + (to.w - from.w) * t,
    }));
  }

  // @trace SPEC-MOVE-007
  function pan(dx: number, dy: number): void {
    leaveOrder();
    stopMoving();
    goal = panBy(view, dx, dy, size(), limits());
    show(goal);
  }

  // @trace SPEC-MOVE-003 SPEC-GAME-031 SPEC-GAME-041
  function go(
    next: number,
    nextStep = 0,
    action: 'direct' | 'move' | 'choice' | 'retry' | 'back' = 'direct',
    meta?: { choiceLabel?: string; retrySource?: 'retry' | 'at-retry' },
  ): void {
    const clamped = Math.max(0, Math.min(layout.stops.length - 1, next));
    const retry =
      action === 'retry' && past.findLast((entry) => entry.chosen && entry.stop === clamped);
    if (clamped === index && !overview && !free && !retry && action !== 'back') return;
    if (action !== 'back' && (clamped !== index || retry)) {
      past.push({
        stop: index,
        chosen: action === 'choice',
        values,
        trail: [...activeTrail],
        attempts: [...attempts],
        ...(retry && { fromRetry: true }),
      });
    }
    const previousIndex = index;
    const previousNode = nodeAt(index);
    const fromScene = sceneRefOf(index);
    if (retry) {
      const discarded = activeTrail.slice(retry.trail.length);
      values = retry.values;
      activeTrail = [...retry.trail];
      if (discarded.some((entry) => entry.action === 'choice')) {
        attempts.push({ reason: meta?.retrySource ?? 'retry', steps: discarded });
      }
    }
    if (clamped !== index) {
      picked = undefined;
      const destination = nodeAt(clamped);
      if (destination !== previousNode) {
        journey?.leave();
        const beforeValues = values;
        if (action === 'move' || action === 'choice')
          values = applyEffects(values, destination?.effects);
        if (journey) {
          const toScene = sceneRefOf(clamped);
          const deltas = diffGameValues(initial, beforeValues, values);
          if (action === 'choice') {
            activeTrail.push({
              action: 'choice',
              from: fromScene,
              choiceLabel: meta?.choiceLabel ?? '',
              to: toScene,
              deltas,
            });
          } else if (action === 'move') {
            activeTrail.push({ action: 'move', from: fromScene, to: toScene, deltas });
          } else if (action === 'direct' && clamped !== previousIndex) {
            activeTrail.push({ action: 'direct', from: fromScene, to: toScene });
          }
        }
      }
      step = nextStep;
      arrow = undefined;
    }
    index = clamped;
    overview = false;
    moveCamera();
  }

  // @trace SPEC-GAME-041
  function goBack(): void {
    const before = past.pop();
    if (before === undefined) return;
    const discarded = activeTrail.slice(before.trail.length);
    values = before.values;
    activeTrail = [...before.trail];
    if (before.fromRetry) {
      attempts = [...before.attempts];
    } else if (discarded.some((entry) => entry.action === 'choice')) {
      attempts.push({ reason: 'back', steps: discarded });
    }
    go(before.stop, 0, 'back');
  }

  /** 着いた場面の演出を出す */
  function arrive(): void {
    if (!overview && !free) journey?.arrive(layout.stops[index]?.id ?? '');
  }

  const choicesOf = (stop: number) => [
    ...(pageOf(stop)?.querySelectorAll<HTMLElement>('[data-choice]') ?? []),
  ];

  // @trace SPEC-GAME-038
  function isChoiceAvailable(choice: HTMLElement): boolean {
    const page = choice.closest<HTMLElement>('.page')?.dataset.scene ?? '';
    const node = journey?.nodeOf(page);
    const at = Number(choice.dataset.choiceIndex);
    const condition = Number.isInteger(at) ? node?.choices[at]?.condition : undefined;
    return !condition || matchesCondition(condition, values);
  }

  function updateChoices(): void {
    if (!journey) return;
    for (const el of world.querySelectorAll<HTMLElement>('[data-choice]')) {
      const locked = !isChoiceAvailable(el);
      el.toggleAttribute('data-disabled', locked);
      if (locked) el.setAttribute('aria-disabled', 'true');
      else el.removeAttribute('aria-disabled');
      const button = el.querySelector('button');
      if (button) button.disabled = locked;
    }
    if (picked !== undefined) {
      const selected = choicesOf(index)[picked];
      if (!selected || !isChoiceAvailable(selected)) picked = undefined;
    }
  }

  function showPicked(): void {
    for (const el of world.querySelectorAll('[data-picked]')) el.removeAttribute('data-picked');
    if (picked !== undefined) choicesOf(index)[picked]?.setAttribute('data-picked', '');
  }

  function pick(next: number | undefined): void {
    picked = next;
    if (free) moveCamera();
    else updateState();
  }

  /** 場面へ進み、通った道を地図に残す */
  function travel(
    stop: number,
    action: 'move' | 'choice' | 'retry' = 'move',
    condition?: number,
    fallback?: boolean,
    meta?: { choiceLabel?: string; retrySource?: 'retry' | 'at-retry' },
  ): void {
    if (stop < 0) return;
    const [from, to] = [nodeAt(index), nodeAt(stop)];
    if (from && to) journey?.travel(from.id, to.id, action === 'retry', condition, fallback);
    // 押したボタンにフォーカスを残すと、次の Enter でもう一度押される
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    go(stop, 0, action, meta);
  }

  // @trace SPEC-GAME-002 SPEC-GAME-038 SPEC-GAME-041
  function choose(choice: HTMLElement | undefined): boolean {
    if (!choice || overview || !isChoiceAvailable(choice)) return false;
    const choiceLabel = choice.querySelector('button')?.textContent?.trim() ?? '';
    travel(
      layout.stops.findIndex(({ id }) => id === choice.dataset.choice),
      'choice',
      undefined,
      undefined,
      { choiceLabel },
    );
    return true;
  }

  /** 失敗の場面から戻る問い。直前に選んだ問いを優先する */
  function askerOf(id: string): number {
    const asks = (stop: number) =>
      choicesOf(stop).some((el) => journey?.nodeOf(el.dataset.choice ?? '')?.id === id);
    return (
      past.findLast((entry) => asks(entry.stop))?.stop ?? layout.stops.findIndex((_, i) => asks(i))
    );
  }

  /** 選択肢から直接は来ない結末から、選び直す問い。最後に選んだ問いか、前に書いてある問い */
  function questionBefore(): number {
    const asks = (stop: number) => choicesOf(stop).length > 0;
    return (
      past.findLast((entry) => asks(entry.stop))?.stop ??
      layout.stops.findLastIndex((_, i) => i < index && asks(i))
    );
  }

  // @trace SPEC-GAME-016 SPEC-GAME-017 SPEC-GAME-034 SPEC-GAME-041
  /** ノートの予告と実際の移動で、同じ履歴を参照する。 */
  function following():
    | {
        stop: number;
        retry: boolean;
        retrySource?: 'retry' | 'at-retry';
        condition?: number;
        fallback?: boolean;
      }
    | undefined {
    const node = nodeAt(index);
    if (!node) return;
    if (layout.stops[index + 1] && nodeAt(index + 1) === node)
      return { stop: index + 1, retry: false };
    const condition = matchingCondition(node.conditionalNext, values);
    const target = node.conditionalNext?.[condition]?.to;
    if (target === '@retry') {
      const stop = lastChoice();
      if (stop !== undefined) return { stop, retry: true, retrySource: 'at-retry', condition };
    } else if (target !== undefined) {
      const stop = layout.stops.findIndex(({ id }) => id === target);
      if (stop >= 0) return { stop, retry: false, condition };
    }
    const fallback = !!node.conditionalNext?.length;
    if (node.nextMode === 'retry') {
      const stop = lastChoice();
      if (stop !== undefined) return { stop, retry: true, retrySource: 'at-retry', fallback };
    }
    if (node.kind === 'alert' && node.nextMode !== 'fixed') {
      const stop = askerOf(node.id);
      if (stop >= 0) return { stop, retry: true, retrySource: 'retry', fallback };
    }
    const stop = layout.stops.findIndex(({ id }) => id === node.next);
    return stop >= 0 ? { stop, retry: false, fallback } : undefined;
  }

  function nextTitle(): string | undefined {
    const choices = choicesOf(index);
    if (choices.length > 0) {
      const available = choices.filter(isChoiceAvailable);
      return available.length > 0
        ? available.map((el) => el.querySelector('button')?.textContent ?? '').join(' / ')
        : undefined;
    }
    const scene = following();
    return scene && detailOf(scene.stop)?.title;
  }

  // @trace SPEC-GAME-002 SPEC-GAME-003 SPEC-GAME-004 SPEC-GAME-038 SPEC-GAME-039
  /**
   * 選んで進む発表で、次か前へ 1 つ進む。選択肢があれば、順に選びかけるだけで、進むのは決めてから。
   * 前は、書いた順ではなく、直前に見ていた場面
   */
  function advanceGame(direction: 1 | -1): void {
    if (overview) {
      if (direction < 0 || following() || choicesOf(index).length > 0) go(index);
      return;
    }
    const next = step + direction;
    const choices = choicesOf(index);
    const available = choices.flatMap((el, i) => (isChoiceAvailable(el) ? [i] : []));
    if (picked === undefined && next >= 0 && next < stepsOf(index)) {
      goToItem(next);
    } else if (direction < 0 && picked !== undefined) {
      const pos = available.indexOf(picked);
      pick(pos > 0 ? available[pos - 1] : undefined);
    } else if (direction < 0) {
      goBack();
    } else if (choices.length > 0) {
      if (available.length === 0) return;
      const pos = picked === undefined ? -1 : available.indexOf(picked);
      pick(available[(pos + 1) % available.length]);
    } else if (layout.stops[index + 1] && nodeAt(index + 1) === nodeAt(index)) {
      go(index + 1);
    } else {
      leaveScene();
    }
  }

  /** 次の場面へ進む。なければ、通った道の地図を見せる */
  function leaveScene(): void {
    const scene = following();
    if (scene)
      travel(
        scene.stop,
        scene.retry ? 'retry' : 'move',
        scene.condition,
        scene.fallback,
        scene.retrySource ? { retrySource: scene.retrySource } : undefined,
      );
    else toggleOverview();
  }

  /** ページの中の項目へ移るか、項目の順番はそのままで矢印を選ぶ */
  function goToItem(next: number, picked?: Element): void {
    step = next;
    arrow = picked;
    if (free) moveCamera();
    else updateState();
  }

  // @trace SPEC-MOVE-003 SPEC-POINT-006 SPEC-POINT-015 SPEC-POINT-035
  /**
   * 次か前へ 1 つ進む。強調する項目か囲みがあれば、ページの中を先にたどる。
   * 最後の場面の次は全体の表示で、そこから前へ戻ると最後の場面になる
   */
  function advance(direction: 1 | -1): void {
    if (journey) {
      advanceGame(direction);
      return;
    }
    const next = step + direction;
    if (!overview && next >= 0 && next < stepsOf(index)) {
      goToItem(next);
      return;
    }
    if (index === layout.stops.length - 1) {
      if (direction > 0) {
        if (overview && !free) return;
        overview = true;
        moveCamera();
        return;
      }
      if (overview) {
        go(index);
        return;
      }
    }
    const target = index + direction;
    // 前へ戻るときは、前のページの最後の項目か囲みから
    go(target, direction < 0 ? stepsOf(target) - 1 : 0);
  }

  // @trace SPEC-POINT-005 SPEC-POINT-014
  /** 2 つの強調は、同時には使わない */
  function toggleSpotlight(kind: Spotlight): void {
    spotlight = spotlight === kind ? undefined : kind;
    step = 0;
    arrow = undefined;
    updateState();
  }

  // @trace SPEC-MOVE-006
  function toggleOverview(): void {
    overview = !overview;
    moveCamera();
  }

  // @trace SPEC-GAME-028
  function changeGameLayout(): void {
    if (!overview || !game || !journey || !layoutMenu) return;
    const next = GAME_LAYOUTS.find((name) => name === layoutMenu.value);
    if (!next || next === gameLayout) return;
    layoutMenu.blur();
    gameLayout = next;
    const flow = layoutFlow(sized, game, gameLayout, labelSizes, defaultRouteLabel);
    layout = flow;
    placeWorld(flow);
    journey.place(flow.routes);
    pen.place(inkPages());
    moveCamera();
  }

  // @trace SPEC-POINT-022
  /** ペンとレーザーポインターは、同時には使わない */
  function toggleLaser(): void {
    if (pen.isOn()) pen.toggle();
    laser.toggle();
  }

  function togglePen(): void {
    if (laser.isOn()) laser.toggle();
    pen.toggle();
  }

  // @trace SPEC-POINT-028
  function toggleText(): void {
    if (!pen.isOn()) togglePen();
    pen.toggleText();
  }

  function backToOrder(): void {
    if (free) moveCamera();
  }

  function onEscape(): void {
    if (card.isOpen()) card.close();
    else if (pen.isOn()) pen.toggle();
    else if (free) moveCamera();
    else toggleOverview();
  }

  function onKey(event: KeyboardEvent): void {
    if (host.querySelector('dialog[open]')) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && pen.isOn()) {
      event.preventDefault();
      if (!event.shiftKey && !event.altKey) pen.undo();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    const onControl = (event.target as Element | null)?.closest?.('button, a, input, summary');
    if (onControl && (event.key === ' ' || event.key === 'Enter')) return;
    /** 選びかけていれば決め、そうでなければ進む */
    const decide = () => {
      if (picked === undefined || !choose(choicesOf(index)[picked])) advance(1);
    };
    if (/^[1-9]$/.test(event.key) && !event.repeat) {
      choose(choicesOf(index)[Number(event.key) - 1]);
      return;
    }
    const actions: Record<string, () => void> = {
      ArrowRight: () => advance(1),
      ArrowDown: () => advance(1),
      PageDown: () => advance(1),
      Enter: decide,
      ' ': () => (event.shiftKey ? advance(-1) : decide()),
      ArrowLeft: () => advance(-1),
      ArrowUp: () => advance(-1),
      PageUp: () => advance(-1),
      Home: () => go(0),
      End: () => go(layout.stops.length - 1),
      o: toggleOverview,
      Escape: onEscape,
      '0': backToOrder,
      '+': () => zoom(KEY_ZOOM),
      '=': () => zoom(KEY_ZOOM),
      '-': () => zoom(1 / KEY_ZOOM),
      f: toggleFullscreen,
      s: () => toggleSpotlight('text'),
      d: () => toggleSpotlight('diagram'),
      l: toggleLaser,
      w: togglePen,
      c: () => (pen.isOn() ? pen.nextColor() : laser.nextColor()),
      t: toggleText,
      x: pen.toggleEraser,
      z: pen.undo,
    };
    const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat || /^(Arrow.*|[+=-])$/.test(event.key)) action();
  }

  function onWheel(event: WheelEvent): void {
    // ブラウザがページ全体を拡大するのを止める（トラックパッドのピンチも ctrl 付きで届く）
    event.preventDefault();
    const pixels = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 30 : 1);
    const amount = Math.max(-300, Math.min(300, pixels)) * (event.ctrlKey ? 0.01 : 0.002);
    if (amount) zoom(Math.exp(-amount), { x: event.clientX, y: event.clientY });
  }

  let press:
    | { x: number; y: number; dragging: boolean; start: { x: number; y: number; time: number } }
    | undefined;
  /** ドラッグを終えたときに届くクリックを、リンクや場面に渡さない */
  let dragged = false;

  // @trace SPEC-MOVE-007 SPEC-MOVE-011
  function onPointerDown(event: PointerEvent): void {
    dragged = false;
    // Shift を押している間は、文字を選ぶ操作に使う
    if (event.button !== 0 || !event.isPrimary || event.shiftKey) return;
    const [x, y] = [event.clientX, event.clientY];
    press = { x, y, dragging: false, start: { x, y, time: event.timeStamp } };
  }

  function onPointerMove(event: PointerEvent): void {
    if (!press || !event.isPrimary) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (!press.dragging) {
      if (Math.hypot(dx, dy) < DRAG_START) return;
      press.dragging = true;
      dragged = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.dataset.dragging = '';
    }
    press.x = event.clientX;
    press.y = event.clientY;
    pan(dx, dy);
  }

  function onPointerEnd(event: PointerEvent): void {
    if (!event.isPrimary) return;
    const start = press?.dragging ? press.start : undefined;
    press = undefined;
    delete viewport.dataset.dragging;
    if (start && event.type === 'pointerup') swipe(event, start);
  }

  /** ブラウザの機能で、画面ごと拡大しているか */
  const pinched = () => (visualViewport?.scale ?? 1) > 1.01;

  // @trace SPEC-MOVE-015
  /**
   * 1 本の指の動きを、ブラウザのスクロールに使わせない。使わせると、
   * 払った後の慣性が止まるまで、次のタップを Chrome が無視する
   */
  function onTouchMove(event: TouchEvent): void {
    if (event.touches.length === 1 && event.cancelable && !pinched()) event.preventDefault();
  }

  // @trace SPEC-MOVE-015
  /** 指で素早く横へ払ったら、次か前へ進む。ゆっくり動かしたときは、動かした所に止まる */
  function swipe(event: PointerEvent, start: { x: number; y: number; time: number }): void {
    // ブラウザで拡大している間は、見る所を変える動きと区別できない
    if (event.pointerType !== 'touch' || pinched()) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (event.timeStamp - start.time > SWIPE_TIME) return;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2) return;
    advance(dx < 0 ? 1 : -1);
  }

  // @trace SPEC-MOVE-011
  function onMouseDown(event: MouseEvent): void {
    // 1 回目の押し下げで文字を選び始めない。ダブルクリックでは選べる
    if (event.button === 0 && !event.shiftKey && event.detail === 1) {
      event.preventDefault();
      // 上で止めた標準の動きには、フォーカスを移すことも含まれる
      window.focus();
      getSelection()?.removeAllRanges();
    }
  }

  // @trace SPEC-MOVE-006 SPEC-POINT-017 SPEC-POINT-020
  function onClick(event: MouseEvent): void {
    // detail が 0 なら、キーボードでリンクを開いた操作
    const endOfDrag = dragged && event.detail > 0;
    dragged = false;
    if (endOfDrag || overview) event.preventDefault();
    if (endOfDrag) return;
    const clicked = event.target as Element;
    if (!overview) {
      const reference = clicked.closest<HTMLElement>('button.reference');
      if (reference) {
        if (!pen.isOn()) card.toggle(reference);
        return;
      }
      if (card.isOpen()) {
        card.close();
        return;
      }
      if (pen.isOn()) return;
      if (clicked.closest('button.retry')) {
        const { scene } = clicked.closest<HTMLElement>('.page')?.dataset ?? {};
        const node = journey?.nodeOf(scene ?? '');
        if (node) {
          const asker = askerOf(node.id);
          const chosen = node.kind === 'alert' && node.nextMode ? lastChoice() : undefined;
          travel(chosen ?? (asker >= 0 ? asker : questionBefore()), 'retry', undefined, undefined, {
            retrySource: 'retry',
          });
        }
        return;
      }
      if (clicked.closest('button.review')) {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        openReview();
        return;
      }
      if (clicked.closest('button.proceed')) {
        leaveScene();
        return;
      }
      if (clicked.closest('button.back')) {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        goBack();
        return;
      }
      if (clicked.closest('button.open-map')) {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        toggleOverview();
        return;
      }
      const choice = clicked.closest<HTMLElement>('[data-choice]');
      if (choice && !event.shiftKey) {
        choose(choice);
        return;
      }
      const page = pageOf(index);
      const shape = figureAt(clicked);
      if (spotlight !== 'diagram' || !page || (shape && !shape.matches('.diagram'))) {
        // Shift を押している間は、文字を選ぶ操作に使う
        if (shape && !event.shiftKey) toggleFigure(shape);
        return;
      }
      const part = partAt(page, clicked, event.clientX, event.clientY);
      if (!part) return;
      const item = itemsOf(index).indexOf(part);
      if (item >= 0) goToItem(item);
      else goToItem(step, part);
      return;
    }
    const hit = clicked.closest<HTMLElement>('[data-scene]');
    if (!hit) return;
    const { scene, page = '0' } = hit.dataset;
    go(layout.stops.findIndex((s) => s.id === scene && s.page === Number(page)));
  }

  const resize = new ResizeObserver(() => {
    stopMoving();
    if (figure) goal = figureView() ?? goal;
    else if (!free) goal = fitRect(target(), size());
    show(goal);
  });
  addEventListener('keydown', onKey);
  viewport.addEventListener('click', onClick);
  viewport.addEventListener('wheel', onWheel, { passive: false });
  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerEnd);
  viewport.addEventListener('pointercancel', onPointerEnd);
  viewport.addEventListener('touchmove', onTouchMove, { passive: false });
  viewport.addEventListener('mousedown', onMouseDown);
  // リンクや画像を持ち出す、ブラウザのドラッグと重ならないようにする
  viewport.addEventListener('dragstart', (event) => event.preventDefault());
  resize.observe(viewport);
  updateState();
  // 文書を直すたびに、同じ囲みを描き直して見せない
  box.finish();
  show(view);
  stage.style.visibility = '';
  arrive();

  return {
    place: () => ({
      normal,
      index,
      title: detailOf(index)?.title ?? '',
      overview,
      spotlight,
      step,
      laser: laser.isOn(),
      pen: pen.state(),
      ...(progressKey && {
        gameProgress: {
          key: progressKey,
          values,
          past: [...past],
          trail: [...activeTrail],
          attempts: [...attempts],
          openingDeltas: [...openingDeltas],
        },
      }),
      line: detailOf(index)?.line ?? 0,
    }),
    goToLine: (line) =>
      go(
        findStop(
          layout.stops.map((_, stop) => detailOf(stop)?.line ?? 0),
          line,
        ),
      ),
    advance,
    toggleOverview,
    toggleLaser,
    togglePen,
    toggleSpotlight,
    destroy() {
      laser.destroy();
      cancelAnimationFrame(animation);
      resize.disconnect();
      removeEventListener('keydown', onKey);
      host.querySelector('.game-review-dialog')?.remove();
      overviewControls?.remove();
      stage.remove();
    },
  };
}

// @trace SPEC-GAME-032
function createGameState(initial: readonly { name: string }[], label?: string, lang?: string) {
  const root = element('div', 'game-state');
  root.setAttribute('role', 'status');
  if (lang) root.lang = lang;
  if (label) {
    const title = element('div', 'game-state-title');
    title.textContent = label;
    root.append(title);
  }
  const list = document.createElement('dl');
  list.addEventListener('keydown', (event) => event.stopPropagation());
  const entries = initial.map(({ name }) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = name;
    row.append(term, value);
    list.append(row);
    return { name, value };
  });
  root.append(list);
  const format = new Intl.NumberFormat('en-US');
  return {
    root,
    show(values: GameValues): void {
      for (const { name, value } of entries) {
        const text = format.format(values.get(name) ?? 0);
        if (value.textContent !== text) value.textContent = text;
      }
    },
  };
}

function createLayoutMenu({ label, options }: NonNullable<RenderedDeck['gameLayoutLabels']>) {
  const menu = element('select', 'game-layout');
  menu.setAttribute('aria-label', label);
  menu.hidden = true;
  // 矢印キーは、発表を進める代わりにメニューの操作に使う
  menu.addEventListener('keydown', (event) => event.stopPropagation());
  for (const name of GAME_LAYOUTS) {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = options[name];
    menu.append(option);
  }
  return menu;
}

/** 場面と、それを入れている箱。箱の中の小さな場面も含む */
function ownersOf(scenes: SizedScene[], nodes: GameNode[]): Map<string, string> {
  const ids = new Set(nodes.map(({ id }) => id));
  const owners = new Map<string, string>();
  const visit = (scene: SizedScene, parent: string): void => {
    const owner = ids.has(scene.id) ? scene.id : parent;
    owners.set(scene.id, owner);
    for (const child of scene.children) visit(child, owner);
  };
  for (const scene of scenes) visit(scene, scene.id);
  return owners;
}

/** ゆっくり動き始めて、ゆっくり止まる */
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

// @trace SPEC-POINT-006 SPEC-POINT-007
/** 見出しは、いつも濃いままにする。一覧は、いちばん外側の項目ごとに分ける */
function textItems(page: HTMLElement): Element[] {
  return [...page.children].flatMap((block) => {
    if (block.matches('h1,h2,h3,h4,h5,h6')) return [];
    return block.matches('ul,ol') ? [...block.children] : [block];
  });
}

// @trace SPEC-MOVE-012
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
  details: Map<HTMLElement, Detail>,
  normal: boolean | undefined,
): Promise<SizedScene[]> {
  const drafts: { id: string; scene: RenderedScene; sections: HTMLElement[] }[] = [];
  const visit = (scene: RenderedScene): SizedScene => {
    const id = String(drafts.length);
    const sections = scene.pages.map((html) => {
      const section = element('section', 'page');
      section.innerHTML = html;
      if (normal) {
        // 高さを測る前に選択肢を本文に戻す。説明や行番号は残す
        for (const el of section.querySelectorAll('.moves, .game-notice, .choice-condition'))
          el.remove();
        for (const list of section.querySelectorAll('.choices')) {
          list.classList.replace('choices', 'choice-text');
          for (const item of list.children) {
            item.removeAttribute('data-choice');
            item.removeAttribute('data-choice-index');
            const button = item.querySelector('button');
            if (button) button.replaceWith(...button.childNodes);
          }
        }
      }
      return section;
    });
    drafts.push({ id, scene, sections });
    world.append(...sections);
    return { id, pages: [], children: scene.children.map(visit) };
  };
  const sized = scenes.map(visit);

  // 並べて初めて、数式のフォントを読み始める
  world.getBoundingClientRect();
  await document.fonts.ready;
  // 読めない画像があっても、残りは表示する
  await Promise.all([...world.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));

  fitFormulas(world);

  for (const { id, scene, sections } of drafts) {
    // 高さで分けたページには、元のページのノートを付ける
    const pages = sections.flatMap((section, i) =>
      splitPage(section).map((page) => ({
        page,
        note: scene.notes?.[i] ?? '',
        line: scene.lines?.[i] ?? 0,
      })),
    );
    for (const [i, { page, note, line }] of pages.entries())
      details.set(page, { title: i ? `${scene.title} (${i + 1})` : scene.title, note, line });
    pageElements.set(
      id,
      pages.map(({ page }) => page),
    );
  }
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

// @trace SPEC-CONTENT-009
/** ページの幅より広い数式を、文字を小さくして収める */
function fitFormulas(world: HTMLElement): void {
  for (const formula of world.querySelectorAll<HTMLElement>('.formula.display')) {
    // 番号の付いた式は、収まっていても、ページの幅いっぱいの表になっている
    const widths = [...(formula.querySelector('math')?.children ?? [])].map(
      (part) => part.getBoundingClientRect().width,
    );
    const ratio = formula.clientWidth / Math.max(1, ...widths);
    // 端数で収まらないことがないよう、少し余裕を持たせる
    if (ratio < 0.999) formula.style.fontSize = `${ratio * 99}%`;
  }
}

function splitPage(section: HTMLElement): HTMLElement[] {
  const [first = [], ...others] = splitBlocks([...section.children], PAGE_HEIGHT);
  if (others.length === 0) return [section];
  const pages = others.map((blocks) => {
    const page = element('section', 'page');
    page.append(...blocks);
    return page;
  });
  section.replaceChildren(...first);
  section.after(...pages);
  return [section, ...pages];
}

function drawWorld(
  world: HTMLElement,
  layout: Layout,
  scenes: SizedScene[],
  pageElements: Map<string, HTMLElement[]>,
  /** 選んで進む発表の矢印は、ここでは描かない */
  game: boolean,
): (next: Layout) => void {
  const frameById = new Map(layout.frames.map((f) => [f.id, f]));
  const hubs = scenes.filter((scene) => scene.children.length > 0);
  const hubIds = new Set(hubs.map((hub) => hub.id));
  const place = (el: HTMLElement, rect: Rect, scale: number) => {
    el.style.transform = `translate(${rect.x}px, ${rect.y}px) scale(${scale})`;
  };

  const frames = new Map(
    layout.frames.map(({ id, depth }) => {
      const frame = element('div', 'frame');
      frame.dataset.scene = id;
      frame.dataset.depth = String(depth % 4);
      frame.classList.toggle('hub', hubIds.has(id));
      return [id, frame];
    }),
  );

  for (const { id, page } of layout.pages) {
    const el = pageElements.get(id)?.[page];
    if (!el) continue;
    el.dataset.scene = id;
    el.dataset.page = String(page);
    el.classList.toggle('on-hub', hubIds.has(id));
  }

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('spokes');
  svg.setAttribute('width', String(layout.bounds.w));
  svg.setAttribute('height', String(layout.bounds.h));
  for (const hub of game ? [] : hubs) {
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
  world.prepend(svg, ...frames.values());
  placeWorld(layout);
  return placeWorld;

  function placeWorld(next: Layout): void {
    for (const { id, rect, scale } of next.frames) {
      const frame = frames.get(id);
      if (!frame) continue;
      frame.style.width = `${rect.w / scale}px`;
      frame.style.height = `${rect.h / scale}px`;
      place(frame, rect, scale);
    }
    for (const { id, page, rect, scale } of next.pages) {
      const el = pageElements.get(id)?.[page];
      if (el) place(el, rect, scale);
    }
  }
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const el = document.createElement(tag);
  el.className = className;
  return el;
}
