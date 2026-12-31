import { describe, expect, it } from 'vitest';
import { GAME_LAYOUTS } from './game.ts';
import { parseDeck } from './parse.ts';

const game = `# 発表

## 問い

- [続ける](#結果)

<!-- scene: clear -->
## 結果
`;

// @verifies SPEC-GAME-027
describe('UT-GAMELAYOUT 選んで進む発表の地図の初期配置', () => {
  it('冒頭の指定で初期配置を選べる', () => {
    const frontMatter = '---\nlang: ja\n---\n\n<!-- 作業メモ -->\n';
    for (const layout of GAME_LAYOUTS) {
      const deck = parseDeck(`${frontMatter}<!-- game-layout: ${layout} -->\n\n${game}`);
      expect(deck.game?.layout).toBe(layout);
      expect(deck.scenes[0]?.lines[0]).toBe(7);
    }
  });

  it('指定がないか値を知らないときは川の流れになる', () => {
    expect(parseDeck(game).game?.layout).toBe('river');
    expect(parseDeck(`<!-- game-layout: unknown -->\n\n${game}`).game?.layout).toBe('river');
  });

  it('本文や引用の中の指定は使わない', () => {
    expect(parseDeck(`${game}\n<!-- game-layout: snake -->`).game?.layout).toBe('river');
    expect(parseDeck(`> <!-- game-layout: snake -->\n\n${game}`).game?.layout).toBe('river');
    expect(
      parseDeck(`\`\`\`markdown\n<!-- game-layout: snake -->\n\`\`\`\n\n${game}`).game?.layout,
    ).toBe('river');
  });

  it('配置指定だけでは選んで進む発表にならない', () => {
    expect(
      parseDeck('<!-- game-layout: linear -->\n\n# 発表\n\nふつうの本文').game,
    ).toBeUndefined();
  });
});
