import { describe, expect, it } from 'vitest';
import { fromInput, markdownPaths } from './files.ts';

const file = (path: string) =>
  Object.assign(new File([''], path.split('/').at(-1) ?? ''), { webkitRelativePath: path });

// @verifies SPEC-OPEN-001 SPEC-OPEN-003
describe('UT-FILES 選んだフォルダの中のファイル', () => {
  it('.md と .markdown だけを、名前の順に候補にする', () => {
    const files = fromInput(['a/z.md', 'a/b/x.MARKDOWN', 'a/b.txt', 'a/c.png'].map(file));
    expect(markdownPaths(files)).toEqual(['a/b/x.MARKDOWN', 'a/z.md']);
  });
  it('node_modules と .git の中は見ない', () => {
    const files = fromInput(['a/node_modules/m/README.md', 'a/.git/x.md', 'a/a.md'].map(file));
    expect([...files.keys()]).toEqual(['a/a.md']);
  });
});
