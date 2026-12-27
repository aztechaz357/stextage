import { describe, expect, it } from 'vitest';
import { resolveLocalPath } from './paths.ts';

// @verifies SPEC-CONTENT-002
describe('UT-PATH 手元の画像の場所', () => {
  it.each([
    ['talk/a.md', 'img/x.png', 'talk/img/x.png'],
    ['talk/a.md', './img/x.png', 'talk/img/x.png'],
    ['talk/doc/a.md', '../img/x.png', 'talk/img/x.png'],
    ['a.md', 'x.png', 'x.png'],
    ['a.md', '%E5%9B%B3%201.png', '図 1.png'],
    ['a.md', 'x.png?raw=true#top', 'x.png'],
    ['a.md', '100%.png', '100%.png'],
    ['talk/a.md', '/img/x.png', 'talk/img/x.png'],
    ['talk/a.md', 'img\\x.png', 'talk/img/x.png'],
  ])('%s から見た %s は %s', (base, src, expected) => {
    expect(resolveLocalPath(base, src)).toBe(expected);
  });

  it.each([
    'https://example.com/x.png',
    '//example.com/x.png',
    'data:image/png;base64,AA',
    'blob:x',
  ])('%s は手元のファイルではない', (src) => expect(resolveLocalPath('a.md', src)).toBeNull());
});
