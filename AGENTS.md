# AI に作業を任せるときの決まり

このリポジトリで作業する AI のための決まり。どの AI でも、作業の前に読む。人が直すときも同じ。

Stextage は、Markdown を、1 枚の広い面を移動しながら見せる発表にするツール。使い方は [README.ja.md](README.ja.md) にある。

## 人の確認を待つこと

次のことは、頼まれるまで行わない。

- **`v1.2.3` の形のタグを push する。** VS Code の拡張機能が Marketplace に公開され、取り消せない
- **`main` にマージする。** サイトがすぐに更新される。`main` へ直接 push もしない
- Issue の「作る前に決めること」を、自分だけで決めて作り始める。先に案とおすすめを出し、選んでもらう
- Issue にない機能を足す。気づいたことは、直さずに報告する

## 進め方

1. Issue を読む。「含めないこと」に書いてあるものは作らない
2. 最新の `origin/main` から `feature/番号-短い名前` のブランチを切る。マージ済みのブランチは使い回さない
3. 仕様、実装、テスト、説明を、同じ PR で直す
4. 下の検査をすべて通し、画面でも確かめる
5. PR を作り、確認を待つ。マージは Squash で行う

不具合は、直す前に失敗するテストを書き、直したあとに通ることを確かめる。

## コードの置き場所

| 場所 | 内容 | 使ってよい層 |
| --- | --- | --- |
| `src/core` | Markdown の解析、配置、カメラの計算。画面の部品（DOM）は使わない | core |
| `src/viewer` | 発表の再生。書き出した HTML にも入る | core, viewer |
| `src/app` | ブラウザの画面、HTML への変換、書き出し | core, viewer, app |
| `src/vscode` | VS Code の拡張機能 | core, viewer, app, vscode |
| `src/command` | `stextage` コマンド | core, viewer, app, command |

- 構造の説明は [docs/design/architecture-design.ja.md](docs/design/architecture-design.ja.md) にある。構造を変えたら、これも直す
- 新しいライブラリは、足す前に理由を書いて確認を取る
- コメントとテスト名は日本語で書く。コメントには、コードから読み取れない理由を書く
- 発表の見た目は、ブラウザ、書き出した HTML、VS Code の 3 つで使われる。VS Code は `blockquote` などに配色テーマの色を付けるので、色は `src/viewer` の CSS で決める

## 仕様とテストのつながり

仕様、実装、テストは番号で結び、`npm run trace` が抜けを見つける。

1. `spec/usdm/*.yaml` に、仕様を英語（`en`）と日本語（`ja`）で書く。番号は、同じ種類の最後の次にする（例: `SPEC-GAME-012`）
2. 実装の宣言のすぐ前に `// @trace SPEC-GAME-012` と書く。読まれるのは TypeScript だけなので、CSS だけの変更では、その CSS を使う TypeScript に付ける
3. テストのすぐ前に `// @verifies SPEC-GAME-012` と書く。テスト名の先頭には、ほかのテストにならって番号を付ける（例: `ST-GAME-11`）
4. `spec/test-names.en.yaml` に、番号を除いたテスト名と、その英訳を足す
5. `npm run trace` で文書を作り直す。`spec/generated/` は手で直さない

## スキルとエージェント

AI に繰り返し任せる作業は、[AgentBricks](https://github.com/aztechaz357/AgentBricks) の形で、スキルやエージェントにする。

- 足すときは、スキル `new-skill`、`new-agent`、`new-desk` の手順に従う。1 回に足すのは 1 個。段階の説明は [docs/levels.md](docs/levels.md) にある
- 元は `.github/skills/` と `.github/agents/` にある。`.claude/skills/`、`.claude/agents/`、`docs/organization.md` は `python tools/sync.py` で作り直すので、手で直さない（Python 3.9 以上が要る）
- 足したり変えたりしたら、`python tools/sync.py` を実行し、[docs/journal.md](docs/journal.md) に 1 行残す
- スキルの材料は `inbox/` に置く。Git には入らない。公開リポジトリなので、社外秘や個人の情報をスキルに写さない
- エージェントとして呼ばれたら、自分の定義に書かれたスキルだけを読む
- `docs/levels.md`、`docs/journal.md`、`docs/organization.md` は AI と作る人のための文書なので、日本語版だけを置く

## 説明

- 英語版と日本語版があるものは、両方を直す: `README`、`vscode/README`、`vscode/CHANGELOG`、`GLOSSARY`、`examples/`、`docs/`
- 画面に出る言葉は、`src/app/messages.ts` に英語と日本語の両方を書く
- 新しい用語は、[GLOSSARY.ja.md](GLOSSARY.ja.md) と [GLOSSARY.md](GLOSSARY.md) に足す
- 拡張機能の動きや見た目が変わるときは、`vscode/package.json` の版を上げ、2 つの `vscode/CHANGELOG` に書く。機能を足したら minor、直しただけなら patch。README だけの変更では上げない

## 検査

PR の前に、すべて通す。Node.js 24 以上と、Chrome と VS Code が要る。

| コマンド | 通った状態 |
| --- | --- |
| `npm run check` | エラーが 0 件。警告は増やさない。書式は `npm run fix` で直る |
| `npm run typecheck` | 何も出ない |
| `npm test` | すべて通る |
| `npm run trace -- --check` | `問題 0 件` |
| `npm run e2e` | すべて通る |
| `npm run e2e:command` | すべて通る |
| `npm run e2e:vscode` | すべて通る。VS Code の窓が開くので、動いている間は触らない |

- ポート 5211 が使われていたら、`E2E_PORT=5297 npm run e2e` のように番号を変える（PowerShell では `$env:E2E_PORT = 5297` を先に実行する）。自分で起動していないプログラムは止めない
- テストを通すために、テストを消したり、条件をゆるめたりしない
- 見た目が変わるときは、`npm run dev` で開いて確かめる。選んで進む発表は `/?lang=ja&demo=game` と `/?lang=en&demo=game` で、見本の場面が 2 ページに分かれていないかも見る

## コミットと PR

- 件名は `feat: 〜できるようにする (#番号)` の形で、日本語で書く。直しは `fix:`、文書だけなら `docs:`
- PR の本文は日本語で、次の見出しに分ける

```markdown
Closes #番号（一部だけなら Refs #番号）

なぜ直すのかを 1〜2 文で。

## 変わること
## 見てほしい所
## 知っておくこと
## 確認したこと
```

- 「確認したこと」には、実際に動かした検査と件数を書く。**確かめていないことも、確かめていないと書く**
- 公開リポジトリなので、個人の情報、鍵、手元のフォルダの場所を書かない

公開の手順は [docs/release.ja.md](docs/release.ja.md) にある。
