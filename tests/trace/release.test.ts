import { describe, expect, it } from 'vitest';
import { releaseNotes, targetOf } from '../../spec/tools/release.ts';

const en = '# Changelog\n\n## 0.2.0\n\n- New\n\n## 0.1.0\n\n- First\n';
const ja = '# 変更履歴\n\n## 0.2.0\n\n- 新しい\n';

// @verifies SPEC-ARCH-007
describe('UT-RELEASE 公開してよい版か', () => {
  it('タグ・版の番号・英日の変更履歴がそろえば、英語の変更点を返す', () => {
    expect(releaseNotes('v0.2.0', '0.2.0', { en, ja })).toBe('- New\n');
  });

  it('タグと版の番号が違えば断る', () => {
    expect(() => releaseNotes('v0.3.0', '0.2.0', { en, ja })).toThrow('v0.2.0');
  });

  it('タグの形から、拡張機能かコマンドかを決め、ほかの形は断る', () => {
    expect(targetOf('v0.2.0')).toEqual({ folder: 'vscode', prefix: 'v' });
    expect(targetOf('npm-v0.2.0')).toEqual({ folder: 'command', prefix: 'npm-v' });
    expect(releaseNotes('npm-v0.2.0', '0.2.0', { en, ja }, 'npm-v')).toBe('- New\n');
    expect(() => releaseNotes('v0.2.0', '0.2.0', { en, ja }, 'npm-v')).toThrow('npm-v0.2.0');
    expect(() => targetOf('0.2.0')).toThrow('0.2.0');
  });

  it('片方の変更履歴にその版がないか、中身が空なら断る', () => {
    expect(() => releaseNotes('v0.1.0', '0.1.0', { en, ja })).toThrow('ja');
    expect(() => releaseNotes('v0.2.0', '0.2.0', { en, ja: '## 0.2.0\n\n## 0.1.0\n' })).toThrow(
      'ja',
    );
  });
});
