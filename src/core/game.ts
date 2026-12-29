import type { Token, Tokens } from 'marked';
import type { Scene } from './parse.ts';

/** 選んだ結果の場面の種類。alert は失敗、warn は代償のある前進、clear はクリア、ending は話の終わり */
export const SCENE_KINDS = ['alert', 'warn', 'clear', 'ending'] as const;
export type SceneKind = (typeof SCENE_KINDS)[number];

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
}

export interface Game {
  nodes: GameNode[];
  /** 選択肢の一覧と、項目ごとの行き先の場面 */
  choices: ReadonlyMap<Token, string[]>;
}

// @trace SPEC-GAME-001 SPEC-GAME-003
/**
 * 選んで進む発表として読む。目次のリンクと間違えないよう、
 * `<!-- scene: … -->` の印がある文書だけを対象にする
 */
export function readGame(scenes: Scene[]): Game | undefined {
  const { ids, targets } = numberScenes(scenes);
  if (![...ids.keys()].some((scene) => scene.kind)) return;

  const choices = new Map<Token, string[]>();
  const nodeOf = new Map<string, string>();
  const drafts: { node: GameNode; links: { label: string; to: string }[] }[] = [];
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
  for (const [i, node] of nodes.entries()) {
    if (node.choices.length > 0 || node.kind === 'ending') continue;
    // ほかの選択肢の結果には、選ばずに入らせない
    const next = nodes.slice(i + 1).find(({ id, kind }) => kind !== 'alert' && !chosen.has(id));
    if (next) node.next = next.id;
  }
  return { nodes, choices };
}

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

/** すべての項目が、文書の中の見出しへのリンクで始まる一覧 */
function choicesIn(
  token: Token,
  targets: ReadonlyMap<string, string>,
): { label: string; to: string }[] | undefined {
  if (token.type !== 'list') return;
  const found = (token as Tokens.List).items.map((item) => {
    const [first] = item.tokens;
    const link = first && 'tokens' in first ? first.tokens?.[0] : undefined;
    if (link?.type !== 'link' || !link.href.startsWith('#')) return undefined;
    const to = targets.get(decode(link.href.slice(1)));
    return to === undefined ? undefined : { label: String(link.text), to };
  });
  return found.every((choice) => choice !== undefined) ? found : undefined;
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
    return decodeURIComponent(text).toLowerCase();
  } catch {
    return text.toLowerCase();
  }
}
