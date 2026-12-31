import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { layoutFlow, linksOf, type Route } from './flow.ts';
import type { GameLayout, GameNode } from './game.ts';
import type { Rect, SizedScene } from './layout.ts';
import { parseDeck, type Scene } from './parse.ts';

const styles: GameLayout[] = ['linear', 'river', 'snake', 'branch'];
const source = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const sized = (scenes: Scene[], heights: number[], width = 1060) => {
  let next = 0;
  const visit = (scene: Scene): SizedScene => {
    const i = next++;
    return {
      id: String(i),
      pages: [{ w: width, h: heights[i] ?? 260 }],
      children: scene.children.map(visit),
    };
  };
  return scenes.map(visit);
};
const zoom = ({ w, h }: Rect) => Math.min(1280 / w, 720 / h);

// @verifies SPEC-GAME-025
describe('UT-WRAP 選んで進む発表の地図の配置', () => {
  it('長い原稿を川の流れで並べると横一列より大きく映る', () => {
    for (const name of ['five-questions.ja.md', 'five-questions.md']) {
      const { scenes, game } = parseDeck(source(`../../examples/${name}`));
      const sizes = sized(
        scenes,
        [83, 171, 206, 124, 171, 206, 124, 171, 206, 124, 171, 206, 124, 171, 206, 206],
      );
      const nodes = game?.nodes ?? [];
      const questions = nodes.filter(({ choices }) => choices.length);
      expect(questions).toHaveLength(5);
      expect(questions.map(({ choices }) => choices.length)).toEqual([2, 2, 2, 2, 2]);
      const maps = styles.map((style) => layoutFlow(sizes, nodes, style));
      const [linear, river, snake, branch] = maps as [
        (typeof maps)[number],
        (typeof maps)[number],
        (typeof maps)[number],
        (typeof maps)[number],
      ];
      expect(zoom(river.bounds)).toBeGreaterThan(zoom(linear.bounds));
      expect(zoom(snake.bounds)).toBeGreaterThan(zoom(linear.bounds));
      const xs = questions.map(({ id }) => branch.frames.find((item) => item.id === id)?.rect.x);
      expect(new Set(xs).size).toBe(1);
      expect(new Set(maps.map((map) => JSON.stringify(map.frames))).size).toBe(4);
      for (const map of maps)
        expect(map.routes.map(({ from, to, retry }) => [from, to, retry])).toEqual(
          linksOf(nodes).map(({ from, to, retry }) => [from, to, retry]),
        );
    }
  });

  it('日英の短い見本では、折り返さずに次の問いへ進む', () => {
    for (const name of ['game.ja.md', 'game.md']) {
      const { scenes, game } = parseDeck(source(`../../examples/${name}`));
      const sizes = sized(scenes, [186, 496, 412, 370, 412, 365, 531, 370, 508, 370]);
      const nodes = game?.nodes ?? [];
      for (const style of ['river', 'snake'] as const) {
        const map = layoutFlow(sizes, nodes, style);
        const questions = nodes
          .filter(({ choices }) => choices.length)
          .map(({ id }) => map.frames.find((item) => item.id === id)?.rect.x ?? 0);
        expect(questions).toHaveLength(2);
        expect(questions[1]).toBeGreaterThan(questions[0] as number);
        expect(map.frames.map(({ id }) => id)).toEqual(nodes.map(({ id }) => id));
      }
    }
  });
});

type Point = Pick<Rect, 'x' | 'y'>;

/** SVG に渡す経路を細かく測り、内部で使う当たり判定とは別に確かめる。 */
function pointsOf({ path }: Route): Point[] {
  const points: Point[] = [];
  for (const segment of path.matchAll(/([MLCQ]) ([^MLCQ]+)/g)) {
    const coords = segment[2]?.trim().split(/\s+/).map(Number) ?? [];
    const pairs: Point[] = [];
    for (let i = 0; i < coords.length; i += 2)
      pairs.push({ x: coords[i] as number, y: coords[i + 1] as number });
    if (!points.length) {
      points.push(...pairs);
      continue;
    }
    const start = points.at(-1) as Point;
    for (let step = 1; step <= 160; step++) {
      const t = step / 160;
      let level = [start, ...pairs];
      while (level.length > 1) {
        level = level.slice(1).map((next, i) => {
          const previous = level[i] as Point;
          return { x: previous.x * (1 - t) + next.x * t, y: previous.y * (1 - t) + next.y * t };
        });
      }
      points.push(level[0] as Point);
    }
  }
  return points;
}

const inside = ({ x, y }: Point, rect: Rect, pad = 0) =>
  x > rect.x - pad && x < rect.x + rect.w + pad && y > rect.y - pad && y < rect.y + rect.h + pad;
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// @verifies SPEC-GAME-026
describe('UT-ROUTE 選んで進む発表の地図の衝突回避', () => {
  it('高さと幅が異なる場面や共有するヒントを結び、ほかの場面と文字を避ける', () => {
    const labels = new Map([
      ['よく考えてから長い選択肢を選ぶ', { w: 580, h: 148 }],
      ['ヒントを詳しく読んでから進む', { w: 420, h: 112 }],
      ['次へ進む', { w: 190, h: 88 }],
      ['一度戻る', { w: 250, h: 88 }],
    ]);
    const [long, shared, onward, back] = [...labels.keys()] as [string, string, string, string];
    const nodes: GameNode[] = [
      { id: 'start', title: true, choices: [], next: 'one' },
      {
        id: 'one',
        title: false,
        choices: [
          { label: long, to: 'fail' },
          { label: shared, to: 'hint' },
          { label: onward, to: 'clear' },
        ],
      },
      { id: 'fail', title: false, kind: 'alert', choices: [], next: 'hint', nextMode: 'fixed' },
      { id: 'clear', title: false, kind: 'clear', choices: [], next: 'two' },
      {
        id: 'two',
        title: false,
        choices: [
          { label: onward, to: 'three' },
          { label: shared, to: 'hint' },
        ],
      },
      { id: 'hint', title: false, kind: 'warn', choices: [], nextMode: 'retry', next: 'three' },
      {
        id: 'three',
        title: false,
        choices: [
          { label: back, to: 'one' },
          { label: long, to: 'fail' },
          { label: onward, to: 'ending' },
        ],
      },
      { id: 'ending', title: false, kind: 'ending', choices: [] },
    ];
    const heights = [250, 760, 550, 170, 580, 420, 180, 430];
    const pages = nodes.map(({ id }, i) => ({
      id,
      pages: [{ w: 560 + (i % 3) * 190, h: heights[i] as number }],
      children: [],
    }));
    for (const style of styles) {
      const map = layoutFlow(pages, nodes, style, labels);
      expect(map.frames.filter(({ id }) => id === 'hint')).toHaveLength(1);
      expect(map.routes.map(({ from, to }) => [from, to])).toEqual(
        linksOf(nodes).map(({ from, to }) => [from, to]),
      );
      for (const [i, { rect }] of map.frames.entries()) {
        for (const other of map.frames.slice(i + 1)) expect(overlaps(rect, other.rect)).toBe(false);
      }
      for (const route of map.routes) {
        const points = pointsOf(route);
        const endpoints = map.frames.filter(({ id }) => id === route.from || id === route.to);
        expect(
          endpoints.some(({ rect }) => points.some((point) => inside(point, rect, -1))),
          `${style} ${route.from} → ${route.to}`,
        ).toBe(false);
        const rad = (route.tip.angle * Math.PI) / 180;
        const wing = [-26, 26].map((y) => ({
          x: route.tip.x - 44 * Math.cos(rad) - y * Math.sin(rad),
          y: route.tip.y - 44 * Math.sin(rad) + y * Math.cos(rad),
        }));
        const otherLabels = map.routes.flatMap((other) => {
          const size = other.label && other !== route && labels.get(other.label);
          return size
            ? [{ ...size, x: other.middle.x - size.w / 2, y: other.middle.y - size.h / 2 }]
            : [];
        });
        const foreign = [
          ...map.frames
            .filter(({ id }) => id !== route.from && id !== route.to)
            .map(({ rect }) => rect),
          ...otherLabels,
        ];
        expect(
          foreign.find(
            (rect) =>
              points.some((point) => inside(point, rect, 7)) ||
              [route.tip, ...wing].some((point) => inside(point, rect)),
          ),
          `${style} ${route.from} → ${route.to}`,
        ).toBeUndefined();
      }
    }
  });
});

// @verifies SPEC-GAME-035
describe('UT-NEXTMAP 条件付きの候補と既定経路の地図', () => {
  it('どの配置でも同じ行き先への条件付き経路と既定経路を分ける', () => {
    const { game, scenes } = parseDeck(`<!-- state: 得点=70 -->
## 問い

- [進む](#判定)

<!-- scene: warn -->
<!-- next-if: 得点 >= 70 #成功 -->
<!-- next-if: 得点 == 70 @retry -->
<!-- next: #成功 -->
## 判定

<!-- scene: ending -->
## 成功`);
    if (!game) throw Error('ゲームモードの原稿が必要です');
    for (const style of styles) {
      const { routes } = layoutFlow(sized(scenes, []), game.nodes, style, new Map(), '既定');
      const paths = routes.filter(({ from }) => from === '1');
      expect(
        paths.map(({ to, condition, fallback, label }) => [to, condition, fallback, label]),
      ).toEqual([
        ['2', 0, undefined, '得点 >= 70'],
        ['0', 1, undefined, '得点 == 70'],
        ['2', undefined, true, '既定'],
        ['0', undefined, undefined, undefined],
      ]);
      expect(new Set(paths.map(({ path }) => path)).size).toBe(paths.length);
    }
  });
});
