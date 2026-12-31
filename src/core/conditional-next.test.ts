import { describe, expect, it } from 'vitest';
import { matchingCondition } from './game-state.ts';
import { parseDeck } from './parse.ts';

const source = `<!-- state: 顧客満足度=69 -->
## 問い

- [開店する](#3か月後)

<!-- scene: warn -->
<!-- effect: 顧客満足度+=1 -->
<!-- next-if: 顧客満足度 == +70 #繁盛店 -->
<!-- next-if: 顧客満足度 >= 70 #別の店 -->
<!-- next-if: 顧客満足度 < -20 @retry -->
<!-- next: #経営難 -->
## 3か月後

<!-- scene: ending -->
## 経営難

<!-- scene: ending -->
## 繁盛店

<!-- scene: ending -->
## 別の店`;

// @verifies SPEC-GAME-033 SPEC-GAME-034
describe('UT-NEXTIF 条件付きの次の場面', () => {
  it('有効な条件を順に読み、69、70、71と演算子の境界で判定する', () => {
    const node = parseDeck(source).game?.nodes[1];
    expect(node?.next).toBe('2');
    const name = '顧客満足度';
    const conditions = node?.conditionalNext;
    expect(conditions).toEqual([
      { name, operator: '==', value: 70, to: '3' },
      { name, operator: '>=', value: 70, to: '4' },
      { name, operator: '<', value: -20, to: '@retry' },
    ]);
    expect(
      [69, 70, 71, -20, -21].map((value) =>
        matchingCondition(conditions, new Map([[name, value]])),
      ),
    ).toEqual([-1, 0, 1, -1, 2]);
    const operators = ['<', '<=', '==', '!=', '>=', '>'] as const;
    expect(
      operators.map((operator) =>
        matchingCondition([{ name, operator, value: 70, to: '3' }], new Map([[name, 70]])),
      ),
    ).toEqual([-1, 0, 0, -1, 0, -1]);
  });

  it('不正な条件、行き先、競合を行ごとに警告し、有効な経路を残す', () => {
    const invalid = source
      .replace('## 問い', '<!-- next-if: 顧客満足度 >= 70 #繁盛店 -->\n## 問い')
      .replace(
        '<!-- next: #経営難 -->',
        `<!-- next-if: 顧客満足度 >= 70 #3か月後 -->
<!-- next-if: 顧客満足度 >= 70 #不明 -->
<!-- next-if: 未宣言 >= 70 #繁盛店 -->
<!-- next-if: 顧客満足度 = 70 #繁盛店 -->
<!-- next-if: 顧客満足度 >= 9007199254740992 #繁盛店 -->
<!-- next-if: 顧客満足度 >= 70.1 #繁盛店 -->
<!-- next-if: -->
<!-- next: #経営難 -->`,
      )
      .replace('## 経営難', '<!-- next-if: 顧客満足度 >= 70 #繁盛店 -->\n## 経営難');
    const { game, scenes } = parseDeck(invalid);
    const warnings = (index: number) =>
      scenes[index] && game?.conditionWarnings.get(scenes[index])?.map(({ reason }) => reason);
    expect(warnings(0)).toEqual(['conflict']);
    expect(warnings(1)).toEqual([
      'self',
      'missing',
      'undeclared',
      'invalid',
      'invalid',
      'invalid',
      'invalid',
    ]);
    expect(warnings(2)).toEqual(['conflict']);
    expect(game?.nodes[1]?.conditionalNext).toHaveLength(3);
  });

  it('見出し直前のコメントだけを読み、通常の発表や旧原稿に影響しない', () => {
    const condition = '<!-- next-if: 顧客満足度 == +70 #繁盛店 -->';
    const legacy = source.replace(/^<!-- next-if:.*\n/gm, '');
    expect(parseDeck(legacy).game?.nodes[1]?.conditionalNext).toBeUndefined();
    expect(parseDeck(`${condition}\n## 通常`).game).toBeUndefined();
    for (const text of [
      `> ${condition}`,
      `${condition}\n\n本文`,
      `\`\`\`md\n${condition}\n\`\`\``,
    ]) {
      const { game } = parseDeck(legacy.replace('## 3か月後', `${text}\n\n## 3か月後`));
      expect(game?.nodes[1]?.conditionalNext).toBeUndefined();
      expect(game?.conditionWarnings.size).toBe(0);
    }
  });
});
