import { authorMap } from '../core/author-map.ts';
import type { Game } from '../core/game.ts';
import { formattedConditionText } from '../core/game-state.ts';
import type { RenderedDeck, RenderedScene } from '../viewer/deck.ts';
import type { Messages } from './messages.ts';

const svgNS = 'http://www.w3.org/2000/svg';
function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  return el;
}

// @trace SPEC-GAME-022 SPEC-GAME-023 SPEC-GAME-024 SPEC-GAME-035 SPEC-GAME-040
export function showMap(
  dialog: HTMLDialogElement,
  game: Game,
  deck: RenderedDeck,
  messages: Messages,
  edit?: (line: number) => void,
) {
  const labels = messages.flow;
  const { cards, paths, width, height, w, h, findings } = authorMap(game);
  const scenes = new Map([...game.nodeByScene].map(([scene, node]) => [node.id, scene]));
  const pages: RenderedScene[] = [];
  function collect(scene: RenderedScene) {
    pages.push(scene);
    scene.children.forEach(collect);
  }
  deck.scenes.forEach(collect);
  const name = (id: string) =>
    scenes.get(id)?.title || labels.line((scenes.get(id)?.lines[0] ?? 0) + 1);
  const notes = findings.filter((f) => f.kind === 'forward').length;
  const header = element('header');
  const title = element('h2', labels.title);
  title.id = 'flow-title';
  title.tabIndex = -1;
  title.autofocus = true;
  const close = element('button', labels.close);
  close.className = 'flow-close';
  close.onclick = () => dialog.close();
  header.append(
    title,
    element('span', findings.length ? labels.counts(findings.length - notes, notes) : labels.ok),
    close,
  );
  const scroll = element('section');
  scroll.setAttribute('aria-label', labels.map);
  const canvas = element('div');
  canvas.className = 'flow-canvas';
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', String(w));
  svg.setAttribute('height', String(h));
  svg.setAttribute('aria-hidden', 'true');
  const marker = document.createElementNS(svgNS, 'marker');
  marker.id = 'flow-tip';
  marker.setAttribute('orient', 'auto');
  marker.setAttribute('refX', '5');
  marker.setAttribute('refY', '3');
  marker.setAttribute('markerWidth', '6');
  marker.setAttribute('markerHeight', '6');
  const tip = document.createElementNS(svgNS, 'path');
  tip.setAttribute('d', 'M0 0 L6 3 L0 6Z');
  tip.setAttribute('fill', 'context-stroke');
  marker.append(tip);
  svg.append(marker);
  canvas.append(svg);
  const captions = {
    fixed: 'next',
    retry: '@retry',
    again: messages.retry,
    sequential: labels.sequential,
    choice: labels.choice,
    fallback: labels.fallback,
    default: messages.defaultRoute,
    conditional: 'next-if',
  };
  const numbers = new Map<string, number>();
  const edges = paths.map((path) => {
    const line = document.createElementNS(svgNS, 'path');
    line.setAttribute('d', path.d);
    line.setAttribute('marker-end', 'url(#flow-tip)');
    if (path.retry) line.setAttribute('stroke-dasharray', '6 4');
    svg.append(line);
    const number = (numbers.get(path.from) ?? 0) + 1;
    if (path.mode === 'choice') numbers.set(path.from, number);
    const condition = path.choiceCondition
      ? ` (${formattedConditionText(path.choiceCondition)})`
      : '';
    const short =
      path.mode === 'choice'
        ? `${number}. ${path.label}${condition}`
        : (path.label ?? captions[path.mode]);
    const text = path.mode === 'choice' ? `${labels.choice} ${short}` : short;
    const badge = element('span', short);
    badge.title = `${text} → ${name(path.to)}`;
    badge.style.left = `${path.x}px`;
    badge.style.top = `${path.y}px`;
    canvas.append(badge);
    return { line, badge, path, text };
  });
  scroll.append(canvas);
  const side = element('aside');
  const detail = element('article');
  detail.setAttribute('aria-live', 'polite');
  const buttons = new Map<string, HTMLButtonElement>();
  const issues = element('ul');
  const select = (id: string, index?: number) => {
    const card = cards.get(id);
    if (!card) return;
    const path = index === undefined ? undefined : findings[index]?.path;
    for (const [key, button] of buttons) {
      button.setAttribute('aria-pressed', String(key === id));
      button.classList.toggle('related', !!path?.some((p) => p.id === key));
    }
    for (const { line, badge, path: edge } of edges) {
      const active = path
        ? path.some((p, i) => p.id === edge.from && path[i + 1]?.id === edge.to)
        : edge.from === id;
      line.classList.toggle('related', active);
      badge.classList.toggle('related', active);
    }
    issues.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(index === i));
    });
    const line = scenes.get(id)?.lines[0] ?? 0;
    detail.replaceChildren(element('strong', `${labels.line(line + 1)} · ${kind(card.node)}`));
    if (edit) {
      const source = element('button', labels.source);
      source.onclick = () => edit(line);
      detail.append(source);
    }
    const scene = pages[Number(id)];
    if (scene) detail.append(content(scene, !card.node.title));
    for (const edge of edges.filter((e) => e.path.from === id)) {
      const { via, to } = edge.path;
      const route = element(
        'button',
        `${[edge.text, via && labels.via(name(via))].filter(Boolean).join(' · ')} → ${name(to)}`,
      );
      route.onclick = () => jump(to);
      detail.append(route);
    }
    detail.scrollTop = 0;
  };
  function jump(id: string, index?: number) {
    select(id, index);
    buttons.get(id)?.scrollIntoView({ block: 'center', inline: 'center' });
  }
  function kind(node: Game['nodes'][number]) {
    return labels.kinds[
      node.kind ?? (node.choices.length ? 'question' : node.title ? 'title' : 'normal')
    ];
  }
  for (const [id, { x, y, node }] of cards) {
    const button = element('button');
    button.className = 'flow-card';
    const reasons = findings
      .filter((f) => f.path.some((p) => p.id === id))
      .map((f) => labels[f.kind]);
    button.append(
      element('small', (reasons.length ? '⚠ ' : '') + kind(node)),
      element('b', name(id)),
    );
    button.title = [name(id), ...reasons].join('\n');
    button.style.cssText = `left:${x - width / 2}px;top:${y}px;width:${width}px;height:${height}px`;
    button.onclick = () => select(id);
    buttons.set(id, button);
    canvas.append(button);
  }
  for (const [i, { kind, path }] of findings.entries()) {
    const item = element('li');
    item.dataset.kind = kind;
    const button = element('button');
    button.append(
      element('strong', labels[kind]),
      element('span', path.map((p) => [labels.line(p.line), p.title].join(' ')).join(' → ')),
    );
    button.onclick = () => jump(path[0]?.id ?? '', i);
    item.append(button);
    issues.append(item);
  }
  if (findings.length) side.append(issues);
  side.append(detail);
  dialog.append(header, scroll, side);
  dialog.showModal();
  select(game.nodes[0]?.id ?? '');
  scroll.scrollLeft = (cards.get(game.nodes[0]?.id ?? '')?.x ?? 0) - scroll.clientWidth / 2;
}

// @trace SPEC-GAME-022
/** 無害化済みの本文だけを複製し、発表用の操作と文書内の ID は持ち込まない。 */
function content(scene: RenderedScene, children: boolean) {
  const body = element('div');
  body.addEventListener('click', (event) => event.preventDefault());
  body.innerHTML = scene.pages.join('');
  for (const el of body.querySelectorAll('.moves,.notice,.choice-blocked,.choice-condition'))
    el.remove();
  for (const el of body.querySelectorAll('[id]')) el.removeAttribute('id');
  for (const el of body.querySelectorAll('a,button,input')) el.setAttribute('tabindex', '-1');
  if (children) for (const child of scene.children) body.append(content(child, true));
  return body;
}
