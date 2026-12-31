import { describe, expect, it } from 'vitest';
import { applyEffects } from './game-values.ts';

// @verifies SPEC-GAME-031
describe('UT-EFFECT 到着時の増減', () => {
  it('到着時の増減は安全な整数を超えない値だけ反映する', () => {
    const before = new Map([
      ['上限', Number.MAX_SAFE_INTEGER],
      ['下限', Number.MIN_SAFE_INTEGER],
      ['予算', 100000],
    ]);
    const after = applyEffects(before, [
      { name: '上限', value: 1 },
      { name: '下限', value: -1 },
      { name: '予算', value: -48000 },
      { name: '未宣言', value: 1 },
    ]);
    expect([...after]).toEqual([
      ['上限', Number.MAX_SAFE_INTEGER],
      ['下限', Number.MIN_SAFE_INTEGER],
      ['予算', 52000],
    ]);
    expect(before.get('予算')).toBe(100000);
  });
});
