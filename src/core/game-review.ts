import type { GameNode, SceneKind } from './game.ts';
import type { GameStateValue } from './game-state.ts';

export interface ReviewScene {
  id: string;
  title: string;
  kind?: SceneKind;
}

export interface ReviewDelta {
  name: string;
  delta: number;
  after: number;
}

export type TrailStep =
  | {
      action: 'choice';
      from: ReviewScene;
      choiceLabel: string;
      to: ReviewScene;
      deltas: readonly ReviewDelta[];
    }
  | {
      action: 'move';
      from: ReviewScene;
      to: ReviewScene;
      deltas: readonly ReviewDelta[];
    }
  | {
      action: 'direct';
      from: ReviewScene;
      to: ReviewScene;
    };

export type RetryReason = 'retry' | 'at-retry' | 'back';

export interface RetriedAttempt {
  reason: RetryReason;
  steps: readonly TrailStep[];
}

export interface ReviewValueRow {
  name: string;
  initial: number;
  final: number;
  delta: number;
}

export interface ReviewDecision {
  kind: 'decision';
  question: string;
  choice: string;
  outcome: ReviewScene;
  followups: readonly ReviewScene[];
  deltas: readonly ReviewDelta[];
}

export interface ReviewDirectJump {
  kind: 'direct';
  from: ReviewScene;
  to: ReviewScene;
}

export type ReviewPathItem = ReviewDecision | ReviewDirectJump;

export interface ReviewRetryGroup {
  reason: RetryReason;
  items: readonly ReviewPathItem[];
  deltas: readonly ReviewDelta[];
}

export interface GameReviewSummary {
  ending: ReviewScene;
  values: readonly ReviewValueRow[];
  openingDeltas: readonly ReviewDelta[];
  finalPath: readonly ReviewPathItem[];
  retried: readonly ReviewRetryGroup[];
  answerCount: number;
  retryCount: number;
  backCount: number;
  directJumpCount: number;
}

// @trace SPEC-GAME-042
/** 次の行き先がなく、→ で全体地図へ移る終端の場面か */
export function isTerminalNode(node: GameNode | undefined): boolean {
  if (!node) return false;
  if (node.kind === 'ending') return true;
  return (
    node.choices.length === 0 &&
    !node.next &&
    !node.conditionalNext?.length &&
    node.kind !== 'alert' &&
    node.nextMode !== 'retry'
  );
}

// @trace SPEC-GAME-041
/** 場面移動前後の値から、実際に変化した項目だけを宣言順に取り出す */
export function diffGameValues(
  initial: readonly GameStateValue[] | undefined,
  before: ReadonlyMap<string, number>,
  after: ReadonlyMap<string, number>,
): ReviewDelta[] {
  if (!initial?.length) return [];
  const deltas: ReviewDelta[] = [];
  for (const { name } of initial) {
    const prev = before.get(name);
    const next = after.get(name);
    if (prev === undefined || next === undefined || prev === next) continue;
    deltas.push({ name, delta: next - prev, after: next });
  }
  return deltas;
}

// @trace SPEC-GAME-041 SPEC-GAME-043
/** 確定した最終経路とやり直した試行から、終了時の振り返りサマリーを組み立てる */
export function summarizeGameReview(
  ending: ReviewScene,
  initial: readonly GameStateValue[] | undefined,
  openingDeltas: readonly ReviewDelta[],
  currentValues: ReadonlyMap<string, number>,
  activeTrail: readonly TrailStep[],
  attempts: readonly RetriedAttempt[],
): GameReviewSummary {
  const order = initial?.map(({ name }) => name) ?? [];
  const values: ReviewValueRow[] = (initial ?? []).map(({ name, value }) => {
    const final = currentValues.get(name) ?? value;
    return { name, initial: value, final, delta: final - value };
  });

  const { items: finalPath, leadingDeltas } = groupTrail(activeTrail, order);
  const opening = mergeDeltas([...openingDeltas, ...leadingDeltas], order);

  const retried: ReviewRetryGroup[] = [];
  let retryCount = 0;
  let backCount = 0;
  for (const attempt of attempts) {
    if (attempt.reason === 'back') backCount++;
    else retryCount++;
    const { items, leadingDeltas: extra } = groupTrail(attempt.steps, order);
    const allDeltas = mergeDeltas(
      [...extra, ...items.flatMap((item) => (item.kind === 'decision' ? item.deltas : []))],
      order,
    );
    if (items.length > 0) retried.push({ reason: attempt.reason, items, deltas: allDeltas });
  }

  const answerCount = finalPath.filter((item) => item.kind === 'decision').length;
  const directJumpCount = activeTrail.filter((step) => step.action === 'direct').length;

  return {
    ending,
    values,
    openingDeltas: opening,
    finalPath,
    retried,
    answerCount,
    retryCount,
    backCount,
    directJumpCount,
  };
}

function groupTrail(
  steps: readonly TrailStep[],
  order: readonly string[],
): { items: ReviewPathItem[]; leadingDeltas: ReviewDelta[] } {
  const items: ReviewPathItem[] = [];
  const leading: ReviewDelta[] = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (!step) continue;
    if (step.action === 'direct') {
      items.push({ kind: 'direct', from: step.from, to: step.to });
      continue;
    }
    if (step.action === 'move') {
      const last = items.at(-1);
      if (last?.kind === 'decision') {
        const next = steps[i + 1];
        const isNextQuestion =
          next?.action === 'choice' && next.from.id === step.to.id && step.deltas.length === 0;
        const followups = isNextQuestion ? last.followups : [...last.followups, step.to];
        const deltas = mergeDeltas([...last.deltas, ...step.deltas], order);
        items[items.length - 1] = { ...last, followups, deltas };
      } else {
        leading.push(...step.deltas);
      }
      continue;
    }
    items.push({
      kind: 'decision',
      question: step.from.title,
      choice: step.choiceLabel,
      outcome: step.to,
      followups: [],
      deltas: mergeDeltas(step.deltas, order),
    });
  }

  return { items, leadingDeltas: mergeDeltas(leading, order) };
}

function mergeDeltas(deltas: readonly ReviewDelta[], order: readonly string[]): ReviewDelta[] {
  const combined = new Map<string, ReviewDelta>();
  for (const item of deltas) {
    const prev = combined.get(item.name);
    if (prev) {
      combined.set(item.name, {
        name: item.name,
        delta: prev.delta + item.delta,
        after: item.after,
      });
    } else {
      combined.set(item.name, { ...item });
    }
  }
  const names = [...order, ...[...combined.keys()].filter((name) => !order.includes(name))];
  return names.flatMap((name) => {
    const entry = combined.get(name);
    return entry && entry.delta !== 0 ? [entry] : [];
  });
}
