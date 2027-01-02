import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { japanesePage, pickLanguage } from './messages.ts';

// @verifies SPEC-LANG-001
describe('UT-LANG 言語を決める', () => {
  it.each([
    ['ja', 'ja'],
    ['ja-JP', 'ja'],
    ['en-US', 'en'],
    ['fr-FR', 'en'],
    ['', 'en'],
  ])('ブラウザの表示言語が %j なら %s で出す', (language, expected) => {
    expect(pickLanguage(null, null, language)).toBe(expected);
  });

  it.each([
    ['en', 'ja', 'ja-JP', 'en'],
    [null, 'en', 'ja-JP', 'en'],
    ['ja', null, 'en-US', 'ja'],
    ['xx', null, 'ja-JP', 'ja'],
    [null, 'xx', 'en-US', 'en'],
  ])(
    'URL の指定 %j、前に選んだ言語 %j、ブラウザ %j の順に見て %s',
    (url, saved, browser, expected) => {
      expect(pickLanguage(url, saved, browser)).toBe(expected);
    },
  );
});

// @verifies SPEC-LANG-003
describe('UT-TEXT 画面の文の英語と日本語', () => {
  it('index.html の文は、すべて日本語があり、使っていない日本語もない', () => {
    const html = readFileSync('index.html', 'utf8');
    const keys = [...html.matchAll(/data-(?:text|label)="(\w+)"/g)].map((match) => match[1]);
    // 同じ文を何か所かで使うことがある
    expect([...new Set(keys)].sort()).toEqual(Object.keys(japanesePage).sort());
  });
});
