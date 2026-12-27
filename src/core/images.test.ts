import { describe, expect, it } from 'vitest';
import { imageIn } from './images.ts';

// @verifies SPEC-PLACE-003
describe('UT-IMAGE 拡張機能が読んでよい画像を決める', () => {
  it('フォルダの中の画像を、フォルダからのパスと種類にする', () => {
    expect(imageIn('root/docs/a b.PNG')).toEqual({ path: 'docs/a b.PNG', type: 'image/png' });
    expect(imageIn('root/x.svg')).toEqual({ path: 'x.svg', type: 'image/svg+xml' });
  });

  it.each([
    'x.png',
    '/etc/x.png',
    'root/../x.png',
    'root/a/../../x.png',
    'root/..\\x.png',
    'root//x.png',
    'other/x.png',
  ])('フォルダの外は読まない: %s', (path) => {
    expect(imageIn(path)).toBeUndefined();
  });

  it.each(['root/.env', 'root/key.pem', 'root/png'])('画像でないものは読まない: %s', (path) => {
    expect(imageIn(path)).toBeUndefined();
  });
});
