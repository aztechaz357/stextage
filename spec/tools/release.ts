/**
 * 使い方: `node spec/tools/release.ts v0.2.0`（VS Code の拡張機能）か `npm-v0.2.0`（コマンド）。
 * 公開してよい版かを確かめ、変更点を標準出力に出す。
 * タグを書かなければ、両方の版と変更履歴がそろっているかを確かめる。
 */
import { readFileSync } from 'node:fs';

/** `## 版` の見出しの下から、次の版の見出しの前まで */
function sectionOf(changelog: string, version: string): string {
  const lines = changelog.split(/\r?\n/);
  const start = lines.indexOf(`## ${version}`);
  if (start < 0) return '';
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return rest
    .slice(0, end < 0 ? undefined : end)
    .join('\n')
    .trim();
}

// @trace SPEC-ARCH-007
/** タグ・版の番号・全部の変更履歴がそろっていれば、はじめの変更履歴の、その版の変更点を返す */
export function releaseNotes(
  tag: string,
  version: string,
  changelogs: Readonly<Record<string, string>>,
  prefix = 'v',
): string {
  if (tag !== `${prefix}${version}`)
    throw new Error(`タグ ${tag} が、公開する版と違う。正しいタグは ${prefix}${version}`);
  const sections = Object.entries(changelogs).map(([file, changelog]) => {
    const section = sectionOf(changelog, version);
    if (!section) throw new Error(`${file} に、${version} の変更点がない`);
    return section;
  });
  return `${sections[0]}\n`;
}

/** 公開するものごとの、置き場所とタグの先頭 */
const TARGETS = [
  { folder: 'vscode', prefix: 'v' },
  { folder: 'command', prefix: 'npm-v' },
];

export function targetOf(tag: string): { folder: string; prefix: string } {
  const target = TARGETS.find(
    ({ prefix }) => tag.startsWith(prefix) && /^\d/.test(tag.slice(prefix.length)),
  );
  if (!target) throw new Error(`タグ ${tag} は、v0.1.0 か npm-v0.1.0 の形ではない`);
  return target;
}

if (import.meta.main) {
  const tag = process.argv[2];
  for (const { folder, prefix } of tag === undefined ? TARGETS : [targetOf(tag)]) {
    const read = (file: string) => readFileSync(`${folder}/${file}`, 'utf8');
    const { version } = JSON.parse(read('package.json'));
    const files = ['CHANGELOG.md', 'CHANGELOG.ja.md'];
    const changelogs = Object.fromEntries(files.map((file) => [file, read(file)]));
    process.stdout.write(releaseNotes(tag ?? `${prefix}${version}`, version, changelogs, prefix));
  }
}
