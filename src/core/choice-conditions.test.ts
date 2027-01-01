import { describe, expect, it } from 'vitest';
import { authorMap } from './author-map.ts';
import { checkFlow } from './check-flow.ts';
import { matchesCondition } from './game-state.ts';
import { parseDeck } from './parse.ts';

const source = `<!-- state: 予算=48000, 顧客満足度=50 -->
## 問い

- [アルバイトを雇う](#採用) <!-- if: 予算 >= 48000 -->
- [特別研修を行う](#研修)
  <!-- if: 顧客満足度 == +50 -->

  詳しい説明です。
- [今の人数で続ける](#現状維持)

<!-- scene: clear -->
## 採用

<!-- scene: warn -->
## 研修

<!-- scene: ending -->
## 現状維持`;

// @verifies SPEC-GAME-037 SPEC-GAME-038
describe('UT-CHOICEIF 選択肢の条件', () => {
  it('同じ行と字下げ行の条件を読み、境界値とすべての比較演算子で判定する', () => {
    const game = parseDeck(source).game;
    const choices = game?.nodes[0]?.choices;
    expect(choices?.map(({ condition }) => condition)).toEqual([
      { name: '予算', operator: '>=', value: 48000 },
      { name: '顧客満足度', operator: '==', value: 50 },
      undefined,
    ]);
    expect(game?.choiceConditionWarnings.size).toBe(0);
    const hire = choices?.[0]?.condition;
    if (!hire) throw Error('条件が必要です');
    expect(matchesCondition(hire, new Map([['予算', 47999]]))).toBe(false);
    expect(matchesCondition(hire, new Map([['予算', 48000]]))).toBe(true);
    const operators = ['<', '<=', '==', '!=', '>=', '>'] as const;
    expect(
      operators.map((operator) =>
        matchesCondition({ name: '予算', operator, value: 48000 }, new Map([['予算', 48000]])),
      ),
    ).toEqual([false, true, true, false, true, false]);
  });

  it('不正な条件、未宣言の名前、重複した条件を警告して無視し、選択肢は選べるままにする', () => {
    const invalid = `<!-- state: 予算=48000 -->
## 問い

- [不正な演算子](#採用) <!-- if: 予算 = 48000 -->
- [小数と範囲外](#採用) <!-- if: 予算 >= 48000.5 --> <!-- if: 予算 >= 9007199254740992 --> <!-- if: -->
- [未宣言の名前](#採用) <!-- if: 未宣言 >= 1 -->
- [重複条件](#現状維持) <!-- if: 予算 >= 48000 --> <!-- if: 予算 >= 10000 -->

<!-- scene: clear -->
## 採用

<!-- scene: ending -->
## 現状維持`;
    const game = parseDeck(invalid).game;
    const warnings = [...(game?.choiceConditionWarnings.values() ?? [])].flat();
    expect(warnings.map(({ reason }) => reason)).toEqual([
      'invalid',
      'invalid',
      'invalid',
      'invalid',
      'undeclared',
      'duplicate',
    ]);
    expect(game?.nodes[0]?.choices.map(({ condition }) => condition)).toEqual([
      undefined,
      undefined,
      undefined,
      { name: '予算', operator: '>=', value: 48000 },
    ]);
  });

  it('引用やコード内のコメントは無視し、条件のない既存原稿や通常発表に影響しない', () => {
    const legacy = source.replace(/<!-- if: .*? -->/g, '');
    expect(parseDeck(legacy).game?.nodes[0]?.choices.every((c) => !c.condition)).toBe(true);
    expect(
      parseDeck('## 通常\n\n- [項目](#通常) <!-- if: 予算 >= 48000 -->\n').game,
    ).toBeUndefined();
    const withCode = `<!-- state: 予算=48000 -->
## 問い

- [アルバイトを雇う](#採用)

  > <!-- if: 予算 >= 48000 -->

  \`<!-- if: 予算 >= 48000 -->\`

  \`\`\`md
  <!-- if: 予算 >= 48000 -->
  \`\`\`

- [今の人数で続ける](#現状維持)

<!-- scene: ending -->
## 採用

<!-- scene: ending -->
## 現状維持`;
    const game = parseDeck(withCode).game;
    expect(game?.nodes[0]?.choices.map(({ condition }) => condition)).toEqual([
      undefined,
      undefined,
    ]);
    expect(game?.choiceConditionWarnings.size).toBe(0);
  });
});

// @verifies SPEC-GAME-040
describe('UT-CHOICEFLOW 条件付き選択肢のフローと作成者用地図', () => {
  it('数値を列挙せず条件付き選択肢もたどり、作成者用地図の経路に条件を渡す', () => {
    const impossible = `<!-- state: 予算=0 -->
## 問い

- [アルバイトを雇う](#採用) <!-- if: 予算 >= 48000 -->
- [今の人数で続ける](#現状維持)

<!-- scene: ending -->
## 採用

<!-- scene: ending -->
## 現状維持`;
    const game = parseDeck(impossible).game;
    if (!game) throw Error('ゲームが必要です');
    expect(checkFlow(game)).toEqual([]);
    const map = authorMap(game);
    const hire = map.paths.find((path) => path.label === 'アルバイトを雇う');
    expect(hire?.choiceCondition).toEqual({ name: '予算', operator: '>=', value: 48000 });
  });
});
