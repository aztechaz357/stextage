import { describe, expect, it } from 'vitest';
import { parseDeck } from './parse.ts';

const source = `# 題名

## 問い

- [依頼する](#採用)
- [そのまま](#現状維持)

<!-- scene: warn -->
<!-- effect: 予算-=48000, 顧客満足度+=20 -->
<!-- next: #現状維持 -->
## 採用

<!-- scene: ending -->
## 現状維持
`;

// @verifies SPEC-GAME-029 SPEC-GAME-030
describe('UT-GAMESTATE 状態の宣言と場面ごとの増減', () => {
  it('冒頭の初期値と見出し直前の増減を読む', () => {
    const { game } = parseDeck(`---
lang: ja
---
<!-- state: 予算=100000, 顧客満足度=+50, 収支=-20 -->
${source}`);
    expect(game?.nodes[0]?.initialState).toEqual([
      { name: '予算', value: 100000 },
      { name: '顧客満足度', value: 50 },
      { name: '収支', value: -20 },
    ]);
    expect(game?.nodes[2]).toMatchObject({
      kind: 'warn',
      next: '3',
      effects: [
        { name: '予算', value: -48000 },
        { name: '顧客満足度', value: 20 },
      ],
    });
    expect(game?.nodes[2]?.initialState).toBeUndefined();
    const english = parseDeck(
      `<!-- state: Customer satisfaction=50 -->\n${source.replace(
        '予算-=48000, 顧客満足度+=20',
        'Customer satisfaction += 20',
      )}`,
    ).game;
    expect(english?.nodes[2]?.effects).toEqual([{ name: 'Customer satisfaction', value: 20 }]);
  });

  it('不正な項目を警告し、有効な項目を残す', () => {
    const { game, scenes } = parseDeck(
      `<!-- state: 予算=100000, 予算=20, 得点=1.5, 巨大=9007199254740992 -->
${source.replace(
  '予算-=48000, 顧客満足度+=20',
  '予算-=48000, 予算+=10, 未宣言+=2, 予算=10, 予算+=1e3',
)}`,
    );
    expect(game?.nodes[0]?.initialState).toEqual([{ name: '予算', value: 100000 }]);
    expect(game?.nodes[2]?.effects).toEqual([{ name: '予算', value: -48000 }]);
    const [title] = scenes;
    const result = title?.children[1];
    if (!title || !result) throw new Error('題名と採用の場面が必要です');
    expect(game?.stateWarnings.get(title)?.map(({ reason }) => reason)).toEqual([
      'duplicate',
      'invalid',
      'invalid',
    ]);
    expect(game?.stateWarnings.get(result)?.map(({ reason }) => reason)).toEqual([
      'duplicate',
      'undeclared',
      'invalid',
      'invalid',
    ]);
  });

  it('コードや引用の中の指定と通常モードの指定を無視する', () => {
    const examples = [
      '    <!-- effect: 予算+=2 -->',
      '> <!-- effect: 予算+=3 -->',
      '```markdown\n<!-- effect: 予算+=4 -->\n```',
      '<!-- effect: 予算+=5 -->\n\n本文',
    ];
    for (const example of examples) {
      const { game } = parseDeck(
        `<!-- state: 予算=100000 -->
${source.replace('<!-- effect: 予算-=48000, 顧客満足度+=20 -->', example)}`,
      );
      expect(game?.nodes[2]?.effects).toBeUndefined();
      expect(game?.stateWarnings.size).toBe(0);
    }
    expect(parseDeck('<!-- state: 予算=1.5 -->\n# 題名\n').game).toBeUndefined();
    const { game } = parseDeck(source.replace('# 題名', '# 題名\n\n<!-- state: 予算=100 -->'));
    expect(game?.nodes[0]?.initialState).toBeUndefined();
  });
});
