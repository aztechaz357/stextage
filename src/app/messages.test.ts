import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { japanesePage, pickLanguage } from './messages.ts';

describe('pickLanguage', () => {
  it.each([
    ['ja', 'ja'],
    ['ja-JP', 'ja'],
    ['en-US', 'en'],
    ['fr-FR', 'en'],
    ['', 'en'],
  ])('ブラウザの表示言語が %j なら %s で出す', (language, expected) => {
    expect(pickLanguage(language)).toBe(expected);
  });
});

it('index.html の文は、すべて日本語があり、使っていない日本語もない', () => {
  const html = readFileSync('index.html', 'utf8');
  const keys = [...html.matchAll(/data-(?:text|label)="(\w+)"/g)].map((match) => match[1]);
  expect(keys.sort()).toEqual(Object.keys(japanesePage).sort());
});
