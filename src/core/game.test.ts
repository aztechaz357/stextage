import { describe, expect, it } from 'vitest';
import { layoutFlow } from './flow.ts';
import type { Rect, SizedScene } from './layout.ts';
import { parseDeck, type Scene } from './parse.ts';

const text = `# 題名

## 問い

- [左](#落ちた)
- [右](#落ちた-1)
- [**まっすぐ**](#Goal)

<!-- scene: alert -->
## 落ちた！

<!-- scene: alert -->
## 落ちた？

<!-- scene: clear -->
## GOAL!

## まとめ

### 細かい話
`;
const nodesOf = (source: string) => parseDeck(source).game?.nodes;

// @verifies SPEC-GAME-001 SPEC-GAME-003
describe('UT-GAME 選んで進む発表の読み取り', () => {
  it('選択肢の行き先と、結果の種類を読む。同じ名前の見出しも見分ける', () => {
    const nodes = nodesOf(text) ?? [];
    expect(nodes.map(({ id, kind }) => [id, kind])).toEqual([
      ['0', undefined],
      ['1', undefined],
      ['2', 'alert'],
      ['3', 'alert'],
      ['4', 'clear'],
      ['5', undefined],
    ]);
    expect(nodes[1]?.choices.map(({ to }) => to)).toEqual(['2', '3', '4']);
  });

  it('次に進む場面から、選択肢の結果を除く', () => {
    expect(nodesOf(text)?.map(({ next }) => next)).toEqual([
      '1',
      undefined,
      '5',
      '5',
      '5',
      undefined,
    ]);
  });

  it('印か選択肢のどちらかがなければ、ふつうの発表にする', () => {
    expect(nodesOf(text.replace(/<!-- scene.*-->\n/g, ''))).toBeUndefined();
    expect(nodesOf(text.replace(/^- .*\n/gm, ''))).toBeUndefined();
  });

  it('代償の場面からは、先へ進める', () => {
    const nodes = nodesOf(
      text.replace('<!-- scene: alert -->\n## 落ちた？', '<!-- scene: warn -->\n## 落ちた？'),
    );
    expect(nodes?.[3]).toMatchObject({ kind: 'warn', next: '5' });
  });

  it('結末の場面で話を終え、後ろの場面へは進まない', () => {
    const nodes = nodesOf(`${text}\n<!-- scene: ending -->\n## 終わり\n\n## おまけ\n`);
    expect(nodes?.[5]).toMatchObject({ next: '7' });
    expect(nodes?.[6]).toMatchObject({ kind: 'ending' });
    expect(nodes?.[6]?.next).toBeUndefined();
  });

  it('見出しへのリンクでない項目がある一覧は、選択肢にしない', () => {
    expect(nodesOf(text.replace('(#落ちた)', '(#ない見出し)'))).toBeUndefined();
    expect(nodesOf(text.replace('- [左](#落ちた)', '- 左'))).toBeUndefined();
  });
});

// @verifies SPEC-GAME-008
describe('UT-KIND 場面の種類の書き間違い', () => {
  const unknown = (source: string) =>
    parseDeck(source).scenes.flatMap(({ children }) => children.map((c) => c.unknownKind));

  it('選択肢のある文書では、ない種類の名前を残す', () => {
    const wrong = text
      .replaceAll('scene: alert', 'scene: alrt')
      .replace('scene: clear', 'scene: CLEAR');
    expect(unknown(wrong)).toEqual([undefined, 'alrt', 'alrt', undefined, undefined]);
    expect(nodesOf(wrong)?.[4]?.kind).toBe('clear');
    // 印が全部間違っていて、ふつうの発表として動くときも知らせる
    expect(unknown(text.replace(/scene: \w+/g, 'scene: alrt'))).toContain('alrt');
  });

  it('選択肢のない文書では、書いた人のメモかもしれないので、何もしない', () => {
    expect(unknown('# A\n\n<!-- scene: opening -->\n## B\n')).toEqual([undefined]);
  });
});

// @verifies SPEC-GAME-010
describe('UT-BROKEN 行き先のない選択肢', () => {
  const broken = (source: string) => [...parseDeck(source).brokenChoices.values()];

  it('行き先のないリンクをすべて挙げ、記号や大文字の違いなら正しい名前を添える', () => {
    const wrong = text.replace('(#落ちた)', '(#落ちた！)').replace('(#落ちた-1)', '(#ない見出し)');
    expect(broken(wrong)).toEqual([
      [
        { label: '左', name: '落ちた！', hint: '落ちた' },
        { label: '右', name: 'ない見出し' },
      ],
    ]);
    expect(broken(text)).toEqual([]);
  });

  it('種類の印がない文書と、リンクでない項目がある一覧では、知らせない', () => {
    const wrong = text.replace('(#落ちた)', '(#ない見出し)');
    expect(broken(wrong.replace(/<!-- scene.*-->\n/g, ''))).toEqual([]);
    expect(broken(wrong.replace('- [右](#落ちた-1)', '- 右'))).toEqual([]);
  });
});

// @verifies SPEC-GAME-011
describe('UT-HOLES 話の穴', () => {
  const holes = (source: string) => {
    const { game } = parseDeck(source);
    return [game?.sameWay.size, [...(game?.unexplained ?? [])].map(({ title }) => title)];
  };

  it('見出しだけの失敗を挙げ、ノートだけのものも含める', () => {
    expect(holes(text)).toEqual([0, ['落ちた！', '落ちた？']]);
    const noted = text.replace('## 落ちた！\n', '## 落ちた！\n\n<!-- note: 間をとる -->\n');
    expect(holes(noted)).toEqual([0, ['落ちた！', '落ちた？']]);
    const explained = text
      .replace('## 落ちた！\n', '## 落ちた！\n\n足場がなかった。\n')
      .replace('## 落ちた？\n', '## 落ちた？\n\n### なぜ\n');
    expect(holes(explained)).toEqual([0, []]);
  });

  it('すべての選択肢が同じ場面へ進む一覧を挙げる。選択肢が 1 つなら挙げない', () => {
    const same = text.replace('(#落ちた-1)', '(#落ちた)').replace('(#Goal)', '(#落ちた)');
    expect(holes(same)[0]).toBe(1);
    // わざとそうした一覧。印は、次のブロックだけに効く
    expect(holes(same.replace('- [左]', '<!-- same -->\n- [左]'))[0]).toBe(0);
    expect(holes(same.replace('- [左]', '<!-- note: a -->\n<!-- same -->\n\n- [左]'))[0]).toBe(0);
    expect(holes(same.replace('- [左]', '<!-- same -->\n文。\n\n- [左]'))[0]).toBe(1);
    expect(holes(text.replace(/- \[(左|右).*\n/g, ''))[0]).toBe(0);
  });
});

// @verifies SPEC-GAME-006
describe('UT-FLOW フローチャートの配置', () => {
  let count = 0;
  let heightScale = 1;
  const size = ({ children }: Scene): SizedScene => ({
    id: String(count++),
    pages: [{ w: 960, h: heightScale * (300 + count * 40) }],
    children: children.map(size),
  });
  const place = (source = text, pageHeightScale = 1) => {
    heightScale = pageHeightScale;
    count = 0;
    const deck = parseDeck(source);
    const flow = layoutFlow(deck.scenes.map(size), deck.game?.nodes ?? []);
    const rect = (id: string) => flow.frames.find((frame) => frame.id === id)?.rect as Rect;
    return { flow, rect };
  };
  // @verifies SPEC-GAME-014
  it('前の問いへの指定を戻る矢印で結ぶ', () => {
    const { flow } = place(text.replace('## まとめ', '<!-- next: #問い -->\n## まとめ'));
    const loop = flow.routes.find(({ from, to }) => from === '5' && to === '1');
    expect(loop?.back).toBe(true);
    expect(loop?.middle.y).toBeLessThan(Math.min(...flow.frames.map((frame) => frame.rect.y)));
  });

  // @verifies SPEC-GAME-016 SPEC-GAME-017 SPEC-GAME-018
  it('失敗からヒントへ進む道と、失敗とヒントから問いへ戻る道を分ける', () => {
    const source = text
      .replace('## 落ちた！', '<!-- next: #まとめ -->\n## 落ちた！')
      .replace('## まとめ', '<!-- next: @retry -->\n## まとめ');
    const game = parseDeck(source).game;
    expect(game?.nextWarnings.size).toBe(0);
    expect(game?.nodes[2]).toMatchObject({ kind: 'alert', next: '5' });
    const { flow } = place(source);
    expect(
      flow.routes.filter((r) => ['2', '5'].includes(r.from)).map((r) => [r.from, r.to, !!r.retry]),
    ).toEqual([
      ['2', '5', false],
      ['2', '1', true],
      ['5', '1', true],
    ]);
  });

  const centerY = ({ y, h }: Rect) => y + h / 2;

  it('進む道を左から右へ真っすぐに、失敗の場面をその上下に置く', () => {
    const { rect } = place();
    const main = ['0', '1', '4', '5'].map(rect);
    for (const [i, now] of main.entries()) {
      expect(centerY(now)).toBeCloseTo(centerY(rect('0')));
      const before = main[i - 1];
      if (before) expect(now.x).toBeGreaterThan(before.x + before.w);
    }
    expect(rect('2').y + rect('2').h).toBeLessThan(rect('4').y);
    expect(rect('3').y).toBeGreaterThan(rect('4').y + rect('4').h);
  });

  it('代償の場面を、進む道と失敗の場面の間に置く', () => {
    const { rect } = place(
      text
        .replace('- [**ま', '- [横](#横道)\n- [**ま')
        .replace('<!-- scene: clear', '<!-- scene: warn -->\n## 横道\n\n<!-- scene: clear'),
    );
    // 題名 0、問い 1、失敗 2 と 3、代償 4、クリア 5
    expect(centerY(rect('5'))).toBeCloseTo(centerY(rect('0')));
    expect(rect('4').y + rect('4').h).toBeLessThan(rect('5').y);
    expect(Math.min(rect('2').y, rect('3').y)).toBeLessThan(rect('4').y);
  });

  it('戻る矢印が、問いの上にある箱を横切らないよう、失敗の場面を下に置く', () => {
    const source = `# 題名

## 問い

- [回り道](#回り道)
- [近道](#近道)

<!-- scene: warn -->
## 回り道

<!-- scene: ending -->
## 回り道の結末

<!-- scene: clear -->
## 近道

## 次の問い

- [外れ](#外れ)
- [当たり](#当たり)

<!-- scene: alert -->
## 外れ

<!-- scene: ending -->
## 当たり
`;

    const wrapped = place(source);
    const retry = wrapped.flow.routes.find(({ from, to }) => from === '6' && to === '5');
    const question = wrapped.rect('5');
    expect(retry?.retry).toBe(true);
    expect(retry?.tip.y).toBeGreaterThanOrEqual(question.y);
    expect(retry?.tip.y).toBeLessThanOrEqual(question.y + question.h);
    expect([question.x, question.x + question.w]).toContain(retry?.tip.x);
    expect(question.y).toBeGreaterThan(wrapped.rect('3').y + wrapped.rect('3').h);

    const { flow, rect } = place(source, 2);
    // 回り道の結末 3 と次の問い 5 は同じ列、外れ 6 と当たり 7 はその次の列
    expect(rect('3').y + rect('3').h).toBeLessThan(rect('5').y);
    expect(rect('6').y).toBeGreaterThan(rect('7').y + rect('7').h);
    const tip = flow.routes.find(({ from, to }) => from === '6' && to === '5')?.tip;
    expect(tip?.y).toBe(rect('5').y + rect('5').h);
  });

  it('場面は重ならず、全体の範囲に入る', () => {
    const { flow } = place();
    const outer = flow.frames.filter(({ depth }) => depth < 2).map((frame) => frame.rect);
    expect(outer).toHaveLength(6);
    for (const [i, a] of outer.entries()) {
      expect(Math.min(a.x, a.y)).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w).toBeLessThanOrEqual(flow.bounds.w);
      expect(a.y + a.h).toBeLessThanOrEqual(flow.bounds.h);
      for (const b of outer.slice(i + 1))
        expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(
          false,
        );
    }
  });

  it('矢印で、選択肢の行き先と、失敗から問いに戻る道を結ぶ', () => {
    const routes = place().flow.routes.map(({ from, to, back }) => [from, to, back]);
    expect(routes).toEqual([
      ['0', '1', false],
      ['1', '2', false],
      ['1', '3', false],
      ['1', '4', false],
      ['2', '1', true],
      ['3', '1', true],
      ['4', '5', false],
    ]);
  });
});

// @verifies SPEC-GAME-015
describe('UT-NEXT 次の場面の指定', () => {
  it('競合、行き先の誤り、自分への指定を知らせ、元の進み方を保つ', () => {
    const source = `${text}\n<!-- scene: ending -->\n## 終了\n`;
    for (const [heading, target, reason] of [
      ['問い', 'まとめ', 'conflict'],
      ['落ちた！', '不明', 'missing'],
      ['落ちた！', '落ちた', 'self'],
      ['終了', '問い', 'conflict'],
      ['GOAL!', '不明', 'missing'],
      ['GOAL!', 'goal', 'self'],
      ['まとめ', '細かい話', 'self'],
    ]) {
      const game = parseDeck(
        source.replace(`## ${heading}`, `<!-- next: #${target} -->\n## ${heading}`),
      ).game;
      expect([...(game?.nextWarnings.values() ?? [])]).toEqual([reason]);
      expect(game?.nodes).toEqual(nodesOf(source));
    }
  });
});
