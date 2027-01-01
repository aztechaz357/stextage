import type {
  GameReviewSummary,
  ReviewDelta,
  ReviewPathItem,
  ReviewScene,
} from '../core/game-review.ts';
import type { GameReviewLabels } from './deck.ts';

const NUMBER_FORMAT = new Intl.NumberFormat('en-US');

const formatSigned = (value: number) =>
  value > 0 ? `+${NUMBER_FORMAT.format(value)}` : value < 0 ? NUMBER_FORMAT.format(value) : '±0';

// @trace SPEC-GAME-042 SPEC-GAME-043 SPEC-GAME-044
/** 終了したゲームの最終経路・やり直した道・数値変化をモーダルダイアログで表示する */
export function openGameReview(
  host: HTMLElement,
  summary: GameReviewSummary,
  labels: GameReviewLabels,
  lang?: string,
): HTMLDialogElement {
  host.querySelector('.game-review-dialog')?.remove();
  const dialog = document.createElement('dialog');
  dialog.className = 'game-review-dialog';
  dialog.setAttribute('aria-labelledby', 'game-review-title');
  if (lang) dialog.lang = lang;
  dialog.onkeydown = (event) => event.stopPropagation();
  dialog.onclose = () => dialog.remove();

  const header = el('header');
  const title = el('h2', labels.title, 'game-review-title');
  title.id = 'game-review-title';
  title.tabIndex = -1;
  title.autofocus = true;
  const close = el('button', labels.close);
  close.type = 'button';
  close.className = 'game-review-close';
  close.onclick = () => dialog.close();
  header.append(title, close);

  const body = el('div', undefined, 'game-review-body');
  body.append(renderOutcome(summary, labels));
  if (summary.values.length > 0) body.append(renderValues(summary, labels));
  body.append(renderFinalPath(summary, labels));
  if (summary.retried.length > 0) body.append(renderRetried(summary, labels));

  dialog.append(header, body);
  host.append(dialog);
  dialog.showModal();
  return dialog;
}

function renderOutcome(summary: GameReviewSummary, labels: GameReviewLabels): HTMLElement {
  const section = el('section', undefined, 'game-review-outcome');
  const heading = el('h3', labels.ending);
  const endingRow = el('div', undefined, 'game-review-ending');
  const kind = el('span', labels.kinds[summary.ending.kind ?? 'normal'], 'game-review-kind');
  kind.dataset.kind = summary.ending.kind ?? 'normal';
  endingRow.append(kind, el('strong', summary.ending.title));

  const stats = el('div', undefined, 'game-review-stats');
  stats.append(statBadge(labels.stats.answers, summary.answerCount));
  if (summary.retryCount > 0) stats.append(statBadge(labels.stats.retries, summary.retryCount));
  if (summary.backCount > 0) stats.append(statBadge(labels.stats.backs, summary.backCount));
  if (summary.directJumpCount > 0)
    stats.append(statBadge(labels.stats.directs, summary.directJumpCount));

  section.append(heading, endingRow, stats);
  return section;
}

function renderValues(summary: GameReviewSummary, labels: GameReviewLabels): HTMLElement {
  const section = el('section', undefined, 'game-review-values');
  section.append(el('h3', labels.values));
  const table = el('table');
  const thead = el('thead');
  const headRow = el('tr');
  for (const text of [labels.valueName, labels.initial, labels.final, labels.change])
    headRow.append(el('th', text));
  thead.append(headRow);
  const tbody = el('tbody');
  for (const row of summary.values) {
    const tr = el('tr');
    const name = el('th', row.name);
    name.scope = 'row';
    const initial = el('td', NUMBER_FORMAT.format(row.initial));
    const final = el('td', NUMBER_FORMAT.format(row.final));
    const change = el('td', formatSigned(row.delta));
    change.dataset.sign = row.delta > 0 ? 'plus' : row.delta < 0 ? 'minus' : 'zero';
    tr.append(name, initial, final, change);
    tbody.append(tr);
  }
  table.append(thead, tbody);
  section.append(table);
  if (summary.openingDeltas.length > 0) {
    const opening = el('div', undefined, 'game-review-opening');
    opening.append(el('span', labels.opening), deltaList(summary.openingDeltas));
    section.append(opening);
  }
  return section;
}

function renderFinalPath(summary: GameReviewSummary, labels: GameReviewLabels): HTMLElement {
  const section = el('section', undefined, 'game-review-final');
  section.append(el('h3', labels.finalPath));
  if (summary.finalPath.length === 0) {
    section.append(el('p', labels.noChoices, 'game-review-empty'));
    return section;
  }
  const list = el('ol', undefined, 'game-review-list');
  for (const item of summary.finalPath) list.append(renderPathItem(item, labels, true));
  section.append(list);
  return section;
}

function renderRetried(summary: GameReviewSummary, labels: GameReviewLabels): HTMLElement {
  const section = el('section', undefined, 'game-review-retried');
  section.append(el('h3', labels.retriedPath));
  const note = el('p', labels.undone, 'game-review-undone-note');
  section.append(note);
  const groups = el('ul', undefined, 'game-review-retries');
  for (const group of summary.retried) {
    const item = el('li', undefined, 'game-review-retry');
    const head = el('div', undefined, 'game-review-retry-head');
    const reason = el('span', labels.reasons[group.reason], 'game-review-reason');
    reason.dataset.reason = group.reason;
    head.append(reason);
    if (group.deltas.length > 0) head.append(deltaList(group.deltas));
    const steps = el('ol', undefined, 'game-review-list');
    for (const step of group.items) steps.append(renderPathItem(step, labels, false));
    item.append(head, steps);
    groups.append(item);
  }
  section.append(groups);
  return section;
}

function renderPathItem(
  item: ReviewPathItem,
  labels: GameReviewLabels,
  showStepDeltas: boolean,
): HTMLLIElement {
  const li = el('li');
  if (item.kind === 'direct') {
    li.className = 'game-review-direct';
    const badge = el('span', labels.directJump, 'game-review-reason');
    badge.dataset.reason = 'direct';
    li.append(badge, el('span', `${item.from.title} → ${item.to.title}`));
    return li;
  }
  const main = el('div', undefined, 'game-review-step');
  const route = el('div', undefined, 'game-review-step-route');
  route.append(
    el('span', item.question, 'game-review-question'),
    el('span', ' → ', 'game-review-arrow'),
    el('strong', item.choice, 'game-review-choice'),
    el('span', ' → ', 'game-review-arrow'),
    sceneTag(item.outcome, labels),
  );
  for (const followup of item.followups) {
    route.append(el('span', ' → ', 'game-review-arrow'), sceneTag(followup, labels));
  }
  main.append(route);
  if (showStepDeltas && item.deltas.length > 0) main.append(deltaList(item.deltas));
  li.append(main);
  return li;
}

function sceneTag(scene: ReviewScene, labels: GameReviewLabels): HTMLElement {
  const wrap = el('span', undefined, 'game-review-scene');
  if (scene.kind) {
    const kind = el('span', labels.kinds[scene.kind], 'game-review-kind');
    kind.dataset.kind = scene.kind;
    wrap.append(kind);
  }
  wrap.append(document.createTextNode(scene.title));
  return wrap;
}

function deltaList(deltas: readonly ReviewDelta[]): HTMLElement {
  const list = el('div', undefined, 'game-review-deltas');
  for (const { name, delta } of deltas) {
    const badge = el('span', `${name} ${formatSigned(delta)}`, 'game-review-delta');
    badge.dataset.sign = delta > 0 ? 'plus' : delta < 0 ? 'minus' : 'zero';
    list.append(badge);
  }
  return list;
}

function statBadge(label: string, count: number): HTMLElement {
  const span = el('span', undefined, 'game-review-stat');
  span.append(el('span', label), el('strong', NUMBER_FORMAT.format(count)));
  return span;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
