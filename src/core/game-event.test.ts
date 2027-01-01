import { describe, expect, it } from 'vitest';
import { authorMap } from './author-map.ts';
import { checkFlow } from './check-flow.ts';
import { layoutFlow } from './flow.ts';
import { GAME_LAYOUTS } from './game.ts';
import { isTerminalNode } from './game-review.ts';
import type { SizedScene } from './layout.ts';
import { parseDeck, type Scene } from './parse.ts';

const source = `<!-- state: 来店客=30 -->
# 店舗経営

## 最初の判断

- [準備する](#準備完了)
- [見送る](#現状維持)

<!-- scene: clear -->
<!-- next: #新ビル開業 -->
## 準備完了

<!-- scene: warn -->
<!-- next: #新ビル開業 -->
## 現状維持

<!-- scene: event -->
<!-- effect: 来店客+=20 -->
## 新ビル開業

来店客は毎時 30 人から 50 人に増えました。

## 人員を増やす？

- [増員する](#営業継続)
- [今のまま](#営業終了)

<!-- scene: clear -->
## 営業継続

<!-- scene: ending -->
## 営業終了`;

function sizeOf(scenes: Scene[]): SizedScene[] {
  let id = 0;
  const visit = (scene: Scene): SizedScene => ({
    id: String(id++),
    pages: [{ w: 960, h: 320 }],
    children: scene.children.map(visit),
  });
  return scenes.map(visit);
}

// @verifies SPEC-GAME-045 SPEC-GAME-048
describe('UT-EVENT イベント場面', () => {
  it('next 省略時は選択肢の結果でない次の場面に進み、effect と next と終端判定が正しく働く', () => {
    const deck = parseDeck(source);
    const nodes = deck.game?.nodes ?? [];
    const event = nodes[4];
    expect(event).toMatchObject({
      kind: 'event',
      next: '5',
      effects: [{ name: '来店客', value: 20 }],
    });
    expect(isTerminalNode(event)).toBe(false);
    expect(nodes[2]?.next).toBe('4');
    expect(nodes[3]?.next).toBe('4');

    const explicit = parseDeck(
      source.replace('<!-- scene: event -->', '<!-- scene: event -->\n<!-- next: #営業終了 -->'),
    );
    expect(explicit.game?.nodes[4]?.next).toBe('7');

    const terminal = parseDeck(`## 問い

- [進む](#知らせ)

<!-- scene: event -->
## 知らせ`);
    expect(isTerminalNode(terminal.game?.nodes[1])).toBe(true);
  });

  it('4 種類の配置すべてで重ならずに本筋へ置かれ、実線矢印とフロー確認で扱える', () => {
    const deck = parseDeck(source);
    const game = deck.game;
    if (!game) throw Error('ゲームが必要です');
    expect(checkFlow(game)).toEqual([]);

    const sized = sizeOf(deck.scenes);
    for (const style of GAME_LAYOUTS) {
      const flow = layoutFlow(sized, game.nodes, style);
      const outer = flow.frames.filter(({ depth }) => depth < 2).map((frame) => frame.rect);
      for (const [i, a] of outer.entries()) {
        for (const b of outer.slice(i + 1)) {
          expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(
            false,
          );
        }
      }
      const incoming = flow.routes.filter((route) => route.to === '4');
      const outgoing = flow.routes.filter((route) => route.from === '4');
      expect(incoming.length).toBeGreaterThanOrEqual(2);
      expect(incoming.every((route) => !route.retry)).toBe(true);
      expect(outgoing.map((route) => [route.to, !!route.retry])).toEqual([['5', false]]);

      if (style === 'branch') {
        const question = flow.frames.find((frame) => frame.id === '1')?.rect;
        const event = flow.frames.find((frame) => frame.id === '4')?.rect;
        if (!question || !event) throw Error('問いとイベントの枠が必要です');
        const centerX = (rect: typeof question) => rect.x + rect.w / 2;
        expect(centerX(event)).toBeCloseTo(centerX(question));
      }
    }

    const map = authorMap(game);
    expect(map.cards.get('4')?.node.kind).toBe('event');
  });
});
