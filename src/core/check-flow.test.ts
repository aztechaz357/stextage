import { describe, expect, it } from 'vitest';
import { checkFlow } from './check-flow.ts';
import { parseDeck } from './parse.ts';

function findings(source: string) {
  const { game } = parseDeck(source);
  if (!game) throw Error('ゲームモードの原稿が必要です');
  return checkFlow(game);
}
const check = (source: string) =>
  findings(source).map(({ kind, path }) => [kind, ...path.map((p) => p.title)]);
const example = `## 問い

- [A](#失敗)
- [B](#成功)

<!-- scene: alert -->
<!-- next: #ヒント -->
## 失敗

もう一度考えてみよう。

<!-- next: #失敗 -->
## ヒント

条件を確認しよう。

<!-- scene: ending -->
## 成功

## 振り返り`;

// @verifies SPEC-GAME-019 SPEC-GAME-020
describe('UT-FLOWCHECK 原稿全体の経路の検証', () => {
  it('結末の後ろの補足と、選び直せば出られる循環を区別する', () => {
    expect(check(example)).toEqual([
      ['unreachable', '振り返り'],
      ['forward', '失敗', 'ヒント', '失敗'],
    ]);
    expect(findings(example)[0]?.path[0]).toMatchObject({ id: '4', line: 20 });
  });
  it('選択肢を変えても外に出られない循環を警告する', () => {
    expect(check(example.replace('<!-- scene: alert -->', ''))).toContainEqual([
      'trapped',
      '失敗',
      'ヒント',
      '失敗',
    ]);
    expect(
      check(
        example
          .replace('[B](#成功)', '[B](#失敗)')
          .replace('<!-- next: #失敗 -->', '<!-- next: @retry -->'),
      ),
    ).toContainEqual(['trapped', '問い', '失敗', 'ヒント', '問い']);
  });
  it('選択で抜けられる問い、失敗の標準動作、通常の最終場面は警告しない', () => {
    expect(
      check(`## 問い

- [A](#失敗)
- [B](#前進)
- [C](#問い)

<!-- scene: alert -->
## 失敗

<!-- scene: clear -->
## 前進

## 終わり`),
    ).toEqual([]);
  });
  it('共通のヒントに別の問いの出口を混ぜない', () => {
    const shared = `## 開始

- [A](#左)
- [B](#右)

## 左

- [試す](#共通)

## 右

- [試す](#共通)
- [終える](#終了)

<!-- next: @retry -->
## 共通

<!-- scene: ending -->
## 終了`;
    expect(check(shared)).toEqual([['trapped', '左', '共通', '左']]);
    expect(check(shared.replace('- [A](#左)', '- [A](#右)'))).toEqual([['unreachable', '左']]);
  });
  it('共通の失敗へ別の問いを経て進んだとき、直前にその失敗を選べた問いに戻る', () => {
    const source = `## 開始

- [進む](#入口)

## 未訪問

- [試す](#失敗)

## 入口

- [進む](#次)
- [試す](#失敗)
- [終了](#終了)

## 次

- [進む](#解説)

<!-- next: #失敗 -->
## 解説

<!-- scene: alert -->
## 失敗

<!-- scene: ending -->
## 終了`;
    expect(check(source)).toEqual([['unreachable', '未訪問']]);
  });
  it('同じ循環に違う向きから入っても一度だけ知らせる', () => {
    expect(
      check(`## 開始

- [左](#左)
- [右](#右)

## 左

- [進む](#甲)

## 右

- [進む](#乙)

<!-- scene: clear -->
<!-- next: #乙 -->
## 甲

<!-- next: #甲 -->
## 乙`),
    ).toEqual([['trapped', '甲', '乙', '甲']]);
  });
  it('履歴がない再挑戦は標準の進行に従い、リンク切れを重ねて報告しない', () => {
    expect(
      check(`<!-- next: @retry -->
## 導入

- [なし](#不明)

## 問い

- [次へ](#成功)

<!-- scene: ending -->
## 成功`),
    ).toEqual([]);
  });
});

// @verifies SPEC-GAME-036
describe('UT-NEXTFLOW 条件付きの候補と問いの履歴の検証', () => {
  it('条件の矛盾にかかわらず既定の行き先と各候補を調べる', () => {
    expect(
      check(`<!-- state: 得点=69 -->
## 問い

- [進む](#判定)

<!-- scene: warn -->
<!-- next-if: 得点 >= 70 #成功 -->
<!-- next-if: 得点 >= 90 #循環 -->
<!-- next: #既定 -->
## 判定

<!-- next: #判定 -->
## 循環

<!-- scene: ending -->
## 既定

<!-- scene: ending -->
## 成功`),
    ).toEqual([['forward', '判定', '循環', '判定']]);
  });

  it('条件付きの再挑戦でも、到達していない問いの出口は使わない', () => {
    expect(
      check(`<!-- state: 得点=0 -->
## 開始

- [左へ](#左)

## 左

- [進む](#共通)

## 右

- [進む](#共通)
- [終了する](#終了)

<!-- next-if: 得点 >= 0 @retry -->
<!-- next: #別の場面 -->
## 共通

<!-- next: #共通 -->
## 別の場面

<!-- scene: ending -->
## 終了`),
    ).toEqual([
      ['unreachable', '右'],
      ['unreachable', '終了'],
      ['trapped', '共通', '別の場面', '共通'],
      ['trapped', '左', '共通', '左'],
    ]);
  });
});
