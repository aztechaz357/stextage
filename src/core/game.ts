import type { Token, Tokens } from 'marked';
import {
  applyStateDirectives,
  type ConditionalNext,
  type ConditionWarning,
  type GameStateValue,
  type StateWarning,
} from './game-state.ts';
import type { Scene } from './parse.ts';

/** 選んだ結果の場面の種類。alert は失敗、warn は代償のある前進、clear はクリア、ending は話の終わり */
export const SCENE_KINDS = ['alert', 'warn', 'clear', 'ending'] as const;
export type SceneKind = (typeof SCENE_KINDS)[number];

export const GAME_LAYOUTS = ['river', 'linear', 'snake', 'branch'] as const;
export type GameLayout = (typeof GAME_LAYOUTS)[number];
export const DEFAULT_GAME_LAYOUT: GameLayout = 'river';

/** フローチャートに並べる 1 つの箱。id は、場面を書いた順に数えた番号 */
export interface GameNode {
  id: string;
  kind?: SceneKind;
  /** `#` の題名か。下の見出しは中に入れず、続きの箱にする */
  title: boolean;
  /** to は、行き先の箱 */
  choices: { label: string; to: string }[];
  /** 選択肢がないときに、次に進む箱 */
  next?: string;
  /** @retry のときは、戻る履歴がない場合に限り next を使う。 */
  nextMode?: 'fixed' | 'retry';
  conditionalNext?: ConditionalNext[];
  initialState?: GameStateValue[];
  effects?: GameStateValue[];
}

/** 行き先の見出しがない選択肢。name は、リンクの # の後ろ */
export interface BrokenChoice {
  label: string;
  name: string;
  /** 記号や大文字を直せば合う、見出しの名前 */
  hint?: string;
}

type NextWarning = 'conflict' | 'missing' | 'self';

export interface Game {
  layout: GameLayout;
  nodes: GameNode[];
  nodeByScene: ReadonlyMap<Scene, GameNode>;
  nextWarnings: ReadonlyMap<Scene, NextWarning>;
  stateWarnings: Map<Scene, StateWarning[]>;
  conditionWarnings: Map<Scene, ConditionWarning[]>;
  /** 選択肢の一覧と、項目ごとの行き先の場面 */
  choices: ReadonlyMap<Token, string[]>;
  /** どれを選んでも同じ場面へ進む一覧。わざとそうしたものは除く */
  sameWay: ReadonlySet<Token>;
  /** 見出しだけで、理由の書かれていない失敗の場面 */
  unexplained: ReadonlySet<Scene>;
}

// @trace SPEC-GAME-001 SPEC-GAME-003 SPEC-GAME-014 SPEC-GAME-015 SPEC-GAME-016 SPEC-GAME-017
/**
 * 選んで進む発表として読む。目次のリンクと間違えないよう、
 * `<!-- scene: … -->` の印がある文書だけを対象にする
 */
export function readGame(
  scenes: Scene[],
  /** 前に `<!-- same -->` と書いてある一覧 */
  meantSame: ReadonlySet<Token>,
  layout: GameLayout = DEFAULT_GAME_LAYOUT,
  declarations: string[] = [],
  effectsByScene: ReadonlyMap<Scene, string[]> = new Map(),
): Game | undefined {
  const { ids, targets } = numberScenes(scenes);
  if (![...ids.keys()].some((scene) => scene.kind)) return;

  const choices = new Map<Token, string[]>();
  const nodeOf = new Map<string, string>();
  const drafts: { scene: Scene; node: GameNode; links: { label: string; to: string }[] }[] = [];
  const add = (scene: Scene, title: boolean): void => {
    const id = ids.get(scene) ?? '';
    const links: { label: string; to: string }[] = [];
    const read = (part: Scene): void => {
      nodeOf.set(ids.get(part) ?? '', id);
      for (const token of part.pages.flat()) {
        const found = choicesIn(token, targets);
        if (!found) continue;
        choices.set(
          token,
          found.map(({ to }) => to),
        );
        links.push(...found);
      }
      if (!title) part.children.forEach(read);
    };
    read(scene);
    drafts.push({
      scene,
      node: { id, title, choices: [], ...(scene.kind && { kind: scene.kind }) },
      links,
    });
    if (title) for (const child of scene.children) add(child, false);
  };
  for (const scene of scenes) add(scene, (scene.pages[0]?.[0] as Tokens.Heading)?.depth === 1);
  if (choices.size === 0) return;

  const chosen = new Set<string | undefined>();
  for (const { node, links } of drafts) {
    node.choices = links.map(({ label, to }) => ({ label, to: nodeOf.get(to) ?? to }));
    for (const { to } of node.choices) chosen.add(to);
  }
  const nodes = drafts.map(({ node }) => node);
  const nextWarnings = new Map<Scene, NextWarning>();
  const destination = (target: string) => {
    const id = targets.get(decode(target.slice(1)).toLowerCase());
    return id && nodeOf.get(id);
  };
  for (const [i, { node, scene }] of drafts.entries()) {
    const target = scene.nextTarget;
    if (node.choices.length || node.kind === 'ending') {
      if (target !== undefined) nextWarnings.set(scene, 'conflict');
      continue;
    }
    if (target?.toLowerCase() === '@retry') node.nextMode = 'retry';
    else if (target !== undefined) {
      const to = destination(target);
      if (target === '#' || !to) nextWarnings.set(scene, 'missing');
      else if (to === node.id) nextWarnings.set(scene, 'self');
      else {
        node.next = to;
        node.nextMode = 'fixed';
        continue;
      }
    }
    // ほかの選択肢の結果には、選ばずに入らせない
    const next = nodes.slice(i + 1).find(({ id, kind }) => kind !== 'alert' && !chosen.has(id));
    if (next) node.next = next.id;
  }
  const game: Game = {
    layout,
    nodes,
    nodeByScene: new Map(drafts.map(({ scene, node }) => [scene, node])),
    choices,
    nextWarnings,
    conditionWarnings: new Map(),
    stateWarnings: new Map(),
    ...findHoles([...ids.keys()], choices, meantSame),
  };
  applyStateDirectives(game, declarations, effectsByScene, destination);
  return game;
}

// @trace SPEC-GAME-011
/** 選んだ結果から学べることがない所を探す */
function findHoles(
  scenes: Scene[],
  choices: ReadonlyMap<Token, string[]>,
  meantSame: ReadonlySet<Token>,
): Pick<Game, 'sameWay' | 'unexplained'> {
  const same = [...choices].filter(
    ([token, to]) => to.length > 1 && new Set(to).size === 1 && !meantSame.has(token),
  );
  const silent = ({ kind, pages, children }: Scene) =>
    kind === 'alert' && children.length === 0 && !pages.flat().some(hasContent);
  return {
    sameWay: new Set(same.map(([token]) => token)),
    unexplained: new Set(scenes.filter(silent)),
  };
}

/** 見出しのほかに、聞く人に見えるものか */
const hasContent = ({ type, raw }: Token) =>
  !['heading', 'space', 'def'].includes(type) &&
  !(type === 'html' && raw.replace(/<!--[\s\S]*?-->/g, '').trim() === '');

/** 場面に書いた順の番号を付け、見出しへのリンクの名前から引けるようにする */
function numberScenes(scenes: Scene[]) {
  const ids = new Map<Scene, string>();
  const targets = new Map<string, string>();
  const number = (scene: Scene): void => {
    const id = String(ids.size);
    ids.set(scene, id);
    const slug = slugOf(scene.title);
    let name = slug;
    for (let i = 1; targets.has(name); i++) name = `${slug}-${i}`;
    targets.set(name, id);
    scene.children.forEach(number);
  };
  scenes.forEach(number);
  return { ids, targets };
}

/** 選択肢として書いた一覧があるか。種類の印がまだなくてもよい */
export function hasChoices(scenes: Scene[]): boolean {
  const { ids, targets } = numberScenes(scenes);
  return [...ids.keys()].some(({ pages }) =>
    pages.flat().some((token) => choicesIn(token, targets)),
  );
}

// @trace SPEC-GAME-010
/**
 * 行き先のない項目があるために、選択肢にならない一覧。
 * 目次かもしれない文書では知らせないよう、種類の印がある文書だけで探す
 */
export function findBrokenChoices(scenes: Scene[]): Map<Token, BrokenChoice[]> {
  const { ids, targets } = numberScenes(scenes);
  const parts = [...ids.keys()];
  const broken = new Map<Token, BrokenChoice[]>();
  if (!parts.some(({ kind }) => kind)) return broken;
  for (const token of parts.flatMap(({ pages }) => pages.flat())) {
    const lost = (linksIn(token) ?? []).flatMap(({ label, name }): BrokenChoice[] => {
      if (targets.has(name.toLowerCase())) return [];
      const slug = slugOf(name);
      return [{ label, name, ...(targets.has(slug) && { hint: slug }) }];
    });
    if (lost.length > 0) broken.set(token, lost);
  }
  return broken;
}

/** すべての項目が、文書の中の見出しへのリンクで始まる一覧 */
function choicesIn(
  token: Token,
  targets: ReadonlyMap<string, string>,
): { label: string; to: string }[] | undefined {
  const found = linksIn(token)?.map(({ label, name }) => {
    const to = targets.get(name.toLowerCase());
    return to === undefined ? undefined : { label, to };
  });
  return found?.every((choice) => choice !== undefined) ? found : undefined;
}

/** すべての項目が # へのリンクで始まる一覧の、リンク。行き先があるかは問わない */
function linksIn(token: Token): { label: string; name: string }[] | undefined {
  if (token.type !== 'list') return;
  const found = (token as Tokens.List).items.map((item) => {
    const [first] = item.tokens;
    const link = first && 'tokens' in first ? first.tokens?.[0] : undefined;
    if (link?.type !== 'link' || !link.href.startsWith('#')) return undefined;
    return { label: String(link.text), name: decode(link.href.slice(1)) };
  });
  return found.every((link) => link !== undefined) ? found : undefined;
}

/** GitHub と同じ決まりの、見出しへのリンクの名前 */
const slugOf = (title: string) =>
  title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replaceAll(' ', '-');

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
