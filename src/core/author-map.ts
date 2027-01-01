import { inspectFlow } from './check-flow.ts';
import { columnsOf, type Link, linksOf } from './flow.ts';
import type { Game, GameNode } from './game.ts';

interface Branch extends Link {
  mode:
    | 'choice'
    | 'fixed'
    | 'sequential'
    | 'retry'
    | 'again'
    | 'fallback'
    | 'conditional'
    | 'default';
  via?: string;
}

// @trace SPEC-GAME-022 SPEC-GAME-023 SPEC-GAME-035 SPEC-GAME-040
export function authorMap(game: Game) {
  const { findings, states } = inspectFlow(game);
  const links = linksOf(game.nodes);
  const branches: Branch[] = [];
  const seen = new Set<string>();
  const visited = new Set(states.map((s) => s.node.id));
  for (const node of game.nodes) {
    const from = node.id;
    const step = node.nextMode === 'fixed' ? 'fixed' : 'sequential';
    const again = node.nextMode === 'retry' ? 'retry' : 'again';
    // 未到達の場面には検証時の履歴がないため、原稿で指定された道を使う。
    const outgoing = links.filter((link) => link.from === from);
    for (const link of outgoing) {
      if (link.condition !== undefined)
        branches.push({ ...link, mode: 'conditional', ...(link.retry && { via: link.to }) });
      else if (link.fallback)
        branches.push({ ...link, mode: 'default', ...(link.retry && { via: link.to }) });
      else if (link.label !== undefined) branches.push({ ...link, mode: 'choice' });
      else if (!visited.has(from) || (link.retry && !visited.has(link.to))) {
        if (link.retry) branches.push({ ...link, mode: again, via: link.to });
        else branches.push({ ...link, mode: node.nextMode === 'retry' ? 'fallback' : step });
      }
    }
    function add(target: GameNode, mode: Branch['mode'], via?: string) {
      const key = [from, target.id, mode, via].join('/');
      if (seen.has(key)) return;
      seen.add(key);
      const retry = mode === 'again' || mode === 'retry';
      branches.push({
        from,
        to: target.id,
        mode,
        back: retry || Number(target.id) <= Number(from),
        retry,
        ...(via && { via }),
      });
    }
    for (const { question, forward, retry } of states.filter((s) => s.node === node)) {
      if (forward && !node.conditionalNext?.length) {
        if (node.nextMode === 'retry')
          add(forward.node, question ? 'retry' : 'fallback', question?.id);
        else if (forward !== retry || node.nextMode === 'fixed' || node.kind !== 'alert')
          add(forward.node, step);
      }
      if (
        retry &&
        !outgoing.some((link) => link.fallback && link.retry && link.to === retry.node.id)
      )
        add(retry.node, 'again', question?.id);
    }
  }
  return { findings, ...position(columnsOf(game.nodes, links), branches) };
}

// @trace SPEC-GAME-022
/** 戻る道と途中の段を飛び越す道は、場面の外側を通す。 */
function position(rows: GameNode[][], branches: Branch[]) {
  const width = 168,
    height = 64,
    step = 208;
  const span = Math.max(...rows.map((row) => row.length)) * step;
  const cards = new Map<string, { node: GameNode; x: number; y: number; row: number }>();
  let y = 30;
  for (const [i, row] of rows.entries()) {
    row.forEach((node, j) => {
      cards.set(node.id, { node, x: span / 2 + (j - (row.length - 1) / 2) * step, y, row: i });
    });
    const count = Math.max(...row.map((n) => n.choices.length));
    y += height + 62 + Math.max(0, count - 2) * 24;
  }
  const lanes: number[] = [];
  const paths = branches.flatMap((branch) => {
    const a = cards.get(branch.from),
      b = cards.get(branch.to);
    if (!a || !b) return [];
    const start = a.y + height;
    if (b.row === a.row + 1 && !branch.retry) {
      const mid = (start + b.y) / 2;
      const siblings = branches.filter(
        (l) => l.from === branch.from && l.to === branch.to && !l.retry,
      );
      const offset = (siblings.indexOf(branch) - (siblings.length - 1) / 2) * 24;
      const x = (a.x + b.x) / 2;
      return [
        {
          ...branch,
          d: `M${a.x} ${start} Q${a.x} ${mid + offset} ${x} ${mid + offset} T${b.x} ${b.y - 2}`,
          x,
          y: mid + offset,
        },
      ];
    }
    const top = Math.min(a.y, b.y),
      bottom = Math.max(a.y, b.y) + height;
    let lane = lanes.findIndex((end) => end < top - 36);
    if (lane < 0) lane = lanes.length;
    lanes[lane] = bottom;
    const x = span + 38 + lane * 92;
    const exit = a.x + 40 + (lane % 4) * 10,
      entry = b.x + 40 + (lane % 4) * 10;
    const gap = 12 + (lane % 4) * 4;
    return [
      {
        ...branch,
        d: `M${exit} ${start} v${gap} H${x} V${b.y - gap} H${entry} V${b.y - 2}`,
        x,
        y: (start + b.y) / 2,
      },
    ];
  });
  return { cards, paths, width, height, w: span + lanes.length * 92, h: y - 32 };
}
