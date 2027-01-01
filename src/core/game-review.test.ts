import { describe, expect, it } from 'vitest';
import {
  diffGameValues,
  isTerminalNode,
  type ReviewScene,
  summarizeGameReview,
  type TrailStep,
} from './game-review.ts';
import { parseDeck } from './parse.ts';

const initial = [
  { name: '予算', value: 100000 },
  { name: '顧客満足度', value: 50 },
];

const q1: ReviewScene = { id: '1', title: '人手が足りない！' };
const hire: ReviewScene = { id: '2', title: '採用', kind: 'warn' };
const keep: ReviewScene = { id: '3', title: '現状維持', kind: 'ending' };
const hint: ReviewScene = { id: '4', title: 'ヒント' };
const q2: ReviewScene = { id: '5', title: '次の対応' };
const end: ReviewScene = { id: '6', title: '昼の営業終了', kind: 'ending' };

// @verifies SPEC-GAME-041 SPEC-GAME-042 SPEC-GAME-043
describe('UT-REVIEW ゲーム終了時の振り返り集計', () => {
  it('採用を試して選び直したあと現状維持で終えると、取り消した増減を二重計上せずに分離する', () => {
    const hireDeltas = diffGameValues(
      initial,
      new Map([
        ['予算', 100000],
        ['顧客満足度', 50],
      ]),
      new Map([
        ['予算', 52000],
        ['顧客満足度', 70],
      ]),
    );
    const keepDeltas = diffGameValues(
      initial,
      new Map([
        ['予算', 100000],
        ['顧客満足度', 50],
      ]),
      new Map([
        ['予算', 100000],
        ['顧客満足度', 40],
      ]),
    );
    const retriedSteps: TrailStep[] = [
      { action: 'choice', from: q1, choiceLabel: 'アルバイトを雇う', to: hire, deltas: hireDeltas },
    ];
    const finalSteps: TrailStep[] = [
      { action: 'choice', from: q1, choiceLabel: '今の人数で続ける', to: keep, deltas: keepDeltas },
    ];

    const summary = summarizeGameReview(
      keep,
      initial,
      [],
      new Map([
        ['予算', 100000],
        ['顧客満足度', 40],
      ]),
      finalSteps,
      [{ reason: 'retry', steps: retriedSteps }],
    );

    expect(summary.ending).toEqual(keep);
    expect(summary.values).toEqual([
      { name: '予算', initial: 100000, final: 100000, delta: 0 },
      { name: '顧客満足度', initial: 50, final: 40, delta: -10 },
    ]);
    expect(summary.finalPath).toEqual([
      {
        kind: 'decision',
        question: '人手が足りない！',
        choice: '今の人数で続ける',
        outcome: keep,
        followups: [],
        deltas: [{ name: '顧客満足度', delta: -10, after: 40 }],
      },
    ]);
    expect(summary.retried).toEqual([
      {
        reason: 'retry',
        items: [
          {
            kind: 'decision',
            question: '人手が足りない！',
            choice: 'アルバイトを雇う',
            outcome: hire,
            followups: [],
            deltas: [
              { name: '予算', delta: -48000, after: 52000 },
              { name: '顧客満足度', delta: 20, after: 70 },
            ],
          },
        ],
        deltas: [
          { name: '予算', delta: -48000, after: 52000 },
          { name: '顧客満足度', delta: 20, after: 70 },
        ],
      },
    ]);
    expect(summary.answerCount).toBe(1);
    expect(summary.retryCount).toBe(1);
    expect(summary.backCount).toBe(0);
    expect(summary.directJumpCount).toBe(0);
  });

  it('←・@retry・地図の直接移動を区別し、直接移動を回答や再挑戦として数えない', () => {
    const summary = summarizeGameReview(
      end,
      initial,
      [{ name: '顧客満足度', delta: 5, after: 55 }],
      new Map([
        ['予算', 52000],
        ['顧客満足度', 65],
      ]),
      [
        { action: 'direct', from: q1, to: q2 },
        {
          action: 'choice',
          from: q2,
          choiceLabel: '採用する',
          to: hire,
          deltas: [{ name: '予算', delta: -48000, after: 52000 }],
        },
        {
          action: 'move',
          from: hire,
          to: end,
          deltas: [{ name: '顧客満足度', delta: 10, after: 65 }],
        },
      ],
      [
        {
          reason: 'back',
          steps: [{ action: 'choice', from: q1, choiceLabel: '様子を見る', to: hint, deltas: [] }],
        },
        {
          reason: 'at-retry',
          steps: [
            { action: 'choice', from: q1, choiceLabel: '待つ', to: hire, deltas: [] },
            { action: 'move', from: hire, to: hint, deltas: [] },
          ],
        },
      ],
    );

    expect(summary.openingDeltas).toEqual([{ name: '顧客満足度', delta: 5, after: 55 }]);
    expect(summary.answerCount).toBe(1);
    expect(summary.retryCount).toBe(1);
    expect(summary.backCount).toBe(1);
    expect(summary.directJumpCount).toBe(1);
    expect(summary.finalPath).toEqual([
      { kind: 'direct', from: q1, to: q2 },
      {
        kind: 'decision',
        question: '次の対応',
        choice: '採用する',
        outcome: hire,
        followups: [end],
        deltas: [
          { name: '予算', delta: -48000, after: 52000 },
          { name: '顧客満足度', delta: 10, after: 65 },
        ],
      },
    ]);
    expect(summary.retried.map((entry) => entry.reason)).toEqual(['back', 'at-retry']);
  });

  it('数値のないゲームでは数値欄を空にし、終端の場面だけを振り返り対象にする', () => {
    const deck = parseDeck(`## 問い

- [失敗](#失敗)
- [成功](#成功)
- [まとめへ](#まとめ)

<!-- scene: alert -->
## 失敗

理由です。

<!-- scene: clear -->
<!-- next: #まとめ -->
## 成功

## まとめ`);
    const nodes = deck.game?.nodes ?? [];
    expect(nodes.map(isTerminalNode)).toEqual([false, false, false, true]);

    const summary = summarizeGameReview(
      { id: '3', title: 'まとめ' },
      undefined,
      [],
      new Map(),
      [
        {
          action: 'choice',
          from: { id: '0', title: '問い' },
          choiceLabel: 'まとめへ',
          to: { id: '3', title: 'まとめ' },
          deltas: [],
        },
      ],
      [],
    );
    expect(summary.values).toEqual([]);
    expect(summary.openingDeltas).toEqual([]);
    expect(summary.answerCount).toBe(1);
    expect(summary.retryCount).toBe(0);
  });
});
