import type { Game, GameNode } from './game.ts';

interface Place {
  id: string;
  title: string;
  /** 書き手に示す行番号。先頭は 1 行目。 */
  line: number;
}

export interface FlowFinding {
  kind: 'unreachable' | 'trapped' | 'forward';
  path: Place[];
}

interface State {
  node: GameNode;
  question: GameNode | undefined;
  askers: Map<string, GameNode>;
  forward: State | undefined;
  conditional: Set<State>;
  retry?: State;
  exits: Set<State>;
  incoming: Set<State>;
}

// @trace SPEC-GAME-019 SPEC-GAME-020 SPEC-GAME-036 SPEC-GAME-040
/** 地図上の破線をすべて使うと、共通のヒントから未訪問の問いに移れてしまう。 */
function reachable(nodes: GameNode[]) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const states = new Map<string, State>();
  // 選択肢から直接来ない失敗・代償では、再生時の askerOf と同じく、
  // その場面を選べた最後の問いを使う。候補が一つなら履歴は要らない。
  const sources = new Map<string, Set<GameNode>>();
  for (const question of nodes) {
    for (const { to } of question.choices) {
      const set = sources.get(to) ?? new Set<GameNode>();
      set.add(question);
      sources.set(to, set);
    }
  }
  const initial = new Map<string, GameNode>();
  for (const next of nodes.flatMap(({ next, conditionalNext }) => [
    next,
    ...(conditionalNext?.map(({ to }) => to) ?? []),
  ])) {
    if (!next) continue;
    const result = byId.get(next);
    const candidates = sources.get(next);
    if (!candidates || candidates.size < 2 || !result) continue;
    if (result.kind === 'warn' || (result.kind === 'alert' && !result.nextMode)) {
      const [first] = candidates;
      if (first) initial.set(next, first);
    }
  }
  function visit(node: GameNode, history: Map<string, GameNode>, last?: GameNode) {
    // 問いでは次の選択で履歴が上書きされる。
    const question = node.choices.length ? undefined : last;
    const askers = new Map(history);
    for (const { to } of node.choices) if (askers.has(to)) askers.set(to, node);
    const key = [node.id, question?.id, ...Array.from(askers.values(), (q) => q.id)].join('/');
    let state = states.get(key);
    if (!state) {
      state = {
        node,
        question,
        askers,
        forward: undefined,
        conditional: new Set(),
        exits: new Set(),
        incoming: new Set(),
      };
      states.set(key, state);
    }
    return state;
  }
  if (nodes[0]) visit(nodes[0], initial);
  // Map の走査中に初めて到達した状態も、順に一度ずつ調べる。
  for (const state of states.values()) {
    const { node, question } = state;
    const connect = (target: GameNode, last = question) => {
      const next = visit(target, state.askers, last);
      state.exits.add(next);
      next.incoming.add(state);
      return next;
    };
    if (node.choices.length) {
      for (const choice of node.choices) {
        const to = byId.get(choice.to);
        if (to) connect(to, node);
      }
      continue;
    }
    if (node.kind === 'ending') continue;
    const failure = node.kind === 'alert';
    const candidates = sources.get(node.id);
    const asker =
      state.askers.get(node.id) ??
      (question && candidates?.has(question) ? question : candidates?.values().next().value);
    const retry = node.nextMode === 'retry' && question;
    const target =
      retry ||
      (failure && node.nextMode !== 'fixed' && asker) ||
      (node.next && byId.get(node.next));
    if (target) state.forward = connect(target);
    // 条件の成立範囲を計算せず、原稿に書かれた候補をすべて調べる。
    for (const { to } of node.conditionalNext ?? []) {
      const candidate = to === '@retry' ? question : byId.get(to);
      if (candidate) state.conditional.add(connect(candidate));
    }
    if (failure || node.kind === 'warn') {
      const earlier =
        question ?? nodes.slice(0, nodes.indexOf(node)).findLast((q) => q.choices.length);
      const back = (failure && node.nextMode && question) || asker || earlier;
      if (back) state.retry = connect(back);
    }
  }
  return [...states.values()];
}

// @trace SPEC-GAME-019 SPEC-GAME-020
export function checkFlow(game: Game): FlowFinding[] {
  return inspectFlow(game).findings;
}

// @trace SPEC-GAME-022 SPEC-GAME-023 SPEC-GAME-036 SPEC-GAME-040
export function inspectFlow(game: Game) {
  const places = new Map(
    [...game.nodeByScene].map(([scene, node]) => [
      node.id,
      { id: node.id, title: scene.title, line: (scene.lines[0] ?? 0) + 1 },
    ]),
  );
  const states = reachable(game.nodes);
  const visited = new Set(states.map((s) => s.node.id));
  const findings: FlowFinding[] = [];
  for (const place of places.values()) {
    if (!visited.has(place.id)) findings.push({ kind: 'unreachable', path: [place] });
  }
  // 行き止まりでは全体表示で終われる。終了地点から逆にたどり、選び直しでも終われない状態を残す。
  const finish = new Set(
    states.filter((s) => !s.exits.size || (!s.node.choices.length && !s.forward)),
  );
  for (const s of finish) for (const prev of s.incoming) finish.add(prev);

  const done = new Set<State>();
  const stack = new Map<State, number>();
  const reported = new Set<string>();
  function explore(s: State) {
    const start = stack.get(s);
    if (start !== undefined) {
      const path = [...stack.keys()]
        .slice(start)
        .concat(s)
        .map((item) => {
          const place = places.get(item.node.id);
          if (!place) throw Error('場面の見出しが見つかりません');
          return place;
        });
      const kind = finish.has(s) ? 'forward' : 'trapped';
      // 入口が異なる同じ循環を、通った矢印でまとめる。
      const edges = path.slice(1).map((p, i) => [path[i]?.id, p.id].join('>'));
      const key = [kind, ...edges.sort()].join('/');
      if (!reported.has(key)) findings.push({ kind, path });
      reported.add(key);
      return;
    }
    if (done.has(s)) return;
    stack.set(s, stack.size);
    // 出口がある場合は、選択や選び直しを挟まず → だけで回る経路に絞る。
    if (finish.has(s)) {
      for (const next of [s.forward, ...s.conditional]) if (next && finish.has(next)) explore(next);
    } else {
      for (const next of s.exits) explore(next);
    }
    stack.delete(s);
    done.add(s);
  }
  for (const s of states) explore(s);
  return { findings, states };
}
