import { describe, expect, it } from 'vitest';
import { findInDiagram } from './diagram-lines.ts';

const find = (code: string, ast: string) => {
  const lines = findInDiagram(code, ast);
  return lines && [lines.first, lines.last];
};

// @verifies SPEC-PLACE-018
describe('UT-DIAGLINE 図の部品を書いた行', () => {
  it('フローチャートでは、形を書いた行を選び、文字の中の名前や見た目の行は選ばない', () => {
    const code = `flowchart LR
  A[B の話] --> C
  C -->|B へ| B[二番]
  %% B
  A -- 長い --> C --> D
  my-B --> D
  style B fill:#fff
  class D hot`;
    expect(find(code, 'n:A')).toEqual([1, 1]);
    expect(find(code, 'n:B')).toEqual([2, 2]);
    expect(find(code, 'n:D')).toEqual([4, 4]);
    expect(find(code, 'n:my-B')).toEqual([5, 5]);
    expect(find(code, 'e:C>B')).toEqual([2, 2]);
    expect(find(code, 'e:A>C')).toEqual([1, 1]);
    expect(find(code, 'e:A>C#2')).toEqual([4, 4]);
    expect(find(code, 'e:C>D')).toEqual([4, 4]);
  });

  it('クラス図と ER 図では、中身の終わりまでを選ぶ', () => {
    const classes = `classDiagram
  User "1" --> "0..*" Order : 発注する
  class User {
    -id : int
    +rename(name) void
  }
  class Order
  Repo <|.. SqlRepo`;
    expect(find(classes, 'n:User')).toEqual([2, 5]);
    expect(find(classes, 'n:Order')).toEqual([6, 6]);
    expect(find(classes, 'n:SqlRepo')).toEqual([7, 7]);
    expect(find(classes, 'e:User>Order')).toEqual([1, 1]);
    expect(find(classes, 'e:Repo>SqlRepo')).toEqual([7, 7]);
    const tables = 'erDiagram\n  USER ||--o{ POST : writes\n  POST {\n    int id\n  }';
    expect(find(tables, 'n:USER')).toEqual([1, 1]);
    expect(find(tables, 'n:POST')).toEqual([2, 4]);
    expect(find(tables, 'e:USER>POST')).toEqual([1, 1]);
  });

  it('状態遷移図では、入れ子の枠・始まりと終わり・何行ものメモを選ぶ', () => {
    const code = `stateDiagram-v2
  [*] --> Idle
  Idle --> Run: 始める
  state Run {
    P --> In
    state In {
      Q --> R
    }
  }
  Run --> [*]
  note right of Idle: 短い
  note left of Run
    長い
  end note`;
    expect(find(code, 'n:[*]start')).toEqual([1, 1]);
    expect(find(code, 'n:[*]end')).toEqual([9, 9]);
    expect(find(code, 's:Run')).toEqual([3, 8]);
    expect(find(code, 's:In')).toEqual([5, 7]);
    expect(find(code, 'e:[*]start>Idle')).toEqual([1, 1]);
    expect(find(code, 'note:1')).toEqual([10, 10]);
    expect(find(code, 'note:2')).toEqual([11, 13]);
  });

  it('シーケンス図では、同じ相手への何本目かを数える', () => {
    const code = `sequenceDiagram
  participant A
  A->>+B: 一回目
  Note over A,B: 待つ
  B-->>-A: A->>B
  A->>B: 二回目`;
    expect(find(code, 'm:A>B')).toEqual([2, 2]);
    expect(find(code, 'm:A>B#2')).toEqual([5, 5]);
    expect(find(code, 'm:B>A')).toEqual([4, 4]);
    expect(find(code, 'note:1')).toEqual([3, 3]);
  });

  it('見分けられない部品は、推測しない', () => {
    expect(find('flowchart LR\n  A --> B', 'n:Z')).toBeUndefined();
    expect(find('flowchart LR\n  A --> B', 'x')).toBeUndefined();
  });
});
